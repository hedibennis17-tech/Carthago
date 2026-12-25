import { neon } from "@neondatabase/serverless";
import { adminEmail, clearSession, getSession, isAdminSession, json, originAllowed, readJson, setSession, verifyAdminPassword, verifyMemberPassword } from "../_lib/security.js";
import { membersSupported } from "../_lib/access.js";

export default function handler(req, res) {
  return handleSession(req, res, () => neon(process.env.DATABASE_URL));
}

export async function handleSession(req, res, makeDb) {
  if (req.method === "GET") {
    const session = getSession(req);
    if (!session || (session.kind !== "member" && !isAdminSession(session))) return json(res, 401, { error: "Authentification requise." });
    return json(res, 200, { authenticated: true, email: session.email, kind: session.kind === "member" ? "member" : "admin" });
  }
  if (req.method === "DELETE") {
    if (!originAllowed(req)) return json(res, 403, { error: "Origine non autorisée." });
    clearSession(res);
    return json(res, 200, { authenticated: false });
  }
  if (req.method !== "POST") {
    res.setHeader("Allow", "GET, POST, DELETE");
    return json(res, 405, { error: "Méthode non autorisée." });
  }
  if (!originAllowed(req)) return json(res, 403, { error: "Origine non autorisée." });
  const refused = () => json(res, 401, { error: "Identifiants incorrects ou authentification non configurée." });
  try {
    const body = await readJson(req, 16_384);
    const email = String(body.email || "").trim().toLowerCase();
    const configuredEmail = adminEmail();
    if (configuredEmail && email === configuredEmail) {
      if (!verifyAdminPassword(body.password)) return refused();
      setSession(res, configuredEmail, "admin");
      return json(res, 200, { authenticated: true, email: configuredEmail, kind: "admin" });
    }
    if (!email || !body.password || !process.env.DATABASE_URL) return refused();
    const db = makeDb();
    if (!(await membersSupported(db))) return refused();
    const rows = await db`SELECT c.password_salt, c.password_hash FROM carthago.member_credentials c
      WHERE c.email = ${email} AND EXISTS (SELECT 1 FROM carthago.project_members m JOIN carthago.projects p ON p.id = m.project_id WHERE m.email = c.email AND m.active AND p.status = 'active') LIMIT 1`;
    const row = rows[0];
    if (!row || !verifyMemberPassword(body.password, row.password_salt, row.password_hash)) return refused();
    setSession(res, email, "member");
    return json(res, 200, { authenticated: true, email, kind: "member" });
  } catch (error) {
    return json(res, error.status || 500, { error: error.status ? error.message : "Authentification temporairement indisponible." });
  }
}
