import { neon } from "@neondatabase/serverless";
import { MODULES } from "../../src/production-data.js";
import { createPublicStore } from "../../src/public-fields.js";
import { json } from "../_lib/security.js";
import { projectsSupported } from "../_lib/projects.js";
import { DEFAULT_PROJECT_ID } from "../../src/project-setup.js";

const MAX_PUBLIC_ROWS = 5000;

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return json(res, 405, { error: "Cette ressource publique est en lecture seule." });
  }
  if (!process.env.DATABASE_URL) return json(res, 503, { error: "La base de production est indisponible." });
  try {
    const db = neon(process.env.DATABASE_URL);
    // The public site is the CARTHAGO ONE showcase: other projects stay private.
    const rows = await projectsSupported(db)
      ? await db`SELECT module_id, payload FROM carthago.production_records WHERE project_id = ${DEFAULT_PROJECT_ID} AND module_id <> 'script_studio' ORDER BY module_id, created_at, id LIMIT ${MAX_PUBLIC_ROWS + 1}`
      : await db`SELECT module_id, payload FROM carthago.production_records WHERE module_id <> 'script_studio' ORDER BY module_id, created_at, id LIMIT ${MAX_PUBLIC_ROWS + 1}`;
    const publicModules = MODULES.filter(({ id }) => id !== "script_studio");
    return json(res, 200, { ...createPublicStore(rows.slice(0, MAX_PUBLIC_ROWS), publicModules), truncated: rows.length > MAX_PUBLIC_ROWS });
  } catch {
    console.error("public-production read failed");
    return json(res, 503, { error: "Les données publiques ne sont pas disponibles pour le moment." });
  }
}
