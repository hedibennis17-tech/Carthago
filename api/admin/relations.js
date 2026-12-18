import { neon } from "@neondatabase/serverless";
import { MODULE_IDS } from "../_lib/validation.js";
import { json, originAllowed, readJson, requireSession } from "../_lib/security.js";

const TARGET_MODULES = MODULE_IDS.filter((id) => id !== "script_studio");

export default async function handler(req, res) {
  const session = requireSession(req, res);
  if (!session) return;
  if (!originAllowed(req)) return json(res, 403, { error: "Origine non autorisée." });
  if (!process.env.DATABASE_URL) return json(res, 503, { error: "DATABASE_URL n’est pas configurée." });

  try {
    const db = neon(process.env.DATABASE_URL);
    if (req.method === "GET") {
      const sourceId = String(req.query?.sourceId || "");
      if (!sourceId || sourceId.length > 200) return json(res, 400, { error: "Identifiant de scénario invalide." });
      const source = await db`SELECT id FROM carthago.production_records WHERE id = ${sourceId} AND module_id = 'script_studio' LIMIT 1`;
      if (!source.length) return json(res, 404, { error: "Document Script Studio introuvable." });
      const relations = await db`SELECT id,source_record_id,target_record_id,target_module_id,relation_type,legacy_label,validation_status,provenance,notes,created_at,updated_at FROM carthago.production_relations WHERE source_record_id = ${sourceId} ORDER BY created_at,id LIMIT 500`;
      return json(res, 200, { relations });
    }

    if (req.method === "POST") {
      const body = await readJson(req);
      const sourceRecordId = String(body.sourceRecordId || "");
      const targetRecordId = String(body.targetRecordId || "");
      const targetModule = String(body.targetModule || "");
      const sceneLabel = String(body.sceneLabel || "");
      const sourceExcerpt = String(body.sourceExcerpt || "").slice(0, 800);
      if (!sourceRecordId || sourceRecordId.length > 200 || !targetRecordId || targetRecordId.length > 200 || !TARGET_MODULES.includes(targetModule) || !sceneLabel || sceneLabel.length > 200) {
        return json(res, 400, { error: "Le lien de dépouillement est incomplet ou invalide." });
      }
      const source = await db`SELECT id FROM carthago.production_records WHERE id = ${sourceRecordId} AND module_id = 'script_studio' LIMIT 1`;
      if (!source.length) return json(res, 404, { error: "Document Script Studio introuvable; enregistrez d’abord le scénario." });
      const target = await db`SELECT id FROM carthago.production_records WHERE id = ${targetRecordId} AND module_id = ${targetModule} LIMIT 1`;
      if (!target.length) return json(res, 404, { error: "La fiche de production cible n’existe plus." });
      const notes = sourceExcerpt ? `Occurrence proposée depuis le scénario. Extrait : ${sourceExcerpt}` : "Occurrence proposée depuis le scénario.";
      const [relation] = await db`INSERT INTO carthago.production_relations (source_record_id,target_record_id,target_module_id,relation_type,legacy_label,validation_status,provenance,notes) VALUES (${sourceRecordId},${targetRecordId},${targetModule},'script_occurrence',${sceneLabel},'confirmed','script_studio_admin',${notes}) ON CONFLICT (source_record_id,target_record_id,relation_type,legacy_label) DO UPDATE SET validation_status='confirmed',provenance='script_studio_admin',notes=EXCLUDED.notes,updated_at=now() RETURNING id,source_record_id,target_record_id,target_module_id,relation_type,legacy_label,validation_status,provenance,notes,created_at,updated_at`;
      await db`INSERT INTO carthago.admin_audit_log (actor_email,action,module_id,record_id,summary) VALUES (${session.email},'update','script_studio',${sourceRecordId},${JSON.stringify({ relationId: relation.id, targetModule, targetRecordId, sceneLabel })}::jsonb)`;
      return json(res, 200, { relation });
    }

    res.setHeader("Allow", "GET, POST");
    return json(res, 405, { error: "Méthode non autorisée." });
  } catch (error) {
    console.error("admin-relations failure");
    return json(res, error.status || 500, { error: error.status ? error.message : "Échec de la gestion des liens de production." });
  }
}
