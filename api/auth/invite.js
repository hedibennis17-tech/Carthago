import { neon } from "@neondatabase/serverless";
import { hashMemberPassword, json, originAllowed, readJson, setSession } from "../_lib/security.js";
import { membersSupported } from "../_lib/access.js";
import { hashInviteToken } from "../admin/members.js";

const TOKEN_PATTERN = /^[A-Za-z0-9_-]{30,100}$/;

export default function handler(req, res) {
  return handleInvite(req, res, () => neon(process.env.DATABASE_URL));
}

async function findInvite(db, token) {
  if (!TOKEN_PATTERN.test(String(token || ""))) return null;
  const rows = await db`SELECT i.token_hash, i.email, i.project_id, p.name AS project_name, (c.email IS NOT NULL) AS has_password
    FROM carthago.member_invites i JOIN carthago.projects p ON p.id = i.project_id
    JOIN carthago.project_members m ON m.project_id = i.project_id AND m.email = i.email AND m.active
    LEFT JOIN carthago.member_credentials c ON c.email = i.email
    WHERE i.token_hash = ${hashInviteToken(token)} AND i.used_at IS NULL AND i.expires_at > now() AND p.status = 'active' LIMIT 1`;
  return rows[0] || null;
}

export async function handleInvite(req, res, makeDb) {
  if (!originAllowed(req)) return json(res, 403, { error: "Origine non autorisée." });
  if (!process.env.DATABASE_URL) return json(res, 503, { error: "DATABASE_URL n’est pas configurée." });
  const gone = () => json(res, 404, { error: "Invitation invalide, déjà utilisée ou expirée. Demande un nouveau lien." });
  try {
    const db = makeDb();
    if (!(await membersSupported(db))) return gone();
    if (req.method === "GET") {
      const invite = await findInvite(db, req.query?.token);
      if (!invite) return gone();
      return json(res, 200, { email: invite.email, projectName: invite.project_name, hasPassword: invite.has_password });
    }
    if (req.method !== "POST") {
      res.setHeader("Allow", "GET, POST");
      return json(res, 405, { error: "Méthode non autorisée." });
    }
    const body = await readJson(req, 16_384);
    const invite = await findInvite(db, body.token);
    if (!invite) return gone();
    const { salt, hash } = hashMemberPassword(body.password);
    const used = await db`UPDATE carthago.member_invites SET used_at = now() WHERE token_hash = ${invite.token_hash} AND used_at IS NULL RETURNING email`;
    if (!used.length) return gone();
    await db`INSERT INTO carthago.member_credentials (email,password_salt,password_hash) VALUES (${invite.email},${salt},${hash})
      ON CONFLICT (email) DO UPDATE SET password_salt = EXCLUDED.password_salt, password_hash = EXCLUDED.password_hash, updated_at = now()`;
    await db`INSERT INTO carthago.admin_audit_log (actor_email,action,module_id,record_id,summary,project_id) VALUES (${invite.email},'update','members',${invite.email},'{"event":"accept-invite"}'::jsonb,${invite.project_id})`;
    setSession(res, invite.email, "member");
    return json(res, 200, { authenticated: true, email: invite.email, kind: "member", projectId: invite.project_id });
  } catch (error) {
    return json(res, error.status || 500, { error: error.status ? error.message : "Invitation temporairement indisponible." });
  }
}
