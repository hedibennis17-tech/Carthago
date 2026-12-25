import { neon } from "@neondatabase/serverless";
import { json, originAllowed, readJson, requireSession } from "../_lib/security.js";
import { resolveProject } from "../_lib/projects.js";
import { assertCan, resolveAccess } from "../_lib/access.js";
import { MODULES } from "../../src/production-data.js";
import { createGeminiManualPrompt, parseGeminiManualResponse, GEMINI_MANUAL_MAX_SOURCE_CHARS } from "../../src/script-studio.js";
import { createSceneTagPrompt, parseSceneTags, TAG_SCENE_MAX_CHARS } from "../../src/celtx-editor.js";
import { createEpisodeExtractionPrompt, parseEpisodeExtractionDetailed, EPISODE_AI_MAX_SOURCE_CHARS } from "../../src/episode-story-import.js";

export const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash";
const MODEL_PATTERN = /^[a-z0-9][a-z0-9.\-]{1,80}$/;
const API_BASE = "https://generativelanguage.googleapis.com/v1beta/models";
const TIMEOUT_MS = 55_000;
export const GENERATION_CONFIGS = [
  { temperature: 0.2, responseMimeType: "application/json" },
  { temperature: 0.2, responseFormat: { text: { mimeType: "application/json" } } },
  { temperature: 0.2 },
];

export function geminiConfig(env = process.env) {
  const key = String(env.GEMINI_API_KEY || "").trim();
  const requested = String(env.GEMINI_MODEL || "").trim();
  const model = MODEL_PATTERN.test(requested) ? requested : DEFAULT_GEMINI_MODEL;
  return { configured: key.length > 0, key, model };
}

export function geminiStatus(env = process.env) {
  const { configured, model } = geminiConfig(env);
  return { configured, model, keyVariable: "GEMINI_API_KEY", modelVariable: "GEMINI_MODEL" };
}

function extractText(payload) {
  const parts = payload?.candidates?.[0]?.content?.parts;
  if (!Array.isArray(parts)) return "";
  return parts.map((part) => (typeof part?.text === "string" ? part.text : "")).join("").trim();
}

function googleMessage(payload, key) {
  const message = String(payload?.error?.message || "").replace(/\s+/g, " ").trim().slice(0, 240);
  return key ? message.split(key).join("[clé]") : message;
}

function upstreamError(status, payload, key = "") {
  const detail = googleMessage(payload, key);
  if (status === 400 && /API key/i.test(detail)) return { status: 502, error: "Clé Gemini refusée par Google. Vérifie GEMINI_API_KEY dans Vercel." };
  if (status === 401 || status === 403) return { status: 502, error: "Clé Gemini refusée par Google. Vérifie GEMINI_API_KEY dans Vercel." };
  if (status === 404) return { status: 502, error: "Modèle Gemini introuvable. Vérifie GEMINI_MODEL dans Vercel." };
  if (status === 429) return { status: 429, error: "Quota Gemini atteint. Réessaie plus tard." };
  return { status: 502, error: `Gemini a répondu avec une erreur (${status})${detail ? ` : ${detail}` : "."}` };
}

async function callGemini(config, prompt, fetchImpl) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  let response;
  let payload;
  try {
    // The JSON output option changed name across API versions; try the long-standing
    // field first, then the newer one, then plain text (the prompt already asks for JSON).
    for (const generationConfig of GENERATION_CONFIGS) {
      response = await fetchImpl(`${API_BASE}/${encodeURIComponent(config.model)}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": config.key },
        body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: prompt }] }], generationConfig }),
        signal: controller.signal,
      });
      payload = await response.json().catch(() => ({}));
      const retryable = response.status === 400 && !/API key/i.test(String(payload?.error?.message || "")) && /field|payload|json|mime|response_?format|responseMimeType|generation_?config/i.test(String(payload?.error?.message || ""));
      if (!retryable) break;
    }
  } catch (error) {
    return { error: { status: 504, body: { error: error?.name === "AbortError" ? "Gemini n’a pas répondu à temps." : "Impossible de joindre Gemini." } } };
  } finally {
    clearTimeout(timer);
  }
  if (!response.ok) {
    console.error("gemini upstream error", response.status, googleMessage(payload, config.key));
    const mapped = upstreamError(response.status, payload, config.key);
    return { error: { status: mapped.status, body: { error: mapped.error } } };
  }
  const text = extractText(payload);
  if (!text) return { error: { status: 502, body: { error: "Gemini n’a renvoyé aucun texte exploitable." } } };
  return { text };
}

export async function tagScene({ sceneText, catalog, episodeLabel }, { env = process.env, fetchImpl = globalThis.fetch } = {}) {
  const config = geminiConfig(env);
  if (!config.configured) return { status: 503, body: { error: "Gemini n’est pas configuré : la variable GEMINI_API_KEY manque dans Vercel." } };
  const scene = String(sceneText || "");
  if (!scene.trim()) return { status: 400, body: { error: "La scène est vide." } };
  if (scene.length > TAG_SCENE_MAX_CHARS) return { status: 413, body: { error: "Scène trop longue pour une seule proposition; découpe-la." } };
  const cleanCatalog = {};
  for (const [key, rows] of Object.entries(catalog && typeof catalog === "object" ? catalog : {})) {
    if (!/^[a-z]{2,20}$/.test(key) || !Array.isArray(rows)) continue;
    cleanCatalog[key] = rows.slice(0, 300).filter((row) => row && typeof row.id === "string" && typeof row.name === "string").map((row) => ({ id: row.id.slice(0, 200), name: row.name.slice(0, 120) }));
  }
  const result = await callGemini(config, createSceneTagPrompt({ sceneText: scene, catalog: cleanCatalog, episodeLabel: String(episodeLabel || "").slice(0, 200) }), fetchImpl);
  if (result.error) return result.error;
  try {
    return { status: 200, body: { ok: true, model: config.model, tags: parseSceneTags(result.text, scene, cleanCatalog) } };
  } catch (error) {
    return { status: 422, body: { error: `Réponse Gemini rejetée : ${error.message}` } };
  }
}

export async function extractEpisodeFields(sourceText, { env = process.env, fetchImpl = globalThis.fetch } = {}) {
  const config = geminiConfig(env);
  if (!config.configured) return { ok: false, error: "Gemini n’est pas configuré (GEMINI_API_KEY manque)." };
  const text = String(sourceText || "");
  if (!text.trim()) return { ok: false, error: "Le fichier est vide." };
  if (text.length > EPISODE_AI_MAX_SOURCE_CHARS) return { ok: false, error: "Texte trop long pour l’extraction IA." };
  const result = await callGemini(config, createEpisodeExtractionPrompt(text), fetchImpl);
  if (result.error) return { ok: false, error: result.error.body?.error || "Gemini indisponible." };
  try {
    const detailed = parseEpisodeExtractionDetailed(result.text, text);
    return { ok: true, model: config.model, fields: detailed.fields, sources: detailed.sources, unmapped: detailed.unmapped };
  } catch (error) {
    return { ok: false, error: `Réponse Gemini rejetée : ${error.message}` };
  }
}

export async function analyzeScript({ scriptTitle, episodeLabel, scriptText, allowedModuleIds }, { env = process.env, fetchImpl = globalThis.fetch } = {}) {
  const config = geminiConfig(env);
  if (!config.configured) return { status: 503, body: { error: "Gemini n’est pas configuré : la variable GEMINI_API_KEY manque dans Vercel.", ...geminiStatus(env) } };
  const allowed = new Set(MODULES.map(({ id }) => id).filter((id) => id !== "script_studio"));
  const modules = Array.isArray(allowedModuleIds) ? allowedModuleIds.map(String).filter((id) => allowed.has(id)) : [...allowed];
  let prompt;
  try {
    prompt = createGeminiManualPrompt({ scriptTitle, episodeLabel, scriptText, allowedModuleIds: modules.length ? modules : [...allowed] });
  } catch (error) {
    return { status: 400, body: { error: error.message } };
  }
  const result = await callGemini(config, prompt, fetchImpl);
  if (result.error) return result.error;
  const text = result.text;
  try {
    const validated = parseGeminiManualResponse(text, scriptText, modules.length ? modules : [...allowed]);
    return { status: 200, body: { ok: true, model: config.model, provider: "gemini-api", ...validated } };
  } catch (error) {
    return { status: 422, body: { error: `Réponse Gemini rejetée : ${error.message}` } };
  }
}

export async function handleGemini(req, res, options = {}) {
  if (!originAllowed(req)) return json(res, 403, { error: "Origine non autorisée." });
  const session = requireSession(req, res, { allowMembers: true });
  if (!session) return;
  const env = options.env || process.env;
  if (session.kind === "member") {
    try {
      const db = (options.makeDb || (() => neon(process.env.DATABASE_URL)))();
      const { projectId, supported } = await resolveProject(db, req);
      const access = await resolveAccess(db, session, projectId, supported);
      assertCan(access, req.method === "GET" ? "records.read" : "records.write", "script_studio");
    } catch (error) {
      return json(res, error.status || 500, { error: error.status ? error.message : "Vérification d’accès impossible." });
    }
  }
  if (req.method === "GET") return json(res, 200, geminiStatus(env));
  if (req.method !== "POST") {
    res.setHeader("Allow", "GET, POST");
    return json(res, 405, { error: "Méthode non autorisée." });
  }
  let body;
  try {
    body = await readJson(req, GEMINI_MANUAL_MAX_SOURCE_CHARS * 4 + 64 * 1024);
  } catch (error) {
    return json(res, error.status || 400, { error: error.message });
  }
  if (body?.action === "tag-scene") {
    const result = await tagScene({ sceneText: body.sceneText, catalog: body.catalog, episodeLabel: body.episodeLabel }, { env, fetchImpl: options.fetchImpl });
    return json(res, result.status, result.body);
  }
  if (body?.action !== "analyze-script") return json(res, 400, { error: "Action Gemini inconnue." });
  const result = await analyzeScript({
    scriptTitle: String(body.scriptTitle || ""),
    episodeLabel: String(body.episodeLabel || ""),
    scriptText: String(body.scriptText || ""),
    allowedModuleIds: body.allowedModuleIds,
  }, { env, fetchImpl: options.fetchImpl });
  return json(res, result.status, result.body);
}

export default function handler(req, res) {
  return handleGemini(req, res);
}
