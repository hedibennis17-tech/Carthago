// Carte d'épisode du site public (liste « 90 épisodes »), version premium.
// Affichage seulement : aucune donnée n'est modifiée. Le texte saisi en
// Markdown (# titres, **gras**, listes, tableaux) est mis en forme au lieu
// d'apparaître brut.

export function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}

function unescapeMarkdown(text) {
  return text.replace(/\\([\\`*_{}\[\]()#+\-.!|>])/g, "$1");
}

// Texte brut lisible : sans #, **, puces, barres de tableau.
export function plainText(value) {
  return unescapeMarkdown(String(value ?? ""))
    .replace(/^\s*#{1,6}\s*/gm, "")
    .replace(/^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/gm, "")
    .replace(/\|/g, " ")
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/(^|\s)[*_](\S[^*_]*?)[*_](?=\s|$)/g, "$1$2")
    .replace(/\*{1,3}/g, "")
    .replace(/^\s*[-*•]\s+/gm, "")
    .replace(/\s+/g, " ")
    .trim();
}

// Pour l'aperçu, on saute les lignes de titre (# …, **…** seul, « ÉPISODE 2 — … »).
function isHeadingLine(line) {
  const trimmed = line.trim();
  return /^#{1,6}\s/.test(trimmed)
    || /^\*\*[^*]+\*\*:?$/.test(trimmed)
    || /^(?:[ée]pisode|episode)\s*\d+\b/i.test(trimmed)
    || /^r[ée]sum[ée]( d[ée]taill[ée])?( complet)?\s*:?$/i.test(trimmed);
}

export function excerpt(value, max = 260) {
  const lines = String(value ?? "").split(/\r?\n/);
  const body = lines.filter((line) => line.trim() && !isHeadingLine(line)).join(" ");
  const text = plainText(body) || plainText(value);
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

function inline(text) {
  return escapeHtml(unescapeMarkdown(text))
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[\s(])\*(\S[^*]*?)\*(?=[\s).,;:!?]|$)/g, "$1<em>$2</em>")
    .replace(/\*{2,3}/g, "");
}

// Markdown léger → HTML sûr (le texte est échappé avant toute balise).
export function richText(value) {
  const lines = String(value ?? "").replace(/\r\n?/g, "\n").split("\n");
  const out = [];
  let list = null;
  let paragraph = [];
  const flushParagraph = () => {
    if (paragraph.length) out.push(`<p>${paragraph.map(inline).join("<br/>")}</p>`);
    paragraph = [];
  };
  const flushList = () => {
    if (list) out.push(`<ul>${list.map((item) => `<li>${inline(item)}</li>`).join("")}</ul>`);
    list = null;
  };
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) { flushParagraph(); flushList(); continue; }
    const heading = line.match(/^#{1,6}\s*(.+)$/);
    if (heading) { flushParagraph(); flushList(); out.push(`<h5 class="ep-rich-heading">${inline(heading[1].replace(/\s*#+\s*$/, ""))}</h5>`); continue; }
    if (/^\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?$/.test(line)) continue;
    if (line.startsWith("|")) {
      const cells = line.split("|").map((cell) => cell.trim()).filter(Boolean);
      flushParagraph();
      (list ||= []).push(cells.join(" — "));
      continue;
    }
    const bullet = line.match(/^(?:[-*•]|\d+[.)])\s+(.+)$/);
    if (bullet && !/^\d+[.)]\s/.test(line)) { flushParagraph(); (list ||= []).push(bullet[1]); continue; }
    flushList();
    paragraph.push(line);
  }
  flushParagraph();
  flushList();
  return out.join("");
}

function fold(text) {
  return String(text).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "");
}

// Une ligne par élément : tableaux Markdown « | a | b | » → « a — b »,
// en-têtes de tableau et séparateurs ignorés, sous-titres repérés.
function linesOf(value, sectionLabel = "") {
  const skip = new Set([fold(sectionLabel), fold(sectionLabel.split("/")[0] || "")].filter(Boolean));
  return (Array.isArray(value) ? value : String(value ?? "").split(/\n+/))
    .map((item) => {
      const raw = String(item).trim();
      if (/^\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?$/.test(raw)) return "";
      if (raw.startsWith("|")) {
        const cells = raw.split("|").map((cell) => plainText(cell)).filter(Boolean);
        if (/^(personnages?|camp|lieux?|nom|role|r[oô]le|fonction)$/i.test(cells[0] || "") && cells.length > 1 && cells.every((cell) => cell.length < 40)) return "";
        return cells.join(" — ");
      }
      return plainText(raw);
    })
    .filter((line) => line && !skip.has(fold(line)));
}

function isSubheading(line) {
  return !/[—–]/.test(line) && !/\.$/.test(line) && line.length < 60
    && (/:$/.test(line) || /^(r[oô]les?\b|seconds?\s+r[oô]les|deuxi[eè]mes?\s+r[oô]les|r[oô]les\s+principaux|r[oô]les\s+secondaires|figurants?|figuration|personnages\s+principaux)/i.test(line));
}

const CAMP_RULES = [
  ["rome", /\b(rome|romain|romaine|roman|consul|s[ée]nat|l[ée]gion|appius|claudius|duilius|regulus|scipio|scipion|fabius|marcellus)/i],
  ["carthage", /\b(carthag|punique|punic|barca|hannon|hamilcar|hannibal|magon|gisco)/i],
  ["sicily", /\b(syracuse|messine|messana|sicile|sicily|mamertin|hi[ée]ron)/i],
];

function campOf(text) {
  return CAMP_RULES.find(([, rule]) => rule.test(text))?.[0] || "other";
}

function roleChip(line) {
  const [name, ...rest] = line.split(/\s+[—–-]\s+|\s*:\s+/);
  const fictive = /\b(fiction|fictif|fictive|invent)/i.test(line);
  const detail = rest.join(" — ");
  return `<li class="ep-role ep-camp--${campOf(line)}"><span class="ep-role-dot" aria-hidden="true"></span><span class="ep-role-body"><strong>${escapeHtml(name)}</strong>${detail ? `<small>${escapeHtml(detail)}</small>` : ""}</span>${fictive ? `<em class="ep-role-tag">fiction</em>` : ""}</li>`;
}

function section(kind, title, body) {
  if (!body) return "";
  return `<section class="ep-block ep-block--${kind}"><h4 class="ep-block-title"><span class="ep-block-dot" aria-hidden="true"></span>${escapeHtml(title)}</h4>${body}</section>`;
}

function withoutRepeatedTitle(value, title) {
  const lines = String(value ?? "").split(/\r?\n/);
  const first = lines.findIndex((line) => line.trim());
  if (first >= 0 && [fold(title), fold(title.split("/")[0])].includes(fold(plainText(lines[first])))) lines.splice(first, 1);
  return lines.join("\n");
}

function richSection(kind, title, value) {
  const body = withoutRepeatedTitle(value, title);
  return plainText(body) ? section(kind, title, `<div class="ep-rich">${richText(body)}</div>`) : "";
}

function timeline(dates, events, L = {}) {
  const items = [...linesOf(dates, "Dates / périodes").map((text) => ["date", text]), ...linesOf(events, "Événements").map((text) => ["event", text])];
  if (!items.length) return "";
  return `<ol class="ep-timeline">${items.map(([type, text]) => `<li class="ep-timeline-item ep-timeline--${type}">${escapeHtml(text)}</li>`).join("")}</ol>`;
}

export function safePublicMediaUrl(value) {
  try {
    const url = new URL(String(value || ""));
    return url.protocol === "https:" && !url.username && !url.password ? url.href : "";
  } catch { return ""; }
}

export function renderEpisodeCard(episode, { rank, total, labels }) {
  const L = labels;
  const roles = linesOf(episode.roles, L.roles);
  const locations = linesOf(episode.locations, L.locations);
  const eventCount = linesOf(episode.events).length;
  const chips = [
    episode.durationMinutes ? `${escapeHtml(episode.durationMinutes)} min` : "",
    roles.length ? `${roles.filter((line) => !isSubheading(line)).length} ${L.rolesCount}` : "",
    locations.length ? `${locations.length} ${L.locationsCount}` : "",
    eventCount ? `${eventCount} ${L.eventsCount}` : "",
  ].filter(Boolean).map((chip) => `<span class="ep-chip">${chip}</span>`).join("");

  const imageUrl = safePublicMediaUrl(episode.imageUrl);
  const trailerUrl = safePublicMediaUrl(episode.trailerUrl);
  const galleryImages = (episode.imageGallery || []).map(safePublicMediaUrl).filter(Boolean).slice(0, 10);
  const trailerPath = trailerUrl ? new URL(trailerUrl).pathname : "";
  const media = [
    imageUrl ? `<figure class="ep-media-main"><img src="${escapeHtml(imageUrl)}" alt="${escapeHtml(episode.imageAlt || episode.title)}" loading="lazy" decoding="async"/></figure>` : "",
    galleryImages.length ? `<div class="ep-gallery">${galleryImages.map((url, index) => `<img src="${escapeHtml(url)}" alt="${escapeHtml(`${episode.title} — image ${index + 1}`)}" loading="lazy" decoding="async"/>`).join("")}</div>` : "",
    trailerUrl ? `<div class="ep-trailer"><span class="ep-trailer-title">${escapeHtml(episode.trailerTitle || L.trailer)}</span>${/\.(?:mp4|webm|mov)$/i.test(trailerPath) ? `<video controls playsinline preload="metadata"><source src="${escapeHtml(trailerUrl)}"/></video>` : `<a href="${escapeHtml(trailerUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(L.watchTrailer)} ↗</a>`}</div>` : "",
  ].join("");

  const objective = plainText(episode.objective)
    ? `<aside class="ep-objective"><span>${escapeHtml(L.objective)}</span><div class="ep-rich">${richText(episode.objective)}</div></aside>` : "";
  const cast = roles.length ? section("characters", L.roles, `<ul class="ep-roles">${roles.map((line) => isSubheading(line) ? `<li class="ep-roles-group">${escapeHtml(line.replace(/:$/, ""))}</li>` : roleChip(line)).join("")}</ul>`) : "";
  const places = locations.length ? section("locations", L.locations, `<ul class="ep-places">${locations.map((place) => `<li>${escapeHtml(place)}</li>`).join("")}</ul>`) : "";
  const chrono = section("chronology", L.chronology, timeline(episode.dates, episode.events, L));
  const truth = [richSection("history", L.history, episode.history), richSection("fiction", L.fiction, episode.fiction)].filter(Boolean);
  const original = plainText(episode.originalStory)
    ? `<details class="ep-original"><summary>${escapeHtml(L.originalStory)}</summary><div class="ep-original-body">${escapeHtml(episode.originalStory)}</div></details>` : "";
  const production = episode.shootingDay ? `<p class="ep-production">${escapeHtml(L.shooting)} : ${escapeHtml(episode.shootingDay)}</p>` : "";

  return `
    <details class="ep-card">
      <summary class="ep-summary">
        <span class="ep-index"><b class="ep-number">${String(episode.number).padStart(2, "0")}</b><small class="ep-rank">${escapeHtml(L.rank)} ${rank} / ${total}</small></span>
        <span class="ep-head">
          ${episode.cycle ? `<span class="ep-cycle">${escapeHtml(plainText(episode.cycle))}</span>` : ""}
          <strong class="ep-title">${escapeHtml(plainText(episode.title))}</strong>
          <span class="ep-excerpt">${escapeHtml(excerpt(episode.synopsis))}</span>
          ${chips ? `<span class="ep-chips">${chips}</span>` : ""}
        </span>
        <span class="ep-toggle" aria-hidden="true">+</span>
      </summary>
      <div class="ep-detail">
        ${objective}
        ${richSection("narrative", L.synopsis, episode.synopsis)}
        <div class="ep-grid">${cast}${places}</div>
        ${chrono}
        ${truth.length ? `<div class="ep-grid">${truth.join("")}</div>` : ""}
        ${richSection("effects", L.effects, episode.effects)}
        ${plainText(episode.cliff) ? `<aside class="ep-handoff"><span>${escapeHtml(L.handoff)}</span><div class="ep-rich">${richText(episode.cliff)}</div></aside>` : ""}
        ${production}
        ${media}
        ${original}
      </div>
    </details>`;
}

export const EPISODE_CARD_LABELS = {
  fr: { rank: "Rang", rolesCount: "rôles", locationsCount: "lieux", eventsCount: "événements", objective: "Objectif dramatique", synopsis: "Résumé détaillé", roles: "Personnages / rôles actifs", locations: "Lieux / emplacements", chronology: "Dates et événements", history: "Repères historiques", fiction: "Fiction / dramatisation", effects: "Effets / conséquences", handoff: "Fin d’épisode / relais", originalStory: "Lire le récit original intégral", shooting: "Tournage", trailer: "Bande-annonce", watchTrailer: "Voir la bande-annonce" },
  en: { rank: "Rank", rolesCount: "roles", locationsCount: "locations", eventsCount: "events", objective: "Dramatic objective", synopsis: "Full synopsis", roles: "Characters / active roles", locations: "Locations", chronology: "Dates and events", history: "Historical grounding", fiction: "Fiction / dramatization", effects: "Effects / consequences", handoff: "Episode ending / handoff", originalStory: "Read the full original story", shooting: "Shoot", trailer: "Trailer", watchTrailer: "Watch trailer" },
};
