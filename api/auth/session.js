import { clearSession, json, originAllowed, readJson, requireSession, setSession, verifyAdminPassword } from "../_lib/security.js";

export default async function handler(req, res) {
  if (req.method === "GET") {
    const session = requireSession(req, res);
    if (session) json(res, 200, { authenticated: true, email: session.email });
    return;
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
  try {
    const body = await readJson(req, 16_384);
    const email = String(body.email || "").trim().toLowerCase();
    const configuredEmail = String(process.env.ADMIN_EMAIL || "").trim().toLowerCase();
    if (!configuredEmail || email !== configuredEmail || !verifyAdminPassword(body.password)) {
      return json(res, 401, { error: "Identifiants incorrects ou authentification non configurée." });
    }
    setSession(res, configuredEmail);
    return json(res, 200, { authenticated: true, email: configuredEmail });
  } catch (error) {
    return json(res, error.status || 500, { error: error.status ? error.message : "Authentification temporairement indisponible." });
  }
}
