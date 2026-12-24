import { neon } from "@neondatabase/serverless";
import { MODULES, isValidStore, migrateStore } from "../../src/production-data.js";
import { json, originAllowed, readJson, requireSession } from "../_lib/security.js";
import { validateRecord } from "../_lib/validation.js";
import { resolveProject } from "../_lib/projects.js";

export default async function handler(req, res) {
  const session = requireSession(req, res);
  if (!session) return;
  if (!originAllowed(req)) return json(res, 403, { error: "Origine non autorisée." });
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return json(res, 405, { error: "Méthode non autorisée." });
  }
  if (!process.env.DATABASE_URL) return json(res, 503, { error: "DATABASE_URL n’est pas configurée." });
  try {
    const body = await readJson(req);
    const candidate = body?.data?.records ? body.data : body;
    if (!isValidStore(candidate)) return json(res, 400, { error: "La sauvegarde JSON n’a pas un schéma reconnu." });
    const store = migrateStore(candidate);
    const recordsToImport = MODULES.flatMap(({ id: moduleId }) => store.records[moduleId].map((record) => ({ moduleId, record: validateRecord(moduleId, record) })));
    const ids = new Set();
    const scriptedEpisodes = new Set();
    for (const { record } of recordsToImport) {
      if (ids.has(record.id)) return json(res, 400, { error: `Identifiant dupliqué dans la sauvegarde : ${record.id}.` });
      ids.add(record.id);
      if (record.episodeId && scriptedEpisodes.has(record.episodeId)) return json(res, 400, { error: `Plusieurs documents Script Studio ciblent l’épisode ${record.episodeId}.` });
      if (record.episodeId) scriptedEpisodes.add(record.episodeId);
    }
    const sql = neon(process.env.DATABASE_URL);
    const { projectId, supported } = await resolveProject(sql, req);
    const bulkRows = recordsToImport.map(({ moduleId, record }) => ({
      id: record.id,
      module_id: moduleId,
      series_scope: String(record.series || "shared"),
      payload: record,
      updated_by: session.email,
      project_id: projectId,
    }));
    const inserted = bulkRows.length
      ? (supported
        ? await sql`INSERT INTO carthago.production_records (id,module_id,series_scope,payload,updated_by,project_id) SELECT item.id,item.module_id,item.series_scope,item.payload,item.updated_by,item.project_id FROM jsonb_to_recordset(${JSON.stringify(bulkRows)}::jsonb) AS item(id text,module_id text,series_scope text,payload jsonb,updated_by text,project_id text) ON CONFLICT(id) DO NOTHING RETURNING id`
        : await sql`INSERT INTO carthago.production_records (id,module_id,series_scope,payload,updated_by) SELECT item.id,item.module_id,item.series_scope,item.payload,item.updated_by FROM jsonb_to_recordset(${JSON.stringify(bulkRows)}::jsonb) AS item(id text,module_id text,series_scope text,payload jsonb,updated_by text) ON CONFLICT(id) DO NOTHING RETURNING id`)
      : [];
    const imported = inserted.length;
    const skipped = bulkRows.length - imported;
    if (supported) await sql`INSERT INTO carthago.admin_audit_log (actor_email,action,module_id,record_id,summary,project_id) VALUES (${session.email},'import','all',NULL,${JSON.stringify({ imported, skipped })}::jsonb,${projectId})`;
    else await sql`INSERT INTO carthago.admin_audit_log (actor_email,action,module_id,record_id,summary) VALUES (${session.email},'import','all',NULL,${JSON.stringify({ imported, skipped })}::jsonb)`;
    return json(res, 200, { imported, skipped, message: "Import fusionné : les identifiants déjà présents n’ont pas été écrasés." });
  } catch (error) {
    console.error("admin-import failure");
    return json(res, error.status || 500, { error: error.status ? error.message : "Échec de l’import; aucune donnée existante n’a été remplacée." });
  }
}
