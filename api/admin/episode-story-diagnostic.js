import { json, originAllowed, requireSession } from "../_lib/security.js";
import {
  EPISODE_STORY_CATEGORIES,
  EPISODE_STORY_JSON_FORMATS,
  EPISODE_STORY_TEXT_FORMAT,
  parseEpisodeStoryJson,
  parseEpisodeStoryText,
  mergeEpisodeExtraction,
} from "../../src/episode-story-import.js";
import { extractEpisodeFields } from "./gemini.js";

const MAX_FILE_BYTES = 10 * 1024 * 1024;
const DIAGNOSTIC_ID = "carthago-episode-story-upload-v1";

async function readTextBody(req) {
  let buffer;
  if (typeof req.body === "string") {
    buffer = Buffer.from(req.body, "utf8");
  } else if (Buffer.isBuffer(req.body)) {
    buffer = req.body;
  } else if (req.body instanceof Uint8Array) {
    buffer = Buffer.from(req.body);
  } else if (req.body !== undefined && req.body !== null) {
    throw Object.assign(new Error("Le corps doit contenir le texte brut du fichier."), { status: 400 });
  } else {
    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
      const part = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      size += part.length;
      if (size > MAX_FILE_BYTES) throw Object.assign(new Error("Fichier trop volumineux pour le diagnostic (maximum 10 Mo)."), { status: 413 });
      chunks.push(part);
    }
    buffer = Buffer.concat(chunks, size);
  }
  if (buffer.length > MAX_FILE_BYTES) throw Object.assign(new Error("Fichier trop volumineux pour le diagnostic (maximum 10 Mo)."), { status: 413 });
  return { text: buffer.toString("utf8"), bytes: buffer.length };
}

function summarize(type, bytes, text, parsed) {
  const fields = Object.keys(parsed.fields);
  const mappedFields = fields.filter((key) => key !== "originalStory");
  const categories = EPISODE_STORY_CATEGORIES.map((category) => ({
    id: category.id,
    label: category.label.fr,
    fields: category.fields.filter((key) => Object.hasOwn(parsed.fields, key)),
  })).filter((category) => category.fields.length > 0);
  const fieldMappings = fields.map((key) => {
    const value = parsed.fields[key];
    const category = EPISODE_STORY_CATEGORIES.find((item) => item.fields.includes(key));
    return {
      field: key,
      category: category?.id || "uncategorized",
      populated: value !== undefined && value !== null && value !== "",
      valueType: Array.isArray(value) ? "array" : typeof value,
      characterCount: typeof value === "string" ? value.length : null,
    };
  });
  return {
    sourceType: type,
    sourceFormat: parsed.sourceFormat || parsed.format,
    sourceBytes: bytes,
    sourceCharacters: text.length,
    structured: parsed.structured ?? true,
    recognizedHeadings: parsed.recognizedHeadings || (type === "json" ? ["JSON"] : []),
    unrecognizedHeadings: parsed.unrecognizedHeadings || [],
    fieldCount: fields.length,
    mappedFieldCount: mappedFields.length,
    fieldKeys: fields,
    categories,
    fieldMappings,
    persisted: false,
  };
}

export default async function handler(req, res, options = {}) {
  options = { extract: (text) => extractEpisodeFields(text), ...options };
  const session = requireSession(req, res);
  if (!session) return;
  if (!originAllowed(req)) return json(res, 403, { ok: false, error: "Origine non autorisée." });

  if (req.method === "GET") {
    return json(res, 200, {
      ok: true,
      diagnostic: DIAGNOSTIC_ID,
      status: "ready",
      supportedTypes: { json: EPISODE_STORY_JSON_FORMATS, txt: EPISODE_STORY_TEXT_FORMAT },
      maxFileBytes: MAX_FILE_BYTES,
      storesFile: false,
      requiresAdmin: true,
    });
  }
  if (req.method !== "POST") {
    res.setHeader("Allow", "GET, POST");
    return json(res, 405, { ok: false, error: "Méthode non autorisée.", allowedMethods: ["GET", "POST"] });
  }

  const type = String(req.query?.type || "").toLowerCase();
  if (type !== "json" && type !== "txt") return json(res, 400, { ok: false, diagnostic: DIAGNOSTIC_ID, error: "Le paramètre type doit être « json » ou « txt »." });
  const contentType = String(req.headers["content-type"] || "").split(";")[0].trim().toLowerCase();
  if (contentType !== "text/plain") return json(res, 415, { ok: false, diagnostic: DIAGNOSTIC_ID, error: "Le fichier doit être envoyé en texte brut (text/plain)." });

  let bytes = 0;
  let text = "";
  try {
    ({ text, bytes } = await readTextBody(req));
  } catch (error) {
    const status = error.status || 500;
    return json(res, status, {
      ok: false,
      diagnostic: DIAGNOSTIC_ID,
      analysis: {
        sourceType: type,
        sourceBytes: bytes,
        sourceCharacters: text.length,
        persisted: false,
      },
      error: error.status ? error.message : "Impossible de lire le contenu du fichier.",
    });
  }

  let parsed;
  let parseError = null;
  const parseText = type === "json" ? text.replace(/^\uFEFF/, "") : text;
  try {
    parsed = type === "json" ? parseEpisodeStoryJson(parseText) : parseEpisodeStoryText(parseText);
  } catch (error) {
    parseError = error;
  }

  // IA d’abord pour le TXT (et pour un JSON que le parseur refuse); le parseur reste le repli.
  // L’IA ne tourne que sur demande explicite (?ai=1); « Analyser et extraire » n’appelle jamais Gemini.
  const wantsAi = String(req.query?.ai ?? "0") === "1";
  let ai = { used: false };
  if (wantsAi) {
    const extraction = await options.extract(parseText);
    if (extraction.ok) {
      ai = { used: true, model: extraction.model, sources: extraction.sources || {}, unmapped: extraction.unmapped || [] };
      const base = parsed?.fields || {};
      parsed = {
        format: parsed?.format || EPISODE_STORY_TEXT_FORMAT,
        sourceFormat: `gemini (${extraction.model})`,
        structured: true,
        recognizedHeadings: parsed?.recognizedHeadings || [],
        unrecognizedHeadings: [],
        fields: mergeEpisodeExtraction(extraction.fields, base),
      };
      if (type === "json" && parseError) parsed.fields.originalStory = parseText;
      parseError = null;
    } else {
      ai = { used: false, error: extraction.error };
    }
  }

  if (parseError) {
    const error = parseError;
    return json(res, 422, {
      ok: false,
      diagnostic: DIAGNOSTIC_ID,
      analysis: {
        sourceType: type,
        sourceBytes: bytes,
        sourceCharacters: text.length,
        persisted: false,
      },
      error: String(error?.message || "Le fichier ne respecte pas le format d’import Carthago."),
      ai,
    });
  }

  return json(res, 200, {
    ok: true,
    diagnostic: DIAGNOSTIC_ID,
    analysis: summarize(type, bytes, text, parsed),
    parsed: {
      format: parsed.format,
      sourceFormat: parsed.sourceFormat || parsed.format,
      fields: parsed.fields,
      structured: parsed.structured ?? true,
    },
    ai,
    nextStep: "Aucune fiche n’est modifiée par ce diagnostic. Vérifiez l’aperçu, appliquez les propositions au formulaire, puis enregistrez la fiche.",
  });
}
