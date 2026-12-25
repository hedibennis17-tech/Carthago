import { createHmac, randomBytes, timingSafeEqual, scryptSync } from "node:crypto";

const COOKIE = "carthago_admin_session";
const MAX_AGE = 60 * 60 * 8;

export function json(res, status, body) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(body));
}

export function readJson(req, maxBytes = 12 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let body = "";
    let tooLarge = false;
    req.on("data", (chunk) => {
      if (tooLarge) return;
      body += chunk;
      if (Buffer.byteLength(body) > maxBytes) {
        tooLarge = true;
        body = "";
      }
    });
    req.on("end", () => {
      if (tooLarge) return reject(Object.assign(new Error("Payload too large"), { status: 413 }));
      try { resolve(JSON.parse(body || "{}")); }
      catch { reject(Object.assign(new Error("JSON invalide"), { status: 400 })); }
    });
    req.on("error", reject);
  });
}

function sign(payload) {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error("SESSION_SECRET doit contenir au moins 32 caractères.");
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

function cookieValue(req) {
  const header = req.headers.cookie || "";
  const part = header.split(";").map((s) => s.trim()).find((s) => s.startsWith(`${COOKIE}=`));
  try { return part ? decodeURIComponent(part.slice(COOKIE.length + 1)) : ""; }
  catch { return ""; }
}

export function getSession(req) {
  const value = cookieValue(req);
  const [payload, signature] = value.split(".");
  if (!payload || !signature || !process.env.SESSION_SECRET) return null;
  let expected;
  try { expected = sign(payload); } catch { return null; }
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const session = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!session.email || session.exp < Date.now()) return null;
    return session;
  } catch { return null; }
}

export function setSession(res, email, kind = "admin") {
  const payload = Buffer.from(JSON.stringify({ email, kind: kind === "member" ? "member" : "admin", exp: Date.now() + MAX_AGE * 1000 })).toString("base64url");
  res.setHeader("Set-Cookie", `${COOKIE}=${encodeURIComponent(`${payload}.${sign(payload)}`)}; Path=/; HttpOnly; Secure; SameSite=None; Max-Age=${MAX_AGE}`);
}

export function clearSession(res) {
  res.setHeader("Set-Cookie", `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=None; Max-Age=0`);
}

export function originAllowed(req) {
  const origin = req.headers.origin;
  if (!origin) return true;
  try { return new URL(origin).host === req.headers.host; }
  catch { return false; }
}

export function verifyAdminPassword(password) {
  const email = String(process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const expected = process.env.ADMIN_PASSWORD_HASH || "";
  const salt = process.env.ADMIN_PASSWORD_SALT || "";
  if (!email || !salt || !expected || !password) return false;
  const actual = scryptSync(String(password), salt, 64).toString("hex");
  const a = Buffer.from(actual, "hex");
  const b = Buffer.from(expected, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

export function adminEmail() {
  return String(process.env.ADMIN_EMAIL || "").trim().toLowerCase();
}

export function isAdminSession(session) {
  return Boolean(session) && session.kind !== "member" && Boolean(adminEmail()) && String(session.email || "").toLowerCase() === adminEmail();
}

// By default only the environment administrator passes. Endpoints that check a
// member's project role themselves opt in with { allowMembers: true }.
export function requireSession(req, res, { allowMembers = false } = {}) {
  const session = getSession(req);
  if (!session) {
    json(res, 401, { error: "Authentification requise." });
    return null;
  }
  if (session.kind === "member") {
    if (!allowMembers) {
      json(res, 403, { error: "Cette action est réservée à l’administrateur du studio." });
      return null;
    }
    return { ...session, email: String(session.email).toLowerCase(), kind: "member" };
  }
  if (!isAdminSession(session)) {
    json(res, 401, { error: "Authentification requise." });
    return null;
  }
  return { ...session, kind: "admin" };
}

export const MEMBER_PASSWORD_MIN = 10;

export function hashMemberPassword(password, salt = randomBytes(16).toString("hex")) {
  const value = String(password || "");
  if (value.length < MEMBER_PASSWORD_MIN || value.length > 200) {
    const error = new Error(`Le mot de passe doit contenir entre ${MEMBER_PASSWORD_MIN} et 200 caractères.`);
    error.status = 400;
    throw error;
  }
  return { salt, hash: scryptSync(value, salt, 64).toString("hex") };
}

export function verifyMemberPassword(password, salt, expected) {
  if (!password || !salt || !expected) return false;
  const actual = scryptSync(String(password), salt, 64);
  const wanted = Buffer.from(String(expected), "hex");
  return actual.length === wanted.length && timingSafeEqual(actual, wanted);
}
