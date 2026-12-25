import test from "node:test";
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { hashMemberPassword, requireSession, setSession, verifyMemberPassword } from "../api/_lib/security.js";
import { resetMembersSupportCache } from "../api/_lib/access.js";
import { resetProjectSupportCache } from "../api/_lib/projects.js";
import { handleRecords } from "../api/admin/records.js";
import { cleanMember, handleMembers, hashInviteToken } from "../api/admin/members.js";
import { handleInvite } from "../api/auth/invite.js";
import { handleSession } from "../api/auth/session.js";
import { cleanMedia, handleMedia } from "../api/admin/media.js";
import { filterMedia, renderMediaPage } from "../src/media-view.js";
import { renderProjectsPage } from "../src/projects-view.js";

process.env.SESSION_SECRET = "members-test-secret-with-at-least-32-characters";
process.env.ADMIN_EMAIL = "admin@example.test";
process.env.DATABASE_URL = "postgres://fake";

function mockResponse() {
  return { headers: {}, statusCode: 200, body: "", setHeader(name, value) { this.headers[name] = value; }, end(body = "") { this.body = body; } };
}

function cookieFor(email, kind) {
  const res = mockResponse();
  setSession(res, email, kind);
  return res.headers["Set-Cookie"].split(";")[0];
}

function request(method, { email = "admin@example.test", kind = "admin", query = {}, body = null, project = "routes-atlas", signedIn = true } = {}) {
  const headers = { host: "studio.test", "x-studio-project": project };
  if (signedIn) headers.cookie = cookieFor(email, kind);
  const req = Object.assign(new EventEmitter(), { method, query, headers });
  if (body !== null) setImmediate(() => { req.emit("data", Buffer.from(JSON.stringify(body))); req.emit("end"); });
  else if (method !== "GET" && method !== "DELETE") setImmediate(() => req.emit("end"));
  return req;
}

// Answers like Neon once migrations 003 and 004 are applied. `members` maps
// "project|email" to { role, departments }.
function fakeDb({ members = {}, credentials = {}, invites = {}, records = [], media = [] } = {}) {
  const calls = [];
  const answer = (text, values) => {
    if (text.includes("schema_migrations")) return [{ "?column?": 1 }];
    if (text.includes("FROM carthago.projects WHERE id =")) return values[0] === "missing" ? [] : [{ id: values[0] }];
    if (text.includes("SELECT role, departments FROM carthago.project_members")) {
      const member = members[`${values[0]}|${values[1]}`];
      return member ? [member] : [];
    }
    if (text.includes("FROM carthago.member_invites i JOIN")) {
      const invite = invites[values[0]];
      return invite ? [{ token_hash: values[0], ...invite }] : [];
    }
    if (text.includes("UPDATE carthago.member_invites SET used_at = now() WHERE token_hash")) return invites[values[0]] ? [{ email: invites[values[0]].email }] : [];
    if (text.includes("SELECT c.password_salt")) return credentials[values[0]] ? [credentials[values[0]]] : [];
    if (text.includes("SELECT module_id, payload FROM carthago.production_records")) return records;
    if (text.includes("SELECT id FROM carthago.production_records WHERE id =")) return records.some((row) => row.payload.id === values[0]) ? [{ id: values[0] }] : [];
    if (text.includes("UPDATE carthago.production_records")) return [{ id: values[2] }];
    if (text.includes("FROM carthago.media_assets WHERE project_id")) return media;
    if (text.includes("DELETE FROM carthago.media_assets")) return media.some((row) => row.id === values[0]) ? [{ id: values[0] }] : [];
    if (text.includes("UPDATE carthago.project_members SET active = false")) return members[`${values[0]}|${values[1]}`] ? [{ email: values[1] }] : [];
    if (text.includes("FROM carthago.project_members m LEFT JOIN")) return Object.entries(members).map(([key, value]) => ({ email: key.split("|")[1], ...value, active: true, has_password: false }));
    return [];
  };
  const db = (strings, ...values) => {
    const text = strings.join("?");
    calls.push({ text, values });
    return Promise.resolve(answer(text, values));
  };
  db.calls = calls;
  db.transaction = async (queries) => Promise.all(queries);
  return db;
}

async function run(handler, req, db, options) {
  resetMembersSupportCache();
  resetProjectSupportCache();
  const res = mockResponse();
  await handler(req, res, () => db, options);
  return { status: res.statusCode, body: JSON.parse(res.body || "{}"), headers: res.headers };
}

const episode = { id: "routes-atlas--s1-e01", series: "1", title: "Épisode 1", episodeNumber: 1, displayOrder: 1, status: "draft" };

test("member sessions never pass admin-only endpoints, and admin sessions must match ADMIN_EMAIL", () => {
  const memberReq = request("GET", { email: "lea@example.test", kind: "member" });
  const res = mockResponse();
  assert.equal(requireSession(memberReq, res), null);
  assert.equal(res.statusCode, 403);
  const allowed = requireSession(request("GET", { email: "Lea@Example.test", kind: "member" }), mockResponse(), { allowMembers: true });
  assert.equal(allowed.kind, "member");
  assert.equal(allowed.email, "lea@example.test");
  const stranger = mockResponse();
  assert.equal(requireSession(request("GET", { email: "someone@example.test", kind: "admin" }), stranger), null);
  assert.equal(stranger.statusCode, 401);
  assert.equal(requireSession(request("GET"), mockResponse()).kind, "admin");
});

test("member passwords are salted scrypt hashes with a minimum length", () => {
  assert.throws(() => hashMemberPassword("court"), /10/);
  const { salt, hash } = hashMemberPassword("un mot de passe solide");
  assert.equal(hash.length, 128);
  assert.ok(verifyMemberPassword("un mot de passe solide", salt, hash));
  assert.ok(!verifyMemberPassword("un autre mot de passe", salt, hash));
  assert.notEqual(hashMemberPassword("un mot de passe solide").salt, salt);
});

test("records follow the member's role on that project only", async () => {
  const members = {
    "routes-atlas|viewer@example.test": { role: "viewer", departments: [] },
    "routes-atlas|props@example.test": { role: "department", departments: ["props"] },
    "routes-atlas|editor@example.test": { role: "editor", departments: [] },
  };
  const db = fakeDb({ members, records: [{ module_id: "episodes", payload: episode }] });
  const read = await run(handleRecords, request("GET", { email: "viewer@example.test", kind: "member" }), db);
  assert.equal(read.status, 200);
  assert.equal(read.body.role, "viewer");
  assert.equal(read.body.records.episodes.length, 1);
  const viewerWrite = await run(handleRecords, request("PUT", { email: "viewer@example.test", kind: "member", body: { module: "episodes", record: episode } }), db);
  assert.equal(viewerWrite.status, 403);
  const deptOther = await run(handleRecords, request("PUT", { email: "props@example.test", kind: "member", body: { module: "episodes", record: episode } }), db);
  assert.equal(deptOther.status, 403);
  const editorWrite = await run(handleRecords, request("PUT", { email: "editor@example.test", kind: "member", body: { module: "episodes", record: episode } }), db);
  assert.equal(editorWrite.status, 200);
  const editorDelete = await run(handleRecords, request("DELETE", { email: "editor@example.test", kind: "member", query: { module: "episodes", id: episode.id } }), db);
  assert.equal(editorDelete.status, 403);
  const outsider = await run(handleRecords, request("GET", { email: "viewer@example.test", kind: "member", project: "carthago-one" }), db);
  assert.equal(outsider.status, 403);
  assert.match(outsider.body.error, /pas accès/);
});

test("only owners and project admins invite; the invite stores a hash, never the token", async () => {
  assert.throws(() => cleanMember({ email: "pas-un-courriel", role: "editor" }), /courriel/);
  assert.throws(() => cleanMember({ email: "a@b.test", role: "owner" }), /Rôle/);
  assert.throws(() => cleanMember({ email: "a@b.test", role: "department" }), /département/);
  assert.throws(() => cleanMember({ email: "admin@example.test", role: "editor" }), /administrateur/);
  assert.deepEqual(cleanMember({ email: " Lea@Example.TEST ", role: "editor", departments: ["props"] }), { email: "lea@example.test", role: "editor", departments: [] });

  const db = fakeDb({ members: { "routes-atlas|editor@example.test": { role: "editor", departments: [] } } });
  const denied = await run(handleMembers, request("POST", { email: "editor@example.test", kind: "member", body: { email: "x@example.test", role: "viewer" } }), db);
  assert.equal(denied.status, 403);
  const created = await run(handleMembers, request("POST", { body: { email: "Lea@example.test", role: "department", departments: ["props", "costumes"] } }), db, { makeToken: () => "T".repeat(43), now: () => new Date("2026-12-25T00:00:00Z") });
  assert.equal(created.status, 201);
  assert.equal(created.body.invitePath, `/admin/production.html?invite=${"T".repeat(43)}`);
  assert.equal(created.body.expiresAt, "2027-01-01T00:00:00.000Z");
  const insert = db.calls.find((call) => call.text.includes("INSERT INTO carthago.member_invites"));
  assert.equal(insert.values[0], hashInviteToken("T".repeat(43)));
  assert.ok(!JSON.stringify(db.calls).includes("T".repeat(43)));
  const upsert = db.calls.find((call) => call.text.includes("INSERT INTO carthago.project_members"));
  assert.deepEqual(upsert.values, ["routes-atlas", "lea@example.test", "department", ["props", "costumes"]]);
});

test("an invitation sets the member password once and opens a member session", async () => {
  const token = "A".repeat(43);
  const invites = { [hashInviteToken(token)]: { email: "lea@example.test", project_id: "routes-atlas", project_name: "Les Routes de l’Atlas", has_password: false } };
  const db = fakeDb({ invites });
  const info = await run(handleInvite, request("GET", { signedIn: false, query: { token } }), db);
  assert.equal(info.status, 200);
  assert.equal(info.body.email, "lea@example.test");
  const short = await run(handleInvite, request("POST", { signedIn: false, body: { token, password: "court" } }), db);
  assert.equal(short.status, 400);
  const accepted = await run(handleInvite, request("POST", { signedIn: false, body: { token, password: "un mot de passe solide" } }), db);
  assert.equal(accepted.status, 200);
  assert.equal(accepted.body.kind, "member");
  assert.match(accepted.headers["Set-Cookie"], /carthago_admin_session=/);
  const saved = db.calls.find((call) => call.text.includes("INSERT INTO carthago.member_credentials"));
  assert.equal(saved.values[0], "lea@example.test");
  assert.ok(!saved.values.includes("un mot de passe solide"));
  const unknown = await run(handleInvite, request("GET", { signedIn: false, query: { token: "B".repeat(43) } }), db);
  assert.equal(unknown.status, 404);
  const malformed = await run(handleInvite, request("GET", { signedIn: false, query: { token: "x" } }), db);
  assert.equal(malformed.status, 404);
});

test("members sign in with their own password; the admin keeps the environment password", async () => {
  const { salt, hash } = hashMemberPassword("un mot de passe solide");
  const db = fakeDb({ credentials: { "lea@example.test": { password_salt: salt, password_hash: hash } } });
  const ok = await run(handleSession, request("POST", { signedIn: false, body: { email: "Lea@example.test", password: "un mot de passe solide" } }), db);
  assert.equal(ok.status, 200);
  assert.equal(ok.body.kind, "member");
  const wrong = await run(handleSession, request("POST", { signedIn: false, body: { email: "lea@example.test", password: "mauvais mot de passe" } }), db);
  assert.equal(wrong.status, 401);
  const nobody = await run(handleSession, request("POST", { signedIn: false, body: { email: "nobody@example.test", password: "un mot de passe solide" } }), db);
  assert.equal(nobody.status, 401);
  const adminWrong = await run(handleSession, request("POST", { signedIn: false, body: { email: "admin@example.test", password: "un mot de passe solide" } }), db);
  assert.equal(adminWrong.status, 401);
  assert.ok(!db.calls.some((call) => call.values.includes("admin@example.test")), "the admin is never looked up among members");
  const status = await run(handleSession, request("GET", { email: "lea@example.test", kind: "member" }), db);
  assert.equal(status.body.kind, "member");
});

test("media entries keep their provenance and AI media must name the model", async () => {
  assert.throws(() => cleanMedia({ kind: "image", origin: "ai-generated", url: "https://cdn.test/a.png" }), /modèle/);
  assert.throws(() => cleanMedia({ kind: "image", origin: "upload", url: "http://cdn.test/a.png" }), /https/);
  assert.throws(() => cleanMedia({ kind: "image", origin: "upload", url: "javascript:alert(1)" }), /adresse/);
  assert.throws(() => cleanMedia({ kind: "image", origin: "upload", url: "https://cdn.test/a.png", recordId: "x" }), /rubrique/);
  const ai = cleanMedia({ kind: "image", origin: "flow-handoff", url: "https://cdn.test/a.png", model: "Imagen" });
  assert.equal(ai.aiPrevisualization, true);
  assert.equal(ai.license, "à vérifier");

  const members = { "routes-atlas|viewer@example.test": { role: "viewer", departments: [] } };
  const db = fakeDb({ members, records: [{ module_id: "episodes", payload: episode }], media: [{ id: "media-00000000-0000-4000-8000-000000000001" }] });
  const viewerAdd = await run(handleMedia, request("POST", { email: "viewer@example.test", kind: "member", body: { kind: "image", origin: "upload", url: "https://cdn.test/a.png" } }), db);
  assert.equal(viewerAdd.status, 403);
  const viewerList = await run(handleMedia, request("GET", { email: "viewer@example.test", kind: "member" }), db);
  assert.equal(viewerList.status, 200);
  const badRecord = await run(handleMedia, request("POST", { body: { kind: "image", origin: "upload", url: "https://cdn.test/a.png", moduleId: "episodes", recordId: "elsewhere" } }), db);
  assert.equal(badRecord.status, 400);
  const added = await run(handleMedia, request("POST", { body: { kind: "image", origin: "ai-generated", url: "https://cdn.test/a.png", moduleId: "episodes", recordId: episode.id, model: "Imagen", prompt: "port de Carthage la nuit", title: "Repérage" } }), db, { makeId: () => "media-00000000-0000-4000-8000-000000000002" });
  assert.equal(added.status, 201);
  const insert = db.calls.find((call) => call.text.includes("INSERT INTO carthago.media_assets"));
  assert.equal(insert.values[1], "routes-atlas");
  assert.equal(insert.values[12], true);
  assert.match(insert.values[13], /Repérage/);
  const badId = await run(handleMedia, request("DELETE", { query: { id: "x" } }), db);
  assert.equal(badId.status, 400);
  const removed = await run(handleMedia, request("DELETE", { query: { id: "media-00000000-0000-4000-8000-000000000001" } }), db);
  assert.equal(removed.status, 200);
});

test("the media page and members panel render what each role may do", () => {
  const media = [
    { id: "media-1", kind: "image", origin: "ai-generated", url: "https://cdn.test/a.png", model: "Imagen", prompt: "<script>x</script>", license: "à vérifier", created_by: "admin@example.test", provenance: { title: "Repérage" }, ai_previsualization: true },
    { id: "media-2", kind: "video", origin: "upload", url: "javascript:alert(1)", license: "CC BY", created_by: "lea@example.test", provenance: {} },
  ];
  assert.equal(filterMedia(media, { origin: "ai-generated" }).length, 1);
  assert.equal(filterMedia(media, { query: "repérage" }).length, 1);
  const page = renderMediaPage({ media, lang: "fr", filters: { origin: "all", kind: "all", query: "" }, canWrite: false, canDelete: false });
  assert.match(page, /Prévisualisation IA/);
  assert.doesNotMatch(page, /<script>x/);
  assert.doesNotMatch(page, /javascript:/);
  assert.doesNotMatch(page, /data-media-form/);
  assert.doesNotMatch(page, /data-media-delete/);
  assert.match(renderMediaPage({ media, lang: "fr", filters: {}, canWrite: true, canDelete: true }), /data-media-form[\s\S]*Ajouter à la médiathèque/);

  const projects = [{ id: "routes-atlas", name: "Les Routes", settings: {} }];
  const memberView = renderProjectsPage({ projects, activeProjectId: "routes-atlas", projectsSupported: true, lang: "fr", canCreate: false, canManageMembers: false, roleLabel: "Lecture seule" });
  assert.doesNotMatch(memberView, /data-new-project-form/);
  assert.doesNotMatch(memberView, /data-member-form/);
  assert.match(memberView, /Ton rôle sur le projet actif : Lecture seule/);
  const ownerView = renderProjectsPage({ projects, activeProjectId: "routes-atlas", projectsSupported: true, lang: "fr", canManageMembers: true, membersSupported: true, members: [], invite: { email: "lea@example.test", url: "https://studio.test/admin/production.html?invite=abc" } });
  assert.match(ownerView, /data-member-form/);
  assert.match(ownerView, /Lien d’invitation pour lea@example\.test/);
  assert.match(renderProjectsPage({ projects, activeProjectId: "routes-atlas", projectsSupported: true, lang: "fr", canManageMembers: true, membersSupported: false }), /migration 004/);
});
