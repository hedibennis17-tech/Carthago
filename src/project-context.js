import { DEFAULT_PROJECT_ID, PROJECT_ID_PATTERN } from "./project-setup.js";

export const ACTIVE_PROJECT_KEY = "studio.active-project.v1";
export const DEFAULT_PROJECT = { id: DEFAULT_PROJECT_ID, name: "CARTHAGO ONE", kind: "series", description: "Trilogie des guerres puniques", settings: {} };

export function normalizeProjectId(value) {
  const id = String(value || "").trim();
  return PROJECT_ID_PATTERN.test(id) ? id : DEFAULT_PROJECT_ID;
}

export function isDefaultProject(projectId) {
  return normalizeProjectId(projectId) === DEFAULT_PROJECT_ID;
}

export function readActiveProject(storage, search = "") {
  const fromUrl = new URLSearchParams(search).get("project");
  if (fromUrl && PROJECT_ID_PATTERN.test(fromUrl)) return fromUrl;
  try { return normalizeProjectId(storage?.getItem(ACTIVE_PROJECT_KEY)); }
  catch { return DEFAULT_PROJECT_ID; }
}

export function writeActiveProject(storage, projectId) {
  const id = normalizeProjectId(projectId);
  try { storage?.setItem(ACTIVE_PROJECT_KEY, id); } catch { /* the URL still carries the project */ }
  return id;
}

// CARTHAGO ONE keeps its historical keys so nothing already saved in a browser moves.
// Every other project gets its own prefixed copy of each key.
export function projectStorage(storage, projectId) {
  const id = normalizeProjectId(projectId);
  if (id === DEFAULT_PROJECT_ID) return storage;
  const key = (name) => `project:${id}:${name}`;
  return {
    getItem: (name) => storage.getItem(key(name)),
    setItem: (name, value) => storage.setItem(key(name), value),
    removeItem: (name) => storage.removeItem?.(key(name)),
  };
}

export function seriesScopes(seriesRecords = []) {
  const values = [...new Set(seriesRecords.map((item) => String(item?.series || "")).filter((value) => /^[1-9]\d{0,2}$/.test(value)))];
  return values.sort((a, b) => Number(a) - Number(b));
}

export function isValidScope(value, seriesRecords = []) {
  return value === "all" || value === "shared" || seriesScopes(seriesRecords).includes(String(value));
}

export function seriesOptionsFor(seriesRecords = [], lang = "fr") {
  const options = seriesRecords
    .filter((item) => /^[1-9]\d{0,2}$/.test(String(item?.series || "")))
    .sort((a, b) => Number(a.series) - Number(b.series))
    .map((item) => {
      const label = item.name ? `${lang === "fr" ? "Série" : "Series"} ${item.series} · ${item.name}` : `${lang === "fr" ? "Série" : "Series"} ${item.series}`;
      return { value: String(item.series), fr: label, en: label };
    });
  return [...options, { value: "shared", fr: "Bibliothèque partagée", en: "Shared library" }];
}

export function emptyStore(template) {
  return {
    ...template,
    records: Object.fromEntries(Object.keys(template.records).map((moduleId) => [moduleId, []])),
  };
}
