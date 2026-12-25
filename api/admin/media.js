import { neon } from "@neondatabase/serverless";
import { randomUUID } from "node:crypto";
import { json, originAllowed, readJson, requireSession } from "../_lib/security.js";
import { resolveProject } from "../_lib/projects.js";
import { assertCan, resolveAccess } from "../_lib/access.js";
import { MODULES } from "../../src/production-data.js";

export const MEDIA_KINDS = ["image", "video", "audio", "document", "other"];
export const MEDIA_ORIGINS = ["upload", "ai-generated", "external-reference", "colab-output", "flow-handoff"];
export const AI_ORIGINS = ["ai-generated", "flow-handoff"];
const MODULE_IDS = new Set(MODULES.map(({ id }) => id));

function badRequest(message) {
  const error = new Error(message);
  error.status = 400;
  return error;
}

function optionalText(value, field, maximum) {
  const text = String(value ?? "").trim();
  if (text.length > maximum) throw badRequest(`${field} : limite de ${maximum} caractères dépassée.`);
  return text || null;
}

function httpsUrl(value, field, required) {
  const text = String(value ?? "").trim();
  if (!text) {
    if (required) throw badRequest(`${field} : adresse obligatoire.`);
    return null;
  }
  let url;
  try { url = new URL(text); } catch { throw badRequest(`${field} : adresse invalide.`); }
  if (url.protocol !== "https:" || url.username || url.password || text.length > 2000) throw badRequest(`${field} : une adresse https:// est obligatoire.`);
  return url.toString();
}

export function cleanMedia(input = {}) {
  const kind = String(input.kind || "");
  if (!MEDIA_KINDS.includes(kind)) throw badRequest("Type de média invalide.");
  const origin = String(input.origin || "");
  if (!MEDIA_ORIGINS.includes(origin)) throw badRequest("Origine invalide.");
  const moduleId = optionalText(input.moduleId, "Rubrique", 50);
  if (moduleId && !MODULE_IDS.has(moduleId)) throw badRequest("Rubrique inconnue.");
  const recordId = optionalText(input.recordId, "Fiche liée", 200);
  if (recordId && !moduleId) throw badRequest("Choisis la rubrique de la fiche liée.");
  const ai = AI_ORIGINS.includes(origin);
  const model = optionalText(input.model, "Modèle", 120);
  if (ai && !model) throw badRequest("Un média généré par IA doit indiquer le modèle utilisé.");
  return {
    kind,
    origin,
    moduleId,
    recordId,
    url: httpsUrl(input.url, "Adresse du média", true),
    sourceUrl: httpsUrl(input.sourceUrl, "Source", false),
    title: optionalText(input.title, "Titre", 200),
    model,
    prompt: optionalText(input.prompt, "Prompt", 4000),
    seed: optionalText(input.seed, "Graine", 100),
    license: optionalText(input.license, "Licence", 300) || "à vérifier",
    notes: optionalText(input.notes, "Notes", 2000),
    aiPrevisualization: ai || input.aiPrevisualization === true,
  };
}

export default function handler(req, res) {
  return handleMedia(req, res, () => neon(process.env.DATABASE_URL));
}

export async function handleMedia(req, res, makeDb, { makeId = () => `media-${randomUUID()}` } = {}) {
  const session = requireSession(req, res, { allowMembers: true });
  if (!session) return;
  if (!originAllowed(req)) return json(res, 403, { error: "Origine non autorisée." });
  if (!process.env.DATABASE_URL) return json(res, 503, { error: "DATABASE_URL n’est pas configurée." });
  try {
    const db = makeDb();
    const { projectId, supported } = await resolveProject(db, req);
    if (!supported) return json(res, 409, { error: "La médiathèque demande la migration 003, qui n’est pas encore appliquée à la base." });
    const access = await resolveAccess(db, session, projectId, supported);

    if (req.method === "GET") {
      assertCan(access, "records.read");
      const media = await db`SELECT id, record_id, module_id, kind, url, origin, model, prompt, seed, license, source_url, ai_previsualization, provenance, created_by, created_at
        FROM carthago.media_assets WHERE project_id = ${projectId} ORDER BY created_at DESC, id LIMIT 500`;
      return json(res, 200, { projectId, media });
    }

    if (req.method === "POST") {
      const body = await readJson(req, 64 * 1024);
      const media = cleanMedia(body);
      assertCan(access, "records.write", media.moduleId);
      if (media.recordId) {
        const found = await db`SELECT id FROM carthago.production_records WHERE id = ${media.recordId} AND module_id = ${media.moduleId} AND project_id = ${projectId} LIMIT 1`;
        if (!found.length) return json(res, 400, { error: "La fiche liée n’existe pas dans ce projet." });
      }
      const id = makeId();
      const provenance = { title: media.title, notes: media.notes, addedBy: session.email, addedAt: new Date().toISOString(), via: "admin-media" };
      await db`INSERT INTO carthago.media_assets (id,project_id,record_id,module_id,kind,url,origin,model,prompt,seed,license,source_url,ai_previsualization,provenance,created_by)
        VALUES (${id},${projectId},${media.recordId},${media.moduleId},${media.kind},${media.url},${media.origin},${media.model},${media.prompt},${media.seed},${media.license},${media.sourceUrl},${media.aiPrevisualization},${JSON.stringify(provenance)}::jsonb,${session.email})`;
      await db`INSERT INTO carthago.admin_audit_log (actor_email,action,module_id,record_id,summary,project_id) VALUES (${session.email},'create','media',${id},${JSON.stringify({ kind: media.kind, origin: media.origin })}::jsonb,${projectId})`;
      return json(res, 201, { id, ...media });
    }

    if (req.method === "DELETE") {
      assertCan(access, "records.delete");
      const id = String(req.query?.id || "");
      if (!/^media-[0-9a-f-]{36}$/.test(id)) return json(res, 400, { error: "Identifiant de média invalide." });
      const removed = await db`DELETE FROM carthago.media_assets WHERE id = ${id} AND project_id = ${projectId} RETURNING id`;
      if (!removed.length) return json(res, 404, { error: "Média introuvable." });
      await db`INSERT INTO carthago.admin_audit_log (actor_email,action,module_id,record_id,summary,project_id) VALUES (${session.email},'delete','media',${id},'{}'::jsonb,${projectId})`;
      return json(res, 200, { deleted: true });
    }

    res.setHeader("Allow", "GET, POST, DELETE");
    return json(res, 405, { error: "Méthode non autorisée." });
  } catch (error) {
    if (!error.status) console.error("admin-media failure");
    return json(res, error.status || 500, { error: error.status ? error.message : "Échec de la médiathèque." });
  }
}
