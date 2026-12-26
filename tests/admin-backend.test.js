import test from "node:test";
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { scryptSync } from "node:crypto";
import { readFileSync } from "node:fs";
import { getSession, setSession, verifyAdminPassword } from "../api/_lib/security.js";
import { validateRecord } from "../api/_lib/validation.js";
import { MODULES } from "../src/production-data.js";
import { createPublicStore, isValidPublicStore, PUBLIC_FIELDS, sanitizePublicRecord } from "../src/public-fields.js";
import recordsHandler from "../api/admin/records.js";
import relationsHandler from "../api/admin/relations.js";
import episodeMediaHandler, { matchMediaPath } from "../api/admin/episode-media.js";
import diagnosticsHandler from "../api/admin/diagnostics.js";
import episodeStoryDiagnosticHandler from "../api/admin/episode-story-diagnostic.js";
import publicRecordsHandler from "../api/public/records.js";
import sessionHandler from "../api/auth/session.js";

process.env.ADMIN_EMAIL ||= "admin@example.test";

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
  // Seasons are defined per project (Phase 1): any 1–999 number or "shared" is accepted, anything else is refused.
  assert.equal(validateRecord("series", { id: "s9", series: "9", name: "Saison 9", status: "draft" }).series, "9");
  for (const series of ["0", "abc", "1000", "1;DROP", ""]) assert.throws(() => validateRecord("series", { id: "s1", series, name: "Test", status: "draft" }), /Option invalide|obligatoire/);
  assert.throws(() => validateRecord("series", { id: "s1", series: "1", name: "Test", status: "unknown" }), /Option invalide/);
  assert.equal(validateRecord("series", { id: "s1", series: "1", name: "Test", status: "draft" }).name, "Test");
});

test("les fiches épisode acceptent un résumé long, les rôles, les lieux et les médias", () => {
  const episodeModule = MODULES.find(({ id }) => id === "episodes");
  for (const key of ["synopsis", "roles", "locations", "imageUrl", "imageGallery", "imageAlt", "trailerUrl", "trailerTitle"]) {
    assert.ok(episodeModule.fields.some((field) => field.key === key), `${key} est éditable`);
  }
  const cleaned = validateRecord("episodes", {
    id: "episode-test", series: "1", title: "Test", episodeNumber: 1, status: "draft",
    synopsis: "Résumé détaillé. ".repeat(1000), roles: "Marcia\nHiéron", locations: "Messana\nSyracuse",
    imageUrl: "https://abc.public.blob.vercel-storage.com/episode.jpg", imageGallery: JSON.stringify(Array.from({ length: 10 }, (_, index) => `https://abc.public.blob.vercel-storage.com/episode-${index + 1}.jpg`)), imageAlt: "Messana",
    trailerUrl: "https://abc.public.blob.vercel-storage.com/trailer.mp4", trailerTitle: "Bande-annonce",
  });
  assert.ok(cleaned.synopsis.length > 10_000);
  assert.equal(cleaned.roles, "Marcia\nHiéron");
  assert.equal(cleaned.locations, "Messana\nSyracuse");
  assert.equal(cleaned.imageUrl, "https://abc.public.blob.vercel-storage.com/episode.jpg");
  assert.equal(JSON.parse(cleaned.imageGallery).length, 10);
  assert.equal(cleaned.trailerUrl, "https://abc.public.blob.vercel-storage.com/trailer.mp4");
});

test("les 18 modules existants et l’espace Script Studio sont validés côté API", () => {
  assert.equal(MODULES.length, 19);
  assert.equal(MODULES.filter(({ id }) => id !== "script_studio").length, 18);
  for (const module of MODULES) {
    assert.equal(module.fields.find((field) => field.key === "imageUrl")?.type, "media-image", `${module.id}: image téléversable`);
    assert.ok(module.fields.some((field) => field.key === "imageAlt"), `${module.id}: texte alternatif disponible`);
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

test("toutes les méthodes admin restent bloquées sans session avant tout accès à la base", async () => {
  for (const method of ["GET", "POST", "PUT", "DELETE"]) {
    const req = new EventEmitter();
    req.method = method;
    req.headers = { host: "carthago.test" };
    req.query = {};
    const res = mockResponse();
    await recordsHandler(req, res);
    assert.equal(res.statusCode, 401, `${method} admin refusé sans session`);
    assert.match(res.body, /Authentification requise/);
  }
});

test("le diagnostic admin retourne du JSON, exige une session et n’autorise que GET", async () => {
  const unauthenticated = { method: "GET", headers: { host: "carthago.test" }, query: {} };
  const unauthorizedResponse = mockResponse();
  await diagnosticsHandler(unauthenticated, unauthorizedResponse);
  assert.equal(unauthorizedResponse.statusCode, 401);
  assert.match(unauthorizedResponse.headers["Content-Type"], /application\/json/);

  const unsupported = { method: "POST", headers: { host: "carthago.test" }, query: {} };
  const methodResponse = mockResponse();
  await diagnosticsHandler(unsupported, methodResponse);
  assert.equal(methodResponse.statusCode, 405);
  assert.equal(methodResponse.headers.Allow, "GET");
  assert.equal(JSON.parse(methodResponse.body).allowedMethod, "GET");

  const previousSecret = process.env.SESSION_SECRET;
  const previousDatabaseUrl = process.env.DATABASE_URL;
  process.env.SESSION_SECRET = "diagnostics-test-secret-at-least-32-characters-long";
  delete process.env.DATABASE_URL;
  try {
    const sessionResponse = mockResponse();
    const sessionCookieResponse = mockResponse();
    setSession(sessionCookieResponse, "admin@example.test");
    const authenticated = { method: "GET", headers: { host: "carthago.test", cookie: sessionCookieResponse.headers["Set-Cookie"].split(";")[0] }, query: {} };
    await diagnosticsHandler(authenticated, sessionResponse);
    assert.equal(sessionResponse.statusCode, 200);
    const report = JSON.parse(sessionResponse.body);
    assert.equal(report.database.status, "missing_database_url");
    assert.equal(report.media.maxImagesPerEpisode, 10);
    assert.equal(report.privacy.includes("Aucun titre"), true);
  } finally {
    if (previousSecret === undefined) delete process.env.SESSION_SECRET; else process.env.SESSION_SECRET = previousSecret;
    if (previousDatabaseUrl === undefined) delete process.env.DATABASE_URL; else process.env.DATABASE_URL = previousDatabaseUrl;
  }
});

test("le diagnostic d’import d’épisode exige une session et annonce ses formats sans stockage", async () => {
  const previousSecret = process.env.SESSION_SECRET;
  process.env.SESSION_SECRET = "episode-story-diagnostic-secret-at-least-32-characters";
  try {
    const unauthenticatedResponse = mockResponse();
    await episodeStoryDiagnosticHandler({ method: "GET", headers: { host: "carthago.test" }, query: {} }, unauthenticatedResponse);
    assert.equal(unauthenticatedResponse.statusCode, 401);

    const sessionResponse = mockResponse();
    setSession(sessionResponse, "admin@example.test");
    const cookie = sessionResponse.headers["Set-Cookie"].split(";")[0];
    const readyResponse = mockResponse();
    await episodeStoryDiagnosticHandler({ method: "GET", headers: { host: "carthago.test", cookie }, query: {} }, readyResponse);
    assert.equal(readyResponse.statusCode, 200);
    const report = JSON.parse(readyResponse.body);
    assert.equal(report.diagnostic, "carthago-episode-story-upload-v1");
    assert.equal(report.status, "ready");
    assert.ok(report.supportedTypes.json.includes("carthago.episode-import"));
    assert.equal(report.supportedTypes.txt, "carthago-episode-text-v1");
    assert.equal(report.storesFile, false);

    const methodResponse = mockResponse();
    await episodeStoryDiagnosticHandler({ method: "DELETE", headers: { host: "carthago.test", cookie }, query: {} }, methodResponse);
    assert.equal(methodResponse.statusCode, 405);
  } finally {
    if (previousSecret === undefined) delete process.env.SESSION_SECRET; else process.env.SESSION_SECRET = previousSecret;
  }
});

test("le diagnostic du TXT Markdown joint mappe le résumé, l’objectif et les catégories sans sauvegarder", async () => {
  const previousSecret = process.env.SESSION_SECRET;
  process.env.SESSION_SECRET = "episode-story-real-txt-secret-at-least-32-characters";
  const sessionResponse = mockResponse();
  setSession(sessionResponse, "admin@example.test");
  const cookie = sessionResponse.headers["Set-Cookie"].split(";")[0];
  const source = readFileSync("/home/ubuntu/upload/pasted_content.txt", "utf8");
  try {
    const response = mockResponse();
    await episodeStoryDiagnosticHandler({
      method: "POST",
      headers: { host: "carthago.test", origin: "https://carthago.test", cookie, "content-type": "text/plain; charset=utf-8" },
      query: { type: "txt" },
      body: source,
    }, response);
    assert.equal(response.statusCode, 200);
    const report = JSON.parse(response.body);
    assert.equal(report.analysis.persisted, false);
    assert.equal(report.analysis.mappedFieldCount, 17);
    assert.match(report.parsed.fields.synopsis, /^Après la traversée nocturne/);
    assert.match(report.parsed.fields.objective, /^Faire basculer la crise/);
    assert.equal(report.parsed.fields.originalStory, source);
    assert.ok(report.analysis.fieldMappings.find(({ field }) => field === "synopsis").characterCount > 1000);
    assert.ok(report.analysis.fieldMappings.find(({ field }) => field === "objective").characterCount > 100);
    assert.deepEqual(report.analysis.categories.at(-1).fields, ["synopsis", "objective", "originalStory"]);
  } finally {
    if (previousSecret === undefined) delete process.env.SESSION_SECRET; else process.env.SESSION_SECRET = previousSecret;
  }
});

test("le diagnostic d’upload analyse le vrai TXT et renvoie le nombre de champs sans persister", async () => {
  const previousSecret = process.env.SESSION_SECRET;
  process.env.SESSION_SECRET = "episode-story-post-secret-at-least-32-characters-long";
  const sessionResponse = mockResponse();
  setSession(sessionResponse, "admin@example.test");
  const cookie = sessionResponse.headers["Set-Cookie"].split(";")[0];
  const source = "Titre : Épisode test\nPersonnages :\nHamilcar\nRécit original :\nTexte intact.";
  try {
    const response = mockResponse();
    await episodeStoryDiagnosticHandler({
      method: "POST",
      headers: { host: "carthago.test", origin: "https://carthago.test", cookie, "content-type": "text/plain; charset=utf-8" },
      query: { type: "txt" },
      body: source,
    }, response);
    assert.equal(response.statusCode, 200);
    const report = JSON.parse(response.body);
    assert.equal(report.ok, true);
    assert.equal(report.analysis.sourceType, "txt");
    assert.equal(report.analysis.sourceBytes, Buffer.byteLength(source));
    assert.equal(report.analysis.structured, true);
    assert.equal(report.analysis.mappedFieldCount, 2);
    assert.deepEqual(report.analysis.fieldKeys, ["originalStory", "title", "roles"]);
    assert.deepEqual(report.analysis.categories.map(({ id }) => id), ["identity", "characters", "narrative"]);
    assert.deepEqual(report.analysis.fieldMappings.map(({ field, category }) => [field, category]), [
      ["originalStory", "narrative"], ["title", "identity"], ["roles", "characters"],
    ]);
    assert.equal(report.analysis.fieldMappings.find(({ field }) => field === "originalStory").characterCount, source.length);
    assert.equal(report.analysis.persisted, false);
    assert.equal(report.parsed.fields.originalStory, source);
  } finally {
    if (previousSecret === undefined) delete process.env.SESSION_SECRET; else process.env.SESSION_SECRET = previousSecret;
  }
});

test("le véritable endpoint mappe les huit rubriques réclamées du TXT complet de l’épisode 4 sans persister", async () => {
  const previousSecret = process.env.SESSION_SECRET;
  process.env.SESSION_SECRET = "episode-four-full-story-secret-at-least-32-characters";
  const sessionResponse = mockResponse();
  setSession(sessionResponse, "admin@example.test");
  const cookie = sessionResponse.headers["Set-Cookie"].split(";")[0];
  const source = readFileSync(new URL("./fixtures/episode-4-original.txt", import.meta.url), "utf8");
  try {
    const response = mockResponse();
    await episodeStoryDiagnosticHandler({
      method: "POST",
      headers: { host: "carthago.test", origin: "https://carthago.test", cookie, "content-type": "text/plain; charset=utf-8" },
      query: { type: "txt" },
      body: source,
    }, response);
    assert.equal(response.statusCode, 200);
    const report = JSON.parse(response.body);
    assert.equal(report.analysis.sourceBytes, Buffer.byteLength(source));
    assert.equal(report.analysis.persisted, false);
    assert.equal(report.analysis.mappedFieldCount, 11);
    for (const field of ["roles", "locations", "dates", "events", "historicalNotes", "fictionNotes", "effects", "cliffhanger"]) {
      assert.ok(report.analysis.fieldKeys.includes(field), `${field} doit être classé`);
      assert.ok(report.analysis.fieldMappings.find((item) => item.field === field)?.populated, `${field} doit contenir une valeur`);
    }
    assert.equal(report.parsed.fields.originalStory, source);
  } finally {
    if (previousSecret === undefined) delete process.env.SESSION_SECRET; else process.env.SESSION_SECRET = previousSecret;
  }
});

test("le diagnostic analyse l’export JSON de production imbriqué de l’épisode 1", async () => {
  const previousSecret = process.env.SESSION_SECRET;
  process.env.SESSION_SECRET = "episode-story-production-json-secret-32-characters";
  const sessionResponse = mockResponse();
  setSession(sessionResponse, "admin@example.test");
  const cookie = sessionResponse.headers["Set-Cookie"].split(";")[0];
  const source = JSON.stringify({
    format: "carthago.episode-import",
    project: { series: 1 },
    episode: {
      episode_number: 1,
      title: "Les ombres de Messine",
      status: "draft",
      synopsis: { short: "Résumé bref.", detailed: "Résumé détaillé." },
      camps: [{ name: "Rome", characters: [{ name: "Appius Claudius", role: "Responsable politique" }] }],
      synchronized_events: [{ title: "Préparation romaine", actions: ["Réunir les responsables"] }],
    },
  });
  try {
    const response = mockResponse();
    await episodeStoryDiagnosticHandler({
      method: "POST",
      headers: { host: "carthago.test", origin: "https://carthago.test", cookie, "content-type": "text/plain" },
      query: { type: "json" },
      body: source,
    }, response);
    assert.equal(response.statusCode, 200);
    const report = JSON.parse(response.body);
    assert.equal(report.analysis.sourceFormat, "carthago.episode-import");
    assert.equal(report.parsed.sourceFormat, "carthago.episode-import");
    assert.equal(report.analysis.mappedFieldCount, 7);
    assert.ok(report.analysis.categories.find(({ id }) => id === "identity").fields.includes("status"));
    assert.equal(report.parsed.fields.series, "1");
    assert.equal(report.parsed.fields.episodeNumber, 1);
    assert.match(report.parsed.fields.roles, /Appius Claudius/);
    assert.match(report.parsed.fields.events, /Réunir les responsables/);
    assert.equal(report.analysis.persisted, false);
  } finally {
    if (previousSecret === undefined) delete process.env.SESSION_SECRET; else process.env.SESSION_SECRET = previousSecret;
  }
});

test("le diagnostic révèle zéro rubrique pour un récit libre et refuse un JSON invalide", async () => {
  const previousSecret = process.env.SESSION_SECRET;
  process.env.SESSION_SECRET = "episode-story-free-text-secret-at-least-32-characters";
  const sessionResponse = mockResponse();
  setSession(sessionResponse, "admin@example.test");
  const cookie = sessionResponse.headers["Set-Cookie"].split(";")[0];
  try {
    const freeTextResponse = mockResponse();
    await episodeStoryDiagnosticHandler({
      method: "POST",
      headers: { host: "carthago.test", cookie, "content-type": "text/plain" },
      query: { type: "txt" },
      body: "Récit libre sans en-tête reconnu.",
    }, freeTextResponse);
    const freeText = JSON.parse(freeTextResponse.body);
    assert.equal(freeText.analysis.structured, false);
    assert.equal(freeText.analysis.mappedFieldCount, 0);
    assert.deepEqual(freeText.analysis.fieldKeys, ["originalStory"]);
    assert.equal(freeText.parsed.fields.originalStory, "Récit libre sans en-tête reconnu.");

    const invalidResponse = mockResponse();
    await episodeStoryDiagnosticHandler({
      method: "POST",
      headers: { host: "carthago.test", cookie, "content-type": "text/plain" },
      query: { type: "json" },
      body: "{invalid json",
    }, invalidResponse);
    assert.equal(invalidResponse.statusCode, 422);
    assert.match(JSON.parse(invalidResponse.body).error, /JSON valide/);
    assert.equal(JSON.parse(invalidResponse.body).analysis.persisted, false);
  } finally {
    if (previousSecret === undefined) delete process.env.SESSION_SECRET; else process.env.SESSION_SECRET = previousSecret;
  }
});

test("les relations de dépouillement restent bloquées sans session avant tout accès à Neon", async () => {
  for (const method of ["GET", "POST", "PUT", "DELETE"]) {
    const req = new EventEmitter();
    req.method = method;
    req.headers = { host: "carthago.test" };
    req.query = { sourceId: "script-episode-1" };
    const res = mockResponse();
    await relationsHandler(req, res);
    assert.equal(res.statusCode, 401, `${method} relations refusée sans session`);
    assert.match(res.body, /Authentification requise/);
  }
});

test("l’upload média épisode est refusé sans session administrateur", async () => {
  const previousToken = process.env.BLOB_READ_WRITE_TOKEN;
  process.env.BLOB_READ_WRITE_TOKEN = "test-token-not-a-real-secret";
  try {
    const req = new EventEmitter();
    req.method = "POST";
    req.headers = { host: "carthago.test", origin: "https://carthago.test" };
    req.body = { type: "blob.generate-client-token", payload: {} };
    const res = mockResponse();
    await episodeMediaHandler(req, res);
    assert.equal(res.statusCode, 401);
    assert.match(JSON.parse(res.body).error, /Authentification requise/);
  } finally {
    if (previousToken === undefined) delete process.env.BLOB_READ_WRITE_TOKEN;
    else process.env.BLOB_READ_WRITE_TOKEN = previousToken;
  }
});

test("les images du storyboard utilisent le chemin Blob script_studio sans champ URL manuel", () => {
  const pathname = "production-media/script_studio/episode-1/image-1797615867387.jpg";
  assert.equal(matchMediaPath(pathname)?.[1], "script_studio");
  assert.equal(matchMediaPath("production-media/script_studio/../episodes/image-1797615867387.jpg"), null);
  const source = readFileSync(new URL("../src/production.js", import.meta.url), "utf8");
  assert.match(source, /data-studio-image-upload/);
  assert.doesNotMatch(source, /Référence image HTTPS/);
});

test("seule l’adresse administrateur configurée peut ouvrir une session", async () => {
  const previous = Object.fromEntries(["ADMIN_EMAIL", "ADMIN_PASSWORD_SALT", "ADMIN_PASSWORD_HASH", "SESSION_SECRET"].map((key) => [key, process.env[key]]));
  process.env.ADMIN_EMAIL = "hedibennis17@gmail.com";
  process.env.ADMIN_PASSWORD_SALT = "session-test-salt";
  process.env.ADMIN_PASSWORD_HASH = scryptSync("correct-horse", process.env.ADMIN_PASSWORD_SALT, 64).toString("hex");
  process.env.SESSION_SECRET = "session-test-secret-at-least-32-characters-long";

  async function login(email) {
    const req = new EventEmitter();
    req.method = "POST";
    req.headers = { host: "carthago.test", origin: "https://carthago.test" };
    const res = mockResponse();
    const pending = sessionHandler(req, res);
    req.emit("data", JSON.stringify({ email, password: "correct-horse" }));
    req.emit("end");
    await pending;
    return res;
  }

  try {
    const allowed = await login("HEDIBENNIS17@gmail.com");
    assert.equal(allowed.statusCode, 200);
    assert.match(allowed.headers["Set-Cookie"], /HttpOnly/);
    assert.equal(JSON.parse(allowed.body).email, "hedibennis17@gmail.com");
    const denied = await login("other@example.test");
    assert.equal(denied.statusCode, 401);
    assert.equal(denied.headers["Set-Cookie"], undefined);
  } finally {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key]; else process.env[key] = value;
    }
  }
});

test("la projection publique couvre les 18 rubriques et exclut le Script Studio privé", () => {
  assert.equal(Object.keys(PUBLIC_FIELDS).length, 18);
  assert.deepEqual(new Set(Object.keys(PUBLIC_FIELDS)), new Set(MODULES.filter(({ id }) => id !== "script_studio").map(({ id }) => id)));
  const privateFields = {
    series: ["producerNotes"], scenes: ["location", "sourceRef", "approvals", "safetyStatus"],
    characters: ["performer", "availability", "sourceNotes"], casting: ["performer", "availability", "attendance", "contractStatus", "notes"],
    units: ["leader", "estimatedSize", "notes"], costumes: ["costumeCode", "size", "duplicateCount", "custodian", "condition"],
    props: ["quantity", "responsible", "storage", "transportPlan", "inspectionDate", "safetyStatus"],
    equipment: ["equipmentName", "quantity", "supplier", "responsible", "location", "availability", "condition", "notes"],
    ships: ["dimensions", "location", "availability", "safetyNotes", "budget"], sets: ["productionLocation", "dimensions", "construction", "crew", "permits", "assemblyDates", "budget"],
    locations: ["siteName", "coordinates", "shootDates", "travelTime", "accommodation", "permits", "weather", "contingency"],
    crew: ["member", "supervisor", "vendor", "availability", "hours", "contractStatus", "workNotes"],
    schedule: ["shootDate", "location", "callTimes", "castCalls", "safetyBrief", "transport", "changeLog"],
    budget: ["item", "episodeRef", "forecast", "approved", "committed", "paid", "funding", "invoiceRef", "notes"],
    research: ["reviewer", "validationDate"],
    safety: ["id", "inspection", "category", "sceneRefs", "lead", "inspectionDate", "controls", "permits", "result", "safetyStatus"],
    documents: ["id", "documentTitle", "documentType", "relatedTo", "issuer", "issueDate", "expiryDate", "responsible", "referenceCode", "notes"],
  };

  for (const module of MODULES) {
    const payload = { id: `private-${module.id}`, series: "1", status: "draft", email: "private@example.test", phone: "+1 202 555 0148", apiToken: "secret-token" };
    for (const field of module.fields) {
      payload[field.key] = field.type === "number" ? 12
        : field.type === "date" ? "2026-01-01"
          : field.type === "select" ? field.options?.[0]?.value || "draft"
            : field.key.endsWith("Url") ? "https://example.test/reference"
              : `value-${field.key}`;
    }
    payload.status = "ready";
    if (module.id === "script_studio") {
      payload.analysisJson = JSON.stringify({ manualGemini: { scenes: [{ summary: "analyse privée" }] } });
      payload.breakdownJson = JSON.stringify([{ label: "proposition privée", reviewStatus: "proposed" }]);
    }
    const clean = sanitizePublicRecord(module.id, payload);
    if (module.id === "script_studio") {
      assert.equal(clean, null, "le Script Studio privé n’a aucune projection publique");
      continue;
    }
    assert.ok(clean, `${module.id}: une projection publique existe`);
    assert.ok(Object.keys(clean).every((key) => PUBLIC_FIELDS[module.id].includes(key)), `${module.id}: seules les clés autorisées sortent`);
    for (const key of privateFields[module.id] || []) assert.equal(clean[key], undefined, `${module.id}: ${key} reste masqué`);
    assert.equal(JSON.stringify(clean).includes("private@example.test"), false, `${module.id}: email supprimé`);
    assert.equal(JSON.stringify(clean).includes("202 555 0148"), false, `${module.id}: téléphone supprimé`);
    assert.equal(JSON.stringify(clean).includes("secret-token"), false, `${module.id}: jeton supprimé`);
  }
});

test("les coordonnées dans les champs autorisés sont masquées et les URL risquées écartées", () => {
  const clean = sanitizePublicRecord("series", {
    id: "s1", series: "1", name: "Contact public@example.test, tél. +33 6 12 34 56 78", status: "ready",
  });
  assert.match(clean.name, /\[coordonnée masquée\]/);
  assert.match(clean.name, /\[numéro masqué\]/);
  const base = { series: "shared", status: "ready" };
  assert.equal(sanitizePublicRecord("research", { ...base, sourceUrl: "https://example.test/source?access_token=abc" }).sourceUrl, undefined);
  assert.equal(sanitizePublicRecord("research", { ...base, sourceUrl: "https://example.test/source?view=public" }).sourceUrl, undefined);
  assert.equal(sanitizePublicRecord("research", { ...base, sourceUrl: "https://example.test/source#session-secret" }).sourceUrl, undefined);
  assert.equal(sanitizePublicRecord("research", { ...base, sourceUrl: "https://example.test/session/verylongsecretsegmentabcdefghijklmnopqrstuvwxyz123456" }).sourceUrl, undefined);
  assert.equal(sanitizePublicRecord("research", { ...base, sourceUrl: "https://private@example.test/source" }).sourceUrl, undefined);
  assert.equal(sanitizePublicRecord("research", { ...base, sourceUrl: "https://example.test/source" }).sourceUrl, "https://example.test/source");
});

test("les médias épisode sûrs sont exposés publiquement et les coordonnées restent expurgées", () => {
  const safeImage = "https://abc.public.blob.vercel-storage.com/episode-image.jpg";
  const safeTrailer = "https://abc.public.blob.vercel-storage.com/episode-trailer.mp4";
  const timestampBlobImage = "https://abc.public.blob.vercel-storage.com/production-media/episodes/episode-27/image-1797777777777.jpg";
  const clean = sanitizePublicRecord("episodes", {
    id: "episode-1", series: "1", title: "Test", status: "ready",
    synopsis: "Rôle de test, contact secret@example.test", roles: "Marcia", locations: "Messana",
    imageUrl: safeImage, imageGallery: JSON.stringify([safeImage, "http://abc.public.blob.vercel-storage.com/insecure.jpg"]), imageAlt: "Vue de Messana", trailerUrl: safeTrailer, trailerTitle: "Teaser",
    producerNotes: "ne pas exposer",
  });
  assert.equal(clean.imageUrl, safeImage);
  assert.deepEqual(clean.imageGallery, [safeImage]);
  const timestampGallery = sanitizePublicRecord("episodes", {
    id: "episode-27", series: "3", title: "Les flammes de Carthage", status: "draft",
    imageGallery: JSON.stringify([timestampBlobImage]),
  });
  assert.deepEqual(timestampGallery.imageGallery, [timestampBlobImage]);
  const phoneInBlobPath = sanitizePublicRecord("episodes", {
    id: "episode-28", series: "3", title: "Test", status: "draft",
    imageGallery: JSON.stringify(["https://abc.public.blob.vercel-storage.com/production-media/episodes/5551234567/image-upload.jpg"]),
  });
  assert.equal(phoneInBlobPath.imageGallery, undefined);
  assert.equal(clean.trailerUrl, safeTrailer);
  assert.equal(clean.roles, "Marcia");
  assert.equal(clean.locations, "Messana");
  assert.match(clean.synopsis, /\[coordonnée masquée\]/);
  assert.equal(clean.producerNotes, undefined);
  assert.equal(sanitizePublicRecord("episodes", { id: "bad", series: "1", status: "ready", imageUrl: "http://abc.public.blob.vercel-storage.com/image.jpg" }).imageUrl, undefined);
  assert.equal(sanitizePublicRecord("casting", { id: "cast-1", series: "1", imageUrl: safeImage }).imageUrl, undefined);
  assert.equal(sanitizePublicRecord("documents", { id: "doc-1", series: "1", imageUrl: safeImage }).imageUrl, undefined);
});

test("les personnages publics exposent leurs portraits et classifications, sans données privées", () => {
  const image = "https://abc.public.blob.vercel-storage.com/production-media/characters/character-1/image-1797777777777.jpg";
  const clean = sanitizePublicRecord("characters", {
    id: "character-1", series: "1", name: "Marcia", camp: "Sicile", status: "draft",
    characterType: "fictional", roleLevel: "role_3", function: "Courrière indépendante",
    imageUrl: image, imageAlt: "Portrait de Marcia", sourceNotes: "Note privée", performer: "Interprète privé", availability: "Disponibilité privée",
  });
  assert.equal(clean.characterType, "fictional");
  assert.equal(clean.roleLevel, "role_3");
  assert.equal(clean.imageUrl, image);
  assert.equal(clean.imageAlt, "Portrait de Marcia");
  assert.equal(clean.sourceNotes, undefined);
  assert.equal(clean.performer, undefined);
  assert.equal(clean.availability, undefined);
});

test("la réponse publique expose les 18 tableaux et n’inclut aucune rubrique inconnue", () => {
  const store = createPublicStore([
    { module_id: "series", payload: { id: "s1", series: "1", name: "Test", status: "ready", producerNotes: "secret" } },
    { module_id: "series", payload: { id: "s2", series: "2", name: "Draft", status: "draft" } },
    { module_id: "series", payload: { id: "s3", series: "3", name: "Planned", status: "planned" } },
    { module_id: "series", payload: { id: "s4", series: "1", name: "Complete", status: "done" } },
    { module_id: "series", payload: { id: "s5", series: "2", name: "Blocked", status: "blocked" } },
    { module_id: "series", payload: { id: "s6", series: "3", name: "Archived", status: "archived" } },
    { module_id: "script_studio", payload: { id: "script-private", series: "1", scriptText: "Texte confidentiel" } },
    { module_id: "unknown", payload: { id: "x", secret: "ignore" } },
  ], MODULES.filter(({ id }) => id !== "script_studio"));
  assert.deepEqual(Object.keys(store.records), MODULES.filter(({ id }) => id !== "script_studio").map(({ id }) => id));
  assert.equal(isValidPublicStore(store), true, "le validateur accepte les modules publics sans exposer Script Studio");
  assert.equal(isValidPublicStore({ ...store, records: { ...store.records, episodes: undefined } }), false, "un module public manquant invalide la réponse");
  assert.equal(store.records.series.length, 6);
  assert.deepEqual(store.records.series.map((record) => record.status), ["ready", "draft", "planned", "done", "blocked", "archived"]);
  assert.equal(store.records.series[0].producerNotes, undefined);
  assert.equal(JSON.stringify(store.records).includes("Texte confidentiel"), false);
  assert.equal(sanitizePublicRecord("series", { id: "s2", series: "2", name: "Draft", status: "draft" }).name, "Draft");
});

test("l’endpoint public refuse toute méthode autre que GET sans accéder à la base", async () => {
  for (const method of ["POST", "PUT", "PATCH", "DELETE"]) {
    const req = { method, headers: {}, query: {} };
    const res = mockResponse();
    await publicRecordsHandler(req, res);
    assert.equal(res.statusCode, 405, `${method} refusé`);
    assert.equal(res.headers.Allow, "GET");
    assert.match(JSON.parse(res.body).error, /lecture seule/);
  }
});

test("les divergences locales n’empêchent plus l’accès admin et l’archive locale reste récupérable", () => {
  const source = readFileSync(new URL("../src/production.js", import.meta.url), "utf8");
  const page = readFileSync(new URL("../public/admin/production.html", import.meta.url), "utf8");
  assert.match(source, /storeLocalRecoverySnapshot/);
  assert.match(source, /store = remote/);
  assert.doesNotMatch(source, /Téléchargez d’abord la sauvegarde locale/);
  assert.doesNotMatch(source, /preserveAndPause/);
  assert.doesNotMatch(page, /export-local-backup|continue-with-remote/);
  assert.match(page, /download-local-recovery/);
});

test("les erreurs de téléversement de galerie restent visibles avec les réussites partielles", () => {
  const source = readFileSync(new URL("../src/production.js", import.meta.url), "utf8");
  assert.match(source, /const uploadErrors = \[\]/);
  assert.match(source, /uploadErrors\.push\(String\(error\?\.message/);
  assert.match(source, /uploadErrors\.slice\(0, 3\)\.join/);
});

test("le formulaire admin garde son gestionnaire de login même si un binding secondaire échoue", () => {
  const source = readFileSync(new URL("../src/production.js", import.meta.url), "utf8");
  const page = readFileSync(new URL("../public/admin/production.html", import.meta.url), "utf8");
  const editor = source.slice(source.indexOf("function openEditor("), source.indexOf("async function removeRecord("));
  const bindings = source.slice(source.indexOf("function bindEvents("), source.indexOf("async function start("));
  const start = source.slice(source.indexOf("async function start("));
  assert.match(editor, /form\.addEventListener\("click"/);
  assert.doesNotMatch(bindings, /form\.addEventListener\("click"/);
  assert.ok(start.indexOf('loginForm?.addEventListener("submit"') < start.indexOf("bindEvents();"));
  assert.match(page, /<form id="admin-login-form" method="post" action="\/admin\/login">/);
});

test("l’import d’histoire appelle le diagnostic et rend visibles champs et en-têtes non reconnus", () => {
  const source = readFileSync(new URL("../src/production.js", import.meta.url), "utf8");
  const editor = source.slice(source.indexOf("function openEditor("), source.indexOf("async function removeRecord("));
  assert.match(source, /fetch\(`\/api\/admin\/episode-story-diagnostic\?type=\$\{type\}&ai=/);
  assert.match(source, /"Content-Type": "text\/plain; charset=utf-8"/);
  assert.match(source, /mappedFieldCount/);
  assert.match(source, /fieldMappings/);
  assert.match(source, /appliedFieldKeys/);
  assert.match(source, /Propositions à valider/);
  assert.match(source, /unrecognizedHeadings/);
  assert.match(source, /rubriques reconnues/);
  assert.match(source, /Aucune fiche n’est modifiée|preview.*hidden/);
  assert.match(editor, /data-extract-episode-story/);
  assert.match(editor, /await extractEpisodeStory\(selectedEpisodeStoryFile, extractStory\)/);
  assert.match(editor, /control\.value = String\(value\)/);
  assert.doesNotMatch(editor, /data-apply-episode-story/);
  const selectionBranch = editor.slice(editor.indexOf('const storyFile = event.target.closest("[data-episode-story-file]")'), editor.indexOf('const galleryInput = event.target.closest("[data-gallery-upload]")'));
  assert.doesNotMatch(selectionBranch, /fetch\(/);
});
