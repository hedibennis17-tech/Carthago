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
  WORKFLOW_STATUS_VALUES,
} from "./production-data.js";
import { checkSession, createProject, createRemoteRecord, deleteRemoteRecord, importRemoteBackup, listProjects, loadRemoteStore, login, logout, setApiProject, updateRemoteRecord } from "./admin-api.js";
import { DEFAULT_PROJECT, emptyStore, isDefaultProject, isValidScope, projectStorage, readActiveProject, seriesOptionsFor, seriesScopes, writeActiveProject } from "./project-context.js";
import { getProjectType } from "./project-setup.js";
import { describeSetupPreview, readSetupForm, renderProjectsPage } from "./projects-view.js";
import { upload } from "@vercel/blob/client";
import { compareEpisodeRecords, sortRecordsBySeries } from "./record-order.js";
import { addStoryboardScene, addStoryboardShot, buildStoryboardImagePrompt, createStoryboardExchange, createGeminiManualPrompt, deleteStoryboardShot, duplicateStoryboardShot, moveStoryboardShot, parseStoryboardExchange, parseGeminiManualResponse, parseScript, parseJsonArray, syncStoryboardAnalysis } from "./script-studio.js";
import { acceptInvite, addMedia, createRemoteRelation, deleteMedia, geminiAnalyzeScript, geminiStatus, inviteMember, listMedia, listMembers, listRemoteRelations, readInvite, revokeMember } from "./admin-api.js";
import { can } from "./roles.js";
import { MEMBER_ROLE_LABELS, readMemberForm } from "./projects-view.js";
import { readMediaForm, renderMediaPage } from "./media-view.js";
import { applyGeneration, geminiTagScene, listGenerations, startGeneration } from "./admin-api.js";
import { BREAKDOWN_CATEGORIES, categoryForModule, elementsFor, foldText, serializeFormat, splitInlineDialogue } from "./celtx-editor.js";
import { mountCeltxEditor, readCeltx, renderCeltxEditor, renderLines } from "./celtx-view.js";
import { OPEN_STATUSES, renderProgress, renderSceneMusic, renderShotGeneration, summarizeProgress } from "./generation-view.js";
import { filterGoogleServices, renderGoogleServicesCards } from "./google-services-view.js";
import { appendColabHistory, COLAB_HISTORY_MAX_ITEMS, createColabNotebook, createColabTaskPackage, loadColabHistory, parseColabResultPackage, saveColabHistory } from "./colab-lab.js";
import { renderColabLab } from "./colab-lab-view.js";
import { EPISODE_STORY_CATEGORIES, planEpisodeImport } from "./episode-story-import.js";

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
  episodeStoryImportHelp: t("Choisis un fichier JSON ou TXT au format de la norme Fiche épisode, puis clique sur « Analyser et extraire » (sans IA) : les champs vides sont remplis, rien n’est enregistré. Vérifie puis enregistre la fiche.", "Choose a file and click “Analyze and extract”: recognized fields will be filled without saving. Review them, then save the record."),
  analyzeEpisodeStory: t("Analyser et extraire", "Analyze and extract"),
  analyzingEpisodeStory: t("Analyse en cours…", "Analyzing…"),
  analyzingEpisodeStoryAi: t("Analyse Gemini en cours… (jusqu’à une minute)", "Gemini analysis… (up to a minute)"),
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
  googleServicesNotice: t("Gemini API est le premier service branché : sa carte indique s’il est connecté ou si la clé manque. Les autres services restent informatifs; aucun compte ni service payant n’est activé ici.", "Gemini API is the first connected service: its card shows whether it is connected or the key is missing. Other services remain informational; no account or paid service is enabled here."),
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
let pendingColabResult = null;
let activeProjectId = readActiveProject(localStorage, window.location.search);
let projects = [DEFAULT_PROJECT];
let projectsSupported = false;
let geminiLive = null;
let sessionKind = "admin";
let sessionEmail = "";
let membersSupported = false;
let projectMembers = null;
let lastInvite = null;
let mediaItems = null;
let generation = { episodeId: "", jobs: [], configured: false, storageReady: false, costs: {}, error: "", loading: false };
let generationTimer = null;
let generationReady = new Set();
let mediaError = "";
let mediaFilters = { origin: "all", kind: "all", query: "" };
let pendingInviteToken = new URLSearchParams(window.location.search).get("invite") || "";
let geminiRunning = false;
let scriptEditorMode = localStorage.getItem("carthago-script-editor") === "raw" ? "raw" : "celtx";
let celtxTags = [];
let celtxDirty = false;
let celtxReformatted = false;
setApiProject(activeProjectId);
const studioStorage = () => projectStorage(localStorage, activeProjectId);
const activeProject = () => projects.find((item) => item.id === activeProjectId) || (isDefaultProject(activeProjectId) ? DEFAULT_PROJECT : { id: activeProjectId, name: activeProjectId, settings: {} });
const activeProjectName = () => activeProject().name || activeProjectId;
const currentSeriesScopes = () => seriesScopes(store?.records?.series || []);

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
    store = saveStore(studioStorage(), next);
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

function activeRole() {
  if (sessionKind !== "member") return "owner";
  return projects.find((item) => item.id === activeProjectId)?.role || "viewer";
}

function activeDepartments() {
  return projects.find((item) => item.id === activeProjectId)?.departments || [];
}

function allowed(action, moduleId = null) {
  return can(activeRole(), action, { department: moduleId, departments: activeDepartments() });
}

function sessionLabel() {
  if (sessionKind !== "member") return TEXT.adminSession;
  return t(`Membre · ${optionLabel(MEMBER_ROLE_LABELS[activeRole()])}`, `Member · ${optionLabel(MEMBER_ROLE_LABELS[activeRole()])}`);
}

function renderNav() {
  const rows = [{ id: "dashboard", label: { fr: TEXT.dashboard, en: TEXT.dashboard }, count: null }, { id: "projects", label: { fr: "Projets", en: "Projects" }, count: null }, { id: "media", label: { fr: "Médiathèque", en: "Media library" }, count: null }, ...MODULES, { id: "google_services", label: { fr: TEXT.googleServices, en: TEXT.googleServices }, count: null }];
  moduleNav.innerHTML = rows.map((item, index) => {
    const label = item.id === "dashboard" ? TEXT.dashboard : optionLabel(item.label);
    const count = item.id === "dashboard" || item.id === "google_services" ? null : item.id === "projects" ? projects.length : item.id === "media" ? (Array.isArray(mediaItems) ? mediaItems.length : null) : moduleCount(item.id);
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
    const plannedEpisodes = Math.max(1, seriesData.reduce((sum, series) => sum + (Number(series.targetEpisodes) || 0), 0) || totalEpisodes);
    const percent = item.id === "episodes" ? Math.min(100, Math.round((count / plannedEpisodes) * 100)) : count ? 100 : 0;
    return `<div class="module-status-row"><span>${escapeHtml(optionLabel(item.label))}</span><b>${count}</b><div class="progress-track"><i style="width:${percent}%"></i></div></div>`;
  }).join("");
  const recent = MODULES.flatMap((item) => (store.records[item.id] || []).map((record) => ({ item, record })))
    .filter(({ record }) => record.updatedAt || record.createdAt)
    .sort((a, b) => Date.parse(b.record.updatedAt || b.record.createdAt) - Date.parse(a.record.updatedAt || a.record.createdAt))
    .slice(0, 5);
  const recentMarkup = recent.length ? `<div class="recent-list">${recent.map(({ item, record }) => `<div class="recent-item"><strong>${escapeHtml(moduleTitle(item, record))}</strong><span>${escapeHtml(optionLabel(item.label))} · ${escapeHtml(TEXT.scopeLabel(record.series || "shared"))}</span></div>`).join("")}</div>` : `<p class="record-summary">${escapeHtml(TEXT.noRecent)}</p>`;

  mainContent.innerHTML = `
    <div class="page-head"><div><div class="page-kicker">${escapeHtml(activeProjectName())} · ${escapeHtml(t("CENTRE DE PRODUCTION", "PRODUCTION DESK"))}</div><h1 class="page-title">${escapeHtml(TEXT.dashboard)}</h1><p class="page-description">${escapeHtml(TEXT.dashboardDescription)}</p></div><span class="draft-pill">${escapeHtml(sessionLabel())}</span></div>
    <section class="dash-kpis" aria-label="${escapeHtml(t("Indicateurs du projet", "Project indicators"))}">
      <div class="kpi-card"><span class="kpi-value">${seriesData.length}</span><span class="kpi-label">${escapeHtml(TEXT.seriesPlural)}</span></div>
      <div class="kpi-card"><span class="kpi-value">${totalEpisodes}</span><span class="kpi-label">${escapeHtml(TEXT.totalEpisodes)}</span></div>
      <div class="kpi-card"><span class="kpi-value">${characterCount}</span><span class="kpi-label">${escapeHtml(TEXT.people)}</span></div>
      <div class="kpi-card"><span class="kpi-value">${assetCount}</span><span class="kpi-label">${escapeHtml(TEXT.assets)}</span></div>
    </section>
    <div class="dashboard-grid">
      <section class="dashboard-panel"><h2 class="section-title">${escapeHtml(seriesData.length === 1 ? t("Espace du projet", "Project workspace") : t(`${seriesData.length} espaces de série`, `${seriesData.length} series workspaces`))}</h2><div class="series-overview">${cards}</div></section>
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
  if (list) list.innerHTML = renderGoogleServicesCards(currentSearch, lang, TEXT.googleServicesNoResults, { gemini: geminiLive });
  const count = $("#google-services-count", mainContent);
  if (count) count.textContent = TEXT.googleServicesFound(filterGoogleServices(currentSearch, lang, { gemini: geminiLive }).length);
}

async function refreshProjects() {
  try {
    const result = await listProjects();
    projectsSupported = Boolean(result.projectsSupported);
    membersSupported = Boolean(result.membersSupported);
    if (result.kind === "member") sessionKind = "member";
    projects = Array.isArray(result.projects) && result.projects.length ? result.projects : [DEFAULT_PROJECT];
    if (sessionKind === "member" && !(result.projects || []).length) throw Object.assign(new Error(t("Ton accès n’est rattaché à aucun projet actif. Demande une nouvelle invitation.", "Your access is not linked to any active project. Ask for a new invitation.")), { fatal: true });
  } catch (error) {
    if (error?.fatal || sessionKind === "member") throw error;
    projectsSupported = false;
    projects = [DEFAULT_PROJECT];
  }
  if (!projects.some((item) => item.id === activeProjectId)) {
    activeProjectId = writeActiveProject(localStorage, projects[0]?.id || DEFAULT_PROJECT.id);
    setApiProject(activeProjectId);
  }
  const importLabel = $("#import-file")?.closest("label");
  if (importLabel) importLabel.hidden = sessionKind === "member";
}

function renderScopeOptions() {
  const scopes = currentSeriesScopes();
  const seriesById = new Map((store?.records?.series || []).map((item) => [String(item.series), item]));
  const label = (scope) => {
    const name = seriesById.get(scope)?.name;
    return name && scopes.length > 1 ? `${TEXT.scopeSeries(scope)} · ${name}` : TEXT.scopeSeries(scope);
  };
  const overview = scopes.length > 1 ? t(`Vue générale · ${scopes.length} séries`, `Overview · ${scopes.length} series`) : t("Vue générale", "Overview");
  scopeSelect.innerHTML = [`<option value="all">${escapeHtml(overview)}</option>`, ...scopes.map((scope) => `<option value="${escapeHtml(scope)}">${escapeHtml(label(scope))}</option>`), `<option value="shared">${escapeHtml(TEXT.scopeShared)}</option>`].join("");
  if (!isValidScope(currentScope, store?.records?.series || [])) currentScope = "all";
}

function renderProjects() {
  const canManageMembers = projectsSupported && allowed("members.manage");
  mainContent.innerHTML = renderProjectsPage({ projects, activeProjectId, projectsSupported, lang, canCreate: sessionKind !== "member", canManageMembers, members: projectMembers, membersSupported, invite: lastInvite, roleLabel: sessionKind === "member" ? optionLabel(MEMBER_ROLE_LABELS[activeRole()]) : "" });
  updateProjectPreview();
  updateMemberFormFields();
  if (canManageMembers && membersSupported && projectMembers === null) refreshMembers();
}

function updateMemberFormFields() {
  const form = $("[data-member-form]", mainContent);
  if (!form) return;
  const field = $("[data-member-departments-field]", form);
  if (field) field.hidden = form.elements.role.value !== "department";
}

async function refreshMembers() {
  try {
    const result = await listMembers();
    projectMembers = result.members || [];
  } catch (error) {
    projectMembers = [];
    showToast(error.message, true);
  }
  if (currentModule === "projects") renderProjects();
}

async function submitMember(member) {
  try {
    const result = await inviteMember(member);
    lastInvite = { email: result.member.email, url: new URL(result.invitePath, window.location.origin).toString() };
    projectMembers = null;
    showToast(t(`Invitation prête pour ${result.member.email}.`, `Invitation ready for ${result.member.email}.`));
    await refreshMembers();
  } catch (error) {
    showToast(error.message, true);
  }
}

async function removeMember(email) {
  if (!window.confirm(t(`Retirer l’accès de ${email} à ce projet ?`, `Remove ${email}’s access to this project?`))) return;
  try {
    await revokeMember(email);
    showToast(t(`Accès retiré pour ${email}.`, `Access removed for ${email}.`));
    projectMembers = null;
    await refreshMembers();
  } catch (error) { showToast(error.message, true); }
}

function mediaRecordTitle(moduleId, recordId) {
  const definition = getModule(moduleId);
  const record = definition ? (store.records[moduleId] || []).find((item) => item.id === recordId) : null;
  return record ? moduleTitle(definition, record) : "";
}

function renderMedia() {
  mainContent.innerHTML = renderMediaPage({ media: mediaItems, error: mediaError, projectName: activeProjectName(), lang, filters: mediaFilters, records: store.records, recordTitle: mediaRecordTitle, canWrite: projectsSupported && MODULES.some(({ id }) => allowed("records.write", id)), canDelete: allowed("records.delete"), supported: projectsSupported });
  updateMediaFormFields();
  if (projectsSupported && mediaItems === null && !mediaError) refreshMedia();
}

function updateMediaFormFields() {
  const form = $("[data-media-form]", mainContent);
  if (!form) return;
  const ai = ["ai-generated", "flow-handoff"].includes(form.elements.origin.value);
  form.querySelectorAll("[data-media-ai-only]").forEach((item) => { item.hidden = !ai; });
  form.elements.model.required = ai;
}

function updateMediaRecordOptions() {
  const form = $("[data-media-form]", mainContent);
  if (!form) return;
  const moduleId = form.elements.moduleId.value;
  const select = form.elements.recordId;
  const definition = getModule(moduleId);
  const rows = definition ? store.records[moduleId] || [] : [];
  select.innerHTML = `<option value="">${escapeHtml(t("Aucune", "None"))}</option>${rows.map((record) => `<option value="${escapeHtml(record.id)}">${escapeHtml(moduleTitle(definition, record))}</option>`).join("")}`;
  select.disabled = !rows.length;
}

async function refreshMedia() {
  try {
    const result = await listMedia();
    mediaItems = result.media || [];
    mediaError = "";
  } catch (error) {
    mediaItems = null;
    mediaError = error.message;
  }
  if (currentModule === "media") renderMedia();
  renderNav();
}

async function submitMedia(form) {
  const button = form.querySelector('button[type="submit"]');
  if (button) button.disabled = true;
  try {
    await addMedia(readMediaForm(form));
    showToast(t("Média ajouté à la médiathèque.", "Media added to the library."));
    mediaItems = null;
    await refreshMedia();
  } catch (error) {
    showToast(error.message, true);
    if (button) button.disabled = false;
  }
}

async function removeMedia(id) {
  if (!window.confirm(t("Supprimer ce média de la médiathèque ? Le fichier lui-même n’est pas effacé.", "Delete this media from the library? The file itself is not erased."))) return;
  try {
    await deleteMedia(id);
    showToast(t("Média supprimé de la médiathèque.", "Media deleted from the library."));
    mediaItems = null;
    await refreshMedia();
  } catch (error) { showToast(error.message, true); }
}

function updateProjectPreview() {
  const form = $("[data-new-project-form]", mainContent);
  if (!form) return;
  const setup = readSetupForm(form);
  const type = getProjectType(setup.type);
  form.querySelectorAll("[data-episodic-only]").forEach((field) => { field.hidden = !type?.episodic; });
  const preview = $("[data-project-preview]", form);
  if (preview) preview.textContent = describeSetupPreview(type, { seasons: Number(setup.seasons) || 1, episodesPerSeason: Number(setup.episodesPerSeason) || 1 }, lang);
}

async function switchProject(projectId) {
  if (!projects.some((item) => item.id === projectId)) return;
  activeProjectId = writeActiveProject(localStorage, projectId);
  setApiProject(activeProjectId);
  const url = new URL(window.location.href);
  url.searchParams.set("project", activeProjectId);
  window.history.replaceState({}, "", url);
  currentModule = "dashboard";
  currentScope = "all";
  currentSearch = "";
  currentStatus = "all";
  scriptStudioEpisodeId = "";
  pendingColabResult = null;
  projectMembers = null;
  lastInvite = null;
  mediaItems = null;
  mediaError = "";
  await loadAuthenticatedWorkspace();
  showToast(t(`Projet ouvert : ${activeProjectName()}`, `Project opened: ${activeProjectName()}`));
}

async function submitNewProject(form) {
  const button = form.querySelector('button[type="submit"]');
  if (button) button.disabled = true;
  try {
    const result = await createProject(readSetupForm(form));
    await refreshProjects();
    showToast(t(`Projet créé : ${result.project.name} (${result.summary.episodes} épisode(s)).`, `Project created: ${result.project.name} (${result.summary.episodes} episode(s)).`));
    await switchProject(result.project.id);
  } catch (error) {
    showToast(error.message, true);
    if (button) button.disabled = false;
  }
}

function renderGoogleServices() {
  mainContent.innerHTML = `
    <div class="page-head"><div><div class="page-kicker">${escapeHtml(activeProjectName())} · ${escapeHtml(t("CENTRE DE PRODUCTION", "PRODUCTION DESK"))}</div><h1 class="page-title">${escapeHtml(TEXT.googleServices)}</h1><p class="page-description">${escapeHtml(TEXT.googleServicesDescription)}</p></div><span class="draft-pill">${escapeHtml(t("LECTURE SEULE", "READ ONLY"))}</span></div>
    <section class="google-services-notice" role="note"><strong>${escapeHtml(t("État de connexion", "Connection status"))}</strong><p>${escapeHtml(TEXT.googleServicesNotice)}</p><p class="google-colab-note">${escapeHtml(TEXT.googleColabNotice)}</p></section>
    <div class="google-services-toolbar"><label for="google-services-search">${escapeHtml(TEXT.googleServicesSearch)}</label><input id="google-services-search" data-google-services-search type="search" class="search-input" autocomplete="off"/><span id="google-services-count" class="record-count"></span></div>
    <div id="google-services-list" class="google-services-grid" aria-live="polite"></div>
    ${renderColabLab({ episodes: store.records.episodes, scenes: store.records.scenes, history: loadColabHistory(studioStorage()), lang })}`;
  $("#google-services-search", mainContent).value = currentSearch;
  updateGoogleServicesResults();
  updateColabSceneOptions();
  pendingColabResult = null;
  refreshGeminiStatus().then(() => { if (currentModule === "google_services") updateGoogleServicesResults(); });
}

async function refreshGeminiStatus() {
  try {
    geminiLive = await geminiStatus();
  } catch (error) {
    geminiLive = { error: error.message || t("Vérification impossible.", "Check failed.") };
  }
  return geminiLive;
}

function renderGeminiServerBox() {
  if (!geminiLive) return `<div class="gemini-server-box" data-gemini-server><strong>${escapeHtml(t("Gemini · vérification…", "Gemini · checking…"))}</strong></div>`;
  if (geminiLive.error) return `<div class="gemini-server-box is-missing" data-gemini-server><strong>${escapeHtml(t("Gemini · état inconnu", "Gemini · unknown status"))}</strong><p>${escapeHtml(geminiLive.error)}</p></div>`;
  if (!geminiLive.configured) return `<div class="gemini-server-box is-missing" data-gemini-server><strong>${escapeHtml(t("Gemini · clé manquante", "Gemini · key missing"))}</strong><p>${escapeHtml(t("L’analyse automatique sera disponible dès que la variable GEMINI_API_KEY sera ajoutée dans Vercel. En attendant, utilise le copier-coller vers AI Studio ci-dessous.", "Automatic analysis becomes available once the GEMINI_API_KEY variable is added in Vercel. Until then, use copy and paste to AI Studio below."))}</p></div>`;
  return `<div class="gemini-server-box" data-gemini-server><strong>${escapeHtml(t(`Gemini connecté · ${geminiLive.model}`, `Gemini connected · ${geminiLive.model}`))}</strong><p>${escapeHtml(t("Coche la confirmation, puis lance l’analyse : le texte du scénario est envoyé à Google Gemini depuis le serveur. Le résultat est vérifié (citations exactes du scénario) puis enregistré comme propositions à revoir.", "Check the confirmation, then start the analysis: the screenplay text is sent to Google Gemini from the server. The result is checked (exact quotes from the screenplay) and saved as proposals to review."))}</p><div class="manual-ai-actions"><button type="button" class="button-primary" data-gemini-analyze ${geminiRunning ? "disabled" : ""}>${escapeHtml(geminiRunning ? t("Analyse en cours…", "Analysing…") : t("Analyser avec Gemini", "Analyse with Gemini"))}</button></div></div>`;
}

function updateGeminiServerBox() {
  const box = $("[data-gemini-server]", mainContent);
  if (!box) return;
  const holder = document.createElement("div");
  holder.innerHTML = renderGeminiServerBox();
  box.replaceWith(holder.firstElementChild);
}

function updateColabSceneOptions() {
  const episodeId = $("[data-colab-episode]", mainContent)?.value;
  const sceneSelect = $("[data-colab-scene]", mainContent);
  if (!sceneSelect) return;
  for (const option of sceneSelect.options) {
    if (!option.value) continue;
    const belongs = option.dataset.episodeId === episodeId;
    option.hidden = !belongs;
    option.disabled = !belongs;
  }
  if (sceneSelect.selectedOptions[0]?.disabled) sceneSelect.value = "";
}

function exportColabTask() {
  try {
    const episodeId = $("[data-colab-episode]", mainContent)?.value;
    const episode = store.records.episodes.find((item) => item.id === episodeId);
    const sceneId = $("[data-colab-scene]", mainContent)?.value;
    const sourceScene = sceneId ? store.records.scenes.find((item) => item.id === sceneId) : null;
    const expectedSceneRef = episode ? `S${episode.series || "?"} · E${String(episode.episodeNumber || "?").padStart(2, "0")} — ${episode.title || "Épisode sans titre"}` : "";
    const scene = sourceScene && sourceScene.episodeRef === expectedSceneRef ? { ...sourceScene, episodeId: episode.id } : null;
    if (sceneId && !scene) throw new Error(t("La scène sélectionnée n’est pas reliée à cet épisode.", "The selected scene is not linked to this episode."));
    const task = createColabTaskPackage({ episode, scene, notebookId: $("[data-colab-notebook-select]", mainContent)?.value, project: { id: activeProjectId, name: activeProjectName() } });
    saveDownload(`carthago-colab-task-${task.taskId}.json`, JSON.stringify(task, null, 2), "application/json;charset=utf-8");
    showToast(t("Paquet CPU-only téléchargé. Aucun scénario, média ou secret n’a été inclus.", "CPU-only package downloaded. No screenplay, media, or secret was included."));
  } catch (error) { showToast(error.message, true); }
}

async function prepareColabResultImport(file) {
  const preview = $("[data-colab-import-preview]", mainContent);
  const saveButton = $("[data-colab-save-result]", mainContent);
  const storyboardButton = $("[data-colab-download-storyboard]", mainContent);
  pendingColabResult = null;
  if (saveButton) saveButton.disabled = true;
  if (storyboardButton) storyboardButton.hidden = true;
  if (!file) return;
  if (file.size > 1_000_000) {
    if (preview) preview.textContent = t("Le fichier dépasse la limite de 1 Mo; aucun résultat n’a été importé.", "File exceeds the 1 MB limit; no result was imported.");
    return;
  }
  try {
    const episodeId = $("[data-colab-import-episode]", mainContent)?.value;
    const existing = studioRecord(episodeId);
    const result = parseColabResultPackage(await file.text(), { expectedProjectId: activeProjectId, expectedEpisodeId: episodeId, expectedRecordId: existing?.id || null });
    pendingColabResult = result;
    if (preview) {
      const episode = store.records.episodes.find((item) => item.id === episodeId);
      const status = result.runtime.status;
      preview.textContent = `${t("Résultat validé", "Validated result")}: ${result.resultId} · ${episode?.title || episodeId} · ${result.source.notebookId} · ${status} · ${result.runtime.accelerator}${result.storyboardExchange ? t(" · paquet storyboard inclus et validé", " · storyboard exchange included and validated") : ""}. ${t("Aucune donnée de production n’a encore été modifiée.", "No production data has been changed.")}`;
    }
    if (saveButton) saveButton.disabled = false;
    if (storyboardButton) storyboardButton.hidden = !result.storyboardExchange;
  } catch (error) {
    if (preview) preview.textContent = `${t("Import refusé", "Import rejected")}: ${error.message}`;
    showToast(error.message, true);
  }
}

function savePendingColabResult() {
  if (!pendingColabResult) return;
  try {
    const history = appendColabHistory(loadColabHistory(studioStorage()), pendingColabResult);
    saveColabHistory(studioStorage(), history);
    pendingColabResult = null;
    renderGoogleServices();
    showToast(t(`Résultat ajouté au journal local (${COLAB_HISTORY_MAX_ITEMS} entrées maximum). Neon et les fiches de production sont inchangés.`, `Result added to the local log (maximum ${COLAB_HISTORY_MAX_ITEMS} entries). Neon and production records are unchanged.`));
  } catch (error) { showToast(t(`Écriture locale impossible : ${error.message}`, `Local write failed: ${error.message}`), true); }
}

function downloadColabStoryboardExchange() {
  const exchange = pendingColabResult?.storyboardExchange;
  if (!exchange) return;
  try {
    const packageData = createStoryboardExchange({
      episodeId: exchange.source.episodeId,
      episodeLabel: exchange.source.episodeLabel || "",
      recordId: exchange.source.recordId || null,
      scriptTitle: exchange.source.scriptTitle || "",
      shots: exchange.shots,
    });
    saveDownload(`carthago-colab-storyboard-${exchange.source.episodeId}.json`, JSON.stringify(packageData, null, 2), "application/json;charset=utf-8");
    showToast(t("Échange storyboard revalidé et téléchargé. Utilise ensuite l’import Phase 4 dans Script Studio; rien n’a été remplacé.", "Storyboard exchange revalidated and downloaded. Use the Phase 4 import in Script Studio next; nothing was replaced."));
  } catch (error) { showToast(error.message, true); }
}

function fieldValueLabel(definition, key, value) {
  const field = definition.fields.find((item) => item.key === key);
  if (key === "series") return optionLabel(seriesOptionsFor(store.records.series, lang).find((item) => item.value === String(value))) || String(value || "");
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
    <div class="module-toolbar"><div class="filter-group"><input class="search-input" id="record-search" type="search" value="${escapeHtml(currentSearch)}" placeholder="${escapeHtml(TEXT.search)}" aria-label="${escapeHtml(TEXT.search)}"/><select class="filter-select" id="status-filter" aria-label="${escapeHtml(TEXT.allStatuses)}"><option value="all">${escapeHtml(TEXT.allStatuses)}</option>${WORKFLOW_STATUS_VALUES.map((status) => `<option value="${status}" ${currentStatus === status ? "selected" : ""}>${escapeHtml(currentStatusLabel(status))}</option>`).join("")}</select></div><span class="record-count">${escapeHtml(TEXT.found(filtered.length))} · ${rows.length} ${escapeHtml(t("dans l’espace", "in workspace"))}</span></div>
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

function renderManualGeminiPanel(draft, episode) {
  const manual = draft.analysis?.manualGemini;
  const savedResults = Array.isArray(manual?.scenes) && manual.scenes.length
    ? `<section class="script-history manual-ai-results"><h2>${escapeHtml(manual.provider === "gemini-api" ? t(`Dernière analyse Gemini${manual.model ? ` (${manual.model})` : ""} · propositions à vérifier`, `Latest Gemini analysis${manual.model ? ` (${manual.model})` : ""} · proposals to review`) : t("Dernière analyse manuelle · propositions à vérifier", "Latest manual analysis · proposals to review"))}</h2>${manual.scenes.map((scene) => `<article class="manual-ai-result"><h3>${escapeHtml(`S${scene.sceneNumber} · ${scene.heading}`)}</h3>${scene.summary ? `<p>${escapeHtml(scene.summary)}</p>` : ""}<p class="script-source-excerpt">${escapeHtml(scene.sourceExcerpt)}</p>${scene.characters?.length ? `<p><strong>${escapeHtml(t("Personnages proposés :", "Suggested characters:"))}</strong> ${scene.characters.map(escapeHtml).join(", ")}</p>` : ""}${scene.locations?.length ? `<p><strong>${escapeHtml(t("Lieux proposés :", "Suggested locations:"))}</strong> ${scene.locations.map(escapeHtml).join(", ")}</p>` : ""}${scene.historicalQuestions?.length ? `<ul>${scene.historicalQuestions.map((item) => `<li>${escapeHtml(item.question)}<p class="script-source-excerpt">${escapeHtml(item.sourceExcerpt)}</p></li>`).join("")}</ul>` : ""}</article>`).join("")}</section>`
    : "";
  return `<details class="manual-ai-panel" open><summary>${escapeHtml(t("Assistance Gemini", "Gemini assistance"))}</summary><label class="manual-ai-consent"><input type="checkbox" data-gemini-consent/><span>${escapeHtml(t("J’ai vérifié le scénario et j’accepte que son texte soit envoyé à Google Gemini pour analyse.", "I reviewed the screenplay and agree that its text is sent to Google Gemini for analysis."))}</span></label>${renderGeminiServerBox()}<p class="script-privacy-note">${escapeHtml(t("Autre option, sans clé : prépare le prompt, colle-le toi-même dans Google AI Studio, puis colle la réponse JSON ici.", "Other option, without a key: prepare the prompt, paste it yourself into Google AI Studio, then paste the JSON answer here."))}</p><div class="manual-ai-actions"><button type="button" class="button-secondary" data-gemini-copy-prompt>${escapeHtml(t("Préparer et copier le prompt", "Prepare and copy prompt"))}</button><a class="button-secondary" href="https://aistudio.google.com/" target="_blank" rel="noopener noreferrer">${escapeHtml(t("Ouvrir Google AI Studio", "Open Google AI Studio"))} ↗</a></div><textarea class="manual-ai-prompt" data-gemini-prompt rows="8" readonly hidden aria-label="${escapeHtml(t("Prompt prêt à copier", "Prompt ready to copy"))}"></textarea><label class="prod-field wide manual-ai-response"><span>${escapeHtml(t("Réponse JSON de Google AI Studio — collée par l’administrateur", "Google AI Studio JSON response — pasted by the admin"))}</span><textarea data-gemini-response rows="12" maxlength="200000" spellcheck="false" placeholder="${escapeHtml(t("Colle ici l’objet JSON renvoyé. Aucun contenu n’est envoyé par ce champ.", "Paste the returned JSON object here. This field sends nothing."))}"></textarea></label><button type="button" class="button-primary" data-gemini-import>${escapeHtml(t("Valider et enregistrer les propositions", "Validate and save proposals"))}</button><p class="manual-ai-status" data-gemini-status role="status" aria-live="polite"></p>${savedResults}</details>`;
}

async function prepareManualGeminiPrompt() {
  const status = $("[data-gemini-status]", mainContent);
  try {
    if (!$('[data-gemini-consent]', mainContent)?.checked) throw new Error(t("Coche d’abord la confirmation d’envoi à Google.", "Check the confirmation of sending to Google first."));
    const text = $("[data-studio-script]", mainContent)?.value || "";
    const episode = store.records.episodes.find((item) => item.id === scriptStudioEpisodeId);
    const allowedModuleIds = MODULES.map(({ id }) => id).filter((id) => id !== "script_studio");
    const prompt = createGeminiManualPrompt({ scriptTitle: $("[data-studio-title]", mainContent)?.value || episode?.title || "", episodeLabel: episode ? `S${episode.series} · E${String(episode.episodeNumber).padStart(2, "0")} — ${episode.title}` : "", scriptText: text, allowedModuleIds });
    const preview = $("[data-gemini-prompt]", mainContent);
    if (!preview) throw new Error(t("Zone de prompt indisponible.", "Prompt field unavailable."));
    preview.value = prompt;
    preview.hidden = false;
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(prompt);
      if (status) status.textContent = t("Prompt copié. Rien n’a été envoyé; ouvre AI Studio et colle-le toi-même si tu confirmes ce transfert.", "Prompt copied. Nothing was sent; open AI Studio and paste it yourself if you confirm this transfer.");
    } catch {
      preview.focus();
      preview.select();
      if (status) status.textContent = t("Copie automatique indisponible : le prompt est affiché et sélectionné pour une copie manuelle. Rien n’a été envoyé.", "Automatic copy unavailable: the prompt is displayed and selected for manual copying. Nothing was sent.");
    }
  } catch (error) {
    if (status) status.textContent = error.message;
    else showToast(error.message, true);
  }
}

async function importManualGeminiResponse() {
  const status = $("[data-gemini-status]", mainContent);
  try {
    const previous = studioRecord(scriptStudioEpisodeId);
    const episode = store.records.episodes.find((item) => item.id === scriptStudioEpisodeId);
    if (!episode) throw new Error(t("Aucun épisode associé.", "No linked episode."));
    const scriptText = $("[data-studio-script]", mainContent)?.value || "";
    const allowedModuleIds = MODULES.map(({ id }) => id).filter((id) => id !== "script_studio");
    const validated = parseGeminiManualResponse($("[data-gemini-response]", mainContent)?.value || "", scriptText, allowedModuleIds);
    await saveGeminiAnalysis({ previous, episode, scriptText, validated, provider: "manual-google-ai-studio", status });
  } catch (error) {
    if (status) status.textContent = error.message;
    else showToast(error.message, true);
  }
}

async function analyzeWithGeminiServer() {
  const status = $("[data-gemini-status]", mainContent);
  if (geminiRunning) return;
  try {
    if (!$('[data-gemini-consent]', mainContent)?.checked) throw new Error(t("Coche d’abord la confirmation d’envoi à Google.", "Check the confirmation of sending to Google first."));
    const previous = studioRecord(scriptStudioEpisodeId);
    const episode = store.records.episodes.find((item) => item.id === scriptStudioEpisodeId);
    if (!episode) throw new Error(t("Aucun épisode associé.", "No linked episode."));
    const scriptText = $("[data-studio-script]", mainContent)?.value || "";
    if (!scriptText.trim()) throw new Error(t("Le scénario est vide.", "The screenplay is empty."));
    const allowedModuleIds = MODULES.map(({ id }) => id).filter((id) => id !== "script_studio");
    geminiRunning = true;
    updateGeminiServerBox();
    if (status) status.textContent = t("Gemini analyse le scénario…", "Gemini is analysing the screenplay…");
    const result = await geminiAnalyzeScript({ scriptTitle: $("[data-studio-title]", mainContent)?.value || episode.title || "", episodeLabel: `S${episode.series} · E${String(episode.episodeNumber).padStart(2, "0")} — ${episode.title}`, scriptText, allowedModuleIds });
    await saveGeminiAnalysis({ previous, episode, scriptText, validated: result, provider: "gemini-api", model: result.model, status });
  } catch (error) {
    if (status) status.textContent = error.message;
    else showToast(error.message, true);
  } finally {
    geminiRunning = false;
    updateGeminiServerBox();
  }
}

async function saveGeminiAnalysis({ previous, episode, scriptText, validated, provider, model = "", status }) {
  {
    let analysis = {};
    try {
      const parsedAnalysis = JSON.parse(previous?.analysisJson || "{}");
      if (parsedAnalysis && typeof parsedAnalysis === "object" && !Array.isArray(parsedAnalysis)) analysis = parsedAnalysis;
    } catch { /* invalid legacy analysis is not trusted */ }
    const breakdown = parseJsonArray(previous?.breakdownJson);
    const keyOf = (item) => JSON.stringify([item.moduleId, Number(item.sceneNumber), normalize(item.label), normalize(item.sourceExcerpt)]);
    const known = new Set(breakdown.map(keyOf));
    const additions = validated.breakdown.filter((item) => !known.has(keyOf(item))).map((item) => ({ ...item, provenance: provider }));
    const mergedBreakdown = [...breakdown, ...additions];
    analysis.manualGemini = { provider, ...(model ? { model } : {}), importedAt: new Date().toISOString(), schemaVersion: validated.schemaVersion, scenes: validated.scenes };
    const values = {
      series: String(episode.series), episodeId: episode.id,
      scriptTitle: $("[data-studio-title]", mainContent)?.value || previous?.scriptTitle || episode.title,
      scriptText,
      versionsJson: JSON.stringify(parseJsonArray(previous?.versionsJson)),
      analysisJson: JSON.stringify(analysis),
      storyboardJson: JSON.stringify(parseJsonArray(previous?.storyboardJson)),
      breakdownJson: JSON.stringify(mergedBreakdown),
      lastAnalyzedAt: previous?.lastAnalyzedAt || "",
      parserVersion: previous?.parserVersion || "",
      status: previous?.status || "draft",
    };
    if (values.analysisJson.length > 95_000 || values.breakdownJson.length > 95_000) throw new Error(t("L’analyse combinée dépasse la taille des champs existants; aucun changement n’a été enregistré.", "The combined analysis exceeds the existing field limits; nothing was saved."));
    const next = previous ? updateRecord(store, "script_studio", previous.id, values) : createRecord(store, "script_studio", values);
    const saved = await persist(next, provider === "gemini-api" ? t(`Analyse Gemini enregistrée : ${validated.scenes.length} scène(s), ${additions.length} proposition(s) à vérifier.`, `Gemini analysis saved: ${validated.scenes.length} scene(s), ${additions.length} proposal(s) to review.`) : t("Analyse Gemini manuelle enregistrée comme propositions à vérifier.", "Manual Gemini analysis saved as proposals for review."));
    if (!saved && status) status.textContent = t("Échec de l’enregistrement; consulte le message de synchronisation.", "Save failed; see the sync message.");
  }
}

function renderStoryboardEditor(episode, episodeOptions, shots) {
  const textField = (label, field, value = "", rows = 2) => `<label class="prod-field"><span>${escapeHtml(label)}</span><textarea data-shot-field="${field}" rows="${rows}">${escapeHtml(value || "")}</textarea></label>`;
  const shotCards = shots.map((shot, index) => {
    const canMoveUp = index > 0 && Number(shots[index - 1].sceneNumber) === Number(shot.sceneNumber);
    const canMoveDown = index < shots.length - 1 && Number(shots[index + 1].sceneNumber) === Number(shot.sceneNumber);
    const statusOptions = [["draft", t("Brouillon", "Draft")], ["proposed", t("À vérifier", "Needs review")], ["approved", t("Approuvé par l’admin", "Admin approved")], ["rejected", t("Rejeté", "Rejected")]];
    const imageKindOptions = [["", t("Choisir…", "Choose…")], ["ai_previsualization", t("Prévisualisation IA", "AI previsualization")], ["historical_reference", t("Référence visuelle", "Visual reference")]];
    const statusSelect = statusOptions.map(([value, label]) => `<option value="${value}" ${(shot.status || "proposed") === value ? "selected" : ""}>${escapeHtml(label)}</option>`).join("");
    const imageKindSelect = imageKindOptions.map(([value, label]) => `<option value="${value}" ${(shot.imageKind || "") === value ? "selected" : ""}>${escapeHtml(label)}</option>`).join("");
    const imageNotice = shot.imageKind === "ai_previsualization"
      ? `<p class="storyboard-ai-warning">${escapeHtml(t("Prévisualisation IA — image de travail uniquement, jamais une preuve historique.", "AI previsualization — working image only, never historical evidence."))}</p>`
      : shot.imageKind === "historical_reference"
        ? `<p class="storyboard-reference-note">${escapeHtml(t("Référence visuelle — vérifier la source et les droits d’usage.", "Visual reference — verify its source and usage rights."))}</p>`
        : `<p class="storyboard-reference-note">${escapeHtml(t("Catégorise l’image avant son téléversement; aucune provenance n’est déduite automatiquement.", "Categorize the image before upload; provenance is never inferred automatically."))}</p>`;
    return `<article class="storyboard-card" data-storyboard-card="${index}">
      <div class="storyboard-shot-heading"><div class="storyboard-shot-fields">
        <label class="prod-field"><span>${escapeHtml(t("Scène", "Scene"))}</span><input type="number" min="1" step="1" data-shot-field="sceneNumber" value="${escapeHtml(shot.sceneNumber || 1)}"/></label>
        <label class="prod-field"><span>${escapeHtml(t("Plan", "Shot"))}</span><input type="number" min="1" step="1" data-shot-field="shotNumber" value="${escapeHtml(shot.shotNumber || 1)}"/></label>
        <label class="prod-field storyboard-camera-field"><span>${escapeHtml(t("Cadrage / caméra", "Camera direction"))}</span><input type="text" data-shot-field="cameraDirection" value="${escapeHtml(shot.cameraDirection || "")}" placeholder="${escapeHtml(t("Ex. plan large, gros plan…", "e.g. wide shot, close-up…"))}"/></label>
        <label class="prod-field"><span>${escapeHtml(t("Revue humaine", "Human review"))}</span><select data-shot-field="status">${statusSelect}</select></label>
      </div><div class="storyboard-card-actions">
        <button type="button" class="button-secondary small-button" data-studio-move-shot="-1" data-shot-index="${index}" aria-label="${escapeHtml(t("Monter le plan", "Move shot up"))}" ${canMoveUp ? "" : "disabled"}>↑</button>
        <button type="button" class="button-secondary small-button" data-studio-move-shot="1" data-shot-index="${index}" aria-label="${escapeHtml(t("Descendre le plan", "Move shot down"))}" ${canMoveDown ? "" : "disabled"}>↓</button>
        <button type="button" class="button-secondary small-button" data-studio-duplicate-shot="${index}">${escapeHtml(t("Dupliquer", "Duplicate"))}</button>
        <button type="button" class="button-danger small-button" data-studio-delete-shot="${index}">${escapeHtml(t("Supprimer", "Delete"))}</button>
      </div></div>
      ${textField(t("Extrait du scénario", "Script excerpt"), "sourceExcerpt", shot.sourceExcerpt)}
      ${textField(t("Description visuelle / action", "Visual description / action"), "visualDescription", shot.visualDescription, 4)}
      <details class="storyboard-detail"><summary>${escapeHtml(t("Détails de prise de vue et continuité", "Shot and continuity details"))}</summary><div class="storyboard-fields-grid">
        ${textField(t("Angle caméra", "Camera angle"), "cameraAngle", shot.cameraAngle)}
        ${textField(t("Mouvement caméra", "Camera movement"), "cameraMovement", shot.cameraMovement)}
        ${textField(t("Focale / optique", "Lens"), "lens", shot.lens)}
        ${textField(t("Personnages visibles", "Visible characters"), "visibleCharacters", shot.visibleCharacters)}
        ${textField(t("Costumes", "Costumes"), "costumes", shot.costumes)}
        ${textField(t("Accessoires", "Props"), "props", shot.props)}
        ${textField(t("Décor", "Set"), "set", shot.set)}
        ${textField(t("Lumière", "Lighting"), "lighting", shot.lighting)}
        ${textField(t("Ambiance", "Mood"), "mood", shot.mood)}
        ${textField(t("Son", "Sound"), "sound", shot.sound)}
        ${textField(t("Notes de continuité", "Continuity notes"), "continuityNotes", shot.continuityNotes)}
        <label class="prod-field"><span>${escapeHtml(t("Durée estimée (secondes)", "Estimated duration (seconds)"))}</span><input type="number" min="1" max="3600" step="1" data-shot-field="estimatedDurationSeconds" value="${escapeHtml(shot.estimatedDurationSeconds ?? "")}"/></label>
      </div></details>
      <div class="storyboard-prompt-field">${textField(t("Prompt image — copier manuellement dans Flow", "Image prompt — copy manually to Flow"), "imagePrompt", shot.imagePrompt, 4)}<button type="button" class="button-secondary small-button" data-studio-prepare-prompt="${index}">${escapeHtml(t("Préparer et copier le prompt", "Prepare and copy prompt"))}</button><span data-storyboard-prompt-status="${index}" aria-live="polite"></span></div>
      <div class="storyboard-image-field"><strong>${escapeHtml(t("Image de référence de ce plan", "Visual reference for this shot"))}</strong>
        <label class="prod-field"><span>${escapeHtml(t("Type / provenance visuelle", "Image type / provenance"))}</span><select data-shot-field="imageKind">${imageKindSelect}</select></label>${imageNotice}
        <div class="storyboard-image-controls"><label class="media-file-picker">${escapeHtml(t("Téléverser une image", "Upload image"))}<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" data-studio-image-upload="${index}"/></label><span class="media-upload-status" data-studio-image-status="${index}" aria-live="polite"></span></div>
        <input type="hidden" data-shot-image="${index}" value="${escapeHtml(shot.imageReference || "")}"/><input type="hidden" data-shot-field="imageBwReference" value="${escapeHtml(shot.imageBwReference || "")}"/><input type="hidden" data-shot-field="imageBwGeneratedAt" value="${escapeHtml(shot.imageBwGeneratedAt || "")}"/><div class="image-variant-switch" data-image-variant-switch ${shot.imageBwReference ? "" : "hidden"}><button type="button" class="small-button" data-image-variant="color" aria-pressed="true">${escapeHtml(t("Couleur", "Color"))}</button><button type="button" class="small-button" data-image-variant="bw" aria-pressed="false">${escapeHtml(t("Noir et blanc", "Black and white"))}</button></div><div class="storyboard-image-preview" data-studio-image-preview="${index}">${shot.imageReference ? episodeMediaPreview("media-image", shot.imageReference) : `<span class="media-preview-empty">${escapeHtml(t("Aucune image ajoutée.", "No image added."))}</span>`}</div>
        <div class="storyboard-fields-grid">${textField(t("Texte alternatif", "Alt text"), "imageAlt", shot.imageAlt)}${textField(t("Source / URL de référence", "Reference source / URL"), "imageSource", shot.imageSource)}${textField(t("Modèle IA (si applicable)", "AI model (if applicable)"), "imageModel", shot.imageModel)}${textField(t("Seed (si fournie)", "Seed (if provided)"), "imageSeed", shot.imageSeed)}${textField(t("Date de génération (si applicable)", "Generation date (if applicable)"), "imageGeneratedAt", shot.imageGeneratedAt)}${textField(t("Licence / droits (si connus)", "License / rights (if known)"), "imageLicense", shot.imageLicense)}</div>
        <small class="media-public-warning">${escapeHtml(TEXT.uploadPublicWarning)}</small>
      </div><div data-shot-generation-slot="${escapeHtml(shot.id || "")}"></div></article>`;
  }).join("");
  const list = shots.length ? `<div class="storyboard-list storyboard-grid" data-storyboard-list>${shotCards}</div>` : `<div class="empty-state"><strong>${escapeHtml(t("Aucun plan pour le moment", "No shots yet"))}</strong><p>${escapeHtml(t("Ajoute une scène ou un plan, ou analyse d’abord le scénario.", "Add a scene or a shot, or analyze the screenplay first."))}</p></div>`;
  return `<div class="script-editor-toolbar"><label class="prod-field script-episode-select"><span>${escapeHtml(t("Épisode associé", "Linked episode"))}</span><select data-studio-episode>${episodeOptions}</select></label><div><strong>${escapeHtml(episode?.title || "")}</strong><p class="record-summary">${escapeHtml(t("Storyboard privé par épisode; les champs structurés restent dans la fiche existante et se synchronisent avec l’analyse.", "Private episode storyboard; structured fields stay in the existing record and synchronize with its analysis."))}</p></div></div>
    <div class="storyboard-toolbar"><div><strong>${escapeHtml(t("Plans & continuité visuelle", "Shots & visual continuity"))}</strong><p>${escapeHtml(t("Génère images, vidéos et musiques avec Gemini depuis chaque plan et chaque scène. Chaque résultat va aussi dans la Médiathèque.", "Generate images, videos and music with Gemini from each shot and scene. Each result also goes to the media library."))}</p></div><div class="storyboard-toolbar-actions">
      <button type="button" class="button-secondary" data-storyboard-view="grid" aria-pressed="true">${escapeHtml(t("Grille", "Grid"))}</button><button type="button" class="button-secondary" data-storyboard-view="sequence" aria-pressed="false">${escapeHtml(t("Séquentielle", "Sequence"))}</button>
      <button type="button" class="button-secondary" data-studio-add-shot>${escapeHtml(t("＋ Ajouter un plan", "＋ Add a shot"))}</button><button type="button" class="button-secondary" data-studio-add-scene>${escapeHtml(t("＋ Ajouter une scène", "＋ Add a scene"))}</button>
      <button type="button" class="button-secondary" data-studio-export-storyboard>${escapeHtml(t("Exporter le pack Flow JSON", "Export Flow handoff JSON"))}</button><label class="button-secondary script-import">${escapeHtml(t("Importer un pack JSON", "Import JSON package"))}<input type="file" accept=".json,application/json" data-studio-import-storyboard/></label>
    </div></div><div data-generation-progress></div><div data-scene-music></div>${list}<button type="button" class="button-primary" data-studio-save-storyboard>${escapeHtml(t("Enregistrer le storyboard", "Save storyboard"))}</button>
    <p class="script-privacy-note">${escapeHtml(t("Transfert Flow manuel, pas d’intégration API. Le JSON transporte les URLs d’images, pas leurs fichiers. À l’import, l’épisode et l’identifiant source doivent correspondre; une sauvegarde JSON est téléchargée avant le remplacement et tous les plans importés repassent « à vérifier ».", "Manual Flow handoff, no API integration. JSON carries image URLs, not binary files. Import requires matching episode and source IDs; a backup JSON downloads before replacement and imported shots return to review."))}</p>`;
}

function tagsFromBreakdown(breakdown = []) {
  return breakdown.map((item) => ({ ...item, category: item.category || categoryForModule(item.moduleId)?.id || "" })).filter((item) => item.category && item.label);
}

function renderCeltxForDraft(draft) {
  const { lines, types } = elementsFor(draft.text, draft.record?.formatJson);
  celtxTags = tagsFromBreakdown(draft.breakdown);
  celtxDirty = false;
  celtxReformatted = false;
  return renderCeltxEditor({ lines, types, tags: celtxTags, lang });
}

function celtxCatalog() {
  const catalog = {};
  for (const category of BREAKDOWN_CATEGORIES) {
    if (!category.moduleId || !store.records[category.moduleId]) continue;
    const definition = getModule(category.moduleId);
    catalog[category.id] = store.records[category.moduleId].slice(0, 300).map((record) => ({ id: record.id, name: moduleTitle(definition, record) }));
  }
  return catalog;
}

function newRecordValues(moduleId, label, episode, tag) {
  const definition = getModule(moduleId);
  const values = { series: String(episode?.series || "1"), status: "draft", [definition.titleField]: label };
  if (moduleId === "costumes") { values.costumeName = label; values.costumeCode = `COS-${foldText(label).replace(/[^a-z0-9]+/g, "-").slice(0, 24).toUpperCase()}-${Date.now().toString(36).slice(-4).toUpperCase()}`; }
  if (moduleId === "locations") values.ancientPlace = label;
  const note = `Créé depuis le scénario${episode ? ` S${episode.series} · E${String(episode.episodeNumber).padStart(2, "0")}` : ""}${tag?.sceneNumber ? `, scène ${tag.sceneNumber}` : ""}.`;
  for (const key of ["sourceNotes", "notes", "description", "history"]) if (definition.fields.some((field) => field.key === key)) { values[key] = note; break; }
  return values;
}

function mountCeltxForDraft(episode) {
  const root = $("[data-celtx]", mainContent);
  if (!root) return;
  root.querySelector("[data-celtx-tagbar]")?.addEventListener("mousedown", (event) => event.preventDefault());
  mountCeltxEditor(root, {
    lang,
    targetMinutes: 60,
    getTags: () => celtxTags,
    setTags: (tags) => { celtxTags = tags; },
    onDirty: () => { celtxDirty = true; },
    recordsFor: (moduleId) => store.records[moduleId] || [],
    titleOf: (moduleId, record) => moduleTitle(getModule(moduleId), record),
    toast: (message, isError = false) => showToast(message, isError),
    aiTagScene: async (sceneText) => {
      const label = episode ? `S${episode.series} · E${String(episode.episodeNumber).padStart(2, "0")} — ${episode.title}` : "";
      const result = await geminiTagScene({ sceneText, catalog: celtxCatalog(), episodeLabel: label });
      return result.tags || [];
    },
    createRecordFor: async (moduleId, label, tag) => {
      const values = newRecordValues(moduleId, label, episode, tag);
      const before = new Set((store.records[moduleId] || []).map((record) => record.id));
      const withRecord = createRecord(store, moduleId, values);
      const created = withRecord.records[moduleId].find((record) => !before.has(record.id));
      const key = `${tag.category}:${foldText(tag.label)}`;
      const exists = celtxTags.some((item) => `${item.category}:${foldText(item.label)}` === key);
      celtxTags = exists ? celtxTags.map((item) => `${item.category}:${foldText(item.label)}` === key ? { ...item, recordId: created.id, reviewStatus: "approved" } : item) : [...celtxTags, { ...tag, recordId: created.id, reviewStatus: "approved" }];
      const saved = await persistStudioDraft({ baseStore: withRecord, message: t(`Fiche « ${label} » créée et reliée; scénario enregistré.`, `Record "${label}" created and linked; screenplay saved.`) });
      return saved === false ? null : null;
    },
    onReformat: () => {
      const { lines, types } = readCeltx(root);
      const result = splitInlineDialogue(lines, types);
      if (!result.changed) { showToast(t("Aucune réplique écrite sur une seule ligne n’a été trouvée.", "No single-line dialogue was found.")); return; }
      const editor = root.querySelector("[data-celtx-editor]");
      editor.innerHTML = renderLines(result.lines, result.types, celtxTags);
      celtxDirty = true;
      celtxReformatted = true;
      showToast(t(`${result.changed} réplique(s) séparée(s) en personnage, parenthèse et dialogue. Le texte d’avant sera gardé dans les versions quand tu enregistres.`, `${result.changed} dialogue line(s) split. The previous text is kept as a version when you save.`));
    },
  });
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
    content = `<div class="script-editor-toolbar"><label class="prod-field script-episode-select"><span>${escapeHtml(t("Épisode associé", "Linked episode"))}</span><select data-studio-episode>${episodeOptions}</select></label><label class="prod-field script-title-field"><span>${escapeHtml(t("Titre de travail", "Working title"))}</span><input data-studio-title value="${escapeHtml(draft.title || episode?.title || "")}" maxlength="500"/></label></div><div class="script-mode-switch" role="group" aria-label="${escapeHtml(t("Mode d’écriture", "Writing mode"))}"><button type="button" class="button-secondary small-button" data-studio-mode="celtx" aria-pressed="${scriptEditorMode === "celtx"}">${escapeHtml(t("Mode Celtx", "Celtx mode"))}</button><button type="button" class="button-secondary small-button" data-studio-mode="raw" aria-pressed="${scriptEditorMode === "raw"}">${escapeHtml(t("Texte brut", "Plain text"))}</button></div>${scriptEditorMode === "celtx" ? renderCeltxForDraft(draft) : `<label class="prod-field wide script-text-field"><span>${escapeHtml(t("Texte du scénario — espace privé administrateur", "Screenplay text — private admin workspace"))}</span><textarea data-studio-script spellcheck="true" placeholder="${escapeHtml(t("Écris ou colle ici le texte du scénario. L’analyse ne crée que des propositions à vérifier.", "Write or paste the screenplay here. Analysis creates suggestions only."))}">${escapeHtml(draft.text)}</textarea></label>`}<div class="script-actions"><button type="button" class="button-primary" data-studio-save>${escapeHtml(t("Enregistrer le scénario", "Save screenplay"))}</button><button type="button" class="button-secondary" data-studio-version>${escapeHtml(t("Créer une version", "Snapshot version"))}</button><button type="button" class="button-secondary" data-studio-analyze>${escapeHtml(t("Analyser le texte", "Analyze text"))}</button><label class="button-secondary script-import">${escapeHtml(t("Importer TXT", "Import TXT"))}<input type="file" accept=".txt,text/plain" data-studio-import/></label><button type="button" class="button-secondary" data-studio-export>${escapeHtml(t("Exporter TXT", "Export TXT"))}</button></div><p class="script-privacy-note">${escapeHtml(t("Le scénario reste privé et n’est jamais projeté sur la page publique. Les sauvegardes JSON d’administration peuvent contenir ce texte : conserve-les de manière sécurisée.", "The screenplay stays private and is never projected to the public page. Admin JSON backups may contain this text; store them securely."))}</p><section class="script-history"><h2>${escapeHtml(t("Versions enregistrées", "Saved versions"))}</h2>${draft.versions.length ? `<ol>${draft.versions.map((version, index) => `<li><strong>${escapeHtml(version.createdAt || "")}</strong> · ${escapeHtml(version.title || t(`Version ${index + 1}`, `Version ${index + 1}`))} · ${String(version.text || "").length} ${escapeHtml(t("caractères", "characters"))}</li>`).join("")}</ol>` : `<p>${escapeHtml(t("Aucune version sauvegardée pour cet épisode.", "No saved snapshots for this episode."))}</p>`}</section>`;
  } else if (scriptStudioTab === "storyboard") {
    content = renderStoryboardEditor(episode, episodeOptions, draft.storyboard);
  } else if (scriptStudioTab === "breakdown") {
    content = `<div class="script-editor-toolbar"><label class="prod-field script-episode-select"><span>${escapeHtml(t("Épisode associé", "Linked episode"))}</span><select data-studio-episode>${episodeOptions}</select></label><div><strong>${escapeHtml(episode?.title || "")}</strong><p class="record-summary">${escapeHtml(t("Les liens exacts sont des suggestions seulement. Aucune quantité, affectation ou fiche maître n’est créée automatiquement.", "Exact-name links are suggestions only. No quantities, assignments, or master records are created automatically."))}</p></div></div>${draft.breakdown.length ? `<div class="breakdown-list">${draft.breakdown.map((proposal, index) => `<article class="breakdown-card"><div><strong>${escapeHtml(proposal.label)}</strong><span class="scope-tag">${escapeHtml(optionLabel(getModule(proposal.moduleId)?.label))} · ${escapeHtml(t("Scène", "Scene"))} ${escapeHtml(proposal.sceneNumber)}</span></div><p class="script-source-excerpt">${escapeHtml(proposal.sourceExcerpt)}</p><label class="prod-field"><span>${escapeHtml(t("Fiche existante correspondante", "Matching existing record"))}</span><select data-breakdown-target="${index}"><option value="">${escapeHtml(t("Choisir une fiche…", "Select a record…"))}</option>${targetRecordOptions(proposal.moduleId, proposal.recordId)}</select></label><label class="prod-field"><span>${escapeHtml(t("Décision de revue", "Review decision"))}</span><select data-breakdown-review="${index}"><option value="proposed" ${proposal.reviewStatus === "proposed" ? "selected" : ""}>${escapeHtml(t("À revoir", "Needs review"))}</option><option value="approved" ${proposal.reviewStatus === "approved" ? "selected" : ""}>${escapeHtml(t("Approuvé par l’admin", "Admin approved"))}</option><option value="rejected" ${proposal.reviewStatus === "rejected" ? "selected" : ""}>${escapeHtml(t("Rejeté", "Rejected"))}</option></select></label></article>`).join("")}</div><button type="button" class="button-primary" data-studio-save-breakdown>${escapeHtml(t("Enregistrer les décisions de revue", "Save review decisions"))}</button>` : `<div class="empty-state"><strong>${escapeHtml(t("Aucune proposition", "No proposals"))}</strong><p>${escapeHtml(t("L’analyse doit d’abord repérer des noms exacts présents dans des fiches existantes.", "Analysis must first find exact names present in existing records."))}</p></div>`}`;
  } else {
    const approved = draft.breakdown.filter((item) => item.reviewStatus === "approved" && item.recordId);
    content = `<div class="script-editor-toolbar"><label class="prod-field script-episode-select"><span>${escapeHtml(t("Épisode associé", "Linked episode"))}</span><select data-studio-episode>${episodeOptions}</select></label><div><strong>${escapeHtml(episode?.title || "")}</strong><p class="record-summary">${escapeHtml(t("La synchronisation exige une approbation explicite par proposition et enregistre un lien auditable vers une fiche existante.", "Sync requires explicit approval per proposal and writes an auditable link to an existing record."))}</p></div></div><div class="sync-summary"><strong>${approved.length}</strong> ${escapeHtml(t("proposition(s) approuvée(s) à synchroniser", "approved proposal(s) ready to sync"))}</div><button type="button" class="button-primary" data-studio-sync ${approved.length ? "" : "disabled"}>${escapeHtml(t("Synchroniser les propositions approuvées", "Sync approved proposals"))}</button><section class="script-history"><h2>${escapeHtml(t("Liens confirmés dans le backend", "Confirmed backend relations"))}</h2><div data-studio-relations>${escapeHtml(t("Chargement des relations…", "Loading relations…"))}</div></section><p class="script-privacy-note">${escapeHtml(t("La synchronisation ne modifie pas le texte du scénario ni les fiches cibles; elle crée uniquement des relations confirmées après revue admin.", "Sync does not modify screenplay text or target records; it only creates confirmed relations after admin review."))}</p>`;
  }

  mainContent.innerHTML = `<div class="page-kicker">${escapeHtml(activeProjectName())} · ${escapeHtml(t("ESPACE ADMINISTRATEUR PRIVÉ", "PRIVATE ADMIN WORKSPACE"))}</div><div class="page-head"><div><h1 class="page-title">${escapeHtml(t("Scénarios & écriture", "Script Studio"))}</h1><p class="page-description">${escapeHtml(t("Écriture, storyboard, dépouillement et synchronisation contrôlée, épisode par épisode.", "Writing, storyboard, breakdown, and controlled sync, episode by episode."))}</p></div></div><nav class="script-tabs" aria-label="${escapeHtml(t("Vues Script Studio", "Script Studio views"))}">${tabs.map(([id, label]) => `<button type="button" data-studio-tab="${id}" aria-current="${scriptStudioTab === id ? "page" : "false"}">${escapeHtml(label)}</button>`).join("")}</nav><section class="script-workspace">${content}</section>`;

  if (scriptStudioTab === "scenario" && scriptEditorMode === "celtx") mountCeltxForDraft(episode);
  if (scriptStudioTab === "scenario") {
    const panel = document.createElement("div");
    panel.innerHTML = renderManualGeminiPanel(draft, episode);
    const workspace = mainContent.querySelector(".script-workspace");
    if (panel.firstElementChild && workspace) workspace.append(panel.firstElementChild);
    if (!geminiLive) refreshGeminiStatus().then(() => { if (currentModule === "script_studio") updateGeminiServerBox(); });
  }

  const leaveCeltx = () => !(celtxDirty && $("[data-celtx]", mainContent)) || window.confirm(t("Le scénario a des modifications non enregistrées. Les abandonner ?", "The screenplay has unsaved changes. Discard them?"));
  mainContent.querySelectorAll("[data-studio-tab]").forEach((button) => button.addEventListener("click", () => { if (!leaveCeltx()) return; scriptStudioTab = button.dataset.studioTab; renderScriptStudio(); }));
  mainContent.querySelectorAll("[data-studio-episode]").forEach((select) => select.addEventListener("change", () => { if (!leaveCeltx()) { select.value = scriptStudioEpisodeId; return; } scriptStudioEpisodeId = select.value; renderScriptStudio(); }));
  mainContent.querySelectorAll("[data-studio-mode]").forEach((button) => button.addEventListener("click", () => {
    if (button.dataset.studioMode === scriptEditorMode || !leaveCeltx()) return;
    scriptEditorMode = button.dataset.studioMode;
    localStorage.setItem("carthago-script-editor", scriptEditorMode);
    renderScriptStudio();
  }));
  if (scriptStudioTab === "sync" && draft.record) loadRemoteRelations(draft.record.id);
  if (scriptStudioTab === "storyboard") {
    if (generation.episodeId !== scriptStudioEpisodeId) { generation = { episodeId: scriptStudioEpisodeId, jobs: [], configured: false, storageReady: false, costs: {}, error: "", loading: false }; generationReady = new Set(); }
    updateGenerationUI();
    refreshGenerations();
  } else stopGenerationPolling();
}

function stopGenerationPolling() {
  if (generationTimer) { clearTimeout(generationTimer); generationTimer = null; }
}

function savedShotIds() {
  return new Set(parseJsonArray(studioRecord(scriptStudioEpisodeId)?.storyboardJson).map((shot) => shot.id));
}

function currentStoryboardShots() {
  const cards = mainContent.querySelectorAll("[data-storyboard-card]");
  return cards.length ? readStoryboardForm(studioDraftFor(scriptStudioEpisodeId).storyboard) : studioDraftFor(scriptStudioEpisodeId).storyboard;
}

const renderedGenerationHtml = new WeakMap();

// Only touch a slot when its markup changed, so a playing audio or video player and
// the buttons under the cursor are not rebuilt by every poll.
function setGenerationHtml(element, html) {
  if (!element || renderedGenerationHtml.get(element) === html) return;
  element.innerHTML = html;
  renderedGenerationHtml.set(element, html);
}

function updateGenerationUI() {
  if (currentModule !== "script_studio" || scriptStudioTab !== "storyboard") return;
  const shots = currentStoryboardShots();
  const summary = summarizeProgress(shots, generation.jobs);
  setGenerationHtml($("[data-generation-progress]", mainContent), renderProgress(summary, { lang, state: generation }));
  setGenerationHtml($("[data-scene-music]", mainContent), renderSceneMusic(summary, generation.jobs, { lang, state: generation }));
  const saved = savedShotIds();
  mainContent.querySelectorAll("[data-shot-generation-slot]").forEach((slot) => {
    const shot = shots.find((item) => item.id === slot.dataset.shotGenerationSlot);
    setGenerationHtml(slot, shot ? renderShotGeneration(shot, generation.jobs, { lang, state: generation, saved: saved.has(shot.id) }) : "");
  });
}

function showImageVariant(button) {
  const card = button.closest("[data-storyboard-card]");
  if (!card) return;
  const variant = button.dataset.imageVariant;
  const url = variant === "bw" ? card.querySelector('[data-shot-field="imageBwReference"]')?.value : card.querySelector("[data-shot-image]")?.value;
  const preview = card.querySelector("[data-studio-image-preview]");
  if (preview) preview.innerHTML = url ? episodeMediaPreview("media-image", url) : `<span class="media-preview-empty">${escapeHtml(t("Aucune image ajoutée.", "No image added."))}</span>`;
  card.querySelectorAll("[data-image-variant]").forEach((item) => item.setAttribute("aria-pressed", String(item === button)));
}

function applyGeneratedImage(job) {
  const card = [...mainContent.querySelectorAll("[data-storyboard-card]")].find((item) => item.querySelector(`[data-shot-generation-slot="${CSS.escape(job.shot_id)}"]`));
  const record = studioRecord(job.episode_id);
  if (job.options?.variant === "bw" || job.variant === "bw") {
    const generatedAt = job.completed_at || new Date().toISOString();
    if (record) record.storyboardJson = JSON.stringify(parseJsonArray(record.storyboardJson).map((shot) => shot.id === job.shot_id ? { ...shot, imageBwReference: job.result_url, imageBwGeneratedAt: generatedAt } : shot));
    if (!card) return;
    const bwField = card.querySelector('[data-shot-field="imageBwReference"]');
    const bwAt = card.querySelector('[data-shot-field="imageBwGeneratedAt"]');
    if (bwField) bwField.value = job.result_url;
    if (bwAt) bwAt.value = generatedAt;
    const toggle = card.querySelector("[data-image-variant-switch]");
    if (toggle) toggle.hidden = false;
    const bwButton = card.querySelector('[data-image-variant="bw"]');
    if (bwButton) showImageVariant(bwButton);
    return;
  }
  if (record) {
    const shots = parseJsonArray(record.storyboardJson).map((shot) => shot.id === job.shot_id ? { ...shot, imageReference: job.result_url, imageKind: "ai_previsualization", imageModel: job.model, imageGeneratedAt: job.completed_at || new Date().toISOString() } : shot);
    record.storyboardJson = JSON.stringify(shots);
  }
  if (!card) return;
  const hidden = card.querySelector("[data-shot-image]");
  const preview = card.querySelector("[data-studio-image-preview]");
  if (hidden) hidden.value = job.result_url;
  if (preview) preview.innerHTML = episodeMediaPreview("media-image", job.result_url);
  const setField = (field, value) => { const control = card.querySelector(`[data-shot-field="${field}"]`); if (control) control.value = value; };
  setField("imageKind", "ai_previsualization");
  setField("imageModel", job.model);
  setField("imageGeneratedAt", job.completed_at || new Date().toISOString());
}

async function refreshGenerations() {
  stopGenerationPolling();
  const episodeId = scriptStudioEpisodeId;
  if (!episodeId || !projectsSupported) return;
  try {
    const result = await listGenerations(episodeId);
    if (episodeId !== scriptStudioEpisodeId) return;
    generation = { ...generation, episodeId, jobs: result.jobs || [], configured: Boolean(result.configured), storageReady: Boolean(result.storageReady), costs: result.costs || {}, error: "" };
    for (const job of generation.jobs) {
      if (job.status !== "ready" || generationReady.has(job.id)) continue;
      const fresh = generationReady.size > 0 || generation.jobs.some((item) => OPEN_STATUSES.has(item.status));
      generationReady.add(job.id);
      if (job.kind === "image" && job.shot_id) applyGeneratedImage(job);
      if (fresh && job.completed_at && Date.now() - Date.parse(job.completed_at) < 120_000) showToast(t(`Génération prête : ${job.kind === "music" ? "musique" : job.kind === "video" ? "vidéo" : job.options?.variant === "bw" ? "image noir et blanc" : "image"}.`, `Generation ready: ${job.kind}.`));
    }
    mediaItems = null;
  } catch (error) {
    generation = { ...generation, error: error.message };
  }
  updateGenerationUI();
  if (generation.jobs.some((job) => OPEN_STATUSES.has(job.status)) && currentModule === "script_studio" && scriptStudioTab === "storyboard") {
    generationTimer = setTimeout(refreshGenerations, 6000);
  }
}

async function useGeneratedImage(button) {
  button.disabled = true;
  try {
    const result = await applyGeneration(button.dataset.applyGeneration);
    const job = generation.jobs.find((item) => item.id === result.jobId);
    applyGeneratedImage({ ...(job || {}), shot_id: result.shotId, result_url: result.resultUrl, episode_id: job?.episode_id || scriptStudioEpisodeId, model: job?.model || "", variant: result.variant || job?.options?.variant || "" });
    updateGenerationUI();
    showToast(t("Image placée sur le plan.", "Image placed on the shot."));
  } catch (error) {
    button.disabled = false;
    showToast(error.message, true);
  }
}

async function launchGeneration(button) {
  const kind = button.dataset.generate;
  button.disabled = true;
  try {
    const job = await startGeneration({ kind, episodeId: scriptStudioEpisodeId, shotId: button.dataset.shotId || undefined, sceneNumber: button.dataset.sceneNumber ? Number(button.dataset.sceneNumber) : undefined, variant: button.dataset.variant || undefined });
    showToast(job.status === "failed" ? job.error : t("Génération lancée chez Google. Le résultat apparaîtra ici.", "Generation started at Google. The result will appear here."), job.status === "failed");
  } catch (error) {
    showToast(error.message, true);
  }
  await refreshGenerations();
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
    const durationControl = card.querySelector('[data-shot-field="estimatedDurationSeconds"]');
    const sceneNumber = storyboardNumber(value("sceneNumber"), storyboardNumber(fallback.sceneNumber));
    const shotNumber = storyboardNumber(value("shotNumber"), storyboardNumber(fallback.shotNumber));
    return {
      ...fallback,
      sceneNumber,
      shotNumber,
      ...Object.fromEntries(["cameraDirection", "cameraAngle", "cameraMovement", "lens", "sourceExcerpt", "visualDescription", "visibleCharacters", "costumes", "props", "set", "lighting", "mood", "sound", "imagePrompt", "imageAlt", "imageSource", "imageKind", "imageModel", "imageSeed", "imageGeneratedAt", "imageLicense", "continuityNotes", "imageBwReference", "imageBwGeneratedAt", "status"].map((field) => [field, value(field) ?? fallback[field] ?? ""])),
      estimatedDurationSeconds: durationControl ? (durationControl.value === "" ? null : Number(durationControl.value)) : (fallback.estimatedDurationSeconds ?? null),
      imageReference: card.querySelector("[data-shot-image]")?.value ?? fallback.imageReference ?? "",
    };
  });
}

async function persistStudioDraft({ createVersion = false, analyze = false, saveStoryboard = false, saveBreakdown = false, storyboardOverride = null, baseStore = null, message } = {}) {
  if (studioUploadsInProgress) { showToast(TEXT.uploadInProgress, true); return false; }
  const episode = store.records.episodes.find((item) => item.id === scriptStudioEpisodeId);
  if (!episode) { showToast(t("Aucun épisode disponible.", "No episode available."), true); return false; }
  const previous = studioRecord(scriptStudioEpisodeId);
  const title = $("[data-studio-title]", mainContent)?.value || previous?.scriptTitle || episode.title;
  const textControl = $("[data-studio-script]", mainContent);
  const celtxRoot = $("[data-celtx]", mainContent);
  const celtxContent = celtxRoot ? readCeltx(celtxRoot) : null;
  const text = celtxContent ? celtxContent.lines.join("\n") : textControl ? textControl.value : previous?.scriptText || "";
  const formatJson = celtxContent ? serializeFormat(celtxContent.types) : (text === (previous?.scriptText || "") ? previous?.formatJson || "" : "");
  if (celtxReformatted && celtxContent && previous?.scriptText && text !== previous.scriptText) createVersion = true;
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
  if (celtxContent) {
    // Tags from the Celtx editor replace the breakdown items they came from; items that
    // belong to no breakdown category are kept as they were.
    const tagged = new Set(celtxTags.map((tag) => `${tag.category}:${foldText(tag.label)}`));
    const keep = breakdown.filter((item) => !(item.category || categoryForModule(item.moduleId)?.id));
    breakdown = [...keep, ...(analyze ? tagsFromBreakdown(breakdown).filter((item) => !tagged.has(`${item.category}:${foldText(item.label)}`)) : []), ...celtxTags];
  }
  if (saveBreakdown) {
    breakdown = breakdown.map((proposal, index) => ({ ...proposal, recordId: $(`[data-breakdown-target="${index}"]`, mainContent)?.value || proposal.recordId, reviewStatus: $(`[data-breakdown-review="${index}"]`, mainContent)?.value || "proposed" }));
  }
  const storyboardJson = JSON.stringify(storyboard);
  const analysisJson = JSON.stringify(analysis);
  if (saveStoryboard) {
    const ids = new Set();
    const numbers = new Set();
    for (const [index, shot] of storyboard.entries()) {
      const key = `${shot.sceneNumber}:${shot.shotNumber}`;
      if (!shot.id || ids.has(shot.id) || numbers.has(key)) { showToast(t("Identifiants et numéros de plan doivent être uniques; rien n’a été enregistré.", "Shot IDs and numbers must be unique; nothing was saved."), true); return false; }
      ids.add(shot.id);
      numbers.add(key);
      const duration = shot.estimatedDurationSeconds;
      if (duration !== null && duration !== undefined && (!Number.isInteger(duration) || duration < 1 || duration > 3600)) { showToast(t(`Durée invalide au plan ${index + 1}; utilise 1 à 3600 secondes.`, `Invalid duration on shot ${index + 1}; use 1–3600 seconds.`), true); return false; }
      if (!["draft", "proposed", "approved", "rejected"].includes(shot.status || "proposed")) { showToast(t(`Statut de revue invalide au plan ${index + 1}.`, `Invalid review status on shot ${index + 1}.`), true); return false; }
    }
    if (storyboardJson.length > 95_000 || analysisJson.length > 95_000) { showToast(t("Les champs enrichis dépassent la capacité JSON de cette fiche; rien n’a été enregistré.", "The enriched fields exceed this record's JSON capacity; nothing was saved."), true); return false; }
  }
  if (JSON.stringify(breakdown).length > 95_000 || formatJson.length > 95_000) { showToast(t("Le dépouillement ou le format dépasse la capacité de cette fiche; rien n’a été enregistré.", "The breakdown or format exceeds this record's capacity; nothing was saved."), true); return false; }
  const values = { formatJson, series: String(episode.series), episodeId: episode.id, scriptTitle: title, scriptText: text, versionsJson: JSON.stringify(versions), analysisJson, storyboardJson, breakdownJson: JSON.stringify(breakdown), lastAnalyzedAt: analyze ? analysis.analyzedAt : previous?.lastAnalyzedAt || "", parserVersion: analyze ? analysis.parserVersion : previous?.parserVersion || "", status: previous?.status || "draft" };
  const base = baseStore || store;
  const next = previous ? updateRecord(base, "script_studio", previous.id, values) : createRecord(base, "script_studio", values);
  return message ? persist(next, message) : persist(next);
}

function storyboardPackageFor(episode, record, shots) {
  const episodeLabel = episode ? `S${episode.series} · E${String(episode.episodeNumber).padStart(2, "0")}` : "";
  return createStoryboardExchange({ episodeId: episode?.id, episodeLabel, recordId: record?.id || null, scriptTitle: record?.scriptTitle || episode?.title || "", shots });
}

function exportStoryboardPackage() {
  const episode = store.records.episodes.find((item) => item.id === scriptStudioEpisodeId);
  if (!episode) { showToast(t("Aucun épisode disponible.", "No episode available."), true); return; }
  try {
    const record = studioRecord(scriptStudioEpisodeId);
    const shots = readStoryboardForm(parseJsonArray(record?.storyboardJson));
    if (!shots.length) { showToast(t("Ajoute au moins un plan avant de créer le pack Flow.", "Add at least one shot before creating a Flow handoff package."), true); return; }
    const packageData = storyboardPackageFor(episode, record, shots);
    const filename = `carthago-storyboard-flow-${episode.id}-${new Date().toISOString().slice(0, 10)}.json`;
    saveDownload(filename, JSON.stringify(packageData, null, 2), "application/json;charset=utf-8");
    showToast(t("Pack JSON prêt pour transfert manuel; aucune connexion Flow n’a été lancée.", "JSON handoff package ready; no Flow connection was started."));
  } catch (error) { showToast(error.message, true); }
}

async function importStoryboardPackage(file) {
  if (!file) return false;
  if (studioUploadsInProgress) { showToast(TEXT.uploadInProgress, true); return false; }
  if (file.size > 1_000_000) { showToast(t("Le pack storyboard dépasse 1 Mo.", "Storyboard package exceeds 1 MB."), true); return false; }
  const episode = store.records.episodes.find((item) => item.id === scriptStudioEpisodeId);
  if (!episode) { showToast(t("Aucun épisode disponible.", "No episode available."), true); return false; }
  const previous = studioRecord(scriptStudioEpisodeId);
  const currentShots = readStoryboardForm(parseJsonArray(previous?.storyboardJson));
  let imported;
  try {
    imported = parseStoryboardExchange(await file.text(), { expectedEpisodeId: episode.id, expectedRecordId: previous?.id || null });
  } catch (error) { showToast(error.message, true); return false; }
  const sceneCount = new Set(imported.shots.map((shot) => shot.sceneNumber)).size;
  const sourceLabel = imported.source.episodeLabel || imported.source.episodeId;
  const message = t(
    `Aperçu validé — ${sourceLabel}; paquet ${imported.packageId}; export ${imported.exportedAt}; ${sceneCount} scène(s), ${imported.shots.length} plan(s). L’épisode et la fiche source correspondent. Le storyboard courant (${currentShots.length} plan(s)) sera remplacé; scénario et dépouillement resteront inchangés. Les plans importés seront « à vérifier ». Continuer?`,
    `Validated preview — ${sourceLabel}; package ${imported.packageId}; exported ${imported.exportedAt}; ${sceneCount} scene(s), ${imported.shots.length} shot(s). Episode and source record match. The current storyboard (${currentShots.length} shot(s)) will be replaced; screenplay and breakdown stay unchanged. Imported shots return to review. Continue?`,
  );
  if (!window.confirm(message)) return false;
  if (currentShots.length) {
    try {
      const backup = storyboardPackageFor(episode, previous, currentShots);
      saveDownload(`carthago-storyboard-backup-${episode.id}-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(backup, null, 2), "application/json;charset=utf-8");
    } catch (error) { showToast(t(`Échec de la sauvegarde; import annulé. ${error.message}`, `Backup failed; import canceled. ${error.message}`), true); return false; }
    if (!window.confirm(t("La sauvegarde JSON a été générée et le téléchargement demandé. Vérifie qu’elle est enregistrée, puis confirme le remplacement.", "The backup JSON was generated and a download requested. Verify it is saved, then confirm replacement."))) return false;
  }
  let analysis = {};
  try { analysis = JSON.parse(previous?.analysisJson || "{}"); } catch { /* keep a fresh analysis container */ }
  analysis.storyboardExchange = {
    format: "carthago-one-storyboard-exchange",
    importedPackageId: imported.packageId || "",
    importedAt: new Date().toISOString(),
    sourceExportedAt: imported.exportedAt || "",
    sourceEpisodeId: imported.source.episodeId,
    sourceRecordId: imported.source.recordId || null,
    importedShotIds: imported.shots.map((shot) => shot.id),
    transferMode: "manual-no-flow-api",
  };
  analysis = syncStoryboardAnalysis(analysis, imported.shots);
  const values = {
    series: String(episode.series), episodeId: episode.id,
    scriptTitle: previous?.scriptTitle || episode.title,
    scriptText: previous?.scriptText || "",
    versionsJson: previous?.versionsJson || "[]",
    analysisJson: JSON.stringify(analysis),
    storyboardJson: JSON.stringify(imported.shots),
    breakdownJson: previous?.breakdownJson || "[]",
    lastAnalyzedAt: previous?.lastAnalyzedAt || "",
    parserVersion: previous?.parserVersion || "",
    status: previous?.status || "draft",
  };
  if (values.analysisJson.length > 95_000 || values.storyboardJson.length > 95_000) { showToast(t("Le paquet validé dépasse la capacité JSON de la fiche; aucun changement n’a été enregistré.", "The validated package exceeds this record's JSON capacity; nothing was saved."), true); return false; }
  const next = previous ? updateRecord(store, "script_studio", previous.id, values) : createRecord(store, "script_studio", values);
  return persist(next, t("Storyboard importé comme propositions à revoir; source et date consignées.", "Storyboard imported as proposals for review; source and timestamp recorded."));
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
  else if (currentModule === "projects") renderProjects();
  else if (currentModule === "media") renderMedia();
  else renderModule(currentModule);
  renderScopeOptions();
  scopeSelect.value = currentScope;
  scopeSelect.disabled = currentModule === "google_services" || currentModule === "projects" || currentModule === "media";
}

function defaultFieldValue(definition, item) {
  if (item.key === "displayOrder") {
    const series = currentSeriesScopes().includes(currentScope) ? currentScope : (currentSeriesScopes()[0] || "1");
    const orders = store.records.episodes.filter((episode) => String(episode.series) === series)
      .map((episode) => Number.isFinite(Number(episode.displayOrder)) ? Number(episode.displayOrder) : Number(episode.episodeNumber) || 0);
    return Math.max(0, ...orders) + 1;
  }
  if (item.key === "series") {
    if (definition.id === "research") return "shared";
    if (currentSeriesScopes().includes(currentScope)) return currentScope;
    return currentSeriesScopes()[0] || "1";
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
    const sourceOptions = item.key === "series" ? seriesOptionsFor(store.records.series, lang) : (item.options || []);
    const options = sourceOptions.map((option) => `<option value="${escapeHtml(option.value)}" ${String(value) === option.value ? "selected" : ""}>${escapeHtml(optionLabel(option))}</option>`).join("");
    return `<label class="prod-field${storyClass}" for="${id}"><span>${escapeHtml(label)}${item.required ? " *" : ""}</span><select id="${id}" name="${escapeHtml(item.key)}" ${required}>${options}</select></label>`;
  }
  const type = ["number", "date"].includes(item.type) ? item.type : "text";
  const step = type === "number" ? (moduleId === "episodes" && item.key === "episodeNumber" ? "min=\"1\" step=\"1\"" : "step=\"any\"") : "";
  return `<label class="prod-field${storyClass}" for="${id}"><span>${escapeHtml(label)}${item.required ? " *" : ""}</span><input id="${id}" name="${escapeHtml(item.key)}" type="${type}" value="${escapeHtml(value)}" ${step} ${required}/></label>`;
}

function renderEpisodeStoryImportPreview(fields, currentValues = {}, { plan = null, sources = {}, unmapped = [], aiUsed = false } = {}) {
  const definition = getModule("episodes");
  const importPlan = plan || planEpisodeImport(fields, currentValues);
  const confidenceLabel = { haute: t("haute", "high"), moyenne: t("moyenne", "medium"), basse: t("basse", "low") };
  const sections = EPISODE_STORY_CATEGORIES.map((category) => {
    const rows = category.fields.filter((key) => Object.hasOwn(fields, key) && !importPlan.same.includes(key)).map((key) => {
      const field = definition.fields.find((item) => item.key === key);
      const label = field?.label?.[lang] || key;
      const value = key === "series" ? fieldValueLabel(definition, key, fields[key]) : String(fields[key]);
      const current = currentValues[key] ?? "";
      const currentDisplay = current ? (key === "series" ? fieldValueLabel(definition, key, current) : String(current)) : t("(vide)", "(empty)");
      const filled = Object.hasOwn(importPlan.fill, key);
      const state = filled
        ? `<em class="story-import-state is-filled">${escapeHtml(t("Champ vide rempli — à vérifier", "Empty field filled — please review"))}</em>`
        : `<em class="story-import-state is-review">${escapeHtml(key === "originalStory" ? t("Récit déjà enregistré : gardé tel quel", "Saved story kept as is") : t("Ta valeur actuelle est gardée", "Your current value is kept"))}</em> <button class="button-secondary small-button" type="button" data-apply-story-field="${escapeHtml(key)}">${escapeHtml(key === "originalStory" ? t("Remplacer par le nouveau récit", "Replace with the new story") : t("Appliquer la proposition", "Apply proposal"))}</button>`;
      const info = sources?.[key];
      const sourceLine = info
        ? `<p class="story-import-source">${info.source ? `${escapeHtml(t("Passage source", "Source passage"))} : « ${escapeHtml(info.source)} »` : escapeHtml(t("Passage source introuvable dans le document — à vérifier", "Source passage not found in the document — review"))}${info.confidence ? ` · ${escapeHtml(t("Confiance", "Confidence"))} : ${escapeHtml(confidenceLabel[info.confidence] || info.confidence)}` : ""}</p>`
        : "";
      return `<div class="story-import-value" data-story-row="${escapeHtml(key)}"><strong>${escapeHtml(label)}</strong> ${state}<div class="story-import-comparison"><div><small>${escapeHtml(t("Actuel", "Current"))}</small><pre class="story-import-current">${escapeHtml(currentDisplay)}</pre></div><div><small>${escapeHtml(aiUsed ? t("Proposition de l’IA", "AI proposal") : t("Proposé", "Proposed"))}</small><pre${key === "originalStory" ? ' class="story-import-original"' : ""}>${escapeHtml(value)}</pre></div></div>${sourceLine}</div>`;
    }).join("");
    return rows ? `<section class="story-import-card story-category--${category.id}"><h4>${escapeHtml(category.label[lang] || category.label.fr || category.id)}</h4>${rows}</section>` : "";
  }).join("");
  const unknown = unmapped.length
    ? `<section class="story-import-card story-category--unmapped"><h4>${escapeHtml(t("Informations non reconnues", "Unrecognized information"))}</h4><p class="story-import-source">${escapeHtml(t("Ces passages n’ont été rangés dans aucun champ. Ils restent dans le récit original.", "These passages were not placed in any field. They stay in the original story."))}</p><ul class="story-import-unmapped">${unmapped.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul></section>`
    : "";
  const reviewCount = Object.keys(importPlan.review).length;
  const applyAll = reviewCount ? `<button class="button-secondary" type="button" data-apply-all-story>${escapeHtml(t(`Appliquer les ${reviewCount} proposition(s) restante(s)`, `Apply the ${reviewCount} remaining proposal(s)`))}</button>` : "";
  return `${sections}${unknown}<div class="story-import-preview-actions">${applyAll}<button class="button-secondary" type="button" data-dismiss-episode-story>${escapeHtml(TEXT.dismissEpisodeStory)}</button></div>`;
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
  const storyImport = moduleId === "episodes" ? `<section class="episode-story-import"><div class="episode-story-import-head"><div><strong>${escapeHtml(TEXT.importEpisodeStory)}</strong><p>${escapeHtml(TEXT.episodeStoryImportHelp)}</p></div><div class="episode-story-controls"><label class="media-file-picker">${escapeHtml(t("Choisir JSON ou TXT", "Choose JSON or TXT"))}<input type="file" accept=".json,.txt,application/json,text/plain" data-episode-story-file/></label><button class="button-secondary" type="button" data-extract-episode-story disabled>${escapeHtml(TEXT.analyzeEpisodeStory)}</button><button class="button-secondary" type="button" data-extract-episode-story-ai disabled title="${escapeHtml(t("Option : appelle Gemini (payant, quelques centimes)", "Optional: calls Gemini (paid, a few cents)"))}">${escapeHtml(t("Analyser avec Gemini (option)", "Analyze with Gemini (optional)"))}</button><button class="button-secondary" type="button" data-extract-stored-episode-story ${record?.originalStory ? "" : "disabled"}>${escapeHtml(t("Réextraire le TXT déjà enregistré", "Re-extract the saved story text"))}</button><button class="button-secondary" type="button" data-clear-episode-content>${escapeHtml(t("Effacer le contenu éditorial", "Clear story content"))}</button></div></div><a class="episode-story-template" href="/templates/carthago-episode-norme-v1.json" target="_blank" rel="noopener noreferrer">${escapeHtml(t("Modèle JSON (norme)", "JSON template (norm)"))} ↗</a><span aria-hidden="true"> · </span><a class="episode-story-template" href="/templates/carthago-episode-norme-v1.txt" target="_blank" rel="noopener noreferrer">${escapeHtml(t("Modèle TXT (norme)", "TXT template (norm)"))} ↗</a><p class="episode-story-import-status" data-episode-story-status aria-live="polite"></p><div class="story-import-preview" data-episode-story-preview hidden></div></section>` : "";
  dialog.innerHTML = `<form method="dialog" id="record-form" class="dialog-inner"><div class="dialog-head"><div><h2 id="dialog-title">${escapeHtml(record ? TEXT.editTitle : TEXT.addTitle)} · ${escapeHtml(optionLabel(definition.label))}</h2><p>${escapeHtml(TEXT.formNote)}</p></div><button class="dialog-close" type="button" data-close-dialog aria-label="${escapeHtml(TEXT.cancel)}">×</button></div>${storyImport}<div class="form-grid">${fields}</div><div class="dialog-actions"><button class="button-danger small-button" type="button" data-dialog-delete ${record ? "" : "hidden"}>${escapeHtml(TEXT.delete)}</button><div class="dialog-actions-right"><button class="button-secondary" type="button" data-close-dialog>${escapeHtml(TEXT.cancel)}</button><button class="button-primary" type="submit">${escapeHtml(record ? TEXT.save : TEXT.create)}</button></div></div></form>`;
  const form = $("#record-form", dialog);
  let uploadingMedia = false;
  let selectedEpisodeStoryFile = null;
  let exactOriginalStory = typeof record?.originalStory === "string" ? record.originalStory : null;
  let displayedOriginalStory = form.elements.namedItem("originalStory")?.value ?? "";
  let pendingStoryProposals = {};
  function applyStoryValue(key, value) {
    const control = form.elements.namedItem(key);
    if (!control) return false;
    control.value = String(value);
    if (key === "originalStory") {
      exactOriginalStory = value;
      displayedOriginalStory = control.value;
    }
    control.dispatchEvent(new Event("input", { bubbles: true }));
    return true;
  }
  function markStoryRowApplied(key) {
    const row = form.querySelector(`[data-story-row="${CSS.escape(key)}"]`);
    row?.querySelector("[data-apply-story-field]")?.remove();
    const state = row?.querySelector(".story-import-state");
    if (state) { state.className = "story-import-state is-filled"; state.textContent = t("Proposition appliquée — à vérifier", "Proposal applied — please review"); }
  }
  const uploadFolder = String(record?.id || `draft-${globalThis.crypto?.randomUUID?.() || Math.random().toString(36).slice(2)}`).replace(/[^a-zA-Z0-9_-]/g, "-").slice(0, 160);
  async function extractEpisodeStory(file, button, { ai = false } = {}) {
    const status = form.querySelector("[data-episode-story-status]");
    const preview = form.querySelector("[data-episode-story-preview]");
    const filePicker = form.querySelector("[data-episode-story-file]");
    if (!file) return;
    if (button) { button.disabled = true; button.textContent = ai ? TEXT.analyzingEpisodeStoryAi : TEXT.analyzingEpisodeStory; }
    if (filePicker) filePicker.disabled = true;
    try {
      if (file.size > 10 * 1024 * 1024) throw new Error(TEXT.importSize);
      const isTextFile = /\.txt$/i.test(file.name) || file.type === "text/plain";
      const sourceText = await file.text();
      const type = isTextFile ? "txt" : "json";
      let response;
      try {
        response = await fetch(`/api/admin/episode-story-diagnostic?type=${type}&ai=${ai ? 1 : 0}`, {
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
      if (!response.ok || !diagnostic.ok) throw new Error(`${diagnostic.error || TEXT.episodeStoryDiagnosticUnavailable}${diagnostic.ai?.error ? ` (${t("IA", "AI")} : ${diagnostic.ai.error})` : ""}`);
      const currentValues = Object.fromEntries(definition.fields.map((item) => [item.key, form.elements.namedItem(item.key)?.value ?? ""]));
      if (currentValues.originalStory && exactOriginalStory !== null && currentValues.originalStory === displayedOriginalStory) currentValues.originalStory = exactOriginalStory;
      const proposedFields = Object.fromEntries(Object.entries(diagnostic.parsed.fields || {}).filter(([key]) => form.elements.namedItem(key)));
      const importPlan = planEpisodeImport(proposedFields, currentValues);
      // Norme §20 : les champs vides sont remplis, les valeurs déjà présentes ne sont jamais écrasées.
      const appliedFieldKeys = Object.keys(importPlan.fill);
      for (const [key, value] of Object.entries(importPlan.fill)) applyStoryValue(key, value);
      pendingStoryProposals = { ...importPlan.review };
      if (preview) { preview.innerHTML = renderEpisodeStoryImportPreview(proposedFields, currentValues, { plan: importPlan, sources: diagnostic.ai?.sources || {}, unmapped: diagnostic.ai?.unmapped || [], aiUsed: Boolean(diagnostic.ai?.used) }); preview.hidden = false; }
      if (status) {
        const { mappedFieldCount, unrecognizedHeadings = [] } = diagnostic.analysis;
        const formatLabel = `${t("Format reconnu", "Recognized format")}: ${diagnostic.analysis.sourceFormat || diagnostic.parsed.format}.`;
        const countLabel = `${mappedFieldCount} ${t("champ(s) de fiche détecté(s)", "record field(s) detected")}.`;
        const mappings = diagnostic.analysis.fieldMappings || [];
        const appliedLabel = mappings.filter(({ field: key }) => appliedFieldKeys.includes(key)).map(({ field: key, characterCount }) => {
          const label = definition.fields.find((item) => item.key === key)?.label?.[lang] || key;
          return `${label}${Number.isInteger(characterCount) ? ` (${characterCount} ${t("caractères", "characters")})` : ""}`;
        });
        const reviewLabels = Object.keys(importPlan.review).map((key) => definition.fields.find((item) => item.key === key)?.label?.[lang] || key);
        const mappingLabel = ` ${t("Champs vides remplis", "Empty fields filled")}: ${appliedLabel.join(", ") || t("aucun", "none")}.${reviewLabels.length ? ` ${t("Propositions à valider (tes valeurs actuelles sont gardées)", "Proposals to review (your current values are kept)")}: ${reviewLabels.join(", ")}.` : ""} ${t("Rien n’est enregistré : vérifie puis clique sur « Enregistrer les modifications ».", "Nothing is saved: review, then click “Save changes”.")}`;
        const unknownLabel = unrecognizedHeadings.length ? ` ${t("Non reconnu / à vérifier", "Unrecognized / to review")}: ${unrecognizedHeadings.join(" · ")}` : "";
        const aiLabel = diagnostic.ai?.used
          ? `${t("Extraction par IA (Gemini) : chaque rubrique a été rangée dans son champ. Vérifie puis enregistre.", "AI extraction (Gemini): each section was placed in its field. Review, then save.")} `
          : diagnostic.ai?.error
            ? `${t("IA indisponible", "AI unavailable")} (${diagnostic.ai.error}) — ${t("extraction classique utilisée.", "classic extraction used.")} `
            : "";
        status.textContent = aiLabel + (isTextFile
          ? `${diagnostic.analysis.structured ? TEXT.episodeStoryTextImported : TEXT.episodeStoryTextPlain} ${formatLabel} ${countLabel}${mappingLabel}${diagnostic.ai?.used ? "" : unknownLabel}`
          : `${TEXT.episodeStoryImported} ${formatLabel} ${countLabel}${mappingLabel}${unknownLabel}`);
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
          : button.hasAttribute("data-extract-episode-story-ai") ? t("Analyser avec Gemini (option)", "Analyze with Gemini (optional)") : TEXT.analyzeEpisodeStory;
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
      const extractAiButton = form.querySelector("[data-extract-episode-story-ai]");
      if (extractAiButton) extractAiButton.disabled = !file || file.size > 10 * 1024 * 1024;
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
      const extractAiButton = form.querySelector("[data-extract-episode-story-ai]");
      if (extractAiButton) extractAiButton.disabled = true;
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
    const extractStoryAi = event.target.closest("[data-extract-episode-story-ai]");
    if (extractStoryAi) {
      if (!selectedEpisodeStoryFile) return;
      await extractEpisodeStory(selectedEpisodeStoryFile, extractStoryAi, { ai: true });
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
    const applyStoryField = event.target.closest("[data-apply-story-field]");
    if (applyStoryField) {
      const key = applyStoryField.dataset.applyStoryField;
      if (Object.hasOwn(pendingStoryProposals, key) && applyStoryValue(key, pendingStoryProposals[key])) {
        delete pendingStoryProposals[key];
        markStoryRowApplied(key);
      }
      return;
    }
    if (event.target.closest("[data-apply-all-story]")) {
      for (const [key, value] of Object.entries(pendingStoryProposals)) {
        if (key === "originalStory") continue; // le récit enregistré ne se remplace que bouton par bouton
        if (applyStoryValue(key, value)) { delete pendingStoryProposals[key]; markStoryRowApplied(key); }
      }
      event.target.closest("[data-apply-all-story]").remove();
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
    store = saveStore(studioStorage(), await loadRemoteStore());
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
  currentModule = getModule(moduleId) || ["dashboard", "google_services", "projects", "media"].includes(moduleId) ? moduleId : "dashboard";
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
    const switchButton = event.target.closest("[data-switch-project]");
    if (switchButton) { switchProject(switchButton.dataset.switchProject); return; }
    const revokeButton = event.target.closest("[data-member-revoke]");
    if (revokeButton) { removeMember(revokeButton.dataset.memberRevoke); return; }
    const reinviteButton = event.target.closest("[data-member-reinvite]");
    if (reinviteButton) {
      submitMember({ email: reinviteButton.dataset.memberReinvite, role: reinviteButton.dataset.memberRole, departments: (reinviteButton.dataset.memberDepartments || "").split(",").filter(Boolean) });
      return;
    }
    if (event.target.closest("[data-member-copy]")) {
      const input = $("[data-member-invite-url]", mainContent);
      if (input) {
        input.select();
        navigator.clipboard?.writeText(input.value).then(() => showToast(t("Lien copié.", "Link copied.")), () => showToast(t("Copie impossible : sélectionne le lien et copie-le.", "Copy failed: select the link and copy it."), true));
      }
      return;
    }
    const generateButton = event.target.closest("[data-generate]");
    if (generateButton) { launchGeneration(generateButton); return; }
    const variantButton = event.target.closest("[data-image-variant]");
    if (variantButton) { showImageVariant(variantButton); return; }
    const applyButton = event.target.closest("[data-apply-generation]");
    if (applyButton) { useGeneratedImage(applyButton); return; }
    const mediaDelete = event.target.closest("[data-media-delete]");
    if (mediaDelete) { removeMedia(mediaDelete.dataset.mediaDelete); return; }
    const notebookButton = event.target.closest("[data-colab-download-notebook]");
    if (notebookButton) {
      try {
        const notebook = createColabNotebook(notebookButton.dataset.colabDownloadNotebook);
        saveDownload(`${notebookButton.dataset.colabDownloadNotebook}.ipynb`, JSON.stringify(notebook, null, 2), "application/x-ipynb+json;charset=utf-8");
        showToast(t("Notebook téléchargé. Ouvre-le manuellement dans Google Colab; aucun runtime n’a été lancé.", "Notebook downloaded. Open it manually in Google Colab; no runtime was started."));
      } catch (error) { showToast(error.message, true); }
      return;
    }
    if (event.target.closest("[data-colab-export-task]")) return exportColabTask();
    if (event.target.closest("[data-colab-save-result]")) return savePendingColabResult();
    if (event.target.closest("[data-colab-download-storyboard]")) return downloadColabStoryboardExchange();
    if (event.target.closest("[data-gemini-copy-prompt]")) return prepareManualGeminiPrompt();
    if (event.target.closest("[data-gemini-import]")) return importManualGeminiResponse();
    if (event.target.closest("[data-gemini-analyze]")) return analyzeWithGeminiServer();
    const viewButton = event.target.closest("[data-storyboard-view]");
    if (viewButton) {
      const list = mainContent.querySelector("[data-storyboard-list]");
      if (list) {
        const grid = viewButton.dataset.storyboardView === "grid";
        list.classList.toggle("storyboard-grid", grid);
        list.classList.toggle("storyboard-sequence", !grid);
      }
      mainContent.querySelectorAll("[data-storyboard-view]").forEach((button) => button.setAttribute("aria-pressed", String(button === viewButton)));
      return;
    }
    const addShot = event.target.closest("[data-studio-add-shot]");
    if (addShot) {
      const shots = readStoryboardForm(studioDraftFor(scriptStudioEpisodeId).storyboard);
      return persistStudioDraft({ saveStoryboard: true, storyboardOverride: addStoryboardShot(shots) });
    }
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
    const moveShot = event.target.closest("[data-studio-move-shot]");
    if (moveShot) {
      const shots = readStoryboardForm(studioDraftFor(scriptStudioEpisodeId).storyboard);
      return persistStudioDraft({ saveStoryboard: true, storyboardOverride: moveStoryboardShot(shots, Number(moveShot.dataset.shotIndex), Number(moveShot.dataset.studioMoveShot)) });
    }
    const prepareShotPrompt = event.target.closest("[data-studio-prepare-prompt]");
    if (prepareShotPrompt) {
      const shots = readStoryboardForm(studioDraftFor(scriptStudioEpisodeId).storyboard);
      const index = Number(prepareShotPrompt.dataset.studioPreparePrompt);
      const episode = store.records.episodes.find((item) => item.id === scriptStudioEpisodeId);
      const record = studioRecord(scriptStudioEpisodeId);
      if (!shots[index]) return;
      const prompt = buildStoryboardImagePrompt(shots[index], { episodeLabel: episode ? `S${episode.series} · E${String(episode.episodeNumber).padStart(2, "0")}` : "", scriptTitle: record?.scriptTitle || episode?.title || "" });
      shots[index] = { ...shots[index], imagePrompt: prompt };
      return (async () => {
        const saved = await persistStudioDraft({ saveStoryboard: true, storyboardOverride: shots });
        if (!saved) return;
        try {
          await navigator.clipboard.writeText(prompt);
          showToast(t("Prompt enregistré et copié. Colle-le manuellement dans Google Flow.", "Prompt saved and copied. Paste it manually into Google Flow."));
        } catch {
          showToast(t("Prompt enregistré dans le plan. Copie-le manuellement; aucun envoi à Flow n’a eu lieu.", "Prompt saved to the shot. Copy it manually; nothing was sent to Flow."));
        }
      })();
    }
    if (event.target.closest("[data-studio-export-storyboard]")) return exportStoryboardPackage();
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
  mainContent.addEventListener("submit", (event) => {
    const memberForm = event.target.closest("[data-member-form]");
    if (memberForm) { event.preventDefault(); submitMember(readMemberForm(memberForm)); return; }
    const mediaForm = event.target.closest("[data-media-form]");
    if (mediaForm) { event.preventDefault(); submitMedia(mediaForm); return; }
    const form = event.target.closest("[data-new-project-form]");
    if (!form) return;
    event.preventDefault();
    submitNewProject(form);
  });
  mainContent.addEventListener("input", (event) => {
    if (event.target.closest("[data-new-project-form]")) updateProjectPreview();
    const mediaSearch = event.target.closest("[data-media-search]");
    if (mediaSearch) {
      mediaFilters = { ...mediaFilters, query: mediaSearch.value };
      const position = mediaSearch.selectionStart;
      renderMedia();
      const again = $("[data-media-search]", mainContent);
      if (again) { again.focus(); again.setSelectionRange(position, position); }
    }
  });
  mainContent.addEventListener("change", async (event) => {
    if (event.target.closest("[data-member-role-select]")) { updateMemberFormFields(); return; }
    if (event.target.closest("[data-media-origin]")) { updateMediaFormFields(); return; }
    if (event.target.closest("[data-media-module]")) { updateMediaRecordOptions(); return; }
    const mediaFilter = event.target.closest("[data-media-filter]");
    if (mediaFilter) { mediaFilters = { ...mediaFilters, [mediaFilter.dataset.mediaFilter]: mediaFilter.value }; renderMedia(); return; }
    const typeInput = event.target.closest("[data-project-type]");
    if (typeInput) {
      const form = typeInput.closest("form");
      const type = getProjectType(typeInput.value);
      if (form && type) {
        form.elements.format.value = type.defaultFormat;
        form.elements.runtimeMinutes.placeholder = String(type.defaultRuntime);
      }
      updateProjectPreview();
    }
    if (event.target.closest("[data-colab-episode]")) { updateColabSceneOptions(); return; }
    const colabResultInput = event.target.closest("[data-colab-import-result]");
    if (colabResultInput) {
      try { await prepareColabResultImport(colabResultInput.files?.[0]); }
      finally { colabResultInput.value = ""; }
      return;
    }
    const imageInput = event.target.closest("[data-studio-image-upload]");
    if (imageInput) {
      const imageFile = imageInput.files?.[0];
      if (!imageFile) return;
      const shotIndex = imageInput.dataset.studioImageUpload;
      const status = mainContent.querySelector(`[data-studio-image-status="${shotIndex}"]`);
      const imageKind = imageInput.closest("[data-storyboard-card]")?.querySelector('[data-shot-field="imageKind"]')?.value;
      if (!imageKind) {
        if (status) status.textContent = t("Choisis d’abord Prévisualisation IA ou Référence visuelle.", "Choose AI previsualization or Visual reference first.");
        imageInput.value = "";
        return;
      }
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
        if (imageKind === "ai_previsualization") {
          const dateField = imageInput.closest("[data-storyboard-card]")?.querySelector('[data-shot-field="imageGeneratedAt"]');
          if (dateField && !dateField.value) dateField.value = new Date().toISOString();
        }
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
    const storyboardInput = event.target.closest("[data-studio-import-storyboard]");
    if (storyboardInput) {
      try { await importStoryboardPackage(storyboardInput.files?.[0]); }
      finally { storyboardInput.value = ""; }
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
      sessionKind = "admin";
      sessionEmail = "";
      projectMembers = null;
      lastInvite = null;
      mediaItems = null;
      mediaError = "";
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
  if (savedModule && (savedModule === "dashboard" || savedModule === "google_services" || savedModule === "projects" || savedModule === "media" || getModule(savedModule))) currentModule = savedModule;
  if (savedScope && /^(all|shared|[1-9]\d{0,2})$/.test(savedScope)) currentScope = savedScope;
  loginForm?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const errorBox = $("#admin-login-error");
    errorBox.hidden = true;
    const button = loginForm.querySelector('button[type="submit"]');
    button.disabled = true;
    try {
      const signedIn = await login(loginForm.elements.email.value, loginForm.elements.password.value);
      sessionKind = signedIn.kind === "member" ? "member" : "admin";
      sessionEmail = signedIn.email || "";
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
  if (pendingInviteToken) { showInvitePanel(); return; }
  checkSession().then((session) => {
    sessionKind = session.kind === "member" ? "member" : "admin";
    sessionEmail = session.email || "";
    return loadAuthenticatedWorkspace();
  }).catch(() => { loginPanel.hidden = false; workspacePanel.hidden = true; });
}

async function showInvitePanel() {
  loginPanel.hidden = false;
  workspacePanel.hidden = true;
  const card = loginForm?.parentElement || loginPanel;
  const box = document.createElement("section");
  box.className = "admin-invite-card";
  box.innerHTML = `<h2>${escapeHtml(t("Invitation au studio", "Studio invitation"))}</h2><p data-invite-intro>${escapeHtml(t("Vérification du lien…", "Checking the link…"))}</p><form data-invite-form hidden><label class="prod-field"><span>${escapeHtml(t("Choisis un mot de passe (10 caractères minimum)", "Choose a password (at least 10 characters)"))}</span><input name="password" type="password" minlength="10" maxlength="200" required autocomplete="new-password"/></label><label class="prod-field"><span>${escapeHtml(t("Confirme le mot de passe", "Confirm the password"))}</span><input name="confirm" type="password" minlength="10" maxlength="200" required autocomplete="new-password"/></label><button type="submit" class="button-primary">${escapeHtml(t("Activer mon accès", "Activate my access"))}</button><p class="login-error" data-invite-error hidden></p></form>`;
  card.prepend(box);
  if (loginForm) loginForm.hidden = true;
  const intro = $("[data-invite-intro]", box);
  const form = $("[data-invite-form]", box);
  const errorBox = $("[data-invite-error]", box);
  const backToLogin = () => {
    pendingInviteToken = "";
    const url = new URL(window.location.href);
    url.searchParams.delete("invite");
    window.history.replaceState({}, "", url);
  };
  try {
    const invite = await readInvite(pendingInviteToken);
    intro.textContent = t(`Tu es invité·e sur ${invite.projectName} avec l’adresse ${invite.email}.${invite.hasPassword ? " Ce lien remplace ton mot de passe actuel." : ""}`, `You are invited to ${invite.projectName} as ${invite.email}.${invite.hasPassword ? " This link replaces your current password." : ""}`);
    form.hidden = false;
  } catch (error) {
    intro.textContent = error.message;
    backToLogin();
    if (loginForm) loginForm.hidden = false;
    return;
  }
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    errorBox.hidden = true;
    if (form.elements.password.value !== form.elements.confirm.value) {
      errorBox.textContent = t("Les deux mots de passe ne correspondent pas.", "The two passwords do not match.");
      errorBox.hidden = false;
      return;
    }
    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    try {
      const result = await acceptInvite(pendingInviteToken, form.elements.password.value);
      sessionKind = "member";
      sessionEmail = result.email;
      if (result.projectId) {
        activeProjectId = writeActiveProject(localStorage, result.projectId);
        setApiProject(activeProjectId);
      }
      backToLogin();
      box.remove();
      if (loginForm) loginForm.hidden = false;
      await loadAuthenticatedWorkspace();
    } catch (error) {
      errorBox.textContent = error.message;
      errorBox.hidden = false;
      button.disabled = false;
    }
  });
}

async function loadAuthenticatedWorkspace() {
  try {
    await refreshProjects();
    const defaultProject = isDefaultProject(activeProjectId);
    let localStore;
    const rawLocalStore = studioStorage().getItem(STORAGE_KEY);
    if (!defaultProject && !rawLocalStore) localStore = emptyStore(createDemoStore());
    else {
      try { localStore = loadStore(studioStorage()); } catch { localStore = defaultProject ? createDemoStore() : emptyStore(createDemoStore()); }
    }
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
      const seedCast = !defaultProject || sessionKind === "member" ? [] : createDemoStore().records.characters.filter((item) => item.id.startsWith("s1-cast-") && !existingCharacterNames.has(normalize(item.name).trim()));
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
      if (localRecoveryReady) store = saveStore(studioStorage(), store);
      const recoveryButton = $("#download-local-recovery");
      if (recoveryButton) recoveryButton.hidden = !(await readLocalRecoverySnapshot());
    } else {
      store = localStore;
      if (localCount && defaultProject) showToast(TEXT.noData);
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
