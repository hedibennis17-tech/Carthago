const API = "/api";
let activeProject = "carthago-one";

export function setApiProject(projectId) { activeProject = projectId; }

async function request(path, options = {}) {
  const response = await fetch(`${API}${path}`, {
    credentials: "same-origin",
    cache: "no-store",
    headers: { "Content-Type": "application/json", "X-Studio-Project": activeProject, ...(options.headers || {}) },
    ...options,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `Erreur API (${response.status})`);
  return data;
}

export const checkSession = () => request("/auth/session");
export const login = (email, password) => request("/auth/session", { method: "POST", body: JSON.stringify({ email, password }) });
export const logout = () => request("/auth/session", { method: "DELETE" });
export const loadRemoteStore = () => request("/admin/records");
export const createRemoteRecord = (module, record) => request("/admin/records", { method: "POST", body: JSON.stringify({ module, record }) });
export const updateRemoteRecord = (module, record) => request("/admin/records", { method: "PUT", body: JSON.stringify({ module, record }) });
export const deleteRemoteRecord = (module, id) => request(`/admin/records?module=${encodeURIComponent(module)}&id=${encodeURIComponent(id)}`, { method: "DELETE" });
export const importRemoteBackup = (backup) => request("/admin/import", { method: "POST", body: JSON.stringify(backup) });
export const listRemoteRelations = (sourceId) => request(`/admin/relations?sourceId=${encodeURIComponent(sourceId)}`);
export const createRemoteRelation = (relation) => request("/admin/relations", { method: "POST", body: JSON.stringify(relation) });
export const listProjects = () => request("/admin/projects");
export const createProject = (setup) => request("/admin/projects", { method: "POST", body: JSON.stringify({ setup }) });
export const geminiStatus = () => request("/admin/gemini");
export const geminiAnalyzeScript = (input) => request("/admin/gemini", { method: "POST", body: JSON.stringify({ action: "analyze-script", ...input }) });
