import { neon } from "@neondatabase/serverless";
import { json, originAllowed, readJson, requireSession } from "../_lib/security.js";
import { projectsSupported } from "../_lib/projects.js";
import { validateRecord } from "../_lib/validation.js";
import { buildProjectSkeleton, DEFAULT_PROJECT_ID, uniqueProjectId } from "../../src/project-setup.js";
import { can } from "../../src/roles.js";
import { membersSupported } from "../_lib/access.js";

const DEFAULT_ROW = { id: DEFAULT_PROJECT_ID, name: "CARTHAGO ONE", kind: "series", description: "Trilogie des guerres puniques", status: "active", settings: {} };

export default async function handler(req, res) {
  return handleProjects(req, res, () => neon(process.env.DATABASE_URL));
}

export async function handleProjects(req, res, makeDb) {
  const session = requireSession(req, res, { allowMembers: true });
  if (!session) return;
  if (!originAllowed(req)) return json(res, 403, { error: "Origine non autorisée." });
  if (!process.env.DATABASE_URL) return json(res, 503, { error: "DATABASE_URL n’est pas configurée." });
  const role = session.kind === "member" ? null : "owner";
  try {
    const db = makeDb();
    const supported = await projectsSupported(db);

    if (req.method === "GET") {
      const members = supported && await membersSupported(db);
      if (session.kind === "member") {
        if (!supported) return json(res, 403, { error: "Accès membre indisponible sur cette base." });
        const projects = await db`SELECT p.id,p.name,p.kind,p.description,p.status,p.settings,p.created_at,p.updated_at,m.role,m.departments FROM carthago.projects p JOIN carthago.project_members m ON m.project_id = p.id WHERE p.status = 'active' AND m.active AND m.email = ${session.email} ORDER BY p.created_at, p.id`;
        return json(res, 200, { projectsSupported: true, membersSupported: members, projects, role: null, kind: "member" });
      }
      if (!supported) return json(res, 200, { projectsSupported: false, membersSupported: false, projects: [{ ...DEFAULT_ROW, role: "owner" }], role, kind: "admin" });
      const projects = await db`SELECT id,name,kind,description,status,settings,created_at,updated_at,'owner'::text AS role FROM carthago.projects WHERE status = 'active' ORDER BY created_at, id`;
      return json(res, 200, { projectsSupported: true, membersSupported: members, projects, role, kind: "admin" });
    }

    if (req.method === "POST") {
      if (session.kind === "member" || !can(role, "project.create")) return json(res, 403, { error: "Seul l’administrateur du studio peut créer un projet." });
      if (!supported) return json(res, 409, { error: "La création de projet demande la migration 003, qui n’est pas encore appliquée à la base." });
      const body = await readJson(req);
      const existing = await db`SELECT id FROM carthago.projects`;
      const projectId = uniqueProjectId(body?.setup?.title, existing.map((row) => row.id));
      const skeleton = buildProjectSkeleton(body?.setup, { projectId });
      const rows = Object.entries(skeleton.records).flatMap(([moduleId, records]) => records.map((record) => {
        const clean = validateRecord(moduleId, record);
        return { id: clean.id, module_id: moduleId, series_scope: String(clean.series || "shared"), payload: clean, updated_by: session.email, project_id: projectId };
      }));
      const { project } = skeleton;
      await db.transaction([
        db`INSERT INTO carthago.projects (id,name,kind,description,settings) VALUES (${project.id},${project.name},${project.kind},${project.description},${JSON.stringify(project.settings)}::jsonb)`,
        db`INSERT INTO carthago.project_members (project_id,email,role) VALUES (${project.id},${session.email.toLowerCase()},'owner') ON CONFLICT DO NOTHING`,
        db`INSERT INTO carthago.production_records (id,module_id,series_scope,payload,updated_by,project_id) SELECT item.id,item.module_id,item.series_scope,item.payload,item.updated_by,item.project_id FROM jsonb_to_recordset(${JSON.stringify(rows)}::jsonb) AS item(id text,module_id text,series_scope text,payload jsonb,updated_by text,project_id text)`,
        db`INSERT INTO carthago.admin_audit_log (actor_email,action,module_id,record_id,summary,project_id) VALUES (${session.email},'create','projects',${project.id},${JSON.stringify(skeleton.summary)}::jsonb,${project.id})`,
      ]);
      return json(res, 201, { project, summary: skeleton.summary });
    }

    res.setHeader("Allow", "GET, POST");
    return json(res, 405, { error: "Méthode non autorisée." });
  } catch (error) {
    console.error("admin-projects failure");
    const message = error instanceof Error && /:|invalide|obligatoire|Choisis/.test(error.message) && !error.code ? error.message : null;
    return json(res, error.status || (message ? 400 : 500), { error: error.status ? error.message : message || "Échec de la gestion des projets." });
  }
}
