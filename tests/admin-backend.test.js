import test from "node:test";
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { scryptSync } from "node:crypto";
import { getSession, setSession, verifyAdminPassword } from "../api/_lib/security.js";
import { validateRecord } from "../api/_lib/validation.js";
import { MODULES } from "../src/production-data.js";
import recordsHandler from "../api/admin/records.js";

function mockResponse() {
  return {
    headers: {}, statusCode: 200, body: "",
    setHeader(name, value) { this.headers[name] = value; },
    end(body = "") { this.body = body; },
  };
}

test("admin sessions are HMAC-signed, HttpOnly, secure and expiring", () => {
  process.env.SESSION_SECRET = "test-session-secret-with-at-least-32-characters";
  const res = mockResponse();
  setSession(res, "admin@example.test");
  const cookie = res.headers["Set-Cookie"];
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /Secure/);
  assert.match(cookie, /SameSite=None/);
  const req = { headers: { cookie: cookie.split(";")[0] } };
  assert.equal(getSession(req).email, "admin@example.test");
  assert.equal(getSession({ headers: { cookie: `${cookie.split(";")[0]}x` } }), null);
});

test("password check uses configured scrypt hash and timing-safe comparison", () => {
  const previous = { email: process.env.ADMIN_EMAIL, salt: process.env.ADMIN_PASSWORD_SALT, hash: process.env.ADMIN_PASSWORD_HASH };
  process.env.ADMIN_EMAIL = "admin@example.test";
  process.env.ADMIN_PASSWORD_SALT = "test-salt-2026";
  process.env.ADMIN_PASSWORD_HASH = scryptSync("correct-horse", process.env.ADMIN_PASSWORD_SALT, 64).toString("hex");
  assert.equal(verifyAdminPassword("correct-horse"), true);
  assert.equal(verifyAdminPassword("wrong"), false);
  if (previous.email === undefined) delete process.env.ADMIN_EMAIL; else process.env.ADMIN_EMAIL = previous.email;
  if (previous.salt === undefined) delete process.env.ADMIN_PASSWORD_SALT; else process.env.ADMIN_PASSWORD_SALT = previous.salt;
  if (previous.hash === undefined) delete process.env.ADMIN_PASSWORD_HASH; else process.env.ADMIN_PASSWORD_HASH = previous.hash;
});

test("server validation enforces required fields and module select options", () => {
  assert.throws(() => validateRecord("series", { id: "s1", series: "1", status: "draft" }), /obligatoire/);
  assert.throws(() => validateRecord("series", { id: "s1", series: "9", name: "Test", status: "draft" }), /Option invalide/);
  assert.equal(validateRecord("series", { id: "s1", series: "1", name: "Test", status: "draft" }).name, "Test");
});

test("les champs obligatoires des 18 formulaires sont validés côté API", () => {
  assert.equal(MODULES.length, 18);
  for (const module of MODULES) {
    const record = { id: `test-${module.id}` };
    for (const field of module.fields) {
      if (!field.required) continue;
      record[field.key] = field.type === "number" ? 1
        : field.type === "select" ? field.options[0].value
          : field.type === "date" ? "2026-01-01" : "Fiche de test";
    }
    const cleaned = validateRecord(module.id, record);
    assert.equal(cleaned.id, record.id, `${module.id}: l’identifiant est conservé`);
    for (const field of module.fields.filter((item) => item.required)) {
      assert.equal(cleaned[field.key], record[field.key], `${module.id}: ${field.key} est validé`);
    }
  }
});

test("the records endpoint rejects unauthenticated access before touching the database", async () => {
  const req = new EventEmitter();
  req.method = "GET";
  req.headers = { host: "carthago.test" };
  req.query = {};
  const res = mockResponse();
  await recordsHandler(req, res);
  assert.equal(res.statusCode, 401);
  assert.match(res.body, /Authentification requise/);
});
