import { SERIES, EPISODES, STORY_RULES, TEASER, SOURCES } from "./content.js";
import { renderCharacterGroups } from "./character-view.js";

const escapeHtml = (value = "") => String(value).replace(/[&<>"']/g, (char) => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
let selectedSeries = 1;
let searchTerm = "";
let activeEpisodes = EPISODES;

const seriesGrid = document.querySelector("#series-grid");
const seriesTabs = document.querySelector("#series-tabs");
const episodeList = document.querySelector("#episode-list");
const resultsNote = document.querySelector("#results-note");
const searchInput = document.querySelector("#episode-search");

function renderSeries() {
  seriesGrid.innerHTML = SERIES.map((series) => `
    <article class="series-card series-card-${series.id}">
      <div class="series-card-top"><span class="series-index">${String(series.id).padStart(2,"0")}</span><span class="series-years">${escapeHtml(series.years)}</span></div>
      <p class="series-historical-name">${escapeHtml(series.historicalName)}</p>
      <h3>${escapeHtml(series.name)}</h3>
      <p class="series-logline">${escapeHtml(series.logline)}</p>
      <div class="series-arc"><span>Arc narratif</span><p>${escapeHtml(series.arc)}</p></div>
      <details class="series-synopsis"><summary>Lire le synopsis développé <span aria-hidden="true">＋</span></summary><div class="series-synopsis-copy">${(Array.isArray(series.longSynopsis) ? series.longSynopsis : [series.longSynopsis || series.arc]).map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join("")}</div><div class="synopsis-notes"><div><span class="tag tag-history">Repères historiques</span><p>${escapeHtml(series.synopsisHistory || "Les jalons historiques sont distingués des inventions.")}</p></div><div><span class="tag tag-fiction">Fiction de série</span><p>${escapeHtml(series.synopsisFiction || "Les intrigues privées et les missions ajoutées sont des inventions dramatiques.")}</p></div></div></details>
      <div class="series-card-bottom"><span>${escapeHtml(series.format)}</span><button class="text-link series-open" data-series="${series.id}">Ouvrir les 30 épisodes <span aria-hidden="true">→</span></button></div>
    </article>`).join("");

  seriesTabs.innerHTML = SERIES.map((series) => `<button class="series-tab" type="button" data-series="${series.id}" aria-pressed="${selectedSeries === series.id}"><span>${String(series.id).padStart(2,"0")}</span>${escapeHtml(series.historicalName)}</button>`).join("");
  document.querySelectorAll("[data-series]").forEach((button) => button.addEventListener("click", () => {
    selectedSeries = Number(button.dataset.series);
    renderSeries();
    renderEpisodes();
    if (button.classList.contains("series-open")) document.querySelector("#conducteur").scrollIntoView({behavior:"smooth",block:"start"});
  }));
}

function episodeRoles(value) {
  if (Array.isArray(value)) return value.map(String).filter(Boolean);
  return String(value || "").split(/\n|\s*[·;]\s*/).map((role) => role.trim()).filter(Boolean);
}

function episodeGallery(value) {
  if (Array.isArray(value)) return value.filter((url) => typeof url === "string").slice(0, 10);
  try {
    const parsed = JSON.parse(value || "[]");
    return Array.isArray(parsed) ? parsed.filter((url) => typeof url === "string").slice(0, 10) : [];
  } catch { return []; }
}

function fromAdminEpisode(record) {
  const number = Number(record.episodeNumber);
  const series = Number(record.series);
  const fallback = EPISODES.find((episode) => episode.series === series && episode.number === number) || {};
  const value = (key, fallbackValue = "") => Object.prototype.hasOwnProperty.call(record, key) ? record[key] ?? "" : fallbackValue;
  return {
    series,
    number: Number.isFinite(number) ? number : 0,
    displayOrder: Number(value("displayOrder", fallback.displayOrder)) || 0,
    title: value("title", fallback.title),
    cycle: value("cycle", fallback.cycle),
    synopsis: value("synopsis", fallback.synopsis),
    objective: value("objective", fallback.objective),
    originalStory: value("originalStory"),
    roles: episodeRoles(value("roles", fallback.roles || [])),
    locations: value("locations"),
    dates: value("dates"),
    events: value("events"),
    history: value("historicalNotes", fallback.history),
    fiction: value("fictionNotes", fallback.fiction),
    effects: value("effects"),
    cliff: value("cliffhanger", fallback.cliff),
    durationMinutes: value("durationMinutes"),
    shootingDay: value("shootingDay"),
    imageUrl: value("imageUrl"),
    imageGallery: episodeGallery(value("imageGallery", fallback.imageGallery || [])),
    imageAlt: value("imageAlt", value("title", fallback.title)),
    trailerUrl: value("trailerUrl"),
    trailerTitle: value("trailerTitle"),
  };
}

function episodeInfo(label, value, category) {
  if (value === undefined || value === null || value === "") return "";
  return `<section class="episode-info-card episode-info--${category}"><span class="detail-label">${label}</span><p>${escapeHtml(value)}</p></section>`;
}

function safePublicMediaUrl(value) {
  try {
    const url = new URL(String(value || ""));
    return url.protocol === "https:" && !url.username && !url.password ? url.href : "";
  } catch { return ""; }
}

function renderEpisodes() {
  const allInSeries = activeEpisodes.filter((episode) => Number(episode.series) === selectedSeries).sort((a, b) => {
    const orderA = Number(a.displayOrder) > 0 ? Number(a.displayOrder) : a.number;
    const orderB = Number(b.displayOrder) > 0 ? Number(b.displayOrder) : b.number;
    return orderA - orderB || a.number - b.number;
  });
  const normalized = searchTerm.trim().toLocaleLowerCase("fr");
  const visible = allInSeries.filter((episode) => !normalized || [episode.title,episode.cycle,episode.synopsis,episode.objective,episode.originalStory,episode.cliff,episode.history,episode.fiction,episode.effects,episode.events,episode.dates,episode.locations,...episode.roles].join(" ").toLocaleLowerCase("fr").includes(normalized));
  resultsNote.textContent = normalized ? `${visible.length} résultat${visible.length === 1 ? "" : "s"} sur ${allInSeries.length} épisodes de la série ${selectedSeries}.` : `Série ${selectedSeries} · ${visible.length} épisodes · sélectionnez une fiche pour voir son objectif, ses rôles et ses repères.`;
  if (!visible.length) {
    episodeList.innerHTML = `<div class="empty-state"><strong>Aucun épisode ne correspond.</strong><p>Essayez un nom, un lieu ou une autre formulation.</p></div>`;
    return;
  }
  episodeList.innerHTML = visible.map((episode) => {
    const rank = allInSeries.findIndex((item) => item.number === episode.number) + 1;
    const synopsisExcerpt = episode.synopsis.length > 280 ? `${episode.synopsis.slice(0, 277).trimEnd()}…` : episode.synopsis;
    const imageUrl = safePublicMediaUrl(episode.imageUrl);
    const trailerUrl = safePublicMediaUrl(episode.trailerUrl);
    const image = imageUrl ? `<figure class="episode-public-image"><img src="${escapeHtml(imageUrl)}" alt="${escapeHtml(episode.imageAlt || episode.title)}" loading="lazy" decoding="async"/></figure>` : "";
    const galleryImages = (episode.imageGallery || []).map(safePublicMediaUrl).filter(Boolean).slice(0, 10);
    const gallery = galleryImages.length ? `<div class="episode-public-gallery">${galleryImages.map((url, index) => `<img src="${escapeHtml(url)}" alt="${escapeHtml(`${episode.title} — image ${index + 1}`)}" loading="lazy" decoding="async"/>`).join("")}</div>` : "";
    const trailerPath = trailerUrl ? new URL(trailerUrl).pathname : "";
    const trailer = trailerUrl ? `<div class="episode-public-trailer"><span class="detail-label">${escapeHtml(episode.trailerTitle || "Bande-annonce")}</span>${/\.(?:mp4|webm|mov)$/i.test(trailerPath) ? `<video controls playsinline preload="metadata"><source src="${escapeHtml(trailerUrl)}"/></video>` : `<p><a href="${escapeHtml(trailerUrl)}" target="_blank" rel="noopener noreferrer">Voir la bande-annonce ↗</a></p>`}</div>` : "";
    const duration = episode.durationMinutes ? `${escapeHtml(episode.durationMinutes)} min` : "";
    const productionMeta = [duration, episode.shootingDay ? `Tournage : ${escapeHtml(episode.shootingDay)}` : ""].filter(Boolean).join(" · ");
    return `
    <details class="episode-card">
      <summary><span class="episode-index"><b class="episode-number">${String(episode.number).padStart(2,"0")}</b><small class="episode-rank">RANG ${rank} / ${allInSeries.length}</small></span><span class="episode-title-group"><span class="episode-cycle">${escapeHtml(episode.cycle)}</span><strong>${escapeHtml(episode.title)}</strong><span class="episode-summary">${escapeHtml(synopsisExcerpt)}</span></span><span class="episode-chevron" aria-hidden="true">+</span></summary>
      <div class="episode-detail">
        ${episodeInfo("Résumé détaillé", episode.synopsis, "narrative")}
        ${episodeInfo("Récit original intégral", episode.originalStory, "original")}
        <div class="episode-detail-grid">
          ${episodeInfo("Objectif dramatique", episode.objective, "narrative")}
          ${episodeInfo("Personnages / rôles", episode.roles.join("\n"), "characters")}
          ${episodeInfo("Lieux / emplacements", episode.locations, "locations")}
          ${episodeInfo("Dates / périodes", episode.dates, "chronology")}
          ${episodeInfo("Événements", episode.events, "chronology")}
          ${episodeInfo("Repères historiques", episode.history, "history")}
          ${episodeInfo("Fiction / dramatisation", episode.fiction, "fiction")}
          ${episodeInfo("Effets / conséquences", episode.effects, "effects")}
        </div>
        ${episodeInfo("Fin d’épisode / relais", episode.cliff, "handoff")}
        ${productionMeta ? `<p class="episode-production-meta">${productionMeta}</p>` : ""}
        ${image}${gallery}${trailer}
      </div>
    </details>`;
  }).join("");
}

async function loadAdminEpisodes() {
  try {
    const response = await fetch("/api/public/records", { headers: { Accept: "application/json" }, cache: "no-store" });
    if (!response.ok) return;
    const store = await response.json();
    if (!Array.isArray(store.records?.episodes)) return;
    const managed = store.records.episodes.map(fromAdminEpisode).filter((episode) => episode.series >= 1 && episode.series <= 3 && episode.number > 0 && episode.title);
    const managedByKey = new Map(managed.map((episode) => [`${episode.series}:${episode.number}`, episode]));
    const staticKeys = new Set(EPISODES.map((episode) => `${episode.series}:${episode.number}`));
    activeEpisodes = [
      ...EPISODES.map((episode) => managedByKey.get(`${episode.series}:${episode.number}`) || episode),
      ...managed.filter((episode) => !staticKeys.has(`${episode.series}:${episode.number}`)),
    ];
    renderEpisodes();
  } catch { /* Keep the complete static outline visible if the API is unavailable. */ }
}

async function loadAdminCharacters() {
  try {
    const response = await fetch("/api/public/records", { headers: { Accept: "application/json" }, cache: "no-store" });
    if (!response.ok) throw new Error("Public character records unavailable");
    const store = await response.json();
    document.querySelector("#character-grid").innerHTML = renderCharacterGroups(store.records?.characters || [], "fr", safePublicMediaUrl);
  } catch {
    document.querySelector("#character-grid").innerHTML = `<p class="character-empty-state">Impossible de charger les personnages. Réessaie dans un instant.</p>`;
  }
}

function renderRules() {
  document.querySelector("#rules-grid").innerHTML = STORY_RULES.map((rule, index) => `<article class="rule-card"><span class="rule-number">0${index + 1}</span><h3>${escapeHtml(rule.title)}</h3><p>${escapeHtml(rule.text)}</p></article>`).join("");
}

function renderTeaser() {
  document.querySelector("#teaser-timeline").innerHTML = TEASER.map((shot, index) => `<article class="teaser-shot"><div class="shot-time"><span>${escapeHtml(shot.time)}</span><i></i></div><div class="shot-content"><span class="shot-index">PLAN 0${index + 1}</span><h3>${escapeHtml(shot.image)}</h3><div class="shot-notes"><p><span>VOIX</span>${escapeHtml(shot.voice)}</p><p><span>SON</span>${escapeHtml(shot.sound)}</p></div></div></article>`).join("");
}

function renderSources() {
  document.querySelector("#source-list").innerHTML = SOURCES.map((source) => `<a class="source-item" href="${escapeHtml(source.url)}" target="_blank" rel="noopener noreferrer"><span class="source-name">${escapeHtml(source.name)}<span aria-hidden="true">↗</span></span><span class="source-publisher">${escapeHtml(source.publisher)}</span><span class="source-note">${escapeHtml(source.note)}</span></a>`).join("");
}

searchInput.addEventListener("input", (event) => { searchTerm = event.target.value; renderEpisodes(); });
renderSeries();
renderEpisodes();
loadAdminCharacters();
renderRules();
renderTeaser();
renderSources();
loadAdminEpisodes();
