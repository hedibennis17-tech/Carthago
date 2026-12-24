import test from "node:test";
import { EventEmitter } from "node:events";
import assert from "node:assert/strict";
import { setSession } from "../api/_lib/security.js";
import { validateRecord } from "../api/_lib/validation.js";
import { resetProjectSupportCache } from "../api/_lib/projects.js";
import { handleRecords } from "../api/admin/records.js";
import { handleProjects } from "../api/admin/projects.js";
import { buildProjectSkeleton, DEFAULT_PROJECT_ID, PROJECT_TYPES, slugifyProjectId, uniqueProjectId, validateProjectSetup } from "../src/project-setup.js";
import { emptyStore, isValidScope, normalizeProjectId, projectStorage, readActiveProject, seriesOptionsFor, seriesScopes, writeActiveProject } from "../src/project-context.js";
import { can, roleForSession } from "../src/roles.js";
import { CAPABILITIES, CAPABILITY_STATES, missingDependencies } from "../src/capabilities.js";
import { describeSetupPreview, renderProjectsPage } from "../src/projects-view.js";
import { createDemoStore } from "../src/production-data.js";
import { createColabTaskPackage, parseColabResultPackage } from "../src/colab-lab.js";

const memoryStorage = () => {
  const data = new Map();
  return { data, getItem: (key) => data.has(key) ? data.get(key) : null, setItem: (key, value) => data.set(key, String(value)), removeItem: (key) => data.delete(key) };
};

function mockResponse() {
  return { headers: {}, statusCode: 200, body: "", setHeader(name, value) { this.headers[name] = value; }, end(body = "") { this.body = body; } };
}

// A fake neon client: records each tagged query and answers from a responder.
function fakeDb(responder) {
  const calls = [];
  const db = (strings, ...values) => {
    const query = { text: strings.join("?"), values };
    calls.push(query);
    return Promise.resolve(responder(query));
  };
  db.calls = calls;
  db.transaction = async (queries) => { db.transactions = (db.transactions || 0) + 1; return Promise.all(queries); };
  return db;
}

function adminRequest(method, { query = {}, body = null, headers = {} } = {}) {
  process.env.SESSION_SECRET = "projects-test-secret-with-at-least-32-characters";
  process.env.DATABASE_URL = "postgres://fake";
  process.env.ADMIN_EMAIL = "admin@example.test";
  const sessionRes = mockResponse();
  setSession(sessionRes, "admin@example.test");
  const cookie = sessionRes.headers["Set-Cookie"].split(";")[0];
  const req = Object.assign(new EventEmitter(), { method, query, headers: { cookie, host: "studio.test", ...headers } });
  if (body !== null) setImmediate(() => { req.emit("data", Buffer.from(JSON.stringify(body))); req.emit("end"); });
  return req;
}

const setup = { type: "tv-series", title: "Les Routes de l’Atlas", seasons: "2", episodesPerSeason: "3", writtenBy: "Hedi\nCo-auteur", logline: "Une caravane traverse l’Atlas.", aspectRatio: "2.39:1", frameRate: "24", draftDate: "2026-12-24" };

test("project types follow Celtx intentions: Film & TV screenplay or multi-column A/V, episodic or not", () => {
  assert.ok(PROJECT_TYPES.length >= 6);
  assert.deepEqual([...new Set(PROJECT_TYPES.map((type) => type.defaultFormat))].sort(), ["av-two-column", "screenplay"]);
  assert.ok(PROJECT_TYPES.some((type) => type.episodic) && PROJECT_TYPES.some((type) => !type.episodic));
  assert.throws(() => validateProjectSetup({ type: "tv-series" }), /Titre/);
  assert.throws(() => validateProjectSetup({ type: "nope", title: "x" }), /type de projet/);
  assert.throws(() => validateProjectSetup({ ...setup, episodesPerSeason: "101" }), /entre 1 et 100/);
  assert.throws(() => validateProjectSetup({ ...setup, aspectRatio: "3:1" }), /Format d’image/);
  assert.equal(validateProjectSetup({ type: "mini-series", title: "Mini", seasons: "1" }).seasons, 1);
  assert.throws(() => validateProjectSetup({ type: "mini-series", title: "Mini", seasons: "2" }), /entre 1 et 1/);
  assert.equal(validateProjectSetup({ type: "documentary", title: "Doc" }).format, "av-two-column");
});

test("a series skeleton creates seasons, episodes, a title page and a bible, all valid records with prefixed ids", () => {
  const skeleton = buildProjectSkeleton(setup, { projectId: "routes-atlas", now: "2026-12-24T21:00:00.000Z" });
  assert.equal(skeleton.records.series.length, 2);
  assert.equal(skeleton.records.episodes.length, 6);
  assert.equal(skeleton.records.documents.length, 2);
  assert.deepEqual(skeleton.summary, { seasons: 2, episodes: 6, documents: 2, masterSpaces: 7 });
  const all = Object.entries(skeleton.records).flatMap(([moduleId, rows]) => rows.map((row) => [moduleId, row]));
  assert.ok(all.every(([, row]) => row.id.startsWith("routes-atlas--")));
  assert.equal(new Set(all.map(([, row]) => row.id)).size, all.length);
  for (const [moduleId, row] of all) assert.doesNotThrow(() => validateRecord(moduleId, row), `${moduleId}/${row.id}`);
  assert.deepEqual(skeleton.records.episodes.map((item) => `${item.series}:${item.episodeNumber}`), ["1:1", "1:2", "1:3", "2:1", "2:2", "2:3"]);
  const titlePage = skeleton.records.documents.find((item) => item.documentType === "Page titre");
  assert.match(titlePage.notes, /^LES ROUTES DE L’ATLAS/);
  assert.match(titlePage.notes, /Écrit par Hedi, Co-auteur/);
  assert.equal(skeleton.project.settings.aspectRatio, "2.39:1");
  assert.equal(skeleton.project.kind, "series");
});

test("a feature film skeleton has one script slot and no seasons to manage", () => {
  const skeleton = buildProjectSkeleton({ type: "feature-film", title: "Le Dernier Port", seasons: "9", episodesPerSeason: "9" }, { projectId: "dernier-port" });
  assert.equal(skeleton.records.series.length, 1);
  assert.equal(skeleton.records.episodes.length, 1);
  assert.equal(skeleton.records.episodes[0].id, "dernier-port--film");
  assert.equal(skeleton.records.episodes[0].durationMinutes, 100);
  assert.equal(skeleton.project.kind, "film");
  assert.throws(() => buildProjectSkeleton({ type: "feature-film", title: "x" }, { projectId: "Bad Id" }), /Identifiant/);
});

test("project ids are readable slugs and never collide", () => {
  assert.equal(slugifyProjectId("Les Routes de l’Atlas !"), "les-routes-de-l-atlas");
  assert.equal(uniqueProjectId("Carthago One", ["carthago-one"]), "carthago-one-2");
  assert.equal(normalizeProjectId("../../etc"), DEFAULT_PROJECT_ID);
});

test("CARTHAGO ONE keeps its browser keys; other projects get their own copies", () => {
  const storage = memoryStorage();
  assert.equal(projectStorage(storage, DEFAULT_PROJECT_ID), storage);
  const other = projectStorage(storage, "routes-atlas");
  other.setItem("carthago-one.production.v1", "x");
  assert.equal(storage.getItem("carthago-one.production.v1"), null);
  assert.equal(storage.getItem("project:routes-atlas:carthago-one.production.v1"), "x");
  assert.equal(writeActiveProject(storage, "routes-atlas"), "routes-atlas");
  assert.equal(readActiveProject(storage, ""), "routes-atlas");
  assert.equal(readActiveProject(storage, "?project=dernier-port"), "dernier-port");
  assert.equal(readActiveProject(memoryStorage(), "?project=BAD"), DEFAULT_PROJECT_ID);
  const empty = emptyStore(createDemoStore());
  assert.ok(Object.values(empty.records).every((rows) => rows.length === 0));
});

test("series scopes and options come from the project's own seasons", () => {
  const seasons = [{ series: "2", name: "Saison 2" }, { series: "1", name: "Saison 1" }, { series: "12" }];
  assert.deepEqual(seriesScopes(seasons), ["1", "2", "12"]);
  assert.equal(isValidScope("12", seasons), true);
  assert.equal(isValidScope("3", seasons), false);
  assert.equal(isValidScope("shared", []), true);
  const options = seriesOptionsFor(seasons, "fr");
  assert.equal(options.at(-1).value, "shared");
  assert.match(options[0].fr, /Série 1 · Saison 1/);
  assert.deepEqual(seriesScopes(createDemoStore().records.series), ["1", "2", "3"]);
});

test("roles: the environment admin owns every project; viewers cannot write", () => {
  process.env.ADMIN_EMAIL = "admin@example.test";
  assert.equal(roleForSession({ email: "Admin@Example.test" }), "owner");
  assert.equal(roleForSession({ email: "other@example.test" }), null);
  assert.equal(roleForSession({ email: "other@example.test" }, { role: "editor", active: true }), "editor");
  assert.equal(roleForSession({ email: "other@example.test" }, { role: "editor", active: false }), null);
  assert.equal(can("owner", "project.create"), true);
  assert.equal(can("viewer", "records.write"), false);
  assert.equal(can("department", "records.write", { department: "costumes", departments: ["costumes"] }), true);
  assert.equal(can("department", "records.write", { department: "budget", departments: ["costumes"] }), false);
});

test("capability registry: unique ids, known states, no dangling dependency", () => {
  assert.equal(new Set(CAPABILITIES.map((item) => item.id)).size, CAPABILITIES.length);
  assert.ok(CAPABILITIES.every((item) => CAPABILITY_STATES[item.state]));
  assert.deepEqual(missingDependencies(), []);
  assert.equal(CAPABILITIES.find((item) => item.id === "veo").state, "billing");
});

test("projects page offers the Celtx-style wizard, disabled until migration 003 exists", () => {
  const disabled = renderProjectsPage({ projects: [{ id: DEFAULT_PROJECT_ID, name: "CARTHAGO ONE" }], activeProjectId: DEFAULT_PROJECT_ID, projectsSupported: false, lang: "fr" });
  assert.match(disabled, /Mode projet unique/);
  assert.match(disabled, /data-new-project-form aria-disabled="true"/);
  assert.match(disabled, /type="submit" class="button-primary" disabled/);
  for (const type of PROJECT_TYPES) assert.match(disabled, new RegExp(`value="${type.id}"`));
  assert.match(disabled, /Page titre/);
  assert.match(disabled, /Registre des capacités/);
  const enabled = renderProjectsPage({ projects: [{ id: DEFAULT_PROJECT_ID, name: "CARTHAGO ONE" }, { id: "routes-atlas", name: "Les Routes" }], activeProjectId: DEFAULT_PROJECT_ID, projectsSupported: true, lang: "fr" });
  assert.match(enabled, /data-switch-project="routes-atlas"/);
  assert.doesNotMatch(enabled, /Mode projet unique/);
  assert.match(describeSetupPreview(PROJECT_TYPES.find((type) => type.id === "tv-series"), { seasons: 2, episodesPerSeason: 3 }), /2 saison\(s\) et 6 épisode\(s\)/);
});

test("records API without migration 003 keeps the old queries and refuses other projects", async () => {
  resetProjectSupportCache();
  const db = fakeDb((query) => query.text.includes("schema_migrations") ? [] : []);
  const res = mockResponse();
  await handleRecords(adminRequest("GET", { query: { module: "episodes" } }), res, () => db);
  assert.equal(res.statusCode, 200);
  assert.ok(db.calls.every((call) => !call.text.includes("project_id")));
  assert.equal(JSON.parse(res.body).records.length, 0);
  const other = mockResponse();
  await handleRecords(adminRequest("GET", { headers: { "x-studio-project": "routes-atlas" } }), other, () => fakeDb(() => []));
  assert.equal(other.statusCode, 409);
  assert.match(JSON.parse(other.body).error, /migration 003/);
  const bad = mockResponse();
  await handleRecords(adminRequest("GET", { query: { project: "../etc" } }), bad, () => fakeDb(() => []));
  assert.equal(bad.statusCode, 400);
});

test("records API with migration 003 scopes reads and writes to the active project", async () => {
  resetProjectSupportCache();
  const db = fakeDb((query) => {
    if (query.text.includes("schema_migrations")) return [{ "?column?": 1 }];
    if (query.text.includes("FROM carthago.projects")) return [{ id: "routes-atlas" }];
    if (query.text.includes("UPDATE")) return [];
    return [];
  });
  const res = mockResponse();
  await handleRecords(adminRequest("GET", { headers: { "x-studio-project": "routes-atlas" } }), res, () => db);
  assert.equal(res.statusCode, 200);
  const select = db.calls.find((call) => call.text.includes("SELECT module_id, payload"));
  assert.match(select.text, /project_id = \?/);
  assert.deepEqual(select.values, ["routes-atlas"]);
  assert.equal(JSON.parse(res.body).projectId, "routes-atlas");

  const put = mockResponse();
  await handleRecords(adminRequest("PUT", { headers: { "x-studio-project": "routes-atlas" }, body: { module: "series", record: { id: "routes-atlas--season-1", series: "1", name: "S1", status: "draft" } } }), put, () => db);
  assert.equal(put.statusCode, 404, "a record of another project cannot be updated from this one");
  const update = db.calls.find((call) => call.text.includes("UPDATE carthago.production_records"));
  assert.match(update.text, /AND project_id=\?/);
  resetProjectSupportCache();
});

test("projects API lists CARTHAGO ONE alone and refuses creation before migration 003", async () => {
  resetProjectSupportCache();
  const list = mockResponse();
  await handleProjects(adminRequest("GET"), list, () => fakeDb(() => []));
  const body = JSON.parse(list.body);
  assert.equal(body.projectsSupported, false);
  assert.deepEqual(body.projects.map((item) => item.id), [DEFAULT_PROJECT_ID]);
  assert.equal(body.role, "owner");
  const create = mockResponse();
  await handleProjects(adminRequest("POST", { body: { setup } }), create, () => fakeDb(() => []));
  assert.equal(create.statusCode, 409);
});

test("projects API creates the project, its owner, its records and an audit entry in one transaction", async () => {
  resetProjectSupportCache();
  const db = fakeDb((query) => {
    if (query.text.includes("schema_migrations")) return [{ "?column?": 1 }];
    if (query.text.startsWith("SELECT id FROM carthago.projects")) return [{ id: "carthago-one" }];
    return [];
  });
  const res = mockResponse();
  await handleProjects(adminRequest("POST", { body: { setup } }), res, () => db);
  assert.equal(res.statusCode, 201, res.body);
  const body = JSON.parse(res.body);
  assert.equal(body.project.id, "les-routes-de-l-atlas");
  assert.equal(body.summary.episodes, 6);
  assert.equal(db.transactions, 1);
  const inserts = db.calls.filter((call) => call.text.startsWith("INSERT"));
  assert.deepEqual(inserts.map((call) => call.text.match(/INSERT INTO carthago\.(\w+)/)[1]), ["projects", "project_members", "production_records", "admin_audit_log"]);
  const rows = JSON.parse(inserts[2].values[0]);
  assert.equal(rows.length, 10);
  assert.ok(rows.every((row) => row.project_id === "les-routes-de-l-atlas"));
  const invalid = mockResponse();
  await handleProjects(adminRequest("POST", { body: { setup: { type: "tv-series" } } }), invalid, () => db);
  assert.equal(invalid.statusCode, 400);
  assert.match(JSON.parse(invalid.body).error, /Titre/);
  resetProjectSupportCache();
});

test("Colab packages carry the active project and results are checked against it", () => {
  const episode = { id: "routes-atlas--s1-e01", series: "1", episodeNumber: 1, title: "Épisode 1" };
  const task = createColabTaskPackage({ episode, notebookId: "cpu-runtime-preflight", createdAt: "2026-12-24T12:00:00.000Z", project: { id: "routes-atlas", name: "Les Routes" } });
  assert.equal(task.project.id, "routes-atlas");
  assert.equal(task.episode.projectId, "routes-atlas");
  const result = { format: "carthago-one-colab-result", schemaVersion: 1, resultId: `colab-result-${task.taskId}`, createdAt: "2026-12-24T12:30:00.000Z", source: { ...task.project, ...task.episode, taskId: task.taskId, notebookId: "cpu-runtime-preflight", scene: null }, runtime: { status: "completed", accelerator: "cpu" }, outputs: [] };
  assert.equal(parseColabResultPackage(result, { expectedProjectId: "routes-atlas", expectedEpisodeId: episode.id }).source.projectId, "routes-atlas");
  assert.throws(() => parseColabResultPackage(result, { expectedProjectId: DEFAULT_PROJECT_ID, expectedEpisodeId: episode.id }), /ne correspond pas/);
  assert.throws(() => createColabTaskPackage({ episode, notebookId: "cpu-runtime-preflight", project: { id: "Bad Id" } }), /Projet actif/);
});
