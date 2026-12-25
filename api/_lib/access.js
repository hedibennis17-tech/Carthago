import { can, ROLES } from "../../src/roles.js";

export const MEMBERS_MIGRATION = "004_member_access";
let membersCache = false;

export function resetMembersSupportCache() { membersCache = false; }

export async function membersSupported(db) {
  if (membersCache) return true;
  try {
    const rows = await db`SELECT 1 FROM carthago.schema_migrations WHERE version = ${MEMBERS_MIGRATION} LIMIT 1`;
    if (rows.length > 0) membersCache = true;
    return rows.length > 0;
  } catch {
    return false;
  }
}

function denied(message, status = 403) {
  const error = new Error(message);
  error.status = status;
  return error;
}

// The environment administrator owns every project. A member gets the role stored
// for that project, and nothing at all on a project they do not belong to.
export async function resolveAccess(db, session, projectId, supported) {
  if (session.kind !== "member") return { role: "owner", departments: [], admin: true };
  if (!supported) throw denied("Accès membre indisponible sur cette base.");
  const rows = await db`SELECT role, departments FROM carthago.project_members WHERE project_id = ${projectId} AND email = ${session.email} AND active LIMIT 1`;
  const member = rows[0];
  if (!member || !ROLES.includes(member.role)) throw denied("Tu n’as pas accès à ce projet.");
  return { role: member.role, departments: Array.isArray(member.departments) ? member.departments : [], admin: false };
}

export function assertCan(access, action, moduleId = null) {
  if (can(access.role, action, { department: moduleId, departments: access.departments })) return;
  const messages = {
    "records.read": "Ton rôle ne permet pas de lire ce projet.",
    "records.write": "Ton rôle ne permet pas de modifier cette rubrique.",
    "records.delete": "Ton rôle ne permet pas de supprimer des fiches.",
    "members.manage": "Ton rôle ne permet pas de gérer les membres.",
  };
  throw denied(messages[action] || "Action non autorisée pour ton rôle.");
}
