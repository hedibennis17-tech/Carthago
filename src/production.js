import {
  MODULES,
  STORAGE_KEY,
  createDemoStore,
  createRecord,
  deleteRecord,
  exportBackup,
  getScopedRecords,
  getModule,
  loadStore,
  moveEpisode,
  parseBackup,
  saveStore,
  updateRecord,
} from "./production-data.js";

const lang = document.documentElement.lang === "en" ? "en" : "fr";
const $ = (selector, root = document) => root.querySelector(selector);
const escapeHtml = (value = "") => String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
const t = (fr, en) => (lang === "fr" ? fr : en);
const normalize = (value) => String(value ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase(lang);

const TEXT = {
  dashboard: t("Tableau de bord", "Dashboard"),
  dashboardDescription: t("Vue d’ensemble des trois productions, du conducteur et des fiches enregistrées sur cet appareil.", "Overview of the three productions, the series outline, and records saved on this device."),
  series: t("Séries", "Series"),
  episodes: t("Épisodes", "Episodes"),
  characters: t("Personnages", "Characters"),
  scenes: t("Scènes", "Scenes"),
  entries: t("fiches", "records"),
  people: t("personnages", "characters"),
  totalEpisodes: t("épisodes au conducteur", "outline episodes"),
  seriesPlural: t("séries", "series"),
  assets: t("fiches d’actifs", "asset records"),
  filledCards: t("Fiches par module", "Records by module"),
  historicalLibrary: t("Bibliothèque historique partagée", "Shared historical library"),
  libraryCopy: t("Les sources et validations communes sont visibles dans les trois espaces de série. Les références importées restent à contrôler avant toute affirmation éditoriale.", "Shared sources and review notes are visible from all three series workspaces. Imported references should be checked before being used as editorial fact."),
  openEpisodes: t("Ouvrir les épisodes", "Open episodes"),
  openSeries: t("Ouvrir l’espace", "Open workspace"),
  newRecord: t("＋ Nouvelle fiche", "＋ New record"),
  search: t("Rechercher dans les fiches…", "Search records…"),
  allStatuses: t("Tous les états", "All statuses"),
  noResultsTitle: t("Aucune fiche ne correspond.", "No matching records."),
  noResultsText: t("Modifie les filtres ou crée une nouvelle fiche pour cet espace.", "Change the filters or add a new record to this workspace."),
  addFirst: t("Créer une fiche", "Create a record"),
  edit: t("Modifier", "Edit"),
  delete: t("Supprimer", "Delete"),
  moveUp: t("↑ Monter", "↑ Move up"),
  moveDown: t("↓ Descendre", "↓ Move down"),
  create: t("Créer la fiche", "Create record"),
  save: t("Enregistrer les modifications", "Save changes"),
  cancel: t("Annuler", "Cancel"),
  addTitle: t("Nouvelle fiche", "New record"),
  editTitle: t("Modifier la fiche", "Edit record"),
  required: t("Les champs obligatoires doivent être remplis.", "Required fields must be completed."),
  confirmDelete: t("Supprimer cette fiche de ce navigateur ? Cette action ne peut pas être annulée.", "Delete this record from this browser? This cannot be undone."),
  saved: t("Modifications enregistrées sur cet appareil.", "Changes saved on this device."),
  imported: t("Sauvegarde importée et enregistrée sur cet appareil.", "Backup imported and saved on this device."),
  exported: t("Sauvegarde JSON téléchargée.", "JSON backup downloaded."),
  invalidFile: t("Fichier invalide ou version de sauvegarde non reconnue.", "Invalid file or unsupported backup version."),
  storageError: t("Le navigateur ne peut pas enregistrer ces données. Vérifie l’espace disponible et exporte une sauvegarde.", "The browser could not save these data. Check available storage and export a backup."),
  readOnly: t("Lecture seule : les données locales semblent endommagées ou indisponibles. Importe une sauvegarde valide pour les restaurer.", "Read-only: local data appears damaged or unavailable. Import a valid backup to restore it."),
  noData: t("Aucune donnée locale n’a été trouvée; un jeu de départ du dossier a été chargé.", "No local data was found; a starter dataset from the dossier was loaded."),
  localOnly: t("Sauvegarde locale active", "Local save active"),
  localBlocked: t("Stockage local indisponible", "Local storage unavailable"),
  scopeAll: t("Vue générale · toutes les séries", "Overview · all series"),
  scopeShared: t("Bibliothèque partagée", "Shared library"),
  scopeSeries: (number) => t(`Série ${number}`, `Series ${number}`),
  scopeLabel: (value) => {
    if (value === "shared") return t("Partagé", "Shared");
    if (value === "all") return t("Toutes les séries", "All series");
    return t(`Série ${value}`, `Series ${value}`);
  },
  updated: t("Dernière mise à jour", "Last updated"),
  noRecent: t("Les fiches créées ou modifiées apparaîtront ici.", "Records you create or update will appear here."),
  recent: t("Modifications récentes", "Recent changes"),
  productionModules: t("Modules de production", "Production modules"),
  found: (count) => t(`${count} fiche${count === 1 ? "" : "s"}`, `${count} record${count === 1 ? "" : "s"}`),
  formNote: t("Les informations restent dans le stockage local de ce navigateur; aucune donnée n’est transmise à un serveur.", "Information stays in this browser’s local storage; no data is sent to a server."),
  importConfirm: t("Remplacer toutes les données locales par cette sauvegarde ? Exporte d’abord les données actuelles si tu veux les conserver.", "Replace all local data with this backup? Export current data first if you want to keep it."),
  importSize: t("La sauvegarde dépasse la taille maximale de 10 Mo.", "The backup exceeds the 10 MB file-size limit."),
  unsupported: t("Ce navigateur ne prend pas en charge les fenêtres de formulaire. Essaie un navigateur récent.", "This browser does not support the form dialog. Try a recent browser."),
  weaponLibraryNotice: t("Bibliothèque visuelle uniquement : ces images montrent des objets de collection ou des reconstitutions libres, pas un stock d’armes de plateau. Crédits, licences et limites chronologiques sont indiqués sur chaque fiche. Aucune scène précise n’est affectée. Des lacunes restent sans image libre de provenance vérifiée : armes puniques/libyennes spécifiques, équipement numide, arcs et flèches, funda elle-même, verutum, phalarica, sarissa, dory complet et plusieurs types de boucliers.", "Visual library only: these images show collection objects or openly licensed reconstructions, not an inventory of set weapons. Each record lists credits, licenses, and chronological limits. No specific scene is assigned. Some gaps remain without a verified openly reusable image: specifically Punic/Libyan weapons, Numidian equipment, bows and arrows, the sling itself, verutum, phalarica, sarissa, a complete dory, and several shield types."),
};

let store;
let currentModule = "dashboard";
let currentScope = "all";
let currentSearch = "";
let currentStatus = "all";
let persistenceBlocked = false;
let toastTimer;

const moduleNav = $("#module-nav");
const scopeSelect = $("#series-scope");
const mainContent = $("#main-content");
const dialog = $("#editor-dialog");
const toast = $("#toast");

function initStore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    store = loadStore(localStorage);
    if (!raw) {
      store = saveStore(localStorage, store);
      showToast(TEXT.noData);
    }
  } catch (error) {
    store = createDemoStore();
    persistenceBlocked = true;
    showToast(TEXT.readOnly, true);
  }
}

function showToast(message, isError = false) {
  toast.textContent = message;
  toast.hidden = false;
  toast.classList.toggle("error", isError);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.hidden = true; }, 5200);
}

function persist(next, message = TEXT.saved) {
  if (persistenceBlocked) {
    showToast(TEXT.readOnly, true);
    return false;
  }
  try {
    store = saveStore(localStorage, next);
    render();
    showToast(message);
    return true;
  } catch (error) {
    persistenceBlocked = true;
    showToast(TEXT.storageError, true);
    return false;
  }
}

function optionLabel(option) {
  return option?.[lang] || option?.fr || option?.en || option?.value || "";
}

function moduleTitle(definition, record) {
  return record?.[definition?.titleField] || record?.title || record?.name || t("Fiche sans titre", "Untitled record");
}

function moduleCount(moduleId, scope = currentScope) {
  return getScopedRecords(store, moduleId, scope).length;
}

function renderNav() {
  const rows = [{ id: "dashboard", label: { fr: TEXT.dashboard, en: TEXT.dashboard }, count: null }, ...MODULES];
  moduleNav.innerHTML = rows.map((item, index) => {
    const label = item.id === "dashboard" ? TEXT.dashboard : optionLabel(item.label);
    const count = item.id === "dashboard" ? null : moduleCount(item.id);
    return `<button type="button" data-module="${escapeHtml(item.id)}" aria-current="${currentModule === item.id ? "page" : "false"}"><span class="nav-number">${String(index).padStart(2, "0")}</span><span>${escapeHtml(label)}</span>${count === null ? "" : `<span class="nav-count">${count}</span>`}</button>`;
  }).join("");
}

function renderDashboard() {
  const totalEpisodes = store.records.episodes.length;
  const characterCount = store.records.characters.length;
  const assetCount = ["props", "equipment", "ships", "sets", "locations"].reduce((sum, id) => sum + store.records[id].length, 0);
  const seriesData = store.records.series;
  const cards = seriesData.map((series, index) => {
    const episodeCount = store.records.episodes.filter((episode) => episode.series === series.series).length;
    const title = series.name || `${t("Série", "Series")} ${index + 1}`;
    return `<article class="series-card"><span class="series-index">0${escapeHtml(series.series || index + 1)}</span><div><h3>${escapeHtml(title)}</h3><p>${escapeHtml(series.historicalName || "")} · ${escapeHtml(series.years || "")}</p><button type="button" data-open-scope="${escapeHtml(series.series)}" data-open-module="episodes">${escapeHtml(TEXT.openEpisodes)} →</button></div><span class="series-count">${episodeCount} / ${escapeHtml(series.targetEpisodes || 30)}<br>${escapeHtml(TEXT.episodes.toLocaleLowerCase(lang))}</span></article>`;
  }).join("");

  const moduleRows = MODULES.filter((item) => item.id !== "series").map((item) => {
    const count = moduleCount(item.id, "all");
    const max = item.id === "episodes" ? 90 : item.id === "characters" ? Math.max(characterCount, 1) : Math.max(count, 1);
    const percent = item.id === "episodes" ? Math.min(100, Math.round((count / 90) * 100)) : count ? 100 : 0;
    return `<div class="module-status-row"><span>${escapeHtml(optionLabel(item.label))}</span><b>${count}</b><div class="progress-track"><i style="width:${percent}%"></i></div></div>`;
  }).join("");
  const recent = MODULES.flatMap((item) => (store.records[item.id] || []).map((record) => ({ item, record })))
    .filter(({ record }) => record.updatedAt || record.createdAt)
    .sort((a, b) => Date.parse(b.record.updatedAt || b.record.createdAt) - Date.parse(a.record.updatedAt || a.record.createdAt))
    .slice(0, 5);
  const recentMarkup = recent.length ? `<div class="recent-list">${recent.map(({ item, record }) => `<div class="recent-item"><strong>${escapeHtml(moduleTitle(item, record))}</strong><span>${escapeHtml(optionLabel(item.label))} · ${escapeHtml(TEXT.scopeLabel(record.series || "shared"))}</span></div>`).join("")}</div>` : `<p class="record-summary">${escapeHtml(TEXT.noRecent)}</p>`;

  mainContent.innerHTML = `
    <div class="page-head"><div><div class="page-kicker">CARTHAGO ONE · ${escapeHtml(t("CENTRE DE PRODUCTION", "PRODUCTION DESK"))}</div><h1 class="page-title">${escapeHtml(TEXT.dashboard)}</h1><p class="page-description">${escapeHtml(TEXT.dashboardDescription)}</p></div><span class="draft-pill">${escapeHtml(persistenceBlocked ? TEXT.localBlocked : TEXT.localOnly)}</span></div>
    <section class="dash-kpis" aria-label="${escapeHtml(t("Indicateurs du projet", "Project indicators"))}">
      <div class="kpi-card"><span class="kpi-value">${seriesData.length}</span><span class="kpi-label">${escapeHtml(TEXT.seriesPlural)}</span></div>
      <div class="kpi-card"><span class="kpi-value">${totalEpisodes}</span><span class="kpi-label">${escapeHtml(TEXT.totalEpisodes)}</span></div>
      <div class="kpi-card"><span class="kpi-value">${characterCount}</span><span class="kpi-label">${escapeHtml(TEXT.people)}</span></div>
      <div class="kpi-card"><span class="kpi-value">${assetCount}</span><span class="kpi-label">${escapeHtml(TEXT.assets)}</span></div>
    </section>
    <div class="dashboard-grid">
      <section class="dashboard-panel"><h2 class="section-title">${escapeHtml(t("Trois espaces de série", "Three series workspaces"))}</h2><div class="series-overview">${cards}</div></section>
      <section class="dashboard-panel"><h2 class="section-title">${escapeHtml(TEXT.filledCards)}</h2><div class="module-status-list">${moduleRows}</div></section>
    </div>
    <div class="dashboard-grid" style="margin-top:14px">
      <section class="dashboard-panel"><h2 class="section-title">${escapeHtml(TEXT.recent)}</h2>${recentMarkup}</section>
      <section><div class="library-callout"><strong>${escapeHtml(TEXT.historicalLibrary)}</strong><p>${escapeHtml(TEXT.libraryCopy)}</p><button type="button" data-open-scope="shared" data-open-module="research" class="button-secondary small-button" style="margin-top:12px">${escapeHtml(t("Ouvrir la bibliothèque", "Open library"))} →</button></div></section>
    </div>`;
}

function currentStatusLabel(value) {
  const field = MODULES.find((item) => item.fields.some((candidate) => candidate.key === "status"))?.fields.find((item) => item.key === "status");
  return field?.options?.find((option) => option.value === value)?.[lang] || value || t("Sans état", "No status");
}

function fieldValueLabel(definition, key, value) {
  const field = definition.fields.find((item) => item.key === key);
  if (field?.options) return optionLabel(field.options.find((item) => item.value === String(value))) || String(value || "");
  return String(value ?? "");
}

function recordSummary(definition, record) {
  return definition.listFields.filter((key) => key !== definition.titleField).map((key) => {
    const value = record[key];
    return value ? `${optionLabel(definition.fields.find((item) => item.key === key)?.label) || definition.fields.find((item) => item.key === key)?.label?.[lang] || key}: ${fieldValueLabel(definition, key, value)}` : "";
  }).filter(Boolean).slice(0, 3).join(" · ");
}

function safeImageUrl(value = "") {
  const raw = String(value).trim();
  if (raw.startsWith("/assets/") && !raw.startsWith("//") && !raw.includes("..")) return raw;
  try {
    const url = new URL(raw);
    return url.protocol === "https:" ? url.href : "";
  } catch {
    return "";
  }
}

function safeExternalUrl(value = "") {
  try {
    const url = new URL(String(value).trim());
    return url.protocol === "https:" ? url.href : "";
  } catch {
    return "";
  }
}

function renderReferenceImage(record) {
  const imageUrl = safeImageUrl(record.imageUrl);
  if (!imageUrl) return "";
  const sourceUrl = safeExternalUrl(record.imageSourceUrl);
  const licenseUrl = safeExternalUrl(record.imageLicenseUrl);
  const sourceTitle = record.imageSourceTitle || t("Page source", "Source page");
  const licenseText = record.imageLicense || t("Licence non renseignée", "License not provided");
  return `<figure class="record-reference-image"><img src="${escapeHtml(imageUrl)}" alt="${escapeHtml(record.imageAlt || record.subject || record.assetName || sourceTitle)}" loading="lazy" decoding="async"/><figcaption>${sourceUrl ? `<a class="image-source-link" href="${escapeHtml(sourceUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(sourceTitle)} ↗</a>` : `<span class="image-source-link">${escapeHtml(sourceTitle)}</span>`}<p class="image-credit"><strong>${escapeHtml(t("Crédit", "Credit"))} :</strong> ${escapeHtml(record.imageCredit || t("À compléter", "To be completed"))}</p><p class="image-license"><strong>${escapeHtml(t("Licence", "License"))} :</strong> ${licenseUrl ? `<a href="${escapeHtml(licenseUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(licenseText)}</a>` : escapeHtml(licenseText)}</p>${record.imageHistoricalFit ? `<p class="image-historical-fit">${escapeHtml(record.imageHistoricalFit)}</p>` : ""}${record.imageChanges ? `<small class="image-changes">${escapeHtml(record.imageChanges)}</small>` : ""}</figcaption></figure>`;
}

function renderModule(moduleId) {
  const definition = getModule(moduleId);
  if (!definition) return renderDashboard();
  const rows = getScopedRecords(store, moduleId, currentScope);
  const needle = normalize(currentSearch.trim());
  const filtered = rows.filter((record) => {
    const matchesSearch = !needle || normalize(Object.values(record).join(" ")).includes(needle);
    const matchesStatus = currentStatus === "all" || record.status === currentStatus;
    return matchesSearch && matchesStatus;
  });
  const episodeOrder = (record) => Number.isFinite(Number(record.displayOrder)) ? Number(record.displayOrder) : Number(record.episodeNumber) || 0;
  const sorted = filtered.sort(moduleId === "episodes"
    ? (a, b) => Number(a.series) - Number(b.series) || episodeOrder(a) - episodeOrder(b) || Number(a.episodeNumber) - Number(b.episodeNumber)
    : (a, b) => moduleTitle(definition, a).localeCompare(moduleTitle(definition, b), lang));
  const recordMarkup = sorted.length ? sorted.map((record) => {
    const title = moduleTitle(definition, record);
    const summary = recordSummary(definition, record);
    const status = record.status || "draft";
    const image = ["props", "research"].includes(moduleId) ? renderReferenceImage(record) : "";
    const seriesEpisodes = moduleId === "episodes" ? store.records.episodes.filter((item) => item.series === record.series).sort((a, b) => episodeOrder(a) - episodeOrder(b) || Number(a.episodeNumber) - Number(b.episodeNumber)) : [];
    const episodeIndex = seriesEpisodes.findIndex((item) => item.id === record.id);
    const movementDisabled = Boolean(currentSearch.trim()) || currentStatus !== "all";
    const moveControls = moduleId === "episodes" ? `<button class="button-secondary small-button" type="button" data-move-episode="-1" data-id="${escapeHtml(record.id)}" aria-label="${escapeHtml(TEXT.moveUp)}" title="${escapeHtml(TEXT.moveUp)}" ${movementDisabled || episodeIndex <= 0 ? "disabled" : ""}>${escapeHtml(TEXT.moveUp)}</button><button class="button-secondary small-button" type="button" data-move-episode="1" data-id="${escapeHtml(record.id)}" aria-label="${escapeHtml(TEXT.moveDown)}" title="${escapeHtml(TEXT.moveDown)}" ${movementDisabled || episodeIndex === seriesEpisodes.length - 1 ? "disabled" : ""}>${escapeHtml(TEXT.moveDown)}</button>` : "";
    return `<article class="record-row${image ? " record-with-image" : ""}">${image}<div class="record-main"><span class="record-eyebrow">${escapeHtml(TEXT.scopeLabel(record.series || "shared"))}</span><h2 class="record-title">${escapeHtml(title)}</h2><p class="record-summary">${escapeHtml(summary || definition.description[lang])}</p><div class="record-meta"><span class="status-tag" data-status="${escapeHtml(status)}">${escapeHtml(currentStatusLabel(status))}</span>${record.historicalStatus ? `<span class="scope-tag">${escapeHtml(fieldValueLabel(definition, "historicalStatus", record.historicalStatus))}</span>` : ""}</div></div><div class="record-actions">${moveControls}<button class="button-secondary small-button" type="button" data-edit="${escapeHtml(record.id)}">${escapeHtml(TEXT.edit)}</button><button class="button-danger small-button" type="button" data-delete="${escapeHtml(record.id)}">${escapeHtml(TEXT.delete)}</button></div></article>`;
  }).join("") : `<div class="empty-state"><strong>${escapeHtml(TEXT.noResultsTitle)}</strong><p>${escapeHtml(TEXT.noResultsText)}</p><button class="button-primary" type="button" data-add-record>${escapeHtml(TEXT.addFirst)}</button></div>`;
  const libraryNotice = moduleId === "props" ? `<aside class="weapon-library-notice"><strong>${escapeHtml(t("Repères d’usage", "Reference guide"))}</strong><p>${escapeHtml(TEXT.weaponLibraryNotice)}</p><a href="/assets/weapons/ATTRIBUTIONS.md" target="_blank" rel="noopener noreferrer">${escapeHtml(t("Voir le registre complet des crédits et licences", "View the complete credits and licenses register"))} ↗</a></aside>` : "";

  mainContent.innerHTML = `
    <div class="page-kicker">${escapeHtml(t("ESPACE", "WORKSPACE"))} · ${escapeHtml(TEXT.scopeLabel(currentScope))}</div>
    <div class="page-head"><div><h1 class="page-title">${escapeHtml(optionLabel(definition.label))}</h1><p class="page-description">${escapeHtml(definition.description[lang])}</p></div><button class="button-primary" type="button" data-add-record>${escapeHtml(TEXT.newRecord)}</button></div>
    ${libraryNotice}
    <div class="module-toolbar"><div class="filter-group"><input class="search-input" id="record-search" type="search" value="${escapeHtml(currentSearch)}" placeholder="${escapeHtml(TEXT.search)}" aria-label="${escapeHtml(TEXT.search)}"/><select class="filter-select" id="status-filter" aria-label="${escapeHtml(TEXT.allStatuses)}"><option value="all">${escapeHtml(TEXT.allStatuses)}</option>${["draft", "planned", "in_progress", "ready", "blocked", "done", "archived"].map((status) => `<option value="${status}" ${currentStatus === status ? "selected" : ""}>${escapeHtml(currentStatusLabel(status))}</option>`).join("")}</select></div><span class="record-count">${escapeHtml(TEXT.found(filtered.length))} · ${rows.length} ${escapeHtml(t("dans l’espace", "in workspace"))}</span></div>
    <div class="record-list">${recordMarkup}</div>`;

  $("#record-search", mainContent)?.addEventListener("input", (event) => { currentSearch = event.target.value; renderModule(moduleId); const input = $("#record-search", mainContent); input?.focus(); input?.setSelectionRange(currentSearch.length, currentSearch.length); });
  $("#status-filter", mainContent)?.addEventListener("change", (event) => { currentStatus = event.target.value; renderModule(moduleId); });
}

function render() {
  renderNav();
  if (currentModule === "dashboard") renderDashboard();
  else renderModule(currentModule);
  scopeSelect.value = currentScope;
}

function defaultFieldValue(definition, item) {
  if (item.key === "series") {
    if (definition.id === "research") return "shared";
    if (["1", "2", "3"].includes(currentScope)) return currentScope;
    return "1";
  }
  if (item.key === "status") return "draft";
  if (item.key === "historicalStatus") return "to_review";
  if (item.key === "safetyStatus") return "not_checked";
  if (item.type === "number") return "";
  return "";
}

function renderInput(item, value, id) {
  const label = item.label[lang];
  const required = item.required ? "required" : "";
  const wide = item.type === "textarea" ? "wide" : "";
  if (item.type === "textarea") return `<label class="prod-field ${wide}" for="${id}"><span>${escapeHtml(label)}${item.required ? " *" : ""}</span><textarea id="${id}" name="${escapeHtml(item.key)}" rows="3" ${required}>${escapeHtml(value)}</textarea></label>`;
  if (item.type === "select") {
    const options = (item.options || []).map((option) => `<option value="${escapeHtml(option.value)}" ${String(value) === option.value ? "selected" : ""}>${escapeHtml(optionLabel(option))}</option>`).join("");
    return `<label class="prod-field" for="${id}"><span>${escapeHtml(label)}${item.required ? " *" : ""}</span><select id="${id}" name="${escapeHtml(item.key)}" ${required}>${options}</select></label>`;
  }
  const type = ["number", "date"].includes(item.type) ? item.type : "text";
  const step = type === "number" ? "step=\"any\"" : "";
  return `<label class="prod-field" for="${id}"><span>${escapeHtml(label)}${item.required ? " *" : ""}</span><input id="${id}" name="${escapeHtml(item.key)}" type="${type}" value="${escapeHtml(value)}" ${step} ${required}/></label>`;
}

function openEditor(moduleId, recordId = null) {
  const definition = getModule(moduleId);
  const record = recordId ? store.records[moduleId].find((item) => item.id === recordId) : null;
  if (!definition || (recordId && !record)) return;
  if (typeof dialog.showModal !== "function") {
    showToast(TEXT.unsupported, true);
    return;
  }
  const fields = definition.fields.map((item, index) => {
    const value = record?.[item.key] ?? defaultFieldValue(definition, item);
    return renderInput(item, value, `field-${moduleId}-${index}`);
  }).join("");
  dialog.innerHTML = `<form method="dialog" id="record-form" class="dialog-inner"><div class="dialog-head"><div><h2 id="dialog-title">${escapeHtml(record ? TEXT.editTitle : TEXT.addTitle)} · ${escapeHtml(optionLabel(definition.label))}</h2><p>${escapeHtml(TEXT.formNote)}</p></div><button class="dialog-close" type="button" data-close-dialog aria-label="${escapeHtml(TEXT.cancel)}">×</button></div><div class="form-grid">${fields}</div><div class="dialog-actions"><button class="button-danger small-button" type="button" data-dialog-delete ${record ? "" : "hidden"}>${escapeHtml(TEXT.delete)}</button><div class="dialog-actions-right"><button class="button-secondary" type="button" data-close-dialog>${escapeHtml(TEXT.cancel)}</button><button class="button-primary" type="submit">${escapeHtml(record ? TEXT.save : TEXT.create)}</button></div></div></form>`;
  const form = $("#record-form", dialog);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!form.reportValidity()) {
      showToast(TEXT.required, true);
      return;
    }
    const values = {};
    for (const item of definition.fields) {
      const control = form.elements.namedItem(item.key);
      const value = control?.value ?? "";
      values[item.key] = item.type === "number" && value !== "" ? Number(value) : value;
    }
    const next = record ? updateRecord(store, moduleId, record.id, values) : createRecord(store, moduleId, values);
    if (persist(next)) dialog.close();
  });
  $("[data-close-dialog]", dialog).forEach((button) => button.addEventListener("click", () => dialog.close()));
  const deleteButton = $("[data-dialog-delete]", dialog);
  if (deleteButton && record) deleteButton.addEventListener("click", () => removeRecord(moduleId, record.id));
  dialog.showModal();
}

function removeRecord(moduleId, recordId) {
  if (!window.confirm(TEXT.confirmDelete)) return;
  try {
    const next = deleteRecord(store, moduleId, recordId);
    if (persist(next)) dialog.open && dialog.close();
  } catch (error) {
    showToast(error.message, true);
  }
}

function exportData() {
  try {
    const blob = new Blob([JSON.stringify(exportBackup(store), null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `carthago-one-production-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    showToast(TEXT.exported);
  } catch (error) {
    showToast(error.message || TEXT.storageError, true);
  }
}

async function importData(file) {
  if (!file) return;
  if (file.size > 10 * 1024 * 1024) {
    showToast(TEXT.importSize, true);
    return;
  }
  if (!window.confirm(TEXT.importConfirm)) return;
  try {
    const candidate = parseBackup(await file.text());
    store = saveStore(localStorage, candidate);
    persistenceBlocked = false;
    currentModule = "dashboard";
    currentScope = "all";
    currentSearch = "";
    currentStatus = "all";
    render();
    showToast(TEXT.imported);
  } catch (error) {
    showToast(error.message || TEXT.invalidFile, true);
  }
}

function navigate(moduleId, scope = currentScope) {
  currentModule = getModule(moduleId) || moduleId === "dashboard" ? moduleId : "dashboard";
  currentScope = scope;
  currentSearch = "";
  currentStatus = "all";
  render();
  const url = new URL(window.location.href);
  url.searchParams.set("module", currentModule);
  url.searchParams.set("scope", currentScope);
  history.replaceState({}, "", url);
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function bindEvents() {
  moduleNav.addEventListener("click", (event) => {
    const button = event.target.closest("[data-module]");
    if (button) navigate(button.dataset.module);
  });
  scopeSelect.addEventListener("change", () => {
    currentScope = scopeSelect.value;
    currentSearch = "";
    currentStatus = "all";
    render();
  });
  mainContent.addEventListener("click", (event) => {
    const add = event.target.closest("[data-add-record]");
    if (add) return openEditor(currentModule);
    const edit = event.target.closest("[data-edit]");
    if (edit) return openEditor(currentModule, edit.dataset.edit);
    const remove = event.target.closest("[data-delete]");
    if (remove) return removeRecord(currentModule, remove.dataset.delete);
    const move = event.target.closest("[data-move-episode]");
    if (move) return persist(moveEpisode(store, move.dataset.id, Number(move.dataset.moveEpisode)));
    const jump = event.target.closest("[data-open-module]");
    if (jump) navigate(jump.dataset.openModule, jump.dataset.openScope || currentScope);
  });
  $("#export-data").addEventListener("click", exportData);
  $("#import-file").addEventListener("change", async (event) => {
    await importData(event.target.files?.[0]);
    event.target.value = "";
  });
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
}

function start() {
  initStore();
  const params = new URLSearchParams(window.location.search);
  const savedModule = params.get("module");
  const savedScope = params.get("scope");
  if (savedModule && (savedModule === "dashboard" || getModule(savedModule))) currentModule = savedModule;
  if (["all", "shared", "1", "2", "3"].includes(savedScope)) currentScope = savedScope;
  bindEvents();
  render();
}

start();
