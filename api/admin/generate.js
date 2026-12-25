import { neon } from "@neondatabase/serverless";
import { put } from "@vercel/blob";
import { randomUUID } from "node:crypto";
import { json, originAllowed, readJson, requireSession } from "../_lib/security.js";
import { resolveProject } from "../_lib/projects.js";
import { assertCan, resolveAccess } from "../_lib/access.js";
import { validateRecord } from "../_lib/validation.js";
import { buildStoryboardImagePrompt } from "../../src/script-studio.js";
import { applyImageStyle, normalizeImageStyle } from "../../src/image-styles.js";

export const GENERATION_MIGRATION = "005_generation_jobs";
export const INTERACTIONS_URL = "https://generativelanguage.googleapis.com/v1beta/interactions";
const FILES_URL = "https://generativelanguage.googleapis.com/v1beta/files";
const API_REVISION = "2026-05-20";
const MODEL_PATTERN = /^[a-z0-9][a-z0-9.\-]{1,80}$/;
const MAX_PROMPT = 4000;
const MAX_MEDIA_BYTES = 60 * 1024 * 1024;
const POLL_PER_REQUEST = 3;
const BLOB_HOST = /\.public\.blob\.vercel-storage\.com$/;

export const GENERATORS = {
  image: { env: "GEMINI_IMAGE_MODEL", model: "gemini-nano-banana-2.1", cost: 0.0336, mediaKind: "image", label: "image" },
  video: { env: "GEMINI_VIDEO_MODEL", model: "gemini-omni-1.1-flash", cost: 0.56, mediaKind: "video", label: "vidéo" },
  music: { env: "GEMINI_MUSIC_MODEL", model: "lyria-3-clip-preview", cost: 0.04, mediaKind: "audio", label: "musique" },
};

let tableCache = false;
export function resetGenerationCache() { tableCache = false; }

async function generationSupported(db) {
  if (tableCache) return true;
  try {
    const rows = await db`SELECT 1 FROM carthago.schema_migrations WHERE version = ${GENERATION_MIGRATION} LIMIT 1`;
    if (rows.length) tableCache = true;
    return rows.length > 0;
  } catch { return false; }
}

function fail(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  return error;
}

export function generatorModel(kind, env = process.env) {
  const spec = GENERATORS[kind];
  const requested = String(env[spec.env] || "").trim();
  return MODEL_PATTERN.test(requested) ? requested : spec.model;
}

function googleHeaders(key) {
  return { "Content-Type": "application/json", "x-goog-api-key": key, "Api-Revision": API_REVISION };
}

function findErrorText(value, depth = 0) {
  if (!value || typeof value !== "object" || depth > 6) return "";
  if (Array.isArray(value)) {
    for (const item of value) { const text = findErrorText(item, depth + 1); if (text) return text; }
    return "";
  }
  if (typeof value.error === "string" && value.error.trim()) return value.error;
  if (value.error && typeof value.error === "object") {
    const text = value.error.message || value.error.details?.[0]?.reason || value.error.status || value.error.code;
    if (text) return String(text);
  }
  for (const key of ["status_details", "statusDetails", "failure_reason", "finish_reason", "finishReason", "block_reason", "blockReason"]) {
    const item = value[key];
    if (typeof item === "string" && item.trim() && !/^(stop|completed|success)$/i.test(item)) return item;
    if (item && typeof item === "object") { const text = item.message || item.reason; if (text) return String(text); }
  }
  for (const key of ["steps", "outputs", "content", "output"]) {
    if (value[key]) { const text = findErrorText(value[key], depth + 1); if (text) return text; }
  }
  return "";
}

const SAFETY_HINT = /safety|policy|blocked|prohibited|responsible|sensitive|violen|harm/i;

export function googleError(payload, key) {
  let message = findErrorText(payload).replace(/\s+/g, " ").trim().slice(0, 300);
  if (message && SAFETY_HINT.test(message)) message = `refus de sécurité de Google (${message}). Adoucis la description du plan (sang, violence) puis relance.`;
  return key ? message.split(key).join("[clé]") : message;
}

// Finds the first generated media block (image, video or audio) anywhere in an interaction.
const MEDIA_TYPE_FOR_KIND = { image: "image", video: "video", music: "audio" };

function collectMediaBlocks(value, depth, found) {
  if (!value || typeof value !== "object" || depth > 8) return found;
  if (Array.isArray(value)) {
    for (const item of value) collectMediaBlocks(item, depth + 1, found);
    return found;
  }
  if (["image", "video", "audio"].includes(value.type) && (typeof value.data === "string" || typeof value.uri === "string")) {
    found.push({ type: value.type, data: value.data || null, uri: value.uri || null, mimeType: value.mime_type || value.mimeType || null });
    return found;
  }
  for (const key of ["steps", "outputs", "content", "output_image", "output_video", "output_audio", "output"]) {
    if (value[key]) collectMediaBlocks(value[key], depth + 1, found);
  }
  return found;
}

// Google can echo the input (for example the starting image of a video) before the
// model's output, so only a block of the type the job asked for counts, and the last
// one wins because outputs come after inputs.
export function findMediaBlock(value, kind) {
  const blocks = collectMediaBlocks(value, 0, []);
  const wanted = MEDIA_TYPE_FOR_KIND[kind];
  const matching = wanted ? blocks.filter((block) => block.type === wanted || (block.mimeType || "").startsWith(`${wanted}/`)) : blocks;
  return matching.length ? matching[matching.length - 1] : null;
}

function extensionFor(mimeType, kind) {
  const map = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "video/mp4": "mp4", "video/webm": "webm", "audio/mpeg": "mp3", "audio/mp3": "mp3", "audio/wav": "wav", "audio/x-wav": "wav" };
  return map[mimeType] || { image: "png", video: "mp4", music: "mp3" }[kind];
}

function defaultMime(kind) {
  return { image: "image/png", video: "video/mp4", music: "audio/mpeg" }[kind];
}

function clean(value, max) {
  return String(value ?? "").replace(/\u0000/g, "").trim().slice(0, max);
}

async function loadStudio(db, projectId, episodeId) {
  const rows = await db`SELECT id, payload FROM carthago.production_records WHERE project_id = ${projectId} AND module_id = 'script_studio' AND payload->>'episodeId' = ${episodeId} LIMIT 1`;
  const row = rows[0];
  if (!row) return null;
  let shots = [];
  try {
    const parsed = JSON.parse(row.payload?.storyboardJson || "[]");
    if (Array.isArray(parsed)) shots = parsed;
  } catch { shots = []; }
  return { id: row.id, payload: row.payload, shots };
}

export function buildPrompt(kind, { shot = null, sceneShots = [], episodeLabel = "", scriptTitle = "" } = {}) {
  if (kind === "image") return clean(shot.imagePrompt || buildStoryboardImagePrompt(shot, { episodeLabel, scriptTitle }), MAX_PROMPT);
  if (kind === "video") {
    return clean([
      "Plan de prévisualisation cinéma pour une fiction historique (pas une preuve historique). Un seul plan continu, sans texte à l’écran.",
      `Scène ${shot.sceneNumber} · plan ${shot.shotNumber}${scriptTitle ? ` · ${scriptTitle}` : ""}`,
      shot.visualDescription ? `Action : ${shot.visualDescription}` : "",
      shot.cameraDirection ? `Cadrage : ${shot.cameraDirection}` : "",
      shot.cameraMovement ? `Mouvement caméra : ${shot.cameraMovement}` : "",
      shot.lighting ? `Lumière : ${shot.lighting}` : "",
      shot.mood ? `Ambiance : ${shot.mood}` : "",
      shot.sound ? `Son : ${shot.sound}` : "",
    ].filter(Boolean).join("\n"), MAX_PROMPT);
  }
  const moods = [...new Set(sceneShots.map((item) => item.mood).filter(Boolean))].slice(0, 6).join(", ");
  const sounds = [...new Set(sceneShots.map((item) => item.sound).filter(Boolean))].slice(0, 6).join(", ");
  const actions = sceneShots.map((item) => item.visualDescription).filter(Boolean).slice(0, 4).join(" / ");
  return clean([
    "Musique instrumentale de film, sans paroles, pour une fiction historique sur Carthage et les guerres puniques.",
    `Scène ${sceneShots[0]?.sceneNumber || ""}${scriptTitle ? ` · ${scriptTitle}` : ""}${episodeLabel ? ` · ${episodeLabel}` : ""}`,
    moods ? `Ambiance : ${moods}` : "",
    sounds ? `Indications sonores : ${sounds}` : "",
    actions ? `Ce qui se passe à l’écran : ${actions}` : "",
  ].filter(Boolean).join("\n"), MAX_PROMPT);
}

async function imageAsPart(url, fetchImpl) {
  let parsed;
  try { parsed = new URL(url); } catch { return null; }
  if (parsed.protocol !== "https:" || !BLOB_HOST.test(parsed.hostname)) return null;
  const response = await fetchImpl(parsed.toString());
  if (!response.ok) return null;
  const type = String(response.headers?.get?.("content-type") || "").split(";")[0];
  if (!/^image\/(png|jpeg|webp)$/.test(type)) return null;
  const buffer = Buffer.from(await response.arrayBuffer());
  if (buffer.length > 15 * 1024 * 1024) return null;
  return { type: "image", mime_type: type, data: buffer.toString("base64") };
}

export function interactionBody(kind, model, prompt, imagePart = null, referenceParts = []) {
  if (kind === "image") return { model, input: referenceParts.length ? [...referenceParts, { type: "text", text: prompt }] : prompt, background: true, response_format: { type: "image", mime_type: "image/png", aspect_ratio: "16:9", image_size: "1K" } };
  if (kind === "video") return { model, input: imagePart ? [imagePart, { type: "text", text: prompt }] : prompt, background: true, response_format: { type: "video", aspect_ratio: "16:9", resolution: "720p" } };
  return { model, input: prompt, background: true };
}

const foldWords = (value = "") => ` ${String(value).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim()} `;

// Character consistency: a character named in the shot whose record has an image in the
// Médiathèque sends that image along, so the same face and costume come back each time.
export async function characterReferences(db, projectId, shot, fetchImpl, limit = 3) {
  const haystack = foldWords([shot?.visibleCharacters, shot?.visualDescription, shot?.sourceExcerpt].filter(Boolean).join(" "));
  if (!haystack.trim()) return { parts: [], names: [] };
  const rows = await db`SELECT r.id, r.payload->>'name' AS name, m.url FROM carthago.production_records r JOIN carthago.media_assets m ON m.record_id = r.id AND m.project_id = r.project_id
    WHERE r.project_id = ${projectId} AND r.module_id = 'characters' AND m.kind = 'image' ORDER BY m.created_at DESC LIMIT 200`;
  const seen = new Set();
  const parts = [];
  const names = [];
  for (const row of rows) {
    const name = foldWords(row.name);
    if (name.trim().length < 3 || seen.has(row.id) || !haystack.includes(name)) continue;
    seen.add(row.id);
    const part = await imageAsPart(row.url, fetchImpl).catch(() => null);
    if (!part) continue;
    parts.push(part);
    names.push(row.name);
    if (parts.length >= limit) break;
  }
  return { parts, names };
}

async function startJob(db, { session, projectId, body, env, fetchImpl, makeId }) {
  const kind = String(body.kind || "");
  if (!GENERATORS[kind]) throw fail("Type de génération inconnu.");
  const key = String(env.GEMINI_API_KEY || "").trim();
  if (!key) throw fail("Gemini n’est pas configuré : la variable GEMINI_API_KEY manque dans Vercel.", 503);
  const episodeId = clean(body.episodeId, 200);
  if (!episodeId) throw fail("Épisode manquant.");
  const studio = await loadStudio(db, projectId, episodeId);
  if (!studio) throw fail("Enregistre d’abord le storyboard de cet épisode.");
  const scriptTitle = clean(studio.payload?.scriptTitle, 300);
  let shot = null;
  let sceneShots = [];
  let sceneNumber = null;
  if (kind === "music") {
    sceneNumber = Number(body.sceneNumber);
    sceneShots = studio.shots.filter((item) => Number(item.sceneNumber) === sceneNumber);
    if (!Number.isInteger(sceneNumber) || !sceneShots.length) throw fail("Scène introuvable dans le storyboard enregistré.");
  } else {
    shot = studio.shots.find((item) => item.id === body.shotId);
    if (!shot) throw fail("Plan introuvable dans le storyboard enregistré. Enregistre le storyboard puis réessaie.");
    sceneNumber = Number(shot.sceneNumber) || null;
  }
  const style = normalizeImageStyle(body.style || shot?.imageStyle);
  const references = kind === "image" ? await characterReferences(db, projectId, shot, fetchImpl).catch(() => ({ parts: [], names: [] })) : { parts: [], names: [] };
  const basePrompt = clean(body.prompt, MAX_PROMPT) || buildPrompt(kind, { shot, sceneShots, scriptTitle });
  const prompt = kind === "music" ? basePrompt : clean(applyImageStyle(basePrompt, style, { characterRefs: references.parts.length }), MAX_PROMPT);
  if (!prompt) throw fail("Prompt vide.");
  const model = generatorModel(kind, env);
  const imagePart = kind === "video" && shot?.imageReference ? await imageAsPart(shot.imageReference, fetchImpl).catch(() => null) : null;
  const id = makeId();
  const options = { usedShotImage: Boolean(imagePart), aspectRatio: "16:9", ...(kind === "video" ? { resolution: "720p" } : {}), ...(kind === "image" ? { imageSize: "1K", characterRefs: references.names } : {}), ...(kind !== "music" ? { style } : {}) };
  await db`INSERT INTO carthago.generation_jobs (id,project_id,kind,episode_id,shot_id,scene_number,model,prompt,options,status,cost_estimate_usd,created_by)
    VALUES (${id},${projectId},${kind},${episodeId},${shot?.id || null},${sceneNumber},${model},${prompt},${JSON.stringify(options)}::jsonb,'queued',${GENERATORS[kind].cost},${session.email})`;
  let response;
  let payload;
  try {
    response = await fetchImpl(INTERACTIONS_URL, { method: "POST", headers: googleHeaders(key), body: JSON.stringify(interactionBody(kind, model, prompt, imagePart, references.parts)) });
    payload = await response.json().catch(() => ({}));
  } catch {
    await db`UPDATE carthago.generation_jobs SET status = 'failed', error = 'Impossible de joindre Gemini.', updated_at = now(), completed_at = now() WHERE id = ${id}`;
    return { id, status: "failed", error: "Impossible de joindre Gemini." };
  }
  if (!response.ok || !payload?.id) {
    const message = `Google a refusé la demande (${response.status})${googleError(payload, key) ? ` : ${googleError(payload, key)}` : "."}`;
    await db`UPDATE carthago.generation_jobs SET status = 'failed', error = ${message}, updated_at = now(), completed_at = now() WHERE id = ${id}`;
    return { id, status: "failed", error: message };
  }
  await db`UPDATE carthago.generation_jobs SET status = 'running', interaction_id = ${String(payload.id).slice(0, 300)}, updated_at = now() WHERE id = ${id}`;
  return { id, status: "running" };
}

async function downloadMedia(block, key, fetchImpl) {
  if (block.data) return Buffer.from(block.data, "base64");
  const match = String(block.uri || "").match(/files\/([A-Za-z0-9_-]{1,200})/);
  if (!match) throw fail("Résultat Gemini sans fichier exploitable.", 502);
  const response = await fetchImpl(`${FILES_URL}/${match[1]}:download?alt=media`, { headers: { "x-goog-api-key": key } });
  if (!response.ok) throw fail(`Téléchargement du résultat refusé (${response.status}).`, 502);
  return Buffer.from(await response.arrayBuffer());
}

async function applyImageToShot(db, job, url, projectId) {
  const studio = await loadStudio(db, projectId, job.episode_id);
  if (!studio) return false;
  const index = studio.shots.findIndex((item) => item.id === job.shot_id);
  if (index < 0) return false;
  const shot = studio.shots[index];
  // A generation is an explicit click on this shot, so its image always replaces the current one;
  // the previous image stays reachable in the job list and the Médiathèque.
  studio.shots[index] = { ...shot, imageReference: url, imageKind: "ai_previsualization", imageModel: job.model, imageGeneratedAt: new Date().toISOString(), imageSource: "Gemini API · Carthago storyboard", imageLicense: shot.imageLicense || "à vérifier" };
  const record = validateRecord("script_studio", { ...studio.payload, storyboardJson: JSON.stringify(studio.shots), updatedAt: new Date().toISOString() });
  await db`UPDATE carthago.production_records SET payload = ${JSON.stringify(record)}::jsonb, updated_at = now(), updated_by = 'gemini-generation' WHERE id = ${studio.id} AND project_id = ${projectId} AND module_id = 'script_studio'`;
  return true;
}

async function finishJob(db, job, interaction, { key, fetchImpl, putImpl, makeMediaId, projectId }) {
  const claimed = await db`UPDATE carthago.generation_jobs SET status = 'saving', updated_at = now() WHERE id = ${job.id} AND status = 'running' RETURNING id`;
  if (!claimed.length) return;
  try {
    const block = findMediaBlock(interaction, job.kind);
    if (!block) throw fail("Gemini a terminé sans renvoyer de média.", 502);
    const buffer = await downloadMedia(block, key, fetchImpl);
    if (!buffer.length || buffer.length > MAX_MEDIA_BYTES) throw fail("Média généré vide ou trop volumineux.", 502);
    const mimeType = block.mimeType || defaultMime(job.kind);
    const pathname = `generated/${job.project_id}/${job.episode_id}/${job.kind}-${job.id}.${extensionFor(mimeType, job.kind)}`.replace(/[^A-Za-z0-9/._-]/g, "-");
    const blob = await putImpl(pathname, buffer, { access: "public", contentType: mimeType, addRandomSuffix: true });
    const mediaId = makeMediaId();
    const provenance = { title: `${GENERATORS[job.kind].label} · scène ${job.scene_number || "?"}${job.shot_id ? " · plan" : ""}`, generatedAt: new Date().toISOString(), jobId: job.id, interactionId: job.interaction_id, episodeId: job.episode_id, shotId: job.shot_id, sceneNumber: job.scene_number, options: job.options, via: "storyboard-generation" };
    const studio = await loadStudio(db, projectId, job.episode_id);
    await db`INSERT INTO carthago.media_assets (id,project_id,record_id,module_id,kind,url,origin,model,prompt,license,ai_previsualization,provenance,created_by)
      VALUES (${mediaId},${projectId},${studio?.id || null},${studio ? "script_studio" : null},${GENERATORS[job.kind].mediaKind},${blob.url},'ai-generated',${job.model},${job.prompt},'à vérifier',true,${JSON.stringify(provenance)}::jsonb,${job.created_by})`;
    await db`UPDATE carthago.generation_jobs SET status = 'ready', media_id = ${mediaId}, result_url = ${blob.url}, error = NULL, updated_at = now(), completed_at = now() WHERE id = ${job.id}`;
    if (job.kind === "image" && job.shot_id) await applyImageToShot(db, job, blob.url, projectId);
  } catch (error) {
    const message = error.status ? error.message : "Enregistrement du résultat impossible.";
    if (!error.status) console.error("generation save failure", job.id);
    await db`UPDATE carthago.generation_jobs SET status = 'failed', error = ${message}, updated_at = now(), completed_at = now() WHERE id = ${job.id}`;
  }
}

async function pollJobs(db, jobs, options) {
  const open = jobs.filter((job) => job.status === "running" && job.interaction_id).slice(0, POLL_PER_REQUEST);
  for (const job of open) {
    let response;
    let payload;
    try {
      response = await options.fetchImpl(`${INTERACTIONS_URL}/${encodeURIComponent(job.interaction_id)}`, { headers: googleHeaders(options.key) });
      payload = await response.json().catch(() => ({}));
    } catch { continue; }
    if (!response.ok) {
      if (response.status === 404) await db`UPDATE carthago.generation_jobs SET status = 'failed', error = 'Gemini ne retrouve plus cette génération.', updated_at = now(), completed_at = now() WHERE id = ${job.id} AND status = 'running'`;
      continue;
    }
    const status = String(payload.status || "");
    if (status === "completed" || (!status && findMediaBlock(payload, job.kind))) await finishJob(db, job, payload, options);
    else if (["failed", "cancelled", "requires_action"].includes(status)) {
      const message = `Génération ${status === "cancelled" ? "annulée" : "échouée"} chez Google${googleError(payload, options.key) ? ` : ${googleError(payload, options.key)}` : "."}`;
      await db`UPDATE carthago.generation_jobs SET status = 'failed', error = ${message}, updated_at = now(), completed_at = now() WHERE id = ${job.id} AND status = 'running'`;
    }
  }
}

async function listJobs(db, projectId, episodeId) {
  return db`SELECT id, kind, episode_id, shot_id, scene_number, model, prompt, options, status, error, media_id, result_url, cost_estimate_usd, created_by, created_at, completed_at, interaction_id, project_id
    FROM carthago.generation_jobs WHERE project_id = ${projectId} AND episode_id = ${episodeId} ORDER BY created_at DESC LIMIT 300`;
}

const publicJob = ({ interaction_id, project_id, ...job }) => job;

export default function handler(req, res) {
  return handleGenerate(req, res, () => neon(process.env.DATABASE_URL));
}

export async function handleGenerate(req, res, makeDb, { env = process.env, fetchImpl = globalThis.fetch, putImpl = put, makeId = () => `gen-${randomUUID()}`, makeMediaId = () => `media-${randomUUID()}` } = {}) {
  const session = requireSession(req, res, { allowMembers: true });
  if (!session) return;
  if (!originAllowed(req)) return json(res, 403, { error: "Origine non autorisée." });
  if (!process.env.DATABASE_URL) return json(res, 503, { error: "DATABASE_URL n’est pas configurée." });
  try {
    const db = makeDb();
    const { projectId, supported } = await resolveProject(db, req);
    if (!supported || !(await generationSupported(db))) return json(res, 409, { error: "La génération demande la migration 005, qui n’est pas encore appliquée à la base." });
    const access = await resolveAccess(db, session, projectId, supported);
    const key = String(env.GEMINI_API_KEY || "").trim();
    const blobReady = Boolean(env.BLOB_READ_WRITE_TOKEN);

    if (req.method === "GET") {
      assertCan(access, "records.read");
      const episodeId = clean(req.query?.episodeId, 200);
      if (!episodeId) return json(res, 400, { error: "Épisode manquant." });
      let jobs = await listJobs(db, projectId, episodeId);
      if (key && blobReady && jobs.some((job) => job.status === "running")) {
        await pollJobs(db, jobs, { key, fetchImpl, putImpl, makeMediaId, projectId });
        jobs = await listJobs(db, projectId, episodeId);
      }
      return json(res, 200, { configured: Boolean(key), storageReady: blobReady, models: Object.fromEntries(Object.keys(GENERATORS).map((kind) => [kind, generatorModel(kind, env)])), costs: Object.fromEntries(Object.entries(GENERATORS).map(([kind, spec]) => [kind, spec.cost])), jobs: jobs.map(publicJob) });
    }

    if (req.method === "POST") {
      assertCan(access, "records.write", "script_studio");
      if (!blobReady) return json(res, 503, { error: "Le stockage des médias (Vercel Blob) n’est pas prêt sur ce déploiement." });
      const body = await readJson(req, 64 * 1024);
      if (body?.action === "apply") {
        const jobId = clean(body.jobId, 200);
        const rows = await db`SELECT id, kind, episode_id, shot_id, model, status, result_url FROM carthago.generation_jobs WHERE id = ${jobId} AND project_id = ${projectId} LIMIT 1`;
        const found = rows[0];
        if (!found || found.kind !== "image" || found.status !== "ready" || !found.shot_id || !found.result_url) return json(res, 404, { error: "Image générée introuvable pour ce plan." });
        const applied = await applyImageToShot(db, found, found.result_url, projectId);
        if (!applied) return json(res, 404, { error: "Le plan de cette image n’existe plus dans le storyboard." });
        return json(res, 200, { applied: true, jobId: found.id, shotId: found.shot_id, resultUrl: found.result_url });
      }
      const job = await startJob(db, { session, projectId, body, env, fetchImpl, makeId });
      return json(res, job.status === "failed" ? 502 : 202, job);
    }

    res.setHeader("Allow", "GET, POST");
    return json(res, 405, { error: "Méthode non autorisée." });
  } catch (error) {
    if (!error.status) console.error("admin-generate failure");
    return json(res, error.status || 500, { error: error.status ? error.message : "Échec de la génération." });
  }
}
