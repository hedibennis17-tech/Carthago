import { DEFAULT_PROJECT_ID, PROJECT_ID_PATTERN } from "../../src/project-setup.js";

export const PROJECTS_MIGRATION = "003_projects_roles_media";
let supportCache = null;

export function resetProjectSupportCache() { supportCache = null; }

// True once migration 003 has been applied. Until then the API behaves exactly as before
// and only CARTHAGO ONE exists.
export async function projectsSupported(db) {
  // Only a positive answer is cached: once 003 is applied it stays applied, and a
  // negative answer is checked again so the switch happens without a redeploy.
  if (supportCache === true) return true;
  try {
    const rows = await db`SELECT 1 FROM carthago.schema_migrations WHERE version = ${PROJECTS_MIGRATION} LIMIT 1`;
    if (rows.length > 0) supportCache = true;
    return rows.length > 0;
  } catch {
    return false;
  }
}

export function requestedProjectId(req) {
  const value = String(req.query?.project || req.headers?.["x-studio-project"] || "").trim();
  if (!value) return DEFAULT_PROJECT_ID;
  if (!PROJECT_ID_PATTERN.test(value)) {
    const error = new Error("Identifiant de projet invalide.");
    error.status = 400;
    throw error;
  }
  return value;
}

// Returns { projectId, supported } or throws an error carrying an HTTP status.
export async function resolveProject(db, req) {
  const projectId = requestedProjectId(req);
  const supported = await projectsSupported(db);
  if (!supported) {
    if (projectId !== DEFAULT_PROJECT_ID) {
      const error = new Error("Les projets multiples demandent la migration 003, qui n’est pas encore appliquée.");
      error.status = 409;
      throw error;
    }
    return { projectId, supported };
  }
  const rows = await db`SELECT id FROM carthago.projects WHERE id = ${projectId} AND status = 'active' LIMIT 1`;
  if (!rows.length) {
    const error = new Error("Projet introuvable ou archivé.");
    error.status = 404;
    throw error;
  }
  return { projectId, supported };
}
