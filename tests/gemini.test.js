import test from "node:test";
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { setSession } from "../api/_lib/security.js";
import { DEFAULT_GEMINI_MODEL, geminiConfig, handleGemini } from "../api/admin/gemini.js";
import { renderGoogleServicesCards } from "../src/google-services-view.js";

process.env.ADMIN_EMAIL ||= "admin@example.test";

function mockResponse() {
  return { statusCode: 200, headers: {}, body: "", setHeader(name, value) { this.headers[name] = value; }, end(value = "") { this.body = value; this.done?.(); } };
}

function request(method, { body = null, signedIn = true } = {}) {
  process.env.SESSION_SECRET = "gemini-test-secret-with-at-least-32-characters";
  const headers = { host: "studio.test" };
  if (signedIn) {
    const sessionRes = mockResponse();
    setSession(sessionRes, "admin@example.test");
    headers.cookie = sessionRes.headers["Set-Cookie"].split(";")[0];
  }
  const req = Object.assign(new EventEmitter(), { method, query: {}, headers });
  if (body !== null) setImmediate(() => { req.emit("data", Buffer.from(JSON.stringify(body))); req.emit("end"); });
  return req;
}

async function call(method, options = {}, handlerOptions = {}) {
  const res = mockResponse();
  await handleGemini(request(method, options), res, handlerOptions);
  return { status: res.statusCode, body: JSON.parse(res.body || "{}") };
}

const script = "INT. PORT DE CARTHAGE - NUIT\nHamilcar regarde la flotte romaine approcher.\nHAMILCAR\nPréparez les navires.";
const goodAnswer = {
  schemaVersion: 1,
  scenes: [{ sceneNumber: 1, heading: "INT. PORT DE CARTHAGE - NUIT", summary: "Hamilcar voit la flotte.", characters: ["Hamilcar"], locations: ["Port de Carthage"], sourceExcerpt: "Hamilcar regarde la flotte romaine approcher.", historicalQuestions: [] }],
  breakdown: [{ sceneNumber: 1, moduleId: "characters", label: "Hamilcar", confidence: "high", sourceExcerpt: "Hamilcar regarde la flotte" }],
};

function fakeFetch(answer, { status = 200 } = {}) {
  const calls = [];
  const impl = async (url, init) => {
    calls.push({ url, init });
    return { ok: status < 400, status, json: async () => (status < 400 ? { candidates: [{ content: { parts: [{ text: typeof answer === "string" ? answer : JSON.stringify(answer) }] } }] } : { error: { message: "bad" } }) };
  };
  return { impl, calls };
}

test("Gemini status needs a session and reports a missing key without leaking it", async () => {
  assert.equal((await call("GET", { signedIn: false }, { env: {} })).status, 401);
  const missing = await call("GET", {}, { env: {} });
  assert.equal(missing.status, 200);
  assert.equal(missing.body.configured, false);
  assert.equal(missing.body.model, DEFAULT_GEMINI_MODEL);
  const ready = await call("GET", {}, { env: { GEMINI_API_KEY: "secret-key-value", GEMINI_MODEL: "gemini-test-model" } });
  assert.equal(ready.body.configured, true);
  assert.equal(ready.body.model, "gemini-test-model");
  assert.ok(!JSON.stringify(ready.body).includes("secret-key-value"));
  assert.equal(geminiConfig({ GEMINI_API_KEY: "k", GEMINI_MODEL: "../evil" }).model, DEFAULT_GEMINI_MODEL);
});

test("analysis without a key answers 503 and calls nothing", async () => {
  const { impl, calls } = fakeFetch(goodAnswer);
  const result = await call("POST", { body: { action: "analyze-script", scriptText: script } }, { env: {}, fetchImpl: impl });
  assert.equal(result.status, 503);
  assert.match(result.body.error, /GEMINI_API_KEY/);
  assert.equal(calls.length, 0);
});

test("analysis calls Gemini server-side with the key in a header and returns validated proposals", async () => {
  const { impl, calls } = fakeFetch(goodAnswer);
  const result = await call("POST", { body: { action: "analyze-script", scriptTitle: "Ép. 1", scriptText: script, allowedModuleIds: ["characters", "script_studio", "nope"] } }, { env: { GEMINI_API_KEY: "secret-key-value" }, fetchImpl: impl });
  assert.equal(result.status, 200);
  assert.equal(result.body.provider, "gemini-api");
  assert.equal(result.body.scenes.length, 1);
  assert.equal(result.body.breakdown[0].moduleId, "characters");
  assert.equal(calls.length, 1);
  assert.match(calls[0].url, /\/models\/gemini-3\.5-flash:generateContent$/);
  assert.ok(!calls[0].url.includes("secret-key-value"));
  assert.equal(calls[0].init.headers["x-goog-api-key"], "secret-key-value");
  const sent = JSON.parse(calls[0].init.body);
  assert.match(sent.contents[0].parts[0].text, /Préparez les navires/);
  assert.match(sent.contents[0].parts[0].text, /characters/);
  assert.doesNotMatch(sent.contents[0].parts[0].text, /uniquement l’un de ces identifiants : [^\n]*script_studio/);
});

test("answers that invent quotes or come back broken are rejected", async () => {
  const invented = { ...goodAnswer, scenes: [{ ...goodAnswer.scenes[0], sourceExcerpt: "Une phrase qui n’existe pas dans le scénario." }] };
  const rejected = await call("POST", { body: { action: "analyze-script", scriptText: script } }, { env: { GEMINI_API_KEY: "k" }, fetchImpl: fakeFetch(invented).impl });
  assert.equal(rejected.status, 422);
  assert.match(rejected.body.error, /extrait/);
  const quota = await call("POST", { body: { action: "analyze-script", scriptText: script } }, { env: { GEMINI_API_KEY: "k" }, fetchImpl: fakeFetch(goodAnswer, { status: 429 }).impl });
  assert.equal(quota.status, 429);
  const badKey = await call("POST", { body: { action: "analyze-script", scriptText: script } }, { env: { GEMINI_API_KEY: "k" }, fetchImpl: fakeFetch(goodAnswer, { status: 403 }).impl });
  assert.match(badKey.body.error, /Clé Gemini refusée/);
  const empty = await call("POST", { body: { action: "analyze-script", scriptText: "  " } }, { env: { GEMINI_API_KEY: "k" }, fetchImpl: fakeFetch(goodAnswer).impl });
  assert.equal(empty.status, 400);
  const unknown = await call("POST", { body: { action: "other" } }, { env: { GEMINI_API_KEY: "k" } });
  assert.equal(unknown.status, 400);
});

test("the Google services page shows Gemini first with its real state", () => {
  const missing = renderGoogleServicesCards("", "fr", "", { gemini: { configured: false, model: "gemini-3.5-flash" } });
  assert.match(missing.slice(0, 400), /data-google-service="gemini-api"/);
  assert.match(missing, /Clé manquante/);
  assert.match(missing, /is-missing/);
  const ready = renderGoogleServicesCards("", "fr", "", { gemini: { configured: true, model: "gemini-3.5-flash" } });
  assert.match(ready, /Connecté · gemini-3\.5-flash/);
  const offline = renderGoogleServicesCards("", "fr", "");
  assert.match(offline, /Gemini API/);
});

test("an unknown JSON option is retried with the other field names, and Google's reason is shown", async () => {
  const bodies = [];
  const impl = async (url, init) => {
    const body = JSON.parse(init.body);
    bodies.push(body.generationConfig);
    if (body.generationConfig.responseMimeType) return { ok: false, status: 400, json: async () => ({ error: { message: "Invalid JSON payload received. Unknown name \"responseMimeType\" at 'generation_config'" } }) };
    return { ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify(goodAnswer) }] } }] }) };
  };
  const ok = await call("POST", { body: { action: "analyze-script", scriptText: script } }, { env: { GEMINI_API_KEY: "k" }, fetchImpl: impl });
  assert.equal(ok.status, 200);
  assert.equal(bodies.length, 2);
  assert.ok(bodies[1].responseFormat);
  const failing = async () => ({ ok: false, status: 400, json: async () => ({ error: { message: "Request contains an invalid argument with secret-key-value inside" } }) });
  const failed = await call("POST", { body: { action: "analyze-script", scriptText: script } }, { env: { GEMINI_API_KEY: "secret-key-value" }, fetchImpl: failing });
  assert.equal(failed.status, 502);
  assert.match(failed.body.error, /invalid argument/);
  assert.doesNotMatch(failed.body.error, /secret-key-value/);
});
