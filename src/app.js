import { SERIES, EPISODES, CHARACTERS, STORY_RULES, TEASER, SOURCES } from "./content.js";

const escapeHtml = (value = "") => String(value).replace(/[&<>"']/g, (char) => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
let selectedSeries = 1;
let searchTerm = "";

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

function renderEpisodes() {
  const allInSeries = EPISODES.filter((episode) => episode.series === selectedSeries);
  const normalized = searchTerm.trim().toLocaleLowerCase("fr");
  const visible = allInSeries.filter((episode) => !normalized || [episode.title,episode.cycle,episode.synopsis,episode.objective,episode.cliff,episode.history,episode.fiction,...episode.roles].join(" ").toLocaleLowerCase("fr").includes(normalized));
  resultsNote.textContent = normalized ? `${visible.length} résultat${visible.length === 1 ? "" : "s"} sur ${allInSeries.length} épisodes de la série ${selectedSeries}.` : `Série ${selectedSeries} · ${visible.length} épisodes · sélectionnez une fiche pour voir son objectif, ses rôles et ses repères.`;
  if (!visible.length) {
    episodeList.innerHTML = `<div class="empty-state"><strong>Aucun épisode ne correspond.</strong><p>Essayez un nom, un lieu ou une autre formulation.</p></div>`;
    return;
  }
  episodeList.innerHTML = visible.map((episode) => `
    <details class="episode-card">
      <summary><span class="episode-number">${String(episode.number).padStart(2,"0")}</span><span class="episode-title-group"><span class="episode-cycle">${escapeHtml(episode.cycle)}</span><strong>${escapeHtml(episode.title)}</strong><span class="episode-summary">${escapeHtml(episode.synopsis)}</span></span><span class="episode-chevron" aria-hidden="true">+</span></summary>
      <div class="episode-detail">
        <div class="episode-detail-grid">
          <div><span class="detail-label">Objectif dramatique</span><p>${escapeHtml(episode.objective)}</p></div>
          <div><span class="detail-label">Rôles actifs</span><p>${episode.roles.map(escapeHtml).join(" · ")}</p></div>
          <div><span class="detail-label"><span class="tag tag-history">Ancrage historique</span></span><p>${escapeHtml(episode.history)}</p></div>
          <div><span class="detail-label"><span class="tag tag-fiction">Fiction / dramatisation</span></span><p>${escapeHtml(episode.fiction)}</p></div>
        </div>
        <div class="episode-cliff"><span>Fin d’épisode / relais</span><p>${escapeHtml(episode.cliff)}</p></div>
      </div>
    </details>`).join("");
}

function renderCharacters() {
  document.querySelector("#character-grid").innerHTML = CHARACTERS.map((character) => {
    const className = character.label.toLocaleLowerCase("fr").includes("fiction") ? "tag-fiction" : character.label.toLocaleLowerCase("fr").includes("tradition") ? "tag-tradition" : "tag-history";
    return `<details class="character-card"><summary><span class="character-camp">${escapeHtml(character.camp)}</span><h3>${escapeHtml(character.name)}</h3><span class="tag ${className}">${escapeHtml(character.label)}</span><p>${escapeHtml(character.role)}</p></summary><div class="character-extra"><div><span class="detail-label">Trajectoire</span><p>${escapeHtml(character.arc)}</p></div><div><span class="detail-label">Garde-fou historique</span><p>${escapeHtml(character.guardrail)}</p></div></div></details>`;
  }).join("");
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
renderCharacters();
renderRules();
renderTeaser();
renderSources();
