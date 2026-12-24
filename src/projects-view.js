import { ASPECT_RATIOS, FRAME_RATES, LANGUAGES, MASTER_SPACES, PROJECT_TYPES, SCRIPT_FORMATS } from "./project-setup.js";
import { CAPABILITIES, CAPABILITY_STATES } from "./capabilities.js";

const escapeHtml = (value = "") => String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
const pick = (value, lang) => value?.[lang] || value?.fr || "";
const LANGUAGE_NAMES = { fr: "Français", en: "English", es: "Español", ar: "العربية", it: "Italiano", de: "Deutsch" };

function projectCards(projects, activeProjectId, lang) {
  return projects.map((project) => {
    const settings = project.settings || {};
    const type = PROJECT_TYPES.find((item) => item.id === settings.type);
    const facts = [type ? pick(type.label, lang) : (project.kind === "film" ? "Film" : lang === "fr" ? "Série" : "Series"), settings.seasons ? `${settings.seasons} ${lang === "fr" ? "saison(s)" : "season(s)"}` : "", settings.episodesPerSeason && settings.episodic ? `${settings.episodesPerSeason} ${lang === "fr" ? "épisodes par saison" : "episodes per season"}` : "", settings.aspectRatio || ""].filter(Boolean).join(" · ");
    const active = project.id === activeProjectId;
    return `<article class="project-card${active ? " is-active" : ""}" data-project-card="${escapeHtml(project.id)}"><div><h3>${escapeHtml(project.name || project.id)}</h3><p>${escapeHtml(project.description || "")}</p><span class="project-facts">${escapeHtml(facts)}</span></div>${active ? `<span class="project-active">${escapeHtml(lang === "fr" ? "Projet actif" : "Active project")}</span>` : `<button type="button" class="button-secondary small-button" data-switch-project="${escapeHtml(project.id)}">${escapeHtml(lang === "fr" ? "Ouvrir" : "Open")}</button>`}</article>`;
  }).join("");
}

function options(list, selected, label = (item) => item) {
  return list.map((item) => `<option value="${escapeHtml(item)}" ${String(item) === String(selected) ? "selected" : ""}>${escapeHtml(label(item))}</option>`).join("");
}

function setupForm(lang, enabled) {
  const fr = lang === "fr";
  const typeCards = PROJECT_TYPES.map((type, index) => `<label class="project-type-option"><input type="radio" name="type" value="${escapeHtml(type.id)}" ${index === 0 ? "checked" : ""} data-project-type/><span><strong>${escapeHtml(pick(type.label, lang))}</strong><small>${escapeHtml(pick(type.hint, lang))}</small></span></label>`).join("");
  const formats = SCRIPT_FORMATS.map((format) => `<option value="${escapeHtml(format.id)}">${escapeHtml(pick(format.label, lang))}</option>`).join("");
  const masters = MASTER_SPACES.map((item) => `<li>${escapeHtml(pick(item.label, lang))}</li>`).join("");
  return `<form class="project-setup" data-new-project-form ${enabled ? "" : "aria-disabled=\"true\""}>
    <fieldset class="project-step"><legend>${escapeHtml(fr ? "1. Type de projet" : "1. Project type")}</legend><div class="project-type-grid">${typeCards}</div></fieldset>
    <fieldset class="project-step"><legend>${escapeHtml(fr ? "2. Page titre" : "2. Title page")}</legend><div class="project-fields">
      <label class="prod-field wide"><span>${escapeHtml(fr ? "Titre *" : "Title *")}</span><input name="title" required maxlength="200"/></label>
      <label class="prod-field wide"><span>${escapeHtml(fr ? "Écrit par (un nom par ligne)" : "Written by (one name per line)")}</span><textarea name="writtenBy" rows="2" maxlength="2000"></textarea></label>
      <label class="prod-field"><span>${escapeHtml(fr ? "D’après (œuvre originale)" : "Based on")}</span><input name="basedOn" maxlength="300"/></label>
      <label class="prod-field"><span>${escapeHtml(fr ? "Date de la version" : "Draft date")}</span><input name="draftDate" type="date"/></label>
      <label class="prod-field wide"><span>${escapeHtml(fr ? "Coordonnées de la page titre" : "Title page contact")}</span><textarea name="contact" rows="2" maxlength="500"></textarea></label>
    </div></fieldset>
    <fieldset class="project-step"><legend>${escapeHtml(fr ? "3. Format et structure" : "3. Format and structure")}</legend><div class="project-fields">
      <label class="prod-field"><span>${escapeHtml(fr ? "Format du script" : "Script format")}</span><select name="format">${formats}</select></label>
      <label class="prod-field"><span>${escapeHtml(fr ? "Langue" : "Language")}</span><select name="language">${options(LANGUAGES, lang, (item) => LANGUAGE_NAMES[item] || item)}</select></label>
      <label class="prod-field"><span>${escapeHtml(fr ? "Format d’image" : "Aspect ratio")}</span><select name="aspectRatio">${options(ASPECT_RATIOS, "16:9")}</select></label>
      <label class="prod-field"><span>${escapeHtml(fr ? "Images par seconde" : "Frame rate")}</span><select name="frameRate">${options(FRAME_RATES, 24)}</select></label>
      <label class="prod-field"><span>${escapeHtml(fr ? "Durée cible par épisode ou film (min)" : "Target runtime per episode or film (min)")}</span><input name="runtimeMinutes" type="number" min="1" max="600"/></label>
      <label class="prod-field" data-episodic-only><span>${escapeHtml(fr ? "Saisons" : "Seasons")}</span><input name="seasons" type="number" min="1" max="20" value="1"/></label>
      <label class="prod-field" data-episodic-only><span>${escapeHtml(fr ? "Épisodes par saison" : "Episodes per season")}</span><input name="episodesPerSeason" type="number" min="1" max="100" value="6"/></label>
    </div></fieldset>
    <fieldset class="project-step"><legend>${escapeHtml(fr ? "4. Fiche du projet" : "4. Project sheet")}</legend><div class="project-fields">
      <label class="prod-field wide"><span>Logline</span><textarea name="logline" rows="2" maxlength="1000"></textarea></label>
      <label class="prod-field"><span>Genre</span><input name="genre" maxlength="120"/></label>
      <label class="prod-field"><span>${escapeHtml(fr ? "Époque et lieux" : "Period and setting")}</span><input name="setting" maxlength="300"/></label>
      <label class="prod-field"><span>${escapeHtml(fr ? "Réalisation" : "Director")}</span><input name="director" maxlength="200"/></label>
      <label class="prod-field"><span>${escapeHtml(fr ? "Société de production" : "Production company")}</span><input name="productionCompany" maxlength="200"/></label>
      <label class="prod-field wide"><span>${escapeHtml(fr ? "Production (un nom par ligne)" : "Producers (one name per line)")}</span><textarea name="producers" rows="2" maxlength="2000"></textarea></label>
      <label class="prod-field wide"><span>Notes</span><textarea name="notes" rows="3" maxlength="4000"></textarea></label>
    </div></fieldset>
    <div class="project-structure"><strong>${escapeHtml(fr ? "Ce qui sera créé" : "What will be created")}</strong><p data-project-preview>${escapeHtml(fr ? "Choisis un type et un titre." : "Pick a type and a title.")}</p><ul>${masters}</ul></div>
    <button type="submit" class="button-primary" ${enabled ? "" : "disabled"}>${escapeHtml(fr ? "Créer le projet" : "Create project")}</button>
    ${enabled ? "" : `<p class="project-disabled-note">${escapeHtml(fr ? "La création de projet sera disponible une fois la migration 003 appliquée à la base Neon. Rien n’est créé pour l’instant." : "Project creation becomes available once migration 003 is applied to the Neon database. Nothing is created yet.")}</p>`}
  </form>`;
}

function capabilityTable(lang) {
  const rows = CAPABILITIES.map((item) => `<tr data-capability="${escapeHtml(item.id)}"><td>${escapeHtml(pick(item.label, lang))}</td><td><span class="capability-state" data-state="${escapeHtml(item.state)}">${escapeHtml(pick(CAPABILITY_STATES[item.state], lang))}</span></td><td>${escapeHtml(item.dependsOn.join(", "))}</td></tr>`).join("");
  return `<section class="capability-registry"><h2 class="section-title">${escapeHtml(lang === "fr" ? "Registre des capacités" : "Capability registry")}</h2><div class="capability-table-wrap"><table><thead><tr><th>${escapeHtml(lang === "fr" ? "Capacité" : "Capability")}</th><th>${escapeHtml(lang === "fr" ? "État réel" : "Actual state")}</th><th>${escapeHtml(lang === "fr" ? "Dépend de" : "Depends on")}</th></tr></thead><tbody>${rows}</tbody></table></div></section>`;
}

export function describeSetupPreview(type, { seasons = 1, episodesPerSeason = 1 } = {}, lang = "fr") {
  if (!type) return lang === "fr" ? "Choisis un type et un titre." : "Pick a type and a title.";
  const fr = lang === "fr";
  const parts = type.episodic
    ? [fr ? `${seasons} saison(s) et ${seasons * episodesPerSeason} épisode(s), chacun avec son scénario et son storyboard` : `${seasons} season(s) and ${seasons * episodesPerSeason} episode(s), each with its script and storyboard`]
    : [fr ? "Un scénario avec son storyboard" : "One script with its storyboard"];
  parts.push(fr ? "une page titre et une bible du projet" : "a title page and a project bible");
  return `${parts.join(fr ? ", " : ", ")}${fr ? ", plus les espaces maîtres partagés :" : ", plus the shared master spaces:"}`;
}

export function renderProjectsPage({ projects = [], activeProjectId, projectsSupported = false, lang = "fr" } = {}) {
  const fr = lang === "fr";
  return `<div class="page-head"><div><div class="page-kicker">STUDIO · ${escapeHtml(fr ? "PROJETS" : "PROJECTS")}</div><h1 class="page-title">${escapeHtml(fr ? "Projets" : "Projects")}</h1><p class="page-description">${escapeHtml(fr ? "Chaque film ou série a ses propres fiches, scénarios, storyboards et réglages. Le catalogue, la distribution, le planning et le budget sont partagés entre les épisodes d’un même projet." : "Each film or series has its own records, scripts, storyboards and settings. Catalogue, cast, schedule and budget are shared across the episodes of one project.")}</p></div></div>
    ${projectsSupported ? "" : `<section class="google-services-notice" role="note"><strong>${escapeHtml(fr ? "Mode projet unique" : "Single-project mode")}</strong><p>${escapeHtml(fr ? "La base n’a pas encore la migration 003 : seul CARTHAGO ONE est disponible, et tout fonctionne comme avant." : "The database does not have migration 003 yet: only CARTHAGO ONE is available and everything works as before.")}</p></section>`}
    <section class="project-list" aria-label="${escapeHtml(fr ? "Projets" : "Projects")}">${projectCards(projects, activeProjectId, lang)}</section>
    <section class="dashboard-panel project-new"><h2 class="section-title">${escapeHtml(fr ? "Nouveau projet cinéma ou télé" : "New film or TV project")}</h2>${setupForm(lang, projectsSupported)}</section>
    ${capabilityTable(lang)}`;
}

export function readSetupForm(form) {
  const data = new FormData(form);
  const value = (key) => String(data.get(key) ?? "");
  return {
    type: value("type"), title: value("title"), writtenBy: value("writtenBy"), basedOn: value("basedOn"), draftDate: value("draftDate"), contact: value("contact"),
    format: value("format"), language: value("language"), aspectRatio: value("aspectRatio"), frameRate: value("frameRate"), runtimeMinutes: value("runtimeMinutes"),
    seasons: value("seasons"), episodesPerSeason: value("episodesPerSeason"), logline: value("logline"), genre: value("genre"), setting: value("setting"),
    director: value("director"), productionCompany: value("productionCompany"), producers: value("producers"), notes: value("notes"),
  };
}
