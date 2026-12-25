import { neon } from "@neondatabase/serverless";
import { createHash, randomBytes } from "node:crypto";
import { adminEmail, json, originAllowed, readJson, requireSession } from "../_lib/security.js";
import { resolveProject } from "../_lib/projects.js";
import { assertCan, membersSupported, resolveAccess } from "../_lib/access.js";
import { MODULES } from "../../src/production-data.js";
import { ROLES } from "../../src/roles.js";

export const INVITE_DAYS = 7;
const EMAIL_PATTERN = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/;
const MODULE_IDS = new Set(MODULES.map(({ id }) => id));

export const hashInviteToken = (token) => createHash("sha256").update(String(token)).digest("hex");

function badRequest(message) {
  const error = new Error(message);
  error.status = 400;
  return error;
}

export function cleanMember(input = {}) {
  const email = String(input.email || "").trim().toLowerCase();
  if (!EMAIL_PATTERN.test(email)) throw badRequest("Adresse courriel invalide.");
  if (email === adminEmail()) throw badRequest("L’administrateur du studio a déjà accès à tous les projets.");
  const role = String(input.role || "");
  if (!ROLES.includes(role) || role === "owner") throw badRequest("Rôle invalide : choisis admin, éditeur, département ou lecture.");
  const departments = Array.isArray(input.departments) ? [...new Set(input.departments.map(String))] : [];
  if (departments.some((id) => !MODULE_IDS.has(id))) throw badRequest("Département inconnu.");
  if (role === "department" && !departments.length) throw badRequest("Choisis au moins un département pour ce rôle.");
  return { email, role, departments: role === "department" ? departments : [] };
}

export default function handler(req, res) {
  return handleMembers(req, res, () => neon(process.env.DATABASE_URL));
}

export async function handleMembers(req, res, makeDb, { now = () => new Date(), makeToken = () => randomBytes(32).toString("base64url") } = {}) {
  const session = requireSession(req, res, { allowMembers: true });
  if (!session) return;
  if (!originAllowed(req)) return json(res, 403, { error: "Origine non autorisée." });
  if (!process.env.DATABASE_URL) return json(res, 503, { error: "DATABASE_URL n’est pas configurée." });
  try {
    const db = makeDb();
    const { projectId, supported } = await resolveProject(db, req);
    if (!supported || !(await membersSupported(db))) return json(res, 409, { error: "La gestion des membres demande la migration 004, qui n’est pas encore appliquée à la base." });
    const access = await resolveAccess(db, session, projectId, supported);
    assertCan(access, "members.manage");

    if (req.method === "GET") {
      const members = await db`SELECT m.email, m.role, m.departments, m.active, m.created_at, (c.email IS NOT NULL) AS has_password,
        (SELECT max(i.expires_at) FROM carthago.member_invites i WHERE i.email = m.email AND i.project_id = m.project_id AND i.used_at IS NULL AND i.expires_at > now()) AS invite_expires_at
        FROM carthago.project_members m LEFT JOIN carthago.member_credentials c ON c.email = m.email
        WHERE m.project_id = ${projectId} ORDER BY m.active DESC, m.created_at, m.email`;
      return json(res, 200, { projectId, members });
    }

    if (req.method === "POST") {
      const body = await readJson(req, 16_384);
      const member = cleanMember(body);
      const token = makeToken();
      const expires = new Date(now().getTime() + INVITE_DAYS * 86_400_000).toISOString();
      await db.transaction([
        db`INSERT INTO carthago.project_members (project_id,email,role,departments,active) VALUES (${projectId},${member.email},${member.role},${member.departments},true)
           ON CONFLICT (project_id,email) DO UPDATE SET role = EXCLUDED.role, departments = EXCLUDED.departments, active = true, updated_at = now()`,
        db`UPDATE carthago.member_invites SET used_at = now() WHERE email = ${member.email} AND project_id = ${projectId} AND used_at IS NULL`,
        db`INSERT INTO carthago.member_invites (token_hash,email,project_id,created_by,expires_at) VALUES (${hashInviteToken(token)},${member.email},${projectId},${session.email},${expires})`,
        db`INSERT INTO carthago.admin_audit_log (actor_email,action,module_id,record_id,summary,project_id) VALUES (${session.email},'create','members',${member.email},${JSON.stringify({ event: "invite", role: member.role, departments: member.departments })}::jsonb,${projectId})`,
      ]);
      return json(res, 201, { member, invitePath: `/admin/production.html?invite=${encodeURIComponent(token)}`, expiresAt: expires });
    }

    if (req.method === "DELETE") {
      const email = String(req.query?.email || "").trim().toLowerCase();
      if (!EMAIL_PATTERN.test(email)) return json(res, 400, { error: "Adresse courriel invalide." });
      if (email === session.email) return json(res, 400, { error: "Tu ne peux pas retirer ton propre accès." });
      const removed = await db`UPDATE carthago.project_members SET active = false, updated_at = now() WHERE project_id = ${projectId} AND email = ${email} AND role <> 'owner' RETURNING email`;
      if (!removed.length) return json(res, 404, { error: "Membre introuvable." });
      await db`UPDATE carthago.member_invites SET used_at = now() WHERE email = ${email} AND project_id = ${projectId} AND used_at IS NULL`;
      await db`INSERT INTO carthago.admin_audit_log (actor_email,action,module_id,record_id,summary,project_id) VALUES (${session.email},'delete','members',${email},'{"event":"revoke"}'::jsonb,${projectId})`;
      return json(res, 200, { revoked: true });
    }

    res.setHeader("Allow", "GET, POST, DELETE");
    return json(res, 405, { error: "Méthode non autorisée." });
  } catch (error) {
    if (!error.status) console.error("admin-members failure");
    return json(res, error.status || 500, { error: error.status ? error.message : "Échec de la gestion des membres." });
  }
}
