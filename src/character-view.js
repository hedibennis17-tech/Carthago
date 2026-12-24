const escapeHtml = (value = "") => String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);

const CAMP_ORDER = ["Rome", "Carthage", "Sicile · Syracuse · Messine"];
const ROLE_LEVELS = {
  fr: { role_1: "Principal", role_2: "Récurrent", role_3: "Soutien" },
  en: { role_1: "Lead", role_2: "Recurring", role_3: "Supporting" },
};

export function renderCharacterGroups(records = [], language = "fr", safeMediaUrl = () => "") {
  const lang = language === "en" ? "en" : "fr";
  if (!Array.isArray(records) || records.length === 0) {
    return `<p class="character-empty-state">${lang === "en" ? "No admin character records are currently published." : "Aucune fiche personnage publiée pour le moment."}</p>`;
  }

  const camps = new Map();
  for (const record of records) {
    const camp = String(record.camp || (lang === "en" ? "Side to specify" : "Camp à préciser")).trim();
    if (!camps.has(camp)) camps.set(camp, []);
    camps.get(camp).push(record);
  }
  const orderedCamps = [...camps.keys()].sort((a, b) => {
    const ai = CAMP_ORDER.indexOf(a), bi = CAMP_ORDER.indexOf(b);
    return (ai < 0 ? 99 : ai) - (bi < 0 ? 99 : bi) || a.localeCompare(b, lang);
  });

  return orderedCamps.map((camp) => {
    const cards = camps.get(camp).map((record) => {
      const type = record.characterType || (record.historicalStatus === "fiction" ? "fictional" : "historical");
      const typeLabel = type === "fictional"
        ? (lang === "en" ? "Fictional" : "Fictionnel")
        : type === "collective" ? (lang === "en" ? "Collective role" : "Rôle collectif")
          : (lang === "en" ? "Historical" : "Historique");
      const typeClass = type === "fictional" ? "tag-fiction" : type === "collective" ? "tag-tradition" : "tag-history";
      const roleLevel = ROLE_LEVELS[lang][record.roleLevel] || (lang === "en" ? "Role level to review" : "Niveau à préciser");
      const imageUrl = record.imageUrl ? safeMediaUrl(record.imageUrl) : "";
      const portrait = imageUrl
        ? `<img class="character-portrait" src="${escapeHtml(imageUrl)}" alt="${escapeHtml(record.imageAlt || record.name || "Portrait")}" width="200" height="200" loading="lazy" decoding="async"/>`
        : `<div class="character-portrait character-portrait-placeholder" role="img" aria-label="${lang === "en" ? "Portrait not provided" : "Portrait non fourni"}"></div>`;
      const arc = record.chronology || record.biography || (lang === "en" ? "To be developed." : "À développer.");
      const caution = record.historicalStatus && !["fiction", "attested"].includes(record.historicalStatus)
        ? `<div><span class="detail-label">${lang === "en" ? "Historical review" : "Vérification historique"}</span><p>${escapeHtml(record.historicalStatus)}</p></div>` : "";
      return `<details class="character-card"><summary>${portrait}<span class="character-camp">${escapeHtml(roleLevel)} · ${escapeHtml(typeLabel)}</span><h3>${escapeHtml(record.name || (lang === "en" ? "Unnamed character" : "Personnage sans nom"))}</h3><span class="tag ${typeClass}">${escapeHtml(typeLabel)}</span><p>${escapeHtml(record.function || (lang === "en" ? "Function to specify" : "Fonction à préciser"))}</p></summary><div class="character-extra"><div><span class="detail-label">${lang === "en" ? "Arc" : "Trajectoire"}</span><p>${escapeHtml(arc)}</p></div>${record.presence ? `<div><span class="detail-label">${lang === "en" ? "Presence" : "Présence"}</span><p>${escapeHtml(record.presence)}</p></div>` : ""}${caution}</div></details>`;
    }).join("");
    return `<section class="character-camp-group" aria-label="${escapeHtml(camp)}"><h3 class="character-camp-heading">${escapeHtml(camp)} <small>${camps.get(camp).length} ${lang === "en" ? (camps.get(camp).length === 1 ? "character" : "characters") : (camps.get(camp).length === 1 ? "personnage" : "personnages")}</small></h3><div class="character-camp-cards">${cards}</div></section>`;
  }).join("");
}
