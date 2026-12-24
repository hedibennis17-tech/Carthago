import { MODULES, getModule } from "./production-data.js";
import { isValidPublicStore, PUBLIC_FIELDS } from "./public-fields.js";
import { compareEpisodeRecords, compareRecordsBySeries } from "./record-order.js";

const lang = document.documentElement.lang === "en" ? "en" : "fr";
const $ = (selector, root = document) => root.querySelector(selector);
const escapeHtml = (value = "") => String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
const normalize = (value) => String(value ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase(lang);
const t = (fr, en) => lang === "fr" ? fr : en;
const TEXT = {
  dashboard: t("Vue d’ensemble", "Overview"),
  description: t("Toutes les fiches sont consultables en lecture seule. Les données personnelles et opérationnelles sensibles sont masquées.", "All records are available in read-only mode. Personal and sensitive operational data is hidden."),
  readOnly: t("Consultation publique · lecture seule", "Public view · read only"),
  admin: t("Espace administration", "Admin workspace"),
  refresh: t("Actualiser", "Refresh"),
  search: t("Rechercher dans les fiches…", "Search records…"),
  allStatuses: t("Tous les états", "All statuses"),
  count: (n) => t(`${n} fiche${n === 1 ? "" : "s"}`, `${n} record${n === 1 ? "" : "s"}`),
  empty: t("Aucune fiche dans cette rubrique.", "No records in this section."),
  loading: t("Chargement des rubriques…", "Loading sections…"),
  unavailable: t("Les données ne sont pas disponibles pour le moment. Réessayez dans quelques instants.", "Data is temporarily unavailable. Please try again shortly."),
  truncated: t("La liste est limitée pour protéger la disponibilité du service. Affichage des premières fiches.", "The list is capped to protect service availability. Showing the first records."),
  series: t("Périmètre", "Scope"),
  allSeries: t("Toutes les séries", "All series"),
  shared: t("Bibliothèque partagée", "Shared library"),
  total: t("Fiches visibles", "Visible records"),
  categories: t("Rubriques", "Sections"),
  details: t("Détails visibles", "Visible details"),
  restricted: t("Détails opérationnels masqués.", "Operational details hidden."),
  safety: t("Fiche de sécurité · détails réservés à l’administration", "Safety record · details reserved for administration"),
  document: t("Document · détails réservés à l’administration", "Document · details reserved for administration"),
  budget: t("Données financières détaillées masquées", "Detailed financial data hidden"),
  crew: t("Rôle d’équipe · identité masquée", "Crew role · identity hidden"),
  title: t("Fiche", "Record"),
  dashboardCopy: t("Choisissez une rubrique pour consulter les fiches visibles.", "Choose a section to browse the available records."),
  status: t("État", "Status"),
};

const moduleNav = $("#module-nav");
const mainContent = $("#main-content");
const scopeSelect = $("#series-scope");
const notice = $("#public-notice");
let records = Object.fromEntries(MODULES.map(({ id }) => [id, []]));
let currentModule = "dashboard";
let currentScope = "all";
let currentSearch = "";
let currentStatus = "all";
let truncated = false;

function optionLabel(value) {
  if (value && typeof value === "object") return value[lang] || value.fr || value.en || "";
  return String(value ?? "");
}

function scopeLabel(value) {
  if (value === "shared") return TEXT.shared;
  if (value === "all") return TEXT.allSeries;
  return t(`Série ${value}`, `Series ${value}`);
}

function scopedRecords(moduleId) {
  const source = records[moduleId] || [];
  if (currentScope === "all") return source;
  return source.filter((record) => record.series === currentScope || (moduleId === "research" && record.series === "shared" && currentScope !== "shared"));
}

function titleFor(definition, record) {
  const candidates = [definition.titleField, "ancientPlace", "job", "phase", "category", "documentType", "character"];
  for (const key of candidates) if (record[key]) return String(record[key]);
  if (definition.id === "safety") return TEXT.safety;
  if (definition.id === "documents") return TEXT.document;
  if (definition.id === "budget") return TEXT.budget;
  if (definition.id === "crew") return TEXT.crew;
  return `${TEXT.title} · ${String(record.id || "").slice(-8)}`;
}

function safePublicImageUrl(value = "") {
  const raw = String(value).trim();
  if (raw.startsWith("/assets/") && !raw.startsWith("//") && !raw.includes("..")) return raw;
  try {
    const url = new URL(raw);
    return url.protocol === "https:" && !url.username && !url.password && !url.search && !url.hash ? url.href : "";
  } catch {
    return "";
  }
}

function renderPublicImage(record) {
  const src = safePublicImageUrl(record.imageUrl);
  if (!src) return "";
  const alt = record.imageAlt || record.title || record.name || record.assetName || record.subject || "";
  return `<figure class="episode-public-image"><img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" loading="lazy" decoding="async"/></figure>`;
}

function renderEpisodeGallery(value, title) {
  let gallery;
  try { gallery = Array.isArray(value) ? value : JSON.parse(value || "[]"); } catch { return ""; }
  if (!Array.isArray(gallery)) return "";
  const images = gallery.slice(0, 10).map(safePublicImageUrl).filter(Boolean);
  if (!images.length) return "";
  return `<div class="episode-public-gallery" aria-label="${escapeHtml(t("Galerie de l’épisode", "Episode gallery"))}">${images.map((src, index) => `<img src="${escapeHtml(src)}" alt="${escapeHtml(`${title} · ${t("image", "image")} ${index + 1}`)}" loading="lazy" decoding="async"/>`).join("")}</div>`;
}

function fieldLabel(definition, key) {
  const field = definition.fields.find((item) => item.key === key);
  return field?.label?.[lang] || field?.label?.fr || key;
}

function fieldValue(definition, key, value) {
  const field = definition.fields.find((item) => item.key === key);
  if (field?.options) {
    const option = field.options.find((item) => item.value === String(value));
    if (option) return optionLabel(option.label || option);
  }
  return String(value ?? "");
}

function renderNav() {
  const rows = [{ id: "dashboard", label: { fr: TEXT.dashboard, en: TEXT.dashboard }, count: null }, ...MODULES];
  moduleNav.innerHTML = rows.map((item, index) => {
    const label = optionLabel(item.label);
    const count = item.id === "dashboard" ? null : scopedRecords(item.id).length;
    return `<button type="button" data-module="${escapeHtml(item.id)}" aria-current="${currentModule === item.id ? "page" : "false"}"><span class="nav-number">${String(index).padStart(2, "0")}</span><span>${escapeHtml(label)}</span>${count === null ? "" : `<span class="nav-count">${count}</span>`}</button>`;
  }).join("");
}

function renderDashboard() {
  const total = MODULES.reduce((sum, item) => sum + scopedRecords(item.id).length, 0);
  const filled = MODULES.filter((item) => scopedRecords(item.id).length > 0).length;
  const modules = MODULES.map((item) => {
    const count = scopedRecords(item.id).length;
    const percent = total ? Math.round((count / total) * 100) : 0;
    return `<button class="public-module-card" type="button" data-open-module="${escapeHtml(item.id)}"><span><strong>${escapeHtml(optionLabel(item.label))}</strong><small>${escapeHtml(item.description[lang])}</small></span><b>${count}</b><i aria-hidden="true"><span style="width:${percent}%"></span></i></button>`;
  }).join("");
  mainContent.innerHTML = `<div class="page-kicker">CARTHAGO ONE · ${escapeHtml(t("ESPACE PUBLIC", "PUBLIC WORKSPACE"))}</div><div class="page-head"><div><h1 class="page-title">${escapeHtml(TEXT.dashboard)}</h1><p class="page-description">${escapeHtml(TEXT.dashboardCopy)}</p></div><button class="button-secondary small-button" type="button" data-refresh>${escapeHtml(TEXT.refresh)}</button></div><section class="dash-kpis" aria-label="${escapeHtml(t("Résumé", "Summary"))}"><div class="kpi-card"><span class="kpi-value">${total}</span><span class="kpi-label">${escapeHtml(TEXT.total)}</span></div><div class="kpi-card"><span class="kpi-value">${MODULES.length}</span><span class="kpi-label">${escapeHtml(TEXT.categories)}</span></div><div class="kpi-card"><span class="kpi-value">${filled}</span><span class="kpi-label">${escapeHtml(t("Rubriques renseignées", "Sections with records"))}</span></div><div class="kpi-card"><span class="kpi-value">${new Set(MODULES.flatMap((item) => scopedRecords(item.id).map((record) => record.series)).filter(Boolean)).size}</span><span class="kpi-label">${escapeHtml(t("Espaces visibles", "Visible workspaces"))}</span></div></section><div class="public-module-grid">${modules}</div>${truncated ? `<p class="public-warning" role="status">${escapeHtml(TEXT.truncated)}</p>` : ""}`;
}

function renderModule(moduleId) {
  const definition = getModule(moduleId);
  if (!definition) return renderDashboard();
  const publicKeys = PUBLIC_FIELDS[moduleId].filter((key) => !["id", "series", "status", "historicalStatus", "displayOrder", "imageGallery"].includes(key));
  const rows = scopedRecords(moduleId);
  const needle = normalize(currentSearch.trim());
  const filtered = rows.filter((record) => {
    const matchesSearch = !needle || normalize(Object.values(record).join(" ")).includes(needle);
    const matchesStatus = currentStatus === "all" || record.status === currentStatus;
    return matchesSearch && matchesStatus;
  }).sort((a, b) => moduleId === "episodes" ? compareEpisodeRecords(a, b) : compareRecordsBySeries(a, b, titleFor(definition, a), titleFor(definition, b), lang));
  const hasStatus = PUBLIC_FIELDS[moduleId].includes("status");
  const markup = filtered.length ? filtered.map((record) => {
    const details = publicKeys.filter((key) => !["imageUrl", "imageAlt"].includes(key) && record[key] !== undefined && record[key] !== "").map((key) => `<div class="public-field"><dt>${escapeHtml(fieldLabel(definition, key))}</dt><dd>${escapeHtml(fieldValue(definition, key, record[key]))}</dd></div>`).join("");
    const image = publicKeys.includes("imageUrl") ? renderPublicImage(record) : "";
    const gallery = moduleId === "episodes" ? renderEpisodeGallery(record.imageGallery, titleFor(definition, record)) : "";
    const status = record.status || record.historicalStatus;
    const statusField = definition.fields.find((item) => item.key === (record.status ? "status" : "historicalStatus"));
    const statusLabel = statusField?.options?.find((item) => item.value === status)?.[lang] || status;
    const emptyMessage = moduleId === "safety" ? TEXT.safety : moduleId === "documents" ? TEXT.document : moduleId === "budget" ? TEXT.budget : moduleId === "crew" ? TEXT.crew : TEXT.restricted;
    return `<article class="record-row public-record"><div class="record-main"><span class="record-eyebrow">${escapeHtml(scopeLabel(record.series || "shared"))}</span><h2 class="record-title">${escapeHtml(titleFor(definition, record))}</h2>${image}${gallery}${details ? `<dl class="public-record-fields">${details}</dl>` : image || gallery ? "" : `<p class="record-summary">${escapeHtml(emptyMessage)}</p>`}<div class="record-meta">${status && statusLabel ? `<span class="status-tag" data-status="${escapeHtml(status)}">${escapeHtml(statusLabel)}</span>` : ""}${record.series ? `<span class="scope-tag">${escapeHtml(scopeLabel(record.series))}</span>` : ""}</div></div></article>`;
  }).join("") : `<div class="empty-state"><strong>${escapeHtml(TEXT.empty)}</strong></div>`;
  const statusFilter = hasStatus ? `<select class="filter-select" id="status-filter" aria-label="${escapeHtml(TEXT.allStatuses)}"><option value="all">${escapeHtml(TEXT.allStatuses)}</option>${["draft", "planned", "in_progress", "ready", "blocked", "done", "archived"].map((status) => {
    const field = definition.fields.find((item) => item.key === "status");
    const label = field?.options?.find((item) => item.value === status)?.[lang] || status;
    return `<option value="${status}" ${currentStatus === status ? "selected" : ""}>${escapeHtml(label)}</option>`;
  }).join("")}</select>` : "";
  mainContent.innerHTML = `<div class="page-kicker">${escapeHtml(t("ESPACE PUBLIC", "PUBLIC VIEW"))} · ${escapeHtml(scopeLabel(currentScope))}</div><div class="page-head"><div><h1 class="page-title">${escapeHtml(optionLabel(definition.label))}</h1><p class="page-description">${escapeHtml(definition.description[lang])}</p></div></div>${truncated ? `<p class="public-warning" role="status">${escapeHtml(TEXT.truncated)}</p>` : ""}<div class="module-toolbar"><div class="filter-group"><input class="search-input" id="record-search" type="search" value="${escapeHtml(currentSearch)}" placeholder="${escapeHtml(TEXT.search)}" aria-label="${escapeHtml(TEXT.search)}"/>${statusFilter}</div><span class="record-count">${escapeHtml(TEXT.count(filtered.length))} · ${rows.length} ${escapeHtml(t("dans la rubrique", "in section"))}</span></div><div class="record-list">${markup}</div>`;
  $("#record-search", mainContent)?.addEventListener("input", (event) => { currentSearch = event.target.value; renderModule(moduleId); const input = $("#record-search", mainContent); input?.focus(); input?.setSelectionRange(currentSearch.length, currentSearch.length); });
  $("#status-filter", mainContent)?.addEventListener("change", (event) => { currentStatus = event.target.value; renderModule(moduleId); });
}

function render() {
  renderNav();
  if (currentModule === "dashboard") renderDashboard();
  else renderModule(currentModule);
  scopeSelect.value = currentScope;
}

async function loadPublicRecords() {
  notice.classList.add("is-loading");
  mainContent.setAttribute("aria-busy", "true");
  mainContent.innerHTML = `<div class="empty-state"><strong>${escapeHtml(TEXT.loading)}</strong></div>`;
  try {
    const response = await fetch("/api/public/records", { method: "GET", cache: "no-store", credentials: "same-origin", headers: { Accept: "application/json" } });
    if (!response.ok) throw new Error("unavailable");
    const data = await response.json();
    if (!isValidPublicStore(data)) throw new Error("invalid response");
    records = data.records;
    truncated = Boolean(data.truncated);
    notice.classList.remove("is-loading");
    mainContent.setAttribute("aria-busy", "false");
    render();
  } catch {
    notice.classList.remove("is-loading");
    mainContent.setAttribute("aria-busy", "false");
    mainContent.innerHTML = `<div class="empty-state"><strong>${escapeHtml(TEXT.unavailable)}</strong><button class="button-secondary small-button" type="button" data-refresh>${escapeHtml(TEXT.refresh)}</button></div>`;
  }
}

moduleNav.addEventListener("click", (event) => {
  const tab = event.target.closest("[data-module]");
  if (!tab) return;
  currentModule = tab.dataset.module;
  currentSearch = "";
  currentStatus = "all";
  render();
  const url = new URL(location.href);
  url.searchParams.set("module", currentModule);
  url.searchParams.set("scope", currentScope);
  history.replaceState({}, "", url);
});
mainContent.addEventListener("click", (event) => {
  const moduleButton = event.target.closest("[data-open-module]");
  if (moduleButton) {
    currentModule = moduleButton.dataset.openModule;
    currentSearch = "";
    currentStatus = "all";
    render();
    return;
  }
  if (event.target.closest("[data-refresh]")) loadPublicRecords();
});
scopeSelect.addEventListener("change", () => { currentScope = scopeSelect.value; currentSearch = ""; render(); });

const params = new URLSearchParams(location.search);
const requestedModule = params.get("module");
if (requestedModule === "dashboard" || getModule(requestedModule)) currentModule = requestedModule;
const requestedScope = params.get("scope");
if (["all", "shared", "1", "2", "3"].includes(requestedScope)) currentScope = requestedScope;
loadPublicRecords();
