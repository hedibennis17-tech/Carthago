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
import { checkSession, createRemoteRecord, deleteRemoteRecord, importRemoteBackup, loadRemoteStore, login, logout, updateRemoteRecord } from "./admin-api.js";
import { upload } from "@vercel/blob/client";
import { compareEpisodeRecords, sortRecordsBySeries } from "./record-order.js";
import { addStoryboardScene, deleteStoryboardShot, duplicateStoryboardShot, parseScript, parseJsonArray, syncStoryboardAnalysis } from "./script-studio.js";
import { createRemoteRelation, listRemoteRelations } from "./admin-api.js";
import { filterGoogleServices, renderGoogleServicesCards } from "./google-services-view.js";
import { EPISODE_STORY_CATEGORIES } from "./episode-story-import.js";

const lang = document.documentElement.lang === "en" ? "en" : "fr";
const $ = (selector, root = document) => root.querySelector(selector);
const escapeHtml = (value = "") => String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
const t = (fr, en) => (lang === "fr" ? fr : en);
const normalize = (value) => String(value ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase(lang);

const TEXT = {
  dashboard: t("Tableau de bord", "Dashboard"),
  dashboardDescription: t("Vue d’ensemble des productions et des fiches synchronisées avec la base de production.", "Overview of production and records synchronized with the production database."),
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
  importEpisodeStory: t("Importer une histoire JSON ou TXT", "Import story from JSON or TXT"),
  episodeStoryImportHelp: t("Choisis un fichier puis clique sur « Analyser et extraire » : les champs reconnus seront remplis sans sauvegarde. Vérifie-les puis enregistre la fiche.", "Choose a file and click “Analyze and extract”: recognized fields will be filled without saving. Review them, then save the record."),
  analyzeEpisodeStory: t("Analyser et extraire", "Analyze and extract"),
  analyzingEpisodeStory: t("Analyse en cours…", "Analyzing…"),
  dismissEpisodeStory: t("Fermer l’aperçu", "Close preview"),
  episodeStoryImported: t("JSON analysé : les champs reconnus sont remplis dans le formulaire, sans sauvegarde. Vérifie-les avant d’enregistrer.", "JSON analyzed: recognized fields are filled in the form, without saving. Review them before saving."),
  episodeStoryTextImported: t("TXT analysé et rubriques classées dans le formulaire, sans sauvegarde. Le texte intégral est conservé comme récit original.", "TXT analyzed and headings mapped into the form, without saving. The full text is kept as the original story."),
  episodeStoryTextPlain: t("TXT conservé dans « Récit original intégral », sans rubriques reconnues à classer. Utilise les en-têtes du modèle TXT pour remplir les autres champs.", "TXT kept in “Original story”, with no recognized headings to map. Use the TXT template headings to fill the other fields."),
  episodeStoryDiagnosticUnavailable: t("L’endpoint de diagnostic n’a pas répondu. Aucun champ n’a été appliqué; réessaie lorsque la connexion au serveur est rétablie.", "The diagnostic endpoint did not respond. No fields were applied; retry when the server connection is restored."),
  createScript: t("Créer un scénario", "Create screenplay"),
  openScript: t("Ouvrir le scénario", "Open screenplay"),
  moveUp: t("↑ Monter", "↑ Move up"),
  moveDown: t("↓ Descendre", "↓ Move down"),
  create: t("Créer la fiche", "Create record"),
  save: t("Enregistrer les modifications", "Save changes"),
  cancel: t("Annuler", "Cancel"),
  addTitle: t("Nouvelle fiche", "New record"),
  editTitle: t("Modifier la fiche", "Edit record"),
  required: t("Les champs obligatoires doivent être remplis.", "Required fields must be completed."),
  confirmDelete: t("Supprimer cette fiche de la base de production ? Cette action ne peut pas être annulée.", "Delete this record from the production database? This cannot be undone."),
  saved: t("Modifications synchronisées avec la base de production.", "Changes synchronized with the production database."),
  imported: t("Sauvegarde fusionnée avec la base. Les fiches déjà présentes n’ont pas été écrasées.", "Backup merged into the database. Existing records were not overwritten."),
  exported: t("Sauvegarde JSON téléchargée.", "JSON backup downloaded."),
  invalidFile: t("Fichier invalide ou version de sauvegarde non reconnue.", "Invalid file or unsupported backup version."),
  storageError: t("Le navigateur ne peut pas enregistrer ces données. Vérifie l’espace disponible et exporte une sauvegarde.", "The browser could not save these data. Check available storage and export a backup."),
  noData: t("Base distante vide; les données de départ restent locales tant qu’elles ne sont pas importées.", "Remote database is empty; starter data remains local until explicitly imported."),
  adminSession: t("Session administrateur sécurisée", "Secure administrator session"),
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
  uploadButton: t("Choisir un fichier à téléverser", "Choose a file to upload"),
  uploadStarting: t("Préparation du téléversement…", "Preparing upload…"),
  uploadComplete: t("Téléversé. Enregistre la fiche pour publier ce média.", "Uploaded. Save the record to publish this media."),
  characterImageComplete: t("Portrait recadré en 200 × 200 px et téléversé. Enregistre la fiche pour le publier.", "Portrait cropped to 200 × 200 px and uploaded. Save the record to publish it."),
  characterImageCropping: t("Recadrage du portrait en 200 × 200 px…", "Cropping portrait to 200 × 200 px…"),
  storyboardImageComplete: t("Image téléversée. Enregistre le storyboard pour la rattacher au plan.", "Image uploaded. Save the storyboard to attach it to this shot."),
  uploadFailed: t("Échec du téléversement :", "Upload failed:"),
  uploadFileType: t("Format refusé. Images : JPEG, PNG, WebP, AVIF. Vidéos : MP4, WebM, MOV.", "Unsupported format. Images: JPEG, PNG, WebP, AVIF. Videos: MP4, WebM, MOV."),
  uploadTooLarge: t("Fichier trop volumineux (20 Mo pour une image, 200 Mo pour une vidéo).", "File too large (20 MB for an image, 200 MB for a video)."),
  uploadPublicWarning: t("Stockage Blob à URL publique : téléverse uniquement des images partageables. Aucun document, visage, site sensible ou contenu confidentiel.", "Blob storage URLs are public: upload only shareable images. No documents, faces, sensitive locations, or confidential content."),
  uploadInProgress: t("Attends la fin du téléversement avant d’enregistrer.", "Wait for the upload to finish before saving."),
  duplicateEpisode: t("Ce numéro d’épisode existe déjà dans cette série.", "This episode number already exists in this series."),
  mediaPreview: t("L’aperçu du média apparaîtra ici.", "The media preview will appear here."),
  productionModules: t("Modules de production", "Production modules"),
  found: (count) => t(`${count} fiche${count === 1 ? "" : "s"}`, `${count} record${count === 1 ? "" : "s"}`),
  formNote: t("Les modifications sont enregistrées dans la base de production authentifiée.", "Changes are saved to the authenticated production database."),
  importConfirm: t("Fusionner cette sauvegarde dans la base ? Les identifiants déjà présents seront ignorés, jamais écrasés.", "Merge this backup into the database? Existing IDs will be skipped, never overwritten."),
  importSize: t("La sauvegarde dépasse la taille maximale de 10 Mo.", "The backup exceeds the 10 MB file-size limit."),
  unsupported: t("Ce navigateur ne prend pas en charge les fenêtres de formulaire. Essaie un navigateur récent.", "This browser does not support the form dialog. Try a recent browser."),
  weaponLibraryNotice: t("Bibliothèque visuelle uniquement : ces images montrent des objets de collection ou des reconstitutions libres, pas un stock d’armes de plateau. Crédits, licences et limites chronologiques sont indiqués sur chaque fiche. Aucune scène précise n’est affectée. Des lacunes restent sans image libre de provenance vérifiée : armes puniques/libyennes spécifiques, équipement numide, arcs et flèches, funda elle-même, verutum, phalarica, sarissa, dory complet et plusieurs types de boucliers.", "Visual library only: these images show collection objects or openly licensed reconstructions, not an inventory of set weapons. Each record lists credits, licenses, and chronological limits. No specific scene is assigned. Some gaps remain without a verified openly reusable image: specifically Punic/Libyan weapons, Numidian equipment, bows and arrows, the sling itself, verutum, phalarica, sarissa, a complete dory, and several shield types."),
  googleServices: t("Services Google", "Google services"),
  googleServicesDescription: t("Répertoire informatif des outils Google et des flux possibles pour CARTHAGO ONE.", "Informational directory of Google tools and possible CARTHAGO ONE workflows."),
  googleServicesNotice: t("Aucune intégration Google n’est connectée à CARTHAGO ONE. Ce répertoire est en lecture seule; aucun compte, API ou service payant n’est activé.", "No Google integration is connected to CARTHAGO ONE. This directory is read-only; no account, API, or paid service is enabled."),
  googleColabNotice: t("Google Colab est inclus dans votre avantage AI Pro. Utilisez les ressources incluses réellement disponibles : aucun GPU payant ni unité de calcul payante n’est requis ou activé.", "Google Colab is included with your AI Pro benefit. Use included resources that are actually available: no paid GPU or paid compute unit is required or enabled."),
  googleServicesSearch: t("Rechercher un service Google…", "Search Google services…"),
  googleServicesNoResults: t("Aucun service Google ne correspond à cette recherche.", "No Google service matches this search."),
  googleServicesFound: (count) => t(`${count} service${count === 1 ? "" : "s"} Google`, `${count} Google service${count === 1 ? "" : "s"}`),
};

let store;
let currentModule = "dashboard";
let currentScope = "all";
let currentSearch = "";
let currentStatus = "all";
let toastTimer;
let localRecoveryReady = true;
let localRecoverySource = null;
let scriptStudioTab = "scenario";
let scriptStudioEpisodeId = "";
let studioUploadsInProgress = 0;

const moduleNav = $("#module-nav");
const scopeSelect = $("#series-scope");
const mainContent = $("#main-content");
const dialog = $("#editor-dialog");
const toast = $("#toast");
const loginPanel = $("#admin-login");
const workspacePanel = $("#admin-workspace");
const loginForm = $("#admin-login-form");
const LOCAL_RECOVERY_DB = "carthago-one-admin-recovery-v1";
const LOCAL_RECOVERY_STORE = "snapshots";
const LOCAL_RECOVERY_KEY = "pre-neon-switch";
const LOCAL_RECOVERY_MARKER = "carthago-one.local-recovery-archived.v1";

function storeLocalRecoverySnapshot(rawStore) {
  if (!rawStore) return Promise.resolve(true);
  if (!globalThis.indexedDB) return Promise.resolve(false);
  return new Promise((resolve) => {
    let request;
    try { request = indexedDB.open(LOCAL_RECOVERY_DB, 1); }
    catch { resolve(false); return; }
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(LOCAL_RECOVERY_STORE)) db.createObjectStore(LOCAL_RECOVERY_STORE, { keyPath: "key" });
    };
    request.onerror = () => resolve(false);
    request.onsuccess = () => {
      const db = request.result;
      let transaction;
      try {
        transaction = db.transaction(LOCAL_RECOVERY_STORE, "readwrite");
        transaction.objectStore(LOCAL_RECOVERY_STORE).put({ key: LOCAL_RECOVERY_KEY, archivedAt: new Date().toISOString(), rawStore });
      } catch { db.close(); resolve(false); return; }
      transaction.oncomplete = () => {
        db.close();
        try { localStorage.setItem(LOCAL_RECOVERY_MARKER, "saved"); } catch { /* The IndexedDB copy is already durable. */ }
        resolve(true);
      };
      transaction.onerror = transaction.onabort = () => { db.close(); resolve(false); };
    };
  });
}

function readLocalRecoverySnapshot() {
  if (!globalThis.indexedDB) return Promise.resolve(null);
  return new Promise((resolve) => {
    let request;
    try { request = indexedDB.open(LOCAL_RECOVERY_DB, 1); }
    catch { resolve(null); return; }
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(LOCAL_RECOVERY_STORE)) db.createObjectStore(LOCAL_RECOVERY_STORE, { keyPath: "key" });
    };
    request.onerror = () => resolve(null);
    request.onsuccess = () => {
      const db = request.result;
      const transaction = db.transaction(LOCAL_RECOVERY_STORE, "readonly");
      const get = transaction.objectStore(LOCAL_RECOVERY_STORE).get(LOCAL_RECOVERY_KEY);
      get.onsuccess = () => { const value = get.result?.rawStore || null; db.close(); resolve(value); };
      get.onerror = () => { db.close(); resolve(null); };
    };
  });
}

function showToast(message, isError = false) {
  toast.textContent = message;
  toast.hidden = false;
  toast.classList.toggle("error", isError);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.hidden = true; }, 5200);
}

async function persist(next, message = TEXT.saved) {
  const previous = store;
  try {
    if (!localRecoveryReady) {
      localRecoveryReady = await storeLocalRecoverySnapshot(localRecoverySource);
      if (!localRecoveryReady) throw new Error(t("La sauvegarde automatique locale n’a pas abouti; aucune modification n’a été envoyée.", "Automatic local recovery could not be saved; no changes were sent."));
    }
    for (const { id: moduleId } of MODULES) {
      const before = new Map(previous.records[moduleId].map((record) => [record.id, record]));
      const after = new Map(next.records[moduleId].map((record) => [record.id, record]));
      for (const [id, record] of after) {
        const old = before.get(id);
        if (!old) await createRemoteRecord(moduleId, record);
        else if (JSON.stringify(old) !== JSON.stringify(record)) {
          try { await updateRemoteRecord(moduleId, record); }
          catch (error) {
            if (!/introuvable|not found/i.test(error.message)) throw error;
            await createRemoteRecord(moduleId, record);
          }
        }
      }
      for (const id of before.keys()) {
        if (!after.has(id)) {
          try { await deleteRemoteRecord(moduleId, id); }
          catch (error) { if (!/introuvable|not found/i.test(error.message)) throw error; }
        }
      }
    }
    store = saveStore(localStorage, next);
    render();
    showToast(message);
    return true;
  } catch (error) {
    showToast(`${t("Échec de synchronisation :", "Sync failed:")} ${error.message}`, true);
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
  const rows = [{ id: "dashboard", label: { fr: TEXT.dashboard, en: TEXT.dashboard }, count: null }, ...MODULES, { id: "google_services", label: { fr: TEXT.googleServices, en: TEXT.googleServices }, count: null }];
  moduleNav.innerHTML = rows.map((item, index) => {
    const label = item.id === "dashboard" ? TEXT.dashboard : optionLabel(item.label);
    const count = item.id === "dashboard" || item.id === "google_services" ? null : moduleCount(item.id);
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
    <div class="page-head"><div><div class="page-kicker">CARTHAGO ONE · ${escapeHtml(t("CENTRE DE PRODUCTION", "PRODUCTION DESK"))}</div><h1 class="page-title">${escapeHtml(TEXT.dashboard)}</h1><p class="page-description">${escapeHtml(TEXT.dashboardDescription)}</p></div><span class="draft-pill">${escapeHtml(TEXT.adminSession)}</span></div>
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

function updateGoogleServicesResults() {
  const list = $("#google-services-list", mainContent);
  if (list) list.innerHTML = renderGoogleServicesCards(currentSearch, lang, TEXT.googleServicesNoResults);
  const count = $("#google-services-count", mainContent);
  if (count) count.textContent = TEXT.googleServicesFound(filterGoogleServices(currentSearch, lang).length);
}

function renderGoogleServices() {
  mainContent.innerHTML = `
    <div class="page-head"><div><div class="page-kicker">CARTHAGO ONE · ${escapeHtml(t("CENTRE DE PRODUCTION", "PRODUCTION DESK"))}</div><h1 class="page-title">${escapeHtml(TEXT.googleServices)}</h1><p class="page-description">${escapeHtml(TEXT.googleServicesDescription)}</p></div><span class="draft-pill">${escapeHtml(t("LECTURE SEULE", "READ ONLY"))}</span></div>
    <section class="google-services-notice" role="note"><strong>${escapeHtml(t("État de connexion", "Connection status"))}</strong><p>${escapeHtml(TEXT.googleServicesNotice)}</p><p class="google-colab-note">${escapeHtml(TEXT.googleColabNotice)}</p></section>
    <div class="google-services-toolbar"><label for="google-services-search">${escapeHtml(TEXT.googleServicesSearch)}</label><input id="google-services-search" data-google-services-search type="search" class="search-input" autocomplete="off"/><span id="google-services-count" class="record-count"></span></div>
    <div id="google-services-list" class="google-services-grid" aria-live="polite"></div>`;
  $("#google-services-search", mainContent).value = currentSearch;
  updateGoogleServicesResults();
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

async function squareCharacterPortrait(file) {
  const bitmap = await createImageBitmap(file);
  try {
    const size = 200;
    const scale = Math.max(size / bitmap.width, size / bitmap.height);
    const width = Math.round(bitmap.width * scale);
    const height = Math.round(bitmap.height * scale);
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Impossible de préparer le portrait.");
    context.fillStyle = "#f3f0e8";
    context.fillRect(0, 0, size, size);
    context.drawImage(bitmap, (size - width) / 2, (size - height) / 2, width, height);
    const blob = await new Promise((resolve, reject) => canvas.toBlob((result) => result ? resolve(result) : reject(new Error("Le recadrage du portrait a échoué.")), "image/jpeg", 0.9));
    const baseName = String(file.name || "portrait").replace(/\.[^.]+$/, "");
    return new File([blob], `${baseName}-200x200.jpg`, { type: "image/jpeg", lastModified: Date.now() });
  } finally {
    bitmap.close?.();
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
  const sorted = moduleId === "episodes"
    ? filtered.sort(compareEpisodeRecords)
    : moduleId === "characters"
      ? [...filtered].sort((a, b) => String(a.camp || "").localeCompare(String(b.camp || ""), lang) || String(a.roleLevel || "").localeCompare(String(b.roleLevel || ""), lang) || moduleTitle(definition, a).localeCompare(moduleTitle(definition, b), lang))
      : sortRecordsBySeries(filtered, (record) => moduleTitle(definition, record), lang);
  const recordMarkup = sorted.length ? sorted.map((record, index) => {
    const title = moduleTitle(definition, record);
    const summary = recordSummary(definition, record);
    const status = record.status || "draft";
    const image = ["props", "research"].includes(moduleId) ? renderReferenceImage(record) : moduleId === "characters" && safeImageUrl(record.imageUrl)
      ? `<figure class="record-character-image"><img src="${escapeHtml(safeImageUrl(record.imageUrl))}" alt="${escapeHtml(record.imageAlt || record.name)}" loading="lazy" decoding="async"/></figure>` : "";
    const groupHeading = moduleId === "characters" && (index === 0 || String(sorted[index - 1].camp || "").trim() !== String(record.camp || "").trim())
      ? `<h2 class="admin-character-camp-heading">${escapeHtml(record.camp || t("Camp à préciser", "Side to specify"))}<small>${sorted.filter((item) => String(item.camp || "").trim() === String(record.camp || "").trim()).length} ${escapeHtml(t("personnage(s)", "character(s)"))}</small></h2>` : "";
    const seriesEpisodes = moduleId === "episodes" ? store.records.episodes.filter((item) => String(item.series) === String(record.series)).sort(compareEpisodeRecords) : [];
    const episodeIndex = seriesEpisodes.findIndex((item) => item.id === record.id);
    const movementDisabled = Boolean(currentSearch.trim()) || currentStatus !== "all";
    const moveControls = moduleId === "episodes" ? `<button class="button-secondary small-button" type="button" data-move-episode="-1" data-id="${escapeHtml(record.id)}" aria-label="${escapeHtml(TEXT.moveUp)}" title="${escapeHtml(TEXT.moveUp)}" ${movementDisabled || episodeIndex <= 0 ? "disabled" : ""}>${escapeHtml(TEXT.moveUp)}</button><button class="button-secondary small-button" type="button" data-move-episode="1" data-id="${escapeHtml(record.id)}" aria-label="${escapeHtml(TEXT.moveDown)}" title="${escapeHtml(TEXT.moveDown)}" ${movementDisabled || episodeIndex === seriesEpisodes.length - 1 ? "disabled" : ""}>${escapeHtml(TEXT.moveDown)}</button>` : "";
    const scriptStudioControl = moduleId === "episodes" ? `<button class="button-secondary small-button" type="button" data-open-script-studio="${escapeHtml(record.id)}" data-series="${escapeHtml(record.series)}">${escapeHtml(store.records.script_studio?.some((script) => script.episodeId === record.id) ? TEXT.openScript : TEXT.createScript)}</button>` : "";
    const episodeMarker = moduleId === "episodes" ? `<div class="admin-episode-rank"><strong>${String(record.episodeNumber).padStart(2, "0")}</strong><span>Rang ${episodeIndex + 1} / ${seriesEpisodes.length}</span></div>` : "";
    const characterImageClass = moduleId === "characters" && image ? " record-character-row" : "";
    return `${groupHeading}<article class="record-row${image ? " record-with-image" : ""}${characterImageClass}">${image}<div class="record-main">${episodeMarker}<span class="record-eyebrow">${escapeHtml(TEXT.scopeLabel(record.series || "shared"))}</span><h2 class="record-title">${escapeHtml(title)}</h2><p class="record-summary">${escapeHtml(summary || definition.description[lang])}</p><div class="record-meta"><span class="status-tag" data-status="${escapeHtml(status)}">${escapeHtml(currentStatusLabel(status))}</span>${record.characterType ? `<span class="scope-tag">${escapeHtml(fieldValueLabel(definition, "characterType", record.characterType))}</span>` : record.historicalStatus ? `<span class="scope-tag">${escapeHtml(fieldValueLabel(definition, "historicalStatus", record.historicalStatus))}</span>` : ""}${record.roleLevel ? `<span class="scope-tag">${escapeHtml(fieldValueLabel(definition, "roleLevel", record.roleLevel))}</span>` : ""}</div></div><div class="record-actions">${moveControls}${scriptStudioControl}<button class="button-secondary small-button" type="button" data-edit="${escapeHtml(record.id)}">${escapeHtml(TEXT.edit)}</button><button class="button-danger small-button" type="button" data-delete="${escapeHtml(record.id)}">${escapeHtml(TEXT.delete)}</button></div></article>`;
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

function studioEpisodes() {
  return [...store.records.episodes].sort(compareEpisodeRecords);
}

function studioRecord(episodeId = scriptStudioEpisodeId) {
  return store.records.script_studio.find((record) => record.episodeId === episodeId) || null;
}

function studioDraftFor(episodeId) {
  const record = studioRecord(episodeId);
  return {
    record,
    title: record?.scriptTitle || "",
    text: record?.scriptText || "",
    versions: parseJsonArray(record?.versionsJson),
    analysis: (() => { try { return JSON.parse(record?.analysisJson || "{}"); } catch { return {}; } })(),
    storyboard: parseJsonArray(record?.storyboardJson),
    breakdown: parseJsonArray(record?.breakdownJson),
  };
}

function saveDownload(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const anchor = document.createElement("a");
  anchor.href = url; anchor.download = name; document.body.append(anchor); anchor.click(); anchor.remove(); URL.revokeObjectURL(url);
}

function targetOptions(selectedModule = "") {
  return MODULES.filter(({ id }) => id !== "script_studio").map((module) => `<option value="${escapeHtml(module.id)}" ${module.id === selectedModule ? "selected" : ""}>${escapeHtml(optionLabel(module.label))}</option>`).join("");
}

function targetRecordOptions(moduleId, selectedId = "") {
  const definition = getModule(moduleId);
  return (store.records[moduleId] || []).map((record) => `<option value="${escapeHtml(record.id)}" ${record.id === selectedId ? "selected" : ""}>${escapeHtml(moduleTitle(definition, record))}</option>`).join("");
}

function renderScriptStudio() {
  const episodes = studioEpisodes();
  if (!scriptStudioEpisodeId || !episodes.some((episode) => episode.id === scriptStudioEpisodeId)) scriptStudioEpisodeId = episodes[0]?.id || "";
  const episode = episodes.find((item) => item.id === scriptStudioEpisodeId);
  const draft = studioDraftFor(scriptStudioEpisodeId);
  const tabs = [["scenario", t("Scénario", "Script")], ["storyboard", t("Storyboard", "Storyboard")], ["breakdown", t("Dépouillement", "Breakdown")], ["sync", t("Synchronisation", "Sync")]];
  const episodeOptions = episodes.map((item) => `<option value="${escapeHtml(item.id)}" ${item.id === scriptStudioEpisodeId ? "selected" : ""}>S${escapeHtml(item.series)} · E${String(item.episodeNumber).padStart(2, "0")} — ${escapeHtml(item.title)}</option>`).join("");
  let content = "";
  if (scriptStudioTab === "scenario") {
    content = `<div class="script-editor-toolbar"><label class="prod-field script-episode-select"><span>${escapeHtml(t("Épisode associé", "Linked episode"))}</span><select data-studio-episode>${episodeOptions}</select></label><label class="prod-field script-title-field"><span>${escapeHtml(t("Titre de travail", "Working title"))}</span><input data-studio-title value="${escapeHtml(draft.title || episode?.title || "")}" maxlength="500"/></label></div><label class="prod-field wide script-text-field"><span>${escapeHtml(t("Texte du scénario — espace privé administrateur", "Screenplay text — private admin workspace"))}</span><textarea data-studio-script spellcheck="true" placeholder="${escapeHtml(t("Écris ou colle ici le texte du scénario. L’analyse ne crée que des propositions à vérifier.", "Write or paste the screenplay here. Analysis creates suggestions only."))}">${escapeHtml(draft.text)}</textarea></label><div class="script-actions"><button type="button" class="button-primary" data-studio-save>${escapeHtml(t("Enregistrer le scénario", "Save screenplay"))}</button><button type="button" class="button-secondary" data-studio-version>${escapeHtml(t("Créer une version", "Snapshot version"))}</button><button type="button" class="button-secondary" data-studio-analyze>${escapeHtml(t("Analyser le texte", "Analyze text"))}</button><label class="button-secondary script-import">${escapeHtml(t("Importer TXT", "Import TXT"))}<input type="file" accept=".txt,text/plain" data-studio-import/></label><button type="button" class="button-secondary" data-studio-export>${escapeHtml(t("Exporter TXT", "Export TXT"))}</button></div><p class="script-privacy-note">${escapeHtml(t("Le scénario reste privé et n’est jamais projeté sur la page publique. Les sauvegardes JSON d’administration peuvent contenir ce texte : conserve-les de manière sécurisée.", "The screenplay stays private and is never projected to the public page. Admin JSON backups may contain this text; store them securely."))}</p><section class="script-history"><h2>${escapeHtml(t("Versions enregistrées", "Saved versions"))}</h2>${draft.versions.length ? `<ol>${draft.versions.map((version, index) => `<li><strong>${escapeHtml(version.createdAt || "")}</strong> · ${escapeHtml(version.title || t(`Version ${index + 1}`, `Version ${index + 1}`))} · ${String(version.text || "").length} ${escapeHtml(t("caractères", "characters"))}</li>`).join("")}</ol>` : `<p>${escapeHtml(t("Aucune version sauvegardée pour cet épisode.", "No saved snapshots for this episode."))}</p>`}</section>`;
  } else if (scriptStudioTab === "storyboard") {
    const shots = draft.storyboard;
    content = `<div class="script-editor-toolbar"><label class="prod-field script-episode-select"><span>${escapeHtml(t("Épisode associé", "Linked episode"))}</span><select data-studio-episode>${episodeOptions}</select></label><div><strong>${escapeHtml(episode?.title || "")}</strong><p class="record-summary">${escapeHtml(t("Modifie les champs de chaque plan; les changements sont enregistrés dans le Script Studio de cet épisode.", "Edit each shot's fields; changes are saved to this episode's Script Studio record."))}</p></div></div><div class="storyboard-toolbar"><div><strong>${escapeHtml(t("Blocs du storyboard", "Storyboard blocks"))}</strong><p>${escapeHtml(t("Les numéros de scène et de plan restent modifiables. Les changements synchronisent le storyboard et l’analyse.", "Scene and shot numbers remain editable. Changes synchronize the storyboard and analysis."))}</p></div><button type="button" class="button-primary" data-studio-add-scene>${escapeHtml(t("＋ Ajouter une scène", "＋ Add a scene"))}</button></div>${shots.length ? `<div class="storyboard-list">${shots.map((shot, index) => `<article class="storyboard-card" data-storyboard-card="${index}"><div class="storyboard-shot-heading"><div class="storyboard-shot-fields"><label class="prod-field"><span>${escapeHtml(t("Scène", "Scene"))}</span><input type="number" min="1" step="1" data-shot-field="sceneNumber" value="${escapeHtml(shot.sceneNumber || 1)}"/></label><label class="prod-field"><span>${escapeHtml(t("Plan", "Shot"))}</span><input type="number" min="1" step="1" data-shot-field="shotNumber" value="${escapeHtml(shot.shotNumber || 1)}"/></label><label class="prod-field storyboard-camera-field"><span>${escapeHtml(t("Cadrage / caméra", "Camera direction"))}</span><input type="text" data-shot-field="cameraDirection" value="${escapeHtml(shot.cameraDirection || "")}" placeholder="${escapeHtml(t("Ex. plan large, gros plan…", "e.g. wide shot, close-up…"))}"/></label></div><div class="storyboard-card-actions"><button type="button" class="button-secondary small-button" data-studio-duplicate-shot="${index}">${escapeHtml(t("Dupliquer", "Duplicate"))}</button><button type="button" class="button-danger small-button" data-studio-delete-shot="${index}">${escapeHtml(t("Supprimer", "Delete"))}</button></div></div><label class="prod-field"><span>${escapeHtml(t("Extrait du scénario", "Script excerpt"))}</span><textarea data-shot-field="sourceExcerpt" rows="2">${escapeHtml(shot.sourceExcerpt || "")}</textarea></label><label class="prod-field"><span>${escapeHtml(t("Description visuelle", "Visual description"))}</span><textarea data-shot-field="visualDescription" rows="4" placeholder="${escapeHtml(t("Décris l’action, le décor, les personnages et l’ambiance…", "Describe the action, setting, characters, and mood…"))}">${escapeHtml(shot.visualDescription || "")}</textarea></label><div class="storyboard-image-field"><strong>${escapeHtml(t("Insérer une image dans ce plan", "Insert an image into this shot"))}</strong><div class="storyboard-image-controls"><label class="media-file-picker">${escapeHtml(t("Choisir une image", "Choose an image"))}<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" data-studio-image-upload="${index}"/></label><span class="media-upload-status" data-studio-image-status="${index}" aria-live="polite"></span></div><input type="hidden" data-shot-image="${index}" value="${escapeHtml(shot.imageReference || "")}"/><div class="storyboard-image-preview" data-studio-image-preview="${index}">${shot.imageReference ? episodeMediaPreview("media-image", shot.imageReference) : `<span class="media-preview-empty">${escapeHtml(t("Aucune image ajoutée.", "No image added."))}</span>`}</div><small class="media-public-warning">${escapeHtml(TEXT.uploadPublicWarning)}</small></div></article>`).join("")}</div>` : `<div class="empty-state"><strong>${escapeHtml(t("Aucun plan pour le moment", "No shots yet"))}</strong><p>${escapeHtml(t("Ajoute une scène pour créer son premier plan, ou analyse d’abord le scénario.", "Add a scene to create its first shot, or analyze the screenplay first."))}</p><button type="button" class="button-secondary" data-studio-tab="scenario">${escapeHtml(t("Aller au scénario", "Go to script"))}</button></div>`}<button type="button" class="button-primary" data-studio-save-storyboard>${escapeHtml(t("Enregistrer le storyboard", "Save storyboard"))}</button>`;
  } else if (scriptStudioTab === "breakdown") {
    content = `<div class="script-editor-toolbar"><label class="prod-field script-episode-select"><span>${escapeHtml(t("Épisode associé", "Linked episode"))}</span><select data-studio-episode>${episodeOptions}</select></label><div><strong>${escapeHtml(episode?.title || "")}</strong><p class="record-summary">${escapeHtml(t("Les liens exacts sont des suggestions seulement. Aucune quantité, affectation ou fiche maître n’est créée automatiquement.", "Exact-name links are suggestions only. No quantities, assignments, or master records are created automatically."))}</p></div></div>${draft.breakdown.length ? `<div class="breakdown-list">${draft.breakdown.map((proposal, index) => `<article class="breakdown-card"><div><strong>${escapeHtml(proposal.label)}</strong><span class="scope-tag">${escapeHtml(optionLabel(getModule(proposal.moduleId)?.label))} · ${escapeHtml(t("Scène", "Scene"))} ${escapeHtml(proposal.sceneNumber)}</span></div><p class="script-source-excerpt">${escapeHtml(proposal.sourceExcerpt)}</p><label class="prod-field"><span>${escapeHtml(t("Fiche existante correspondante", "Matching existing record"))}</span><select data-breakdown-target="${index}"><option value="">${escapeHtml(t("Choisir une fiche…", "Select a record…"))}</option>${targetRecordOptions(proposal.moduleId, proposal.recordId)}</select></label><label class="prod-field"><span>${escapeHtml(t("Décision de revue", "Review decision"))}</span><select data-breakdown-review="${index}"><option value="proposed" ${proposal.reviewStatus === "proposed" ? "selected" : ""}>${escapeHtml(t("À revoir", "Needs review"))}</option><option value="approved" ${proposal.reviewStatus === "approved" ? "selected" : ""}>${escapeHtml(t("Approuvé par l’admin", "Admin approved"))}</option><option value="rejected" ${proposal.reviewStatus === "rejected" ? "selected" : ""}>${escapeHtml(t("Rejeté", "Rejected"))}</option></select></label></article>`).join("")}</div><button type="button" class="button-primary" data-studio-save-breakdown>${escapeHtml(t("Enregistrer les décisions de revue", "Save review decisions"))}</button>` : `<div class="empty-state"><strong>${escapeHtml(t("Aucune proposition", "No proposals"))}</strong><p>${escapeHtml(t("L’analyse doit d’abord repérer des noms exacts présents dans des fiches existantes.", "Analysis must first find exact names present in existing records."))}</p></div>`}`;
  } else {
    const approved = draft.breakdown.filter((item) => item.reviewStatus === "approved" && item.recordId);
    content = `<div class="script-editor-toolbar"><label class="prod-field script-episode-select"><span>${escapeHtml(t("Épisode associé", "Linked episode"))}</span><select data-studio-episode>${episodeOptions}</select></label><div><strong>${escapeHtml(episode?.title || "")}</strong><p class="record-summary">${escapeHtml(t("La synchronisation exige une approbation explicite par proposition et enregistre un lien auditable vers une fiche existante.", "Sync requires explicit approval per proposal and writes an auditable link to an existing record."))}</p></div></div><div class="sync-summary"><strong>${approved.length}</strong> ${escapeHtml(t("proposition(s) approuvée(s) à synchroniser", "approved proposal(s) ready to sync"))}</div><button type="button" class="button-primary" data-studio-sync ${approved.length ? "" : "disabled"}>${escapeHtml(t("Synchroniser les propositions approuvées", "Sync approved proposals"))}</button><section class="script-history"><h2>${escapeHtml(t("Liens confirmés dans le backend", "Confirmed backend relations"))}</h2><div data-studio-relations>${escapeHtml(t("Chargement des relations…", "Loading relations…"))}</div></section><p class="script-privacy-note">${escapeHtml(t("La synchronisation ne modifie pas le texte du scénario ni les fiches cibles; elle crée uniquement des relations confirmées après revue admin.", "Sync does not modify screenplay text or target records; it only creates confirmed relations after admin review."))}</p>`;
  }

  mainContent.innerHTML = `<div class="page-kicker">CARTHAGO ONE · ${escapeHtml(t("ESPACE ADMINISTRATEUR PRIVÉ", "PRIVATE ADMIN WORKSPACE"))}</div><div class="page-head"><div><h1 class="page-title">${escapeHtml(t("Scénarios & écriture", "Script Studio"))}</h1><p class="page-description">${escapeHtml(t("Écriture, storyboard, dépouillement et synchronisation contrôlée, épisode par épisode.", "Writing, storyboard, breakdown, and controlled sync, episode by episode."))}</p></div></div><nav class="script-tabs" aria-label="${escapeHtml(t("Vues Script Studio", "Script Studio views"))}">${tabs.map(([id, label]) => `<button type="button" data-studio-tab="${id}" aria-current="${scriptStudioTab === id ? "page" : "false"}">${escapeHtml(label)}</button>`).join("")}</nav><section class="script-workspace">${content}</section>`;

  mainContent.querySelectorAll("[data-studio-tab]").forEach((button) => button.addEventListener("click", () => { scriptStudioTab = button.dataset.studioTab; renderScriptStudio(); }));
  mainContent.querySelectorAll("[data-studio-episode]").forEach((select) => select.addEventListener("change", () => { scriptStudioEpisodeId = select.value; renderScriptStudio(); }));
  if (scriptStudioTab === "sync" && draft.record) loadRemoteRelations(draft.record.id);
}

async function loadRemoteRelations(sourceId) {
  const target = $(`[data-studio-relations]`, mainContent);
  if (!target) return;
  try {
    const { relations = [] } = await listRemoteRelations(sourceId);
    target.innerHTML = relations.length ? `<ul>${relations.map((relation) => `<li>${escapeHtml(relation.legacy_label)} → ${escapeHtml(optionLabel(getModule(relation.target_module_id)?.label))} · ${escapeHtml(relation.validation_status)}</li>`).join("")}</ul>` : `<p>${escapeHtml(t("Aucun lien confirmé pour le moment.", "No confirmed relations yet."))}</p>`;
  } catch (error) { target.textContent = error.message; }
}

function storyboardNumber(value, fallback = 1) {
  const number = Number(value);
  return Number.isInteger(number) && number > 0 ? number : fallback;
}

function readStoryboardForm(fallbackShots = []) {
  return [...mainContent.querySelectorAll("[data-storyboard-card]")].map((card, index) => {
    const fallback = fallbackShots[index] || {};
    const value = (field) => card.querySelector(`[data-shot-field="${field}"]`)?.value;
    const sceneNumber = storyboardNumber(value("sceneNumber"), storyboardNumber(fallback.sceneNumber));
    const shotNumber = storyboardNumber(value("shotNumber"), storyboardNumber(fallback.shotNumber));
    return {
      ...fallback,
      sceneNumber,
      shotNumber,
      cameraDirection: value("cameraDirection") ?? fallback.cameraDirection ?? "",
      sourceExcerpt: value("sourceExcerpt") ?? fallback.sourceExcerpt ?? "",
      visualDescription: value("visualDescription") ?? fallback.visualDescription ?? "",
      imageReference: card.querySelector("[data-shot-image]")?.value ?? fallback.imageReference ?? "",
    };
  });
}

async function persistStudioDraft({ createVersion = false, analyze = false, saveStoryboard = false, saveBreakdown = false, storyboardOverride = null } = {}) {
  if (studioUploadsInProgress) { showToast(TEXT.uploadInProgress, true); return false; }
  const episode = store.records.episodes.find((item) => item.id === scriptStudioEpisodeId);
  if (!episode) { showToast(t("Aucun épisode disponible.", "No episode available."), true); return false; }
  const previous = studioRecord(scriptStudioEpisodeId);
  const title = $("[data-studio-title]", mainContent)?.value || previous?.scriptTitle || episode.title;
  const textControl = $("[data-studio-script]", mainContent);
  const text = textControl ? textControl.value : previous?.scriptText || "";
  let versions = parseJsonArray(previous?.versionsJson);
  if (createVersion && previous?.scriptText) versions = [...versions, { id: `version-${Date.now()}`, title: previous.scriptTitle || title, text: previous.scriptText, createdAt: new Date().toISOString() }];
  let analysis = {};
  try { analysis = JSON.parse(previous?.analysisJson || "{}"); } catch { /* preserve as empty analysis */ }
  let storyboard = parseJsonArray(previous?.storyboardJson);
  let breakdown = parseJsonArray(previous?.breakdownJson);
  if (analyze) {
    analysis = parseScript(text, store.records);
    storyboard = analysis.storyboard;
    breakdown = analysis.breakdown;
  }
  if (saveStoryboard) {
    storyboard = Array.isArray(storyboardOverride) ? storyboardOverride : readStoryboardForm(storyboard);
    analysis = syncStoryboardAnalysis(analysis, storyboard);
  }
  if (saveBreakdown) {
    breakdown = breakdown.map((proposal, index) => ({ ...proposal, recordId: $(`[data-breakdown-target="${index}"]`, mainContent)?.value || proposal.recordId, reviewStatus: $(`[data-breakdown-review="${index}"]`, mainContent)?.value || "proposed" }));
  }
  const values = { series: String(episode.series), episodeId: episode.id, scriptTitle: title, scriptText: text, versionsJson: JSON.stringify(versions), analysisJson: JSON.stringify(analysis), storyboardJson: JSON.stringify(storyboard), breakdownJson: JSON.stringify(breakdown), lastAnalyzedAt: analyze ? analysis.analyzedAt : previous?.lastAnalyzedAt || "", parserVersion: analyze ? analysis.parserVersion : previous?.parserVersion || "", status: previous?.status || "draft" };
  const next = previous ? updateRecord(store, "script_studio", previous.id, values) : createRecord(store, "script_studio", values);
  return persist(next);
}

async function syncApprovedProposals() {
  const record = studioRecord(scriptStudioEpisodeId);
  if (!record) { showToast(t("Enregistre d’abord le scénario et les propositions.", "Save the screenplay and proposals first."), true); return; }
  const proposals = parseJsonArray(record.breakdownJson).filter((item) => item.reviewStatus === "approved" && item.recordId);
  if (!proposals.length) return;
  try {
    for (const proposal of proposals) {
      await createRemoteRelation({ sourceRecordId: record.id, targetRecordId: proposal.recordId, targetModule: proposal.moduleId, sceneLabel: `Scène ${proposal.sceneNumber}`, sourceExcerpt: proposal.sourceExcerpt });
    }
    showToast(t("Relations approuvées synchronisées.", "Approved relations synchronized."));
    loadRemoteRelations(record.id);
  } catch (error) { showToast(error.message, true); }
}

function render() {
  renderNav();
  if (currentModule === "dashboard") renderDashboard();
  else if (currentModule === "script_studio") renderScriptStudio();
  else if (currentModule === "google_services") renderGoogleServices();
  else renderModule(currentModule);
  scopeSelect.value = currentScope;
  scopeSelect.disabled = currentModule === "google_services";
}

function defaultFieldValue(definition, item) {
  if (item.key === "displayOrder") {
    const series = ["1", "2", "3"].includes(currentScope) ? currentScope : "1";
    const orders = store.records.episodes.filter((episode) => String(episode.series) === series)
      .map((episode) => Number.isFinite(Number(episode.displayOrder)) ? Number(episode.displayOrder) : Number(episode.episodeNumber) || 0);
    return Math.max(0, ...orders) + 1;
  }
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

function episodeMediaPreview(type, value) {
  const url = type === "media-image" ? safeImageUrl(value) : safeExternalUrl(value);
  if (!url) return `<span class="media-preview-empty">${escapeHtml(TEXT.mediaPreview)}</span>`;
  if (type === "media-image") return `<img src="${escapeHtml(url)}" alt="" loading="lazy"/>`;
  let isDirectVideo = false;
  try { isDirectVideo = /\.(?:mp4|webm|mov)$/i.test(new URL(url).pathname); } catch { /* invalid URL already filtered */ }
  return isDirectVideo
    ? `<video controls playsinline preload="metadata"><source src="${escapeHtml(url)}"/></video>`
    : `<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(t("Ouvrir la bande-annonce", "Open trailer"))} ↗</a>`;
}

function parseEpisodeGallery(value) {
  try {
    const rows = Array.isArray(value) ? value : JSON.parse(value || "[]");
    return Array.isArray(rows) ? [...new Set(rows.filter((url) => typeof url === "string").map(safeImageUrl).filter(Boolean))].slice(0, 10) : [];
  } catch { return []; }
}

function renderEpisodeGallery(value) {
  const images = parseEpisodeGallery(value);
  if (!images.length) return `<span class="media-preview-empty">${escapeHtml(t("Aucune image dans la galerie.", "No gallery images yet."))}</span>`;
  return images.map((url, index) => `<figure class="episode-gallery-item"><img src="${escapeHtml(url)}" alt="${escapeHtml(t(`Image ${index + 1}`, `Image ${index + 1}`))}" loading="lazy"/><figcaption>${escapeHtml(t(`Image ${index + 1}`, `Image ${index + 1}`))}<button type="button" class="button-danger small-button" data-gallery-remove="${index}">${escapeHtml(t("Retirer", "Remove"))}</button></figcaption></figure>`).join("");
}

function renderInput(item, value, id, moduleId) {
  const label = item.label[lang];
  const required = item.required ? "required" : "";
  const wide = item.type === "textarea" ? "wide" : "";
  const storyCategory = moduleId === "episodes" ? ({ series: "identity", episodeNumber: "identity", title: "identity", cycle: "identity", synopsis: "narrative", objective: "narrative", originalStory: "narrative", roles: "characters", locations: "locations", dates: "chronology", events: "chronology", historicalNotes: "chronology", fictionNotes: "fiction", effects: "effects", cliffhanger: "effects" })[item.key] : "";
  const storyClass = storyCategory ? ` story-category story-category--${storyCategory}` : "";
  if (item.hidden) return `<input id="${id}" name="${escapeHtml(item.key)}" type="hidden" value="${escapeHtml(value)}"/>`;
  if (item.type === "media-gallery") {
    const gallery = parseEpisodeGallery(value);
    return `<div class="prod-field wide episode-gallery-field"><label for="${id}-picker"><span>${escapeHtml(label)}</span></label><input id="${id}" name="${escapeHtml(item.key)}" type="hidden" value="${escapeHtml(JSON.stringify(gallery))}"/><div class="media-upload-row"><label class="media-file-picker">${escapeHtml(t("Choisir plusieurs images", "Choose multiple images"))}<input id="${id}-picker" type="file" accept="image/jpeg,image/png,image/webp,image/avif" data-gallery-upload multiple ${gallery.length >= 10 ? "disabled" : ""}/></label><span class="media-upload-status" data-gallery-status aria-live="polite">${gallery.length}/10</span></div><small>${escapeHtml(t("Jusqu’à 10 images JPEG, PNG, WebP ou AVIF; 20 Mo maximum par image. Téléverse, puis appuie sur « Enregistrer les modifications » pour enregistrer toute la fiche.", "Up to 10 JPEG, PNG, WebP, or AVIF images; 20 MB maximum per image. Upload, then press “Save changes” to save the complete record."))}</small><div class="episode-gallery-preview" data-gallery-preview>${renderEpisodeGallery(gallery)}</div></div>`;
  }
  if (item.type === "media-image" || item.type === "media-video") {
    const isImage = item.type === "media-image";
    const accept = isImage ? "image/jpeg,image/png,image/webp,image/avif" : "video/mp4,video/webm,video/quicktime";
    return `<div class="prod-field wide episode-media-field"><label for="${id}"><span>${escapeHtml(label)}</span></label><input id="${id}" name="${escapeHtml(item.key)}" type="url" value="${escapeHtml(value)}" placeholder="https://…" data-media-url="${escapeHtml(item.key)}"/><div class="media-upload-row"><label class="media-file-picker">${escapeHtml(TEXT.uploadButton)}<input type="file" accept="${accept}" data-media-upload="${escapeHtml(item.key)}"/></label><span class="media-upload-status" data-media-status="${escapeHtml(item.key)}" aria-live="polite"></span></div>${isImage ? `<small class="media-public-warning">${escapeHtml(TEXT.uploadPublicWarning)}</small>` : ""}<div class="media-preview" data-media-preview="${escapeHtml(item.key)}">${episodeMediaPreview(item.type, value)}</div></div>`;
  }
  if (item.type === "textarea") {
    const rows = moduleId === "episodes" ? (item.key === "originalStory" || item.key === "synopsis" ? 10 : ["roles", "locations", "objective", "events", "dates"].includes(item.key) ? 5 : 4) : 3;
    const placeholder = moduleId === "episodes" && ["roles", "locations"].includes(item.key) ? t("Un élément par ligne", "One item per line") : "";
    return `<label class="prod-field ${wide}${storyClass}" for="${id}"><span>${escapeHtml(label)}${item.required ? " *" : ""}</span><textarea id="${id}" name="${escapeHtml(item.key)}" rows="${rows}" ${placeholder ? `placeholder="${escapeHtml(placeholder)}"` : ""} ${required}>${escapeHtml(value)}</textarea></label>`;
  }
  if (item.type === "select") {
    const options = (item.options || []).map((option) => `<option value="${escapeHtml(option.value)}" ${String(value) === option.value ? "selected" : ""}>${escapeHtml(optionLabel(option))}</option>`).join("");
    return `<label class="prod-field${storyClass}" for="${id}"><span>${escapeHtml(label)}${item.required ? " *" : ""}</span><select id="${id}" name="${escapeHtml(item.key)}" ${required}>${options}</select></label>`;
  }
  const type = ["number", "date"].includes(item.type) ? item.type : "text";
  const step = type === "number" ? (moduleId === "episodes" && item.key === "episodeNumber" ? "min=\"1\" step=\"1\"" : "step=\"any\"") : "";
  return `<label class="prod-field${storyClass}" for="${id}"><span>${escapeHtml(label)}${item.required ? " *" : ""}</span><input id="${id}" name="${escapeHtml(item.key)}" type="${type}" value="${escapeHtml(value)}" ${step} ${required}/></label>`;
}

function renderEpisodeStoryImportPreview(fields, currentValues = {}) {
  const definition = getModule("episodes");
  const sections = EPISODE_STORY_CATEGORIES.map((category) => {
    const rows = category.fields.filter((key) => Object.hasOwn(fields, key)).map((key) => {
      const field = definition.fields.find((item) => item.key === key);
      const label = field?.label?.[lang] || key;
      const value = key === "series" ? fieldValueLabel(definition, key, fields[key]) : String(fields[key]);
      const current = currentValues[key] ?? "";
      const currentDisplay = current ? (key === "series" ? fieldValueLabel(definition, key, current) : String(current)) : t("(vide)", "(empty)");
      return `<div class="story-import-value"><strong>${escapeHtml(label)}</strong><div class="story-import-comparison"><div><small>${escapeHtml(t("Actuel", "Current"))}</small><pre class="story-import-current">${escapeHtml(currentDisplay)}</pre></div><div><small>${escapeHtml(t("Proposé", "Proposed"))}</small><pre${key === "originalStory" ? ' class="story-import-original"' : ""}>${escapeHtml(value)}</pre></div></div></div>`;
    }).join("");
    return rows ? `<section class="story-import-card story-category--${category.id}"><h4>${escapeHtml(category.label[lang] || category.label.fr || category.id)}</h4>${rows}</section>` : "";
  }).join("");
  return `${sections}<div class="story-import-preview-actions"><button class="button-secondary" type="button" data-dismiss-episode-story>${escapeHtml(TEXT.dismissEpisodeStory)}</button></div>`;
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
    const legacyCharacterValue = moduleId === "characters" && record && item.key === "characterType"
      ? (record.historicalStatus === "fiction" ? "fictional" : "historical")
      : moduleId === "characters" && record && item.key === "roleLevel" ? "role_2" : undefined;
    const value = record?.[item.key] ?? legacyCharacterValue ?? defaultFieldValue(definition, item);
    return renderInput(item, value, `field-${moduleId}-${index}`, moduleId);
  }).join("");
  const storyImport = moduleId === "episodes" ? `<section class="episode-story-import"><div class="episode-story-import-head"><div><strong>${escapeHtml(TEXT.importEpisodeStory)}</strong><p>${escapeHtml(TEXT.episodeStoryImportHelp)}</p></div><div class="episode-story-controls"><label class="media-file-picker">${escapeHtml(t("Choisir JSON ou TXT", "Choose JSON or TXT"))}<input type="file" accept=".json,.txt,application/json,text/plain" data-episode-story-file/></label><button class="button-secondary" type="button" data-extract-episode-story disabled>${escapeHtml(TEXT.analyzeEpisodeStory)}</button><button class="button-secondary" type="button" data-extract-stored-episode-story ${record?.originalStory ? "" : "disabled"}>${escapeHtml(t("Réextraire le TXT déjà enregistré", "Re-extract the saved story text"))}</button><button class="button-secondary" type="button" data-clear-episode-content>${escapeHtml(t("Effacer le contenu éditorial", "Clear story content"))}</button></div></div><a class="episode-story-template" href="/templates/carthago-episode-v1.json" target="_blank" rel="noopener noreferrer">${escapeHtml(t("Modèle JSON", "JSON template"))} ↗</a><span aria-hidden="true"> · </span><a class="episode-story-template" href="/templates/carthago-episode-v1.txt" target="_blank" rel="noopener noreferrer">${escapeHtml(t("Modèle TXT", "TXT template"))} ↗</a><p class="episode-story-import-status" data-episode-story-status aria-live="polite"></p><div class="story-import-preview" data-episode-story-preview hidden></div></section>` : "";
  dialog.innerHTML = `<form method="dialog" id="record-form" class="dialog-inner"><div class="dialog-head"><div><h2 id="dialog-title">${escapeHtml(record ? TEXT.editTitle : TEXT.addTitle)} · ${escapeHtml(optionLabel(definition.label))}</h2><p>${escapeHtml(TEXT.formNote)}</p></div><button class="dialog-close" type="button" data-close-dialog aria-label="${escapeHtml(TEXT.cancel)}">×</button></div>${storyImport}<div class="form-grid">${fields}</div><div class="dialog-actions"><button class="button-danger small-button" type="button" data-dialog-delete ${record ? "" : "hidden"}>${escapeHtml(TEXT.delete)}</button><div class="dialog-actions-right"><button class="button-secondary" type="button" data-close-dialog>${escapeHtml(TEXT.cancel)}</button><button class="button-primary" type="submit">${escapeHtml(record ? TEXT.save : TEXT.create)}</button></div></div></form>`;
  const form = $("#record-form", dialog);
  let uploadingMedia = false;
  let selectedEpisodeStoryFile = null;
  let exactOriginalStory = typeof record?.originalStory === "string" ? record.originalStory : null;
  let displayedOriginalStory = form.elements.namedItem("originalStory")?.value ?? "";
  const uploadFolder = String(record?.id || `draft-${globalThis.crypto?.randomUUID?.() || Math.random().toString(36).slice(2)}`).replace(/[^a-zA-Z0-9_-]/g, "-").slice(0, 160);
  async function extractEpisodeStory(file, button) {
    const status = form.querySelector("[data-episode-story-status]");
    const preview = form.querySelector("[data-episode-story-preview]");
    const filePicker = form.querySelector("[data-episode-story-file]");
    if (!file) return;
    if (button) { button.disabled = true; button.textContent = TEXT.analyzingEpisodeStory; }
    if (filePicker) filePicker.disabled = true;
    try {
      if (file.size > 10 * 1024 * 1024) throw new Error(TEXT.importSize);
      const isTextFile = /\.txt$/i.test(file.name) || file.type === "text/plain";
      const sourceText = await file.text();
      const type = isTextFile ? "txt" : "json";
      let response;
      try {
        response = await fetch(`/api/admin/episode-story-diagnostic?type=${type}`, {
          method: "POST",
          headers: { "Content-Type": "text/plain; charset=utf-8" },
          credentials: "same-origin",
          body: sourceText,
        });
      } catch {
        throw new Error(TEXT.episodeStoryDiagnosticUnavailable);
      }
      const diagnostic = await response.json().catch(() => null);
      if (!diagnostic) throw new Error(TEXT.episodeStoryDiagnosticUnavailable);
      if (!response.ok || !diagnostic.ok) throw new Error(diagnostic.error || TEXT.episodeStoryDiagnosticUnavailable);
      const currentValues = Object.fromEntries(definition.fields.map((item) => [item.key, form.elements.namedItem(item.key)?.value ?? ""]));
      const appliedFieldKeys = [];
      for (const [key, value] of Object.entries(diagnostic.parsed.fields || {})) {
        const control = form.elements.namedItem(key);
        if (!control) continue;
        control.value = String(value);
        appliedFieldKeys.push(key);
        if (key === "originalStory") {
          exactOriginalStory = value;
          displayedOriginalStory = control.value;
        }
      }
      if (preview) { preview.innerHTML = renderEpisodeStoryImportPreview(diagnostic.parsed.fields || {}, currentValues); preview.hidden = false; }
      if (status) {
        const { mappedFieldCount, unrecognizedHeadings = [] } = diagnostic.analysis;
        const formatLabel = `${t("Format reconnu", "Recognized format")}: ${diagnostic.analysis.sourceFormat || diagnostic.parsed.format}.`;
        const countLabel = `${mappedFieldCount} ${t("champ(s) de fiche détecté(s)", "record field(s) detected")}.`;
        const mappings = diagnostic.analysis.fieldMappings || [];
        const appliedLabel = mappings.filter(({ field: key }) => appliedFieldKeys.includes(key)).map(({ field: key, characterCount }) => {
          const label = definition.fields.find((item) => item.key === key)?.label?.[lang] || key;
          return `${label}${Number.isInteger(characterCount) ? ` (${characterCount} ${t("caractères", "characters")})` : ""}`;
        });
        const missingLabel = mappings.filter(({ field: key }) => !appliedFieldKeys.includes(key)).map(({ field: key }) => key);
        const mappingLabel = ` ${t("Champs réellement remplis", "Fields actually filled")}: ${appliedLabel.join(", ") || t("aucun", "none")}.${missingLabel.length ? ` ${t("Contrôles introuvables", "Controls not found")}: ${missingLabel.join(", ")}.` : ""}`;
        const unknownLabel = unrecognizedHeadings.length ? ` ${t("En-têtes non reconnus", "Unrecognized headings")}: ${unrecognizedHeadings.join(", ")}.` : "";
        status.textContent = isTextFile
          ? `${diagnostic.analysis.structured ? TEXT.episodeStoryTextImported : TEXT.episodeStoryTextPlain} ${formatLabel} ${countLabel}${mappingLabel}${unknownLabel}`
          : `${TEXT.episodeStoryImported} ${formatLabel} ${countLabel}${mappingLabel}`;
      }
    } catch (error) {
      if (preview) { preview.hidden = true; preview.replaceChildren(); }
      if (status) status.textContent = error.message;
    } finally {
      if (filePicker) filePicker.disabled = false;
      if (button) {
        button.disabled = button.hasAttribute("data-extract-stored-episode-story")
          ? !form.elements.namedItem("originalStory")?.value
          : !selectedEpisodeStoryFile || selectedEpisodeStoryFile.size > 10 * 1024 * 1024;
        button.textContent = button.hasAttribute("data-extract-stored-episode-story")
          ? t("Réextraire le TXT déjà enregistré", "Re-extract the saved story text")
          : TEXT.analyzeEpisodeStory;
      }
    }
  }
  form.querySelectorAll("[data-media-url]").forEach((control) => control.addEventListener("input", () => {
    const key = control.dataset.mediaUrl;
    const preview = form.querySelector(`[data-media-preview="${key}"]`);
    if (preview) preview.innerHTML = episodeMediaPreview(key === "imageUrl" ? "media-image" : "media-video", control.value);
  }));
  form.addEventListener("change", async (event) => {
    const storyFile = event.target.closest("[data-episode-story-file]");
    if (storyFile) {
      const file = storyFile.files?.[0];
      const status = form.querySelector("[data-episode-story-status]");
      const preview = form.querySelector("[data-episode-story-preview]");
      const extractButton = form.querySelector("[data-extract-episode-story]");
      selectedEpisodeStoryFile = file || null;
      if (preview) { preview.hidden = true; preview.replaceChildren(); }
      if (extractButton) extractButton.disabled = !file || file.size > 10 * 1024 * 1024;
      if (status) status.textContent = !file ? "" : file.size > 10 * 1024 * 1024
        ? TEXT.importSize
        : `${file.name} ${t("sélectionné. Clique sur « Analyser et extraire ».", "selected. Click “Analyze and extract”.")}`;
      storyFile.value = "";
      return;
    }
    const galleryInput = event.target.closest("[data-gallery-upload]");
    if (galleryInput) {
      const files = [...(galleryInput.files || [])];
      const galleryControl = form.elements.namedItem("imageGallery");
      const status = form.querySelector("[data-gallery-status]");
      const preview = form.querySelector("[data-gallery-preview]");
      let images = parseEpisodeGallery(galleryControl.value);
      const uploadErrors = [];
      const remaining = 10 - images.length;
      if (files.length > remaining) {
        if (status) status.textContent = t(`Il reste ${remaining} emplacement(s); sélectionne au maximum ${remaining} image(s).`, `Only ${remaining} slot(s) remain; select at most ${remaining} image(s).`);
        galleryInput.value = "";
        return;
      }
      uploadingMedia = true;
      for (const [index, file] of files.entries()) {
        if (!file.type.startsWith("image/" ) || !["image/jpeg", "image/png", "image/webp", "image/avif"].includes(file.type)) {
          if (status) status.textContent = TEXT.uploadFileType;
          continue;
        }
        if (file.size > 20 * 1024 * 1024) {
          if (status) status.textContent = TEXT.uploadTooLarge;
          continue;
        }
        const extension = ({ "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif" })[file.type];
        const pathname = `production-media/${moduleId}/${uploadFolder}/image-${Date.now() + index}.${extension}`;
        if (status) status.textContent = `${TEXT.uploadStarting} ${index + 1}/${files.length}`;
        try {
          const blob = await upload(pathname, file, {
            access: "public",
            handleUploadUrl: "/api/admin/episode-media",
            contentType: file.type,
            clientPayload: JSON.stringify({ purpose: "image", moduleId }),
            multipart: file.size > 8 * 1024 * 1024,
            onUploadProgress: ({ percentage }) => { if (status) status.textContent = `${TEXT.uploadStarting} ${index + 1}/${files.length} · ${Math.round(percentage)}%`; },
          });
          images = [...images, blob.url].slice(0, 10);
          galleryControl.value = JSON.stringify(images);
          if (preview) preview.innerHTML = renderEpisodeGallery(images);
        } catch (error) {
          uploadErrors.push(String(error?.message || error || t("Erreur inconnue", "Unknown error")).slice(0, 240));
        }
      }
      uploadingMedia = false;
      if (status) {
        const summary = `${images.length}/10 · ${images.length ? t("téléversée(s); enregistre la fiche pour sauvegarder.", "uploaded; save the record to persist them.") : t("aucune image ajoutée.", "no image added.")}`;
        status.textContent = uploadErrors.length
          ? `${summary} ${TEXT.uploadFailed} ${uploadErrors.length}: ${uploadErrors.slice(0, 3).join(" | ")}`
          : summary;
      }
      galleryInput.disabled = images.length >= 10;
      galleryInput.value = "";
      return;
    }
    const fileControl = event.target.closest("[data-media-upload]");
    const file = fileControl?.files?.[0];
    if (!fileControl || !file) return;
    const key = fileControl.dataset.mediaUpload;
    const isImage = key === "imageUrl";
    const acceptedTypes = isImage ? ["image/jpeg", "image/png", "image/webp", "image/avif"] : ["video/mp4", "video/webm", "video/quicktime"];
    const maximum = isImage ? 20 * 1024 * 1024 : 200 * 1024 * 1024;
    const status = form.querySelector(`[data-media-status="${key}"]`);
    const urlControl = form.elements.namedItem(key);
    if (!acceptedTypes.includes(file.type)) { if (status) status.textContent = TEXT.uploadFileType; fileControl.value = ""; return; }
    if (file.size > maximum) { if (status) status.textContent = TEXT.uploadTooLarge; fileControl.value = ""; return; }
    const purpose = isImage ? "image" : "trailer";
    let uploadFile = file;
    uploadingMedia = true;
    try {
      if (moduleId === "characters" && isImage) {
        if (status) status.textContent = TEXT.characterImageCropping;
        uploadFile = await squareCharacterPortrait(file);
      }
      const extension = ({ "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif", "video/mp4": "mp4", "video/webm": "webm", "video/quicktime": "mov" })[uploadFile.type];
      const pathname = `production-media/${moduleId}/${uploadFolder}/${purpose}-${Date.now()}.${extension}`;
      if (status) status.textContent = TEXT.uploadStarting;
      const blob = await upload(pathname, uploadFile, {
        access: "public",
        handleUploadUrl: "/api/admin/episode-media",
        contentType: uploadFile.type,
        clientPayload: JSON.stringify({ purpose, moduleId }),
        multipart: uploadFile.size > 8 * 1024 * 1024,
        onUploadProgress: ({ percentage }) => { if (status) status.textContent = `${TEXT.uploadStarting} ${Math.round(percentage)}%`; },
      });
      urlControl.value = blob.url;
      urlControl.dispatchEvent(new Event("input", { bubbles: true }));
      if (status) status.textContent = moduleId === "characters" && isImage ? TEXT.characterImageComplete : TEXT.uploadComplete;
    } catch (error) {
      if (status) status.textContent = `${TEXT.uploadFailed} ${error.message}`;
    } finally {
      uploadingMedia = false;
      fileControl.value = "";
    }
  });
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (uploadingMedia) { showToast(TEXT.uploadInProgress, true); return; }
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
    const originalStoryControl = form.elements.namedItem("originalStory");
    if (originalStoryControl && exactOriginalStory !== null && originalStoryControl.value === displayedOriginalStory) values.originalStory = exactOriginalStory;
    if (moduleId === "episodes" && store.records.episodes.some((episode) => episode.id !== record?.id && String(episode.series) === String(values.series) && Number(episode.episodeNumber) === Number(values.episodeNumber))) {
      showToast(TEXT.duplicateEpisode, true);
      return;
    }
    const next = record ? updateRecord(store, moduleId, record.id, values) : createRecord(store, moduleId, values);
    if (await persist(next)) dialog.close();
  });
  form.addEventListener("click", async (event) => {
    const clearEpisodeContent = event.target.closest("[data-clear-episode-content]");
    if (clearEpisodeContent) {
      const confirmed = window.confirm(t(
        "Effacer les champs éditoriaux de cette fiche (titre, cycle, récit, personnages, lieux, dates, événements, repères, fiction, effets et fin) ? Le numéro, la série, l’ordre, le statut et les médias seront conservés. Rien ne sera enregistré avant de cliquer sur Enregistrer.",
        "Clear this record’s editorial fields (title, cycle, story, characters, locations, dates, events, historical notes, fiction, effects, and ending)? Series, episode number, order, status, and media will be preserved. Nothing is saved until you click Save.",
      ));
      if (!confirmed) return;
      for (const key of ["title", "cycle", "synopsis", "objective", "originalStory", "roles", "locations", "dates", "events", "historicalNotes", "fictionNotes", "effects", "cliffhanger", "imageAlt", "trailerTitle", "shootingDay"]) {
        const control = form.elements.namedItem(key);
        if (control) control.value = "";
      }
      exactOriginalStory = null;
      displayedOriginalStory = "";
      selectedEpisodeStoryFile = null;
      const filePicker = form.querySelector("[data-episode-story-file]");
      if (filePicker) filePicker.value = "";
      const extractButton = form.querySelector("[data-extract-episode-story]");
      if (extractButton) extractButton.disabled = true;
      const storedButton = form.querySelector("[data-extract-stored-episode-story]");
      if (storedButton) storedButton.disabled = true;
      const preview = form.querySelector("[data-episode-story-preview]");
      if (preview) { preview.hidden = true; preview.replaceChildren(); }
      const status = form.querySelector("[data-episode-story-status]");
      if (status) status.textContent = t("Contenu éditorial effacé dans le formulaire. Enregistre la fiche pour confirmer l’effacement.", "Editorial content cleared in the form. Save the record to confirm the change.");
      return;
    }
    const extractStoredStory = event.target.closest("[data-extract-stored-episode-story]");
    if (extractStoredStory) {
      const control = form.elements.namedItem("originalStory");
      const storedText = control && exactOriginalStory !== null && control.value === displayedOriginalStory ? exactOriginalStory : control?.value || "";
      const status = form.querySelector("[data-episode-story-status]");
      if (!storedText) {
        if (status) status.textContent = t("Aucun texte original n’est enregistré dans cette fiche.", "No original story text is saved in this record.");
        return;
      }
      await extractEpisodeStory(new File([storedText], "episode-original.txt", { type: "text/plain" }), extractStoredStory);
      return;
    }
    const extractStory = event.target.closest("[data-extract-episode-story]");
    if (extractStory) {
      if (!selectedEpisodeStoryFile) {
        const status = form.querySelector("[data-episode-story-status]");
        if (status) status.textContent = t("Choisis d’abord un fichier JSON ou TXT.", "Choose a JSON or TXT file first.");
        return;
      }
      await extractEpisodeStory(selectedEpisodeStoryFile, extractStory);
      return;
    }
    const dismissStory = event.target.closest("[data-dismiss-episode-story]");
    if (dismissStory) {
      const preview = form.querySelector("[data-episode-story-preview]");
      if (preview) { preview.hidden = true; preview.replaceChildren(); }
      const status = form.querySelector("[data-episode-story-status]");
      if (status) status.textContent = "";
      return;
    }
    const remove = event.target.closest("[data-gallery-remove]");
    if (!remove) return;
    const control = form.elements.namedItem("imageGallery");
    const images = parseEpisodeGallery(control.value);
    images.splice(Number(remove.dataset.galleryRemove), 1);
    control.value = JSON.stringify(images);
    form.querySelector("[data-gallery-preview]").innerHTML = renderEpisodeGallery(images);
    const picker = form.querySelector("[data-gallery-upload]");
    picker.disabled = images.length >= 10;
    form.querySelector("[data-gallery-status]").textContent = `${images.length}/10`;
  });
  dialog.querySelectorAll("[data-close-dialog]").forEach((button) => button.addEventListener("click", () => dialog.close()));
  const deleteButton = $("[data-dialog-delete]", dialog);
  if (deleteButton && record) deleteButton.addEventListener("click", () => removeRecord(moduleId, record.id));
  dialog.showModal();
}

async function removeRecord(moduleId, recordId) {
  if (!window.confirm(TEXT.confirmDelete)) return;
  try {
    const next = deleteRecord(store, moduleId, recordId);
    if (await persist(next)) dialog.open && dialog.close();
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
    const result = await importRemoteBackup(exportBackup(candidate));
    store = saveStore(localStorage, await loadRemoteStore());
    currentModule = "dashboard";
    currentScope = "all";
    currentSearch = "";
    currentStatus = "all";
    render();
    showToast(`${TEXT.imported} ${result.imported} ${t("ajoutées", "added")}, ${result.skipped} ${t("ignorées", "skipped")}.`);
  } catch (error) {
    showToast(error.message || TEXT.invalidFile, true);
  }
}

function navigate(moduleId, scope = currentScope) {
  currentModule = getModule(moduleId) || ["dashboard", "google_services"].includes(moduleId) ? moduleId : "dashboard";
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
    const openScriptStudio = event.target.closest("[data-open-script-studio]");
    if (openScriptStudio) {
      scriptStudioEpisodeId = openScriptStudio.dataset.openScriptStudio;
      scriptStudioTab = "scenario";
      return navigate("script_studio", openScriptStudio.dataset.series || currentScope);
    }
    const addScene = event.target.closest("[data-studio-add-scene]");
    if (addScene) {
      const shots = readStoryboardForm(studioDraftFor(scriptStudioEpisodeId).storyboard);
      return persistStudioDraft({ saveStoryboard: true, storyboardOverride: addStoryboardScene(shots) });
    }
    const duplicateShot = event.target.closest("[data-studio-duplicate-shot]");
    if (duplicateShot) {
      const shots = readStoryboardForm(studioDraftFor(scriptStudioEpisodeId).storyboard);
      return persistStudioDraft({ saveStoryboard: true, storyboardOverride: duplicateStoryboardShot(shots, Number(duplicateShot.dataset.studioDuplicateShot)) });
    }
    const deleteShot = event.target.closest("[data-studio-delete-shot]");
    if (deleteShot) {
      if (!window.confirm(t("Supprimer ce plan du storyboard de cet épisode ?", "Delete this shot from this episode's storyboard?"))) return;
      const shots = readStoryboardForm(studioDraftFor(scriptStudioEpisodeId).storyboard);
      return persistStudioDraft({ saveStoryboard: true, storyboardOverride: deleteStoryboardShot(shots, Number(deleteShot.dataset.studioDeleteShot)) });
    }
    if (event.target.closest("[data-studio-save]")) return persistStudioDraft();
    if (event.target.closest("[data-studio-version]")) return persistStudioDraft({ createVersion: true });
    if (event.target.closest("[data-studio-analyze]")) return persistStudioDraft({ analyze: true }).then((ok) => { if (ok) { scriptStudioTab = "breakdown"; renderScriptStudio(); } });
    if (event.target.closest("[data-studio-save-storyboard]")) return persistStudioDraft({ saveStoryboard: true });
    if (event.target.closest("[data-studio-save-breakdown]")) return persistStudioDraft({ saveBreakdown: true });
    if (event.target.closest("[data-studio-sync]")) return syncApprovedProposals();
    if (event.target.closest("[data-studio-export]")) {
      const episode = store.records.episodes.find((item) => item.id === scriptStudioEpisodeId);
      const text = $("[data-studio-script]", mainContent)?.value ?? studioRecord(scriptStudioEpisodeId)?.scriptText ?? "";
      return saveDownload(`carthago-${episode?.id || "scenario"}.txt`, text, "text/plain;charset=utf-8");
    }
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
  mainContent.addEventListener("input", (event) => {
    const searchInput = event.target.closest("[data-google-services-search]");
    if (!searchInput) return;
    currentSearch = searchInput.value;
    updateGoogleServicesResults();
  });
  mainContent.addEventListener("change", async (event) => {
    const imageInput = event.target.closest("[data-studio-image-upload]");
    if (imageInput) {
      const imageFile = imageInput.files?.[0];
      if (!imageFile) return;
      const shotIndex = imageInput.dataset.studioImageUpload;
      const status = mainContent.querySelector(`[data-studio-image-status="${shotIndex}"]`);
      const acceptedTypes = ["image/jpeg", "image/png", "image/webp", "image/avif"];
      if (!acceptedTypes.includes(imageFile.type)) {
        if (status) status.textContent = TEXT.uploadFileType;
        imageInput.value = "";
        return;
      }
      if (imageFile.size > 20 * 1024 * 1024) {
        if (status) status.textContent = TEXT.uploadTooLarge;
        imageInput.value = "";
        return;
      }
      const extension = ({ "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif" })[imageFile.type];
      const episodeSegment = String(scriptStudioEpisodeId || "episode").replace(/[^a-zA-Z0-9_-]/g, "-").slice(0, 160);
      const pathname = `production-media/script_studio/${episodeSegment}/image-${Date.now()}.${extension}`;
      studioUploadsInProgress += 1;
      if (status) status.textContent = TEXT.uploadStarting;
      try {
        const blob = await upload(pathname, imageFile, {
          access: "public",
          handleUploadUrl: "/api/admin/episode-media",
          contentType: imageFile.type,
          clientPayload: JSON.stringify({ purpose: "image", moduleId: "script_studio" }),
          multipart: imageFile.size > 8 * 1024 * 1024,
          onUploadProgress: ({ percentage }) => { if (status) status.textContent = `${TEXT.uploadStarting} ${Math.round(percentage)}%`; },
        });
        const imageValue = mainContent.querySelector(`[data-shot-image="${shotIndex}"]`);
        const preview = mainContent.querySelector(`[data-studio-image-preview="${shotIndex}"]`);
        if (!imageValue || !preview) throw new Error(t("Le storyboard a changé avant la fin du téléversement.", "The storyboard changed before the upload finished."));
        imageValue.value = blob.url;
        preview.innerHTML = episodeMediaPreview("media-image", blob.url);
        if (status) status.textContent = TEXT.storyboardImageComplete;
      } catch (error) {
        if (status) status.textContent = `${TEXT.uploadFailed} ${error.message}`;
      } finally {
        studioUploadsInProgress = Math.max(0, studioUploadsInProgress - 1);
        imageInput.value = "";
      }
      return;
    }
    const input = event.target.closest("[data-studio-import]");
    const file = input?.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) showToast(TEXT.importSize, true);
    else {
      const text = await file.text();
      const existing = studioRecord(scriptStudioEpisodeId);
      const episode = store.records.episodes.find((item) => item.id === scriptStudioEpisodeId);
      const values = { series: String(episode?.series || "1"), episodeId: scriptStudioEpisodeId, scriptTitle: existing?.scriptTitle || episode?.title || "", scriptText: text, versionsJson: existing?.versionsJson || "[]", analysisJson: existing?.analysisJson || "{}", storyboardJson: existing?.storyboardJson || "[]", breakdownJson: existing?.breakdownJson || "[]", status: existing?.status || "draft" };
      const next = existing ? updateRecord(store, "script_studio", existing.id, values) : createRecord(store, "script_studio", values);
      await persist(next);
    }
    input.value = "";
  });
  $("#export-data").addEventListener("click", exportData);
  $("#import-file").addEventListener("change", async (event) => {
    await importData(event.target.files?.[0]);
    event.target.value = "";
  });
  $("#admin-logout")?.addEventListener("click", async () => {
    const button = $("#admin-logout");
    button.disabled = true;
    try {
      await logout();
      workspacePanel.hidden = true;
      loginPanel.hidden = false;
      loginForm?.reset();
      const errorBox = $("#admin-login-error");
      if (errorBox) errorBox.hidden = true;
    } catch (error) {
      showToast(`${t("La déconnexion n’a pas abouti :", "Sign-out failed:")} ${error.message}`, true);
    } finally { button.disabled = false; }
  });
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
}

async function start() {
  const params = new URLSearchParams(window.location.search);
  const savedModule = params.get("module");
  const savedScope = params.get("scope");
  if (savedModule && (savedModule === "dashboard" || savedModule === "google_services" || getModule(savedModule))) currentModule = savedModule;
  if (["all", "shared", "1", "2", "3"].includes(savedScope)) currentScope = savedScope;
  loginForm?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const errorBox = $("#admin-login-error");
    errorBox.hidden = true;
    const button = loginForm.querySelector('button[type="submit"]');
    button.disabled = true;
    try {
      await login(loginForm.elements.email.value, loginForm.elements.password.value);
      await loadAuthenticatedWorkspace();
    } catch (error) {
      errorBox.textContent = error.message;
      errorBox.hidden = false;
    } finally { button.disabled = false; }
  });
  bindEvents();
  $("#download-local-recovery")?.addEventListener("click", async () => {
    const raw = await readLocalRecoverySnapshot();
    if (!raw) { showToast(t("Aucune archive locale récupérable n’est disponible.", "No recoverable local archive is available."), true); return; }
    saveDownload(`carthago-one-local-recovery-${new Date().toISOString().slice(0, 10)}.json`, raw, "application/json");
  });
  checkSession().then(loadAuthenticatedWorkspace).catch(() => { loginPanel.hidden = false; workspacePanel.hidden = true; });
}

async function loadAuthenticatedWorkspace() {
  try {
    let localStore;
    try { localStore = loadStore(localStorage); } catch { localStore = createDemoStore(); }
    const rawLocalStore = localStorage.getItem(STORAGE_KEY);
    const remote = await loadRemoteStore();
    const localCount = Object.values(localStore.records).reduce((sum, rows) => sum + rows.length, 0);
    const remoteCount = Object.values(remote.records).reduce((sum, rows) => sum + rows.length, 0);
    if (remoteCount > 0) {
      if (rawLocalStore && localCount > 0) {
        localRecoverySource = rawLocalStore;
        const savedSnapshot = await readLocalRecoverySnapshot();
        localRecoveryReady = savedSnapshot === rawLocalStore || await storeLocalRecoverySnapshot(rawLocalStore);
      } else {
        localRecoverySource = null;
        localRecoveryReady = true;
      }
      store = remote;
      const existingCharacterNames = new Set((remote.records.characters || []).map((item) => normalize(item.name).trim()).filter(Boolean));
      const seedCast = createDemoStore().records.characters.filter((item) => item.id.startsWith("s1-cast-") && !existingCharacterNames.has(normalize(item.name).trim()));
      if (seedCast.length) {
        try {
          const seedOnly = createDemoStore();
          for (const moduleId of Object.keys(seedOnly.records)) seedOnly.records[moduleId] = [];
          seedOnly.records.characters = seedCast;
          await importRemoteBackup(exportBackup(seedOnly));
          store = await loadRemoteStore();
        } catch (error) {
          showToast(`${t("La liste de casting n’a pas pu être ajoutée automatiquement :", "The cast list could not be added automatically:")} ${error.message}`, true);
        }
      }
      if (localRecoveryReady) store = saveStore(localStorage, store);
      const recoveryButton = $("#download-local-recovery");
      if (recoveryButton) recoveryButton.hidden = !(await readLocalRecoverySnapshot());
    } else {
      store = localStore;
      if (localCount) showToast(TEXT.noData);
    }
    loginPanel.hidden = true;
    workspacePanel.hidden = false;
    render();
  } catch (error) {
    loginPanel.hidden = false;
    workspacePanel.hidden = true;
    const errorBox = $("#admin-login-error");
    errorBox.textContent = error.message;
    errorBox.hidden = false;
  }
}

start();
