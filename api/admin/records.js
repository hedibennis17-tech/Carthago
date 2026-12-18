import { neon } from "@neondatabase/serverless";
import { MODULES, getModule } from "../../src/production-data.js";
import { json, originAllowed, readJson, requireSession } from "../_lib/security.js";
import { MODULE_IDS, validateRecord } from "../_lib/validation.js";

const sql = () => {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL n’est pas configurée.");
  return neon(process.env.DATABASE_URL);
};

function validModule(moduleId) {
  return MODULE_IDS.includes(moduleId);
}

function cleanRecord(moduleId, record) {
  return validateRecord(moduleId, record);
}

export default async function handler(req, res) {
  const session = requireSession(req, res);
  if (!session) return;
  if (!originAllowed(req)) return json(res, 403, { error: "Origine non autorisée." });
  if (!process.env.DATABASE_URL) return json(res, 503, { error: "DATABASE_URL n’est pas configurée." });
  try {
    const db = sql();
    if (req.method === "GET") {
      const { module: moduleId } = req.query || {};
      if (moduleId && !validModule(moduleId)) return json(res, 404, { error: "Module inconnu." });
      const rows = moduleId
        ? await db`SELECT payload FROM carthago.production_records WHERE module_id = ${moduleId} ORDER BY created_at, id`
        : await db`SELECT module_id, payload FROM carthago.production_records ORDER BY module_id, created_at, id`;
      if (moduleId) return json(res, 200, { records: rows.map((row) => row.payload) });
      const records = Object.fromEntries(MODULES.map(({ id }) => [id, []]));
      for (const row of rows) records[row.module_id].push(row.payload);
      return json(res, 200, { schemaVersion: 1, productionSeedVersion: 4, updatedAt: new Date().toISOString(), records });
    }
    if (req.method === "POST" || req.method === "PUT") {
      const body = await readJson(req);
      const moduleId = String(body.module || "");
      if (!validModule(moduleId)) return json(res, 400, { error: "Module inconnu." });
      const record = cleanRecord(moduleId, body.record);
      const series = String(record.series || "shared");
      if (moduleId === "script_studio") {
        const duplicates = await db`SELECT id FROM carthago.production_records WHERE module_id = 'script_studio' AND payload->>'episodeId' = ${record.episodeId} AND id <> ${record.id} LIMIT 1`;
        if (duplicates.length) return json(res, 409, { error: "Un document Script Studio existe déjà pour cet épisode." });
      }
      if (req.method === "POST") {
        await db`INSERT INTO carthago.production_records (id,module_id,series_scope,payload,updated_by) VALUES (${record.id},${moduleId},${series},${JSON.stringify(record)}::jsonb,${session.email})`;
        await db`INSERT INTO carthago.admin_audit_log (actor_email,action,module_id,record_id,summary) VALUES (${session.email},'create',${moduleId},${record.id},${JSON.stringify({ title: record[getModule(moduleId).titleField] || record.title || record.name || "" })}::jsonb)`;
      } else {
        const updated = await db`UPDATE carthago.production_records SET series_scope=${series},payload=${JSON.stringify(record)}::jsonb,updated_at=now(),updated_by=${session.email} WHERE id=${record.id} AND module_id=${moduleId} RETURNING id`;
        if (!updated.length) return json(res, 404, { error: "Fiche introuvable." });
        await db`INSERT INTO carthago.admin_audit_log (actor_email,action,module_id,record_id,summary) VALUES (${session.email},'update',${moduleId},${record.id},'{}'::jsonb)`;
      }
      return json(res, req.method === "POST" ? 201 : 200, { record });
    }
    if (req.method === "DELETE") {
      const moduleId = String(req.query?.module || "");
      const recordId = String(req.query?.id || "");
      if (!validModule(moduleId) || !recordId) return json(res, 400, { error: "Module ou identifiant invalide." });
      const removed = await db`DELETE FROM carthago.production_records WHERE id=${recordId} AND module_id=${moduleId} RETURNING id`;
      if (!removed.length) return json(res, 404, { error: "Fiche introuvable." });
      await db`INSERT INTO carthago.admin_audit_log (actor_email,action,module_id,record_id,summary) VALUES (${session.email},'delete',${moduleId},${recordId},'{}'::jsonb)`;
      return json(res, 200, { deleted: true });
    }
    res.setHeader("Allow", "GET, POST, PUT, DELETE");
    return json(res, 405, { error: "Méthode non autorisée." });
  } catch (error) {
    console.error("admin-records failure");
    return json(res, error.status || 500, { error: error.status ? error.message : "Erreur serveur lors de l’accès aux données." });
  }
}
