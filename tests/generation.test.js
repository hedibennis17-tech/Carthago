import test from "node:test";
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { setSession } from "../api/_lib/security.js";
import { resetMembersSupportCache } from "../api/_lib/access.js";
import { resetProjectSupportCache } from "../api/_lib/projects.js";
import { buildPrompt, findMediaBlock, handleGenerate, interactionBody, resetGenerationCache } from "../api/admin/generate.js";
import { latestJobs, renderProgress, renderSceneMusic, renderShotGeneration, summarizeProgress } from "../src/generation-view.js";

process.env.SESSION_SECRET = "generation-test-secret-with-at-least-32-characters";
process.env.ADMIN_EMAIL = "admin@example.test";
process.env.DATABASE_URL = "postgres://fake";

const ENV = { GEMINI_API_KEY: "secret-key-value", BLOB_READ_WRITE_TOKEN: "blob" };

function mockResponse() {
  return { headers: {}, statusCode: 200, body: "", setHeader(name, value) { this.headers[name] = value; }, end(body = "") { this.body = body; } };
}

function request(method, { query = {}, body = null, email = "admin@example.test", kind = "admin" } = {}) {
  const res = mockResponse();
  setSession(res, email, kind);
  const req = Object.assign(new EventEmitter(), { method, query, headers: { host: "studio.test", cookie: res.headers["Set-Cookie"].split(";")[0], "x-studio-project": "carthago-one" } });
  if (body !== null) setImmediate(() => { req.emit("data", Buffer.from(JSON.stringify(body))); req.emit("end"); });
  return req;
}

const shots = [
  { id: "shot-a", sceneNumber: 1, shotNumber: 1, visualDescription: "Hamilcar regarde la flotte", mood: "tendu", sound: "vagues", imageReference: "" },
  { id: "shot-b", sceneNumber: 1, shotNumber: 2, visualDescription: "Les rames frappent l’eau", mood: "épique", imageReference: "https://abc.public.blob.vercel-storage.com/shot-b.png" },
  { id: "shot-c", sceneNumber: 2, shotNumber: 1, visualDescription: "Le port la nuit" },
];

function fakeDb({ jobs = [], members = {} } = {}) {
  const state = { jobs: [...jobs], media: [], studio: { id: "studio-1", payload: { id: "studio-1", series: "1", episodeId: "ep-1", scriptTitle: "La porte du détroit", scriptText: "x", status: "draft", storyboardJson: JSON.stringify(shots) } } };
  const calls = [];
  const db = (strings, ...values) => {
    const text = strings.join("?");
    calls.push({ text, values });
    let rows = [];
    if (text.includes("schema_migrations")) rows = [{ ok: 1 }];
    else if (text.includes("FROM carthago.projects WHERE id =")) rows = [{ id: values[0] }];
    else if (text.includes("SELECT role, departments")) rows = members[values[1]] ? [members[values[1]]] : [];
    else if (text.includes("SELECT id, payload FROM carthago.production_records")) rows = values[1] === "ep-1" ? [state.studio] : [];
    else if (text.includes("INSERT INTO carthago.generation_jobs")) {
      state.jobs.unshift({ id: values[0], project_id: values[1], kind: values[2], episode_id: values[3], shot_id: values[4], scene_number: values[5], model: values[6], prompt: values[7], options: JSON.parse(values[8]), status: "queued", cost_estimate_usd: values[9], created_by: values[10], created_at: new Date().toISOString() });
    } else if (text.includes("SET status = 'running', interaction_id")) {
      Object.assign(state.jobs.find((job) => job.id === values[1]), { status: "running", interaction_id: values[0] });
    } else if (text.includes("SET status = 'saving'")) {
      const job = state.jobs.find((item) => item.id === values[0] && item.status === "running");
      if (job) { job.status = "saving"; rows = [{ id: job.id }]; }
    } else if (text.includes("SET status = 'ready'")) {
      Object.assign(state.jobs.find((job) => job.id === values[2]), { status: "ready", media_id: values[0], result_url: values[1], completed_at: new Date().toISOString() });
    } else if (text.includes("SET status = 'failed'")) {
      const id = values[values.length - 1];
      const job = state.jobs.find((item) => item.id === id);
      if (job) Object.assign(job, { status: "failed", error: values.length > 1 ? values[0] : "fail" });
    } else if (text.includes("INSERT INTO carthago.media_assets")) {
      state.media.push({ id: values[0], url: values[5], model: values[6], prompt: values[7], provenance: JSON.parse(values[8]) });
    } else if (text.includes("UPDATE carthago.production_records SET payload")) {
      state.studio = { ...state.studio, payload: JSON.parse(values[0]) };
    } else if (text.includes("FROM carthago.generation_jobs WHERE project_id")) rows = state.jobs.map((job) => ({ ...job }));
    return Promise.resolve(rows);
  };
  db.calls = calls;
  db.state = state;
  return db;
}

async function run(req, db, options) {
  resetMembersSupportCache();
  resetProjectSupportCache();
  resetGenerationCache();
  const res = mockResponse();
  await handleGenerate(req, res, () => db, options);
  return { status: res.statusCode, body: JSON.parse(res.body || "{}") };
}

test("prompts and request bodies follow the current Gemini media APIs", () => {
  assert.match(buildPrompt("image", { shot: shots[0], scriptTitle: "La porte" }), /Hamilcar regarde la flotte/);
  assert.match(buildPrompt("video", { shot: shots[0] }), /Un seul plan continu/);
  const music = buildPrompt("music", { sceneShots: shots.slice(0, 2), scriptTitle: "La porte" });
  assert.match(music, /instrumentale/);
  assert.match(music, /tendu, épique/);
  const image = interactionBody("image", "gemini-nano-banana-2.1", "p");
  assert.equal(image.background, true);
  assert.deepEqual(image.response_format, { type: "image", mime_type: "image/png", aspect_ratio: "16:9", image_size: "1K" });
  const video = interactionBody("video", "gemini-omni-1.1-flash", "p", { type: "image", mime_type: "image/png", data: "AAA" });
  assert.equal(video.input[0].type, "image");
  assert.equal(video.input[1].text, "p");
  assert.equal(interactionBody("music", "lyria-3-clip-preview", "p").response_format, undefined);
  assert.deepEqual(findMediaBlock({ id: "x", status: "completed", steps: [{ type: "thought" }, { type: "model_output", content: [{ type: "text", text: "paroles" }, { type: "audio", data: "QUJD", mime_type: "audio/mpeg" }] }] }, "music"), { type: "audio", data: "QUJD", uri: null, mimeType: "audio/mpeg" });
  assert.equal(findMediaBlock({ steps: [{ content: [{ type: "text", text: "rien" }] }] }, "image"), null);
  const echoed = { steps: [{ type: "user_input", content: [{ type: "image", data: "UE5H", mime_type: "image/png" }, { type: "text", text: "prompt" }] }, { type: "model_output", content: [{ type: "video", uri: "https://example.test/files/v1", mime_type: "video/mp4" }] }] };
  assert.deepEqual(findMediaBlock(echoed, "video"), { type: "video", data: null, uri: "https://example.test/files/v1", mimeType: "video/mp4" });
  assert.equal(findMediaBlock({ steps: [{ content: [{ type: "image", data: "UE5H", mime_type: "image/png" }] }] }, "video"), null, "a video job never keeps the echoed starting image");
});

test("an image job runs in background at Google, then lands in the media library and on the shot", async () => {
  const db = fakeDb();
  const googleCalls = [];
  const fetchImpl = async (url, init = {}) => {
    googleCalls.push({ url, init });
    if (init.method === "POST") return { ok: true, status: 200, json: async () => ({ id: "interaction-1", status: "in_progress" }) };
    return { ok: true, status: 200, json: async () => ({ id: "interaction-1", status: "completed", steps: [{ type: "model_output", content: [{ type: "image", data: Buffer.from("PNGDATA").toString("base64") }] }] }) };
  };
  const puts = [];
  const putImpl = async (pathname, buffer, options) => { puts.push({ pathname, size: buffer.length, options }); return { url: `https://abc.public.blob.vercel-storage.com/${pathname}` }; };
  const ids = { makeId: () => "gen-00000000-0000-4000-8000-000000000001", makeMediaId: () => "media-00000000-0000-4000-8000-000000000009" };

  const started = await run(request("POST", { body: { kind: "image", episodeId: "ep-1", shotId: "shot-a" } }), db, { env: ENV, fetchImpl, putImpl, ...ids });
  assert.equal(started.status, 202);
  assert.equal(started.body.status, "running");
  const sent = JSON.parse(googleCalls[0].init.body);
  assert.equal(googleCalls[0].url, "https://generativelanguage.googleapis.com/v1beta/interactions");
  assert.equal(googleCalls[0].init.headers["x-goog-api-key"], "secret-key-value");
  assert.equal(sent.model, "gemini-nano-banana-2.1");
  assert.match(sent.input, /Hamilcar regarde la flotte/);
  assert.doesNotMatch(sent.input, /Style visuel/, "the plain image button sends the same prompt as before");

  const listed = await run(request("GET", { query: { episodeId: "ep-1" } }), db, { env: ENV, fetchImpl, putImpl, ...ids });
  assert.equal(listed.status, 200);
  assert.equal(listed.body.jobs[0].status, "ready");
  assert.equal(listed.body.jobs[0].interaction_id, undefined, "the Google interaction id stays on the server");
  assert.equal(puts[0].size, 7);
  assert.equal(puts[0].options.contentType, "image/png");
  assert.match(puts[0].pathname, /^generated\/carthago-one\/ep-1\/image-gen-/);
  assert.equal(db.state.media[0].model, "gemini-nano-banana-2.1");
  assert.equal(db.state.media[0].provenance.shotId, "shot-a");
  const shot = JSON.parse(db.state.studio.payload.storyboardJson).find((item) => item.id === "shot-a");
  assert.equal(shot.imageKind, "ai_previsualization");
  assert.match(shot.imageReference, /^https:\/\/abc\.public\.blob/);
  assert.ok(!JSON.stringify(listed.body).includes("secret-key-value"));
});

test("video uses the shot image from our storage only, music works per scene, failures show Google's reason", async () => {
  const db = fakeDb();
  const fetched = [];
  const fetchImpl = async (url, init = {}) => {
    fetched.push(url);
    if (url.startsWith("https://abc.public.blob")) return { ok: true, status: 200, headers: { get: () => "image/png" }, arrayBuffer: async () => Buffer.from("IMG") };
    if (init.method === "POST") {
      const body = JSON.parse(init.body);
      if (body.model.startsWith("lyria")) return { ok: false, status: 400, json: async () => ({ error: { message: "Model lyria not available for key secret-key-value" } }) };
      return { ok: true, status: 200, json: async () => ({ id: "interaction-v" }) };
    }
    return { ok: true, status: 200, json: async () => ({ status: "in_progress" }) };
  };
  let n = 0;
  const makeId = () => `gen-00000000-0000-4000-8000-00000000000${++n}`;
  const video = await run(request("POST", { body: { kind: "video", episodeId: "ep-1", shotId: "shot-b" } }), db, { env: ENV, fetchImpl, makeId });
  assert.equal(video.status, 202);
  assert.ok(fetched.includes("https://abc.public.blob.vercel-storage.com/shot-b.png"));
  assert.equal(db.state.jobs[0].options.usedShotImage, true);
  const music = await run(request("POST", { body: { kind: "music", episodeId: "ep-1", sceneNumber: 1 } }), db, { env: ENV, fetchImpl, makeId });
  assert.equal(music.status, 502);
  assert.match(music.body.error, /Google a refusé la demande \(400\)/);
  assert.doesNotMatch(music.body.error, /secret-key-value/);
  const missingShot = await run(request("POST", { body: { kind: "image", episodeId: "ep-1", shotId: "nope" } }), db, { env: ENV, fetchImpl, makeId });
  assert.equal(missingShot.status, 400);
  assert.match(missingShot.body.error, /Enregistre le storyboard/);
  const noKey = await run(request("POST", { body: { kind: "image", episodeId: "ep-1", shotId: "shot-a" } }), db, { env: { BLOB_READ_WRITE_TOKEN: "b" }, fetchImpl, makeId });
  assert.equal(noKey.status, 503);
  const viewer = await run(request("POST", { email: "v@example.test", kind: "member", body: { kind: "image", episodeId: "ep-1", shotId: "shot-a" } }), fakeDb({ members: { "v@example.test": { role: "viewer", departments: [] } } }), { env: ENV, fetchImpl, makeId });
  assert.equal(viewer.status, 403);
});

test("a failed run at Google is recorded with its message", async () => {
  const db = fakeDb({ jobs: [{ id: "gen-00000000-0000-4000-8000-00000000000a", project_id: "carthago-one", kind: "video", episode_id: "ep-1", shot_id: "shot-a", scene_number: 1, model: "m", prompt: "p", options: {}, status: "running", interaction_id: "i-1", cost_estimate_usd: 0.56, created_by: "admin@example.test", created_at: new Date().toISOString() }] });
  const fetchImpl = async () => ({ ok: true, status: 200, json: async () => ({ status: "failed", error: { message: "Safety filter blocked the output" } }) });
  const listed = await run(request("GET", { query: { episodeId: "ep-1" } }), db, { env: ENV, fetchImpl });
  assert.equal(listed.body.jobs[0].status, "failed");
  assert.match(listed.body.jobs[0].error, /Safety filter/);
});

test("the storyboard shows progress, per-shot buttons and scene music", () => {
  const jobs = [
    { id: "j3", kind: "music", scene_number: 1, status: "ready", result_url: "https://abc.public.blob.vercel-storage.com/m.mp3", cost_estimate_usd: 0.04 },
    { id: "j2", kind: "video", shot_id: "shot-b", status: "running", cost_estimate_usd: 0.56 },
    { id: "j1", kind: "image", shot_id: "shot-a", status: "failed", error: "Quota", cost_estimate_usd: 0.0336 },
  ];
  assert.equal(latestJobs(jobs).get("video:shot-b").id, "j2");
  const summary = summarizeProgress(shots, jobs);
  assert.deepEqual([summary.images, summary.videos, summary.music, summary.scenes, summary.open], [1, 0, 1, 2, 1]);
  assert.equal(summary.percent, 25);
  const state = { configured: true, storageReady: true, costs: { image: 0.0336, video: 0.56, music: 0.04 } };
  assert.match(renderProgress(summary, { lang: "fr", state }), /Progression du storyboard · 25 %[\s\S]*1 génération\(s\) en cours/);
  const card = renderShotGeneration(shots[1], jobs, { lang: "fr", state, saved: true });
  assert.match(card, /En cours chez Google/);
  assert.match(card, /data-generate="video"[^>]*disabled/);
  assert.match(renderShotGeneration(shots[0], jobs, { lang: "fr", state, saved: true }), /Erreur : Quota/);
  assert.match(renderShotGeneration(shots[0], jobs, { lang: "fr", state, saved: false }), /Enregistre le storyboard/);
  const music = renderSceneMusic(summary, jobs, { lang: "fr", state });
  assert.match(music, /<audio[^>]+m\.mp3/);
  assert.match(music, /Scène 2/);
  assert.match(renderProgress(summary, { lang: "fr", state: { configured: false } }), /pas configuré/);
});

test("Google failure reasons are found deep in the interaction and safety refusals are explained", async () => {
  const { googleError } = await import("../api/admin/generate.js");
  assert.equal(googleError({ status: "failed", steps: [{ type: "model_output", error: { message: "Quota exceeded" } }] }, "k"), "Quota exceeded");
  assert.match(googleError({ status: "failed", status_details: { reason: "SAFETY: violent content blocked" } }, "k"), /refus de sécurité de Google/);
  assert.equal(googleError({ error: { message: "bad key k123" } }, "k123"), "bad key [clé]");
  assert.equal(googleError({ status: "failed" }, "k"), "");
});

test("a ready image that is not on its shot offers Mettre sur le plan", async () => {
  const { renderShotGeneration } = await import("../src/generation-view.js");
  const job = { id: "gen-1", kind: "image", shot_id: "s1", status: "ready", result_url: "https://x.public.blob.vercel-storage.com/a.png", created_at: "2026-12-25T01:00:00Z" };
  const state = { configured: true, storageReady: true, costs: {} };
  assert.match(renderShotGeneration({ id: "s1", imageReference: "https://x.public.blob.vercel-storage.com/old.png" }, [job], { state }), /data-apply-generation="gen-1"/);
  assert.doesNotMatch(renderShotGeneration({ id: "s1", imageReference: job.result_url }, [job], { state }), /data-apply-generation/);
});

test("image styles go first in the prompt and replace any earlier style", async () => {
  const { applyImageStyle, normalizeImageStyle } = await import("../src/image-styles.js");
  const prompt = applyImageStyle("Style visuel : photographie réaliste.\nScène 2 · plan 1", "cartoon");
  assert.match(prompt.split("\n")[0], /cartoon/);
  assert.equal((prompt.match(/Style visuel/g) || []).length, 1);
  assert.match(applyImageStyle("Scène 1", "sketch", { characterRefs: 2 }), /les 2 image\(s\) jointe\(s\)/);
  assert.equal(normalizeImageStyle("inconnu"), "realistic");
});

test("the black-and-white button has its own job line and never replaces the colour image", async () => {
  const { renderShotGeneration, latestJobs, jobKind } = await import("../src/generation-view.js");
  const state = { configured: true, storageReady: true, costs: { image: 0.0336 } };
  const colour = { id: "g1", kind: "image", shot_id: "s1", status: "ready", result_url: "https://x.public.blob.vercel-storage.com/c.png", options: {} };
  const bw = { id: "g2", kind: "image", shot_id: "s1", status: "ready", result_url: "https://x.public.blob.vercel-storage.com/bw.png", options: { variant: "bw" } };
  assert.equal(jobKind(bw), "image-bw");
  const latest = latestJobs([bw, colour]);
  assert.equal(latest.get("image:s1").id, "g1");
  assert.equal(latest.get("image-bw:s1").id, "g2");
  const card = renderShotGeneration({ id: "s1", imageReference: colour.result_url, imageBwReference: bw.result_url }, [bw, colour], { state });
  assert.match(card, /data-variant="bw"/);
  assert.match(card, /Regénérer noir et blanc/);
  assert.doesNotMatch(card, /data-apply-generation/);
});

test("the black-and-white job goes to its own field and keeps the colour image", async () => {
  const db = fakeDb();
  const calls = [];
  const fetchImpl = async (url, init = {}) => {
    calls.push({ url, init });
    if (init.method === "POST") return { ok: true, status: 200, json: async () => ({ id: "interaction-bw", status: "in_progress" }) };
    return { ok: true, status: 200, json: async () => ({ id: "interaction-bw", status: "completed", steps: [{ type: "model_output", content: [{ type: "image", data: Buffer.from("BW").toString("base64") }] }] }) };
  };
  const putImpl = async (pathname) => ({ url: `https://abc.public.blob.vercel-storage.com/${pathname}` });
  const ids = { makeId: () => "gen-00000000-0000-4000-8000-0000000000b1", makeMediaId: () => "media-00000000-0000-4000-8000-0000000000b9" };
  const before = JSON.parse(db.state.studio.payload.storyboardJson).find((item) => item.id === "shot-a");
  const started = await run(request("POST", { body: { kind: "image", episodeId: "ep-1", shotId: "shot-a", variant: "bw" } }), db, { env: ENV, fetchImpl, putImpl, ...ids });
  assert.equal(started.status, 202);
  const sent = JSON.parse(calls[0].init.body);
  assert.match(sent.input.split("\n")[0], /noir et blanc/);
  await run(request("GET", { query: { episodeId: "ep-1" } }), db, { env: ENV, fetchImpl, putImpl, ...ids });
  const shot = JSON.parse(db.state.studio.payload.storyboardJson).find((item) => item.id === "shot-a");
  assert.match(shot.imageBwReference, /image-gen-00000000-0000-4000-8000-0000000000b1/);
  assert.equal(shot.imageReference || "", before.imageReference || "", "the colour image is untouched");
});
