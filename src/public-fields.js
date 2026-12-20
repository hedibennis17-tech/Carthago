export const PUBLIC_FIELDS = Object.freeze({
  series: ["id", "series", "name", "historicalName", "years", "logline", "arc", "targetEpisodes", "targetMinutes", "imageUrl", "imageAlt", "status"],
  episodes: ["id", "series", "title", "episodeNumber", "displayOrder", "cycle", "synopsis", "objective", "roles", "locations", "historicalNotes", "fictionNotes", "cliffhanger", "imageUrl", "imageGallery", "imageAlt", "trailerUrl", "trailerTitle", "durationMinutes", "status"],
  scenes: ["id", "series", "sceneCode", "episodeRef", "sequence", "heading", "timeOfDay", "estimatedMinutes", "characters", "extras", "departments", "sourceSceneNumber", "sourceVariant", "alignmentNote", "continuity", "imageUrl", "imageAlt", "status"],
  characters: ["id", "series", "name", "camp", "function", "rank", "biography", "chronology", "appearance", "costumeRefs", "propWeaponRefs", "presence", "relations", "historicalStatus", "imageUrl", "imageAlt", "status"],
  casting: ["id", "series", "character", "kind", "roleDescription", "episodeRefs"],
  units: ["id", "series", "unitName", "camp", "unitType", "appearanceNotes", "episodeRefs", "historicalStatus", "sourceReferences", "imageUrl", "imageAlt", "status"],
  costumes: ["id", "series", "costumeName", "character", "camp", "period", "appearance", "episodeRefs", "historicalStatus", "historicalReference", "continuity", "imageUrl", "imageAlt", "status"],
  props: ["id", "series", "assetName", "department", "category", "propKind", "episodeRefs", "sceneRefs", "historicalReference", "imageUrl", "imageAlt", "imageSourceTitle", "imageSourceUrl", "imageCredit", "imageLicense", "imageLicenseUrl", "imageChanges", "imageHistoricalFit", "status"],
  equipment: ["id", "series", "department", "category"],
  ships: ["id", "series", "vesselName", "camp", "vesselType", "historicalStatus", "sourceReferences", "buildType", "assignedScenes", "imageUrl", "imageAlt", "status"],
  sets: ["id", "series", "setName", "setType", "historicalPlace", "period", "sceneRefs", "imageUrl", "imageAlt", "status"],
  locations: ["id", "series", "ancientPlace", "countryRegion", "historicalDescription", "scenes", "status"],
  crew: ["id", "series", "job", "department"],
  schedule: ["id", "series", "episodeRef", "phase", "scenePlan"],
  budget: ["id", "series", "department", "category", "currency"],
  research: ["id", "series", "subject", "historicalStatus", "sourceTitle", "sourceUrl", "archaeology", "museum", "referenceImages", "period", "region", "corrections", "imageUrl", "imageAlt", "imageSourceTitle", "imageSourceUrl", "imageCredit", "imageLicense", "imageLicenseUrl", "imageHistoricalFit", "status"],
  safety: ["series"],
  documents: ["series"],
});

const EMAIL = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;
const PHONE = /(?<![A-Z0-9])(?:\+?\d[\d ().-]{7,}\d)(?![A-Z0-9])/gi;

export function redactPublicText(value) {
  return String(value)
    .slice(0, 20_000)
    .replace(EMAIL, "[coordonnée masquée]")
    .replace(PHONE, "[numéro masqué]");
}

function publicUrl(value, { image = false } = {}) {
  const raw = String(value || "").trim();
  if (image && /^\/assets\/[\w/-]+\.(?:png|jpe?g|webp|gif|svg)$/i.test(raw) && !raw.includes("..")) return raw;
  try {
    const url = new URL(raw);
    const decodedPath = decodeURIComponent(url.pathname);
    const isVercelBlob = /(?:^|\.)public\.blob\.vercel-storage\.com$/i.test(url.hostname);
    const suspiciousPath = decodedPath.split("/").some((part) => /^(?:token|secret|password|passwd|auth|session|api[-_]?key)$/i.test(part) || /^[A-Za-z0-9_-]{24,}$/.test(part));
    const credentialSegment = decodedPath.split("/").some((part) => /^(?:token|secret|password|passwd|auth|session|api[-_]?key)$/i.test(part));
    if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash || (suspiciousPath && !isVercelBlob) || (isVercelBlob && credentialSegment) || /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i.test(raw) || /(?<![A-Z0-9])(?:\+?\d[\d ().-]{7,}\d)(?![A-Z0-9])/i.test(raw)) return "";
    return url.href;
  } catch {
    return "";
  }
}

export function sanitizePublicRecord(moduleId, record) {
  const allowed = PUBLIC_FIELDS[moduleId];
  if (!allowed || !record || typeof record !== "object" || Array.isArray(record)) return null;
  const result = {};
  for (const key of allowed) {
    const value = record[key];
    if (value === undefined || value === null) continue;
    if (key === "id" || key === "series" || key === "status" || key === "historicalStatus") {
      if (typeof value === "string") result[key] = value.slice(0, 200);
      continue;
    }
    if (key.endsWith("Url")) {
      const safe = publicUrl(value, { image: key === "imageUrl" });
      if (safe) result[key] = safe;
      continue;
    }
    if (key === "imageGallery") {
      let gallery;
      try { gallery = Array.isArray(value) ? value : JSON.parse(value); } catch { gallery = []; }
      if (Array.isArray(gallery)) {
        const safeImages = [...new Set(gallery.slice(0, 10).map((url) => publicUrl(url, { image: true })).filter(Boolean))];
        if (safeImages.length) result[key] = safeImages;
      }
      continue;
    }
    if (typeof value === "string") result[key] = redactPublicText(value);
    else if (typeof value === "number" && Number.isFinite(value)) result[key] = value;
  }
  return Object.keys(result).length ? result : null;
}

export function isValidPublicStore(value) {
  const records = value?.records;
  if (!records || typeof records !== "object" || Array.isArray(records)) return false;
  return Object.keys(PUBLIC_FIELDS).every((moduleId) => Array.isArray(records[moduleId]));
}

export function createPublicStore(rows, modules) {
  const records = Object.fromEntries(modules.map(({ id }) => [id, []]));
  for (const row of rows) {
    if (!records[row.module_id]) continue;
    const clean = sanitizePublicRecord(row.module_id, row.payload);
    if (clean) records[row.module_id].push(clean);
  }
  return { schemaVersion: 1, records };
}
