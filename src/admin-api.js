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
export const geminiTagScene = (input) => request("/admin/gemini", { method: "POST", body: JSON.stringify({ action: "tag-scene", ...input }) });
export const geminiAnalyzeScript = (input) => request("/admin/gemini", { method: "POST", body: JSON.stringify({ action: "analyze-script", ...input }) });
export const listMembers = () => request("/admin/members");
export const inviteMember = (member) => request("/admin/members", { method: "POST", body: JSON.stringify(member) });
export const revokeMember = (email) => request(`/admin/members?email=${encodeURIComponent(email)}`, { method: "DELETE" });
export const readInvite = (token) => request(`/auth/invite?token=${encodeURIComponent(token)}`);
export const acceptInvite = (token, password) => request("/auth/invite", { method: "POST", body: JSON.stringify({ token, password }) });
export const listMedia = () => request("/admin/media");
export const addMedia = (media) => request("/admin/media", { method: "POST", body: JSON.stringify(media) });
export const deleteMedia = (id) => request(`/admin/media?id=${encodeURIComponent(id)}`, { method: "DELETE" });
export const listGenerations = (episodeId) => request(`/admin/generate?episodeId=${encodeURIComponent(episodeId)}`);
export const applyGeneration = (jobId) => request("/admin/generate", { method: "POST", body: JSON.stringify({ action: "apply", jobId }) });
export const startGeneration = (input) => request("/admin/generate", { method: "POST", body: JSON.stringify(input) });
