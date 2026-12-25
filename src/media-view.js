import { MODULES } from "./production-data.js";

const escapeHtml = (value = "") => String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
const pick = (value, lang) => value?.[lang] || value?.fr || "";

export const MEDIA_KIND_LABELS = {
  image: { fr: "Image", en: "Image" },
  video: { fr: "Vidéo", en: "Video" },
  audio: { fr: "Audio", en: "Audio" },
  document: { fr: "Document", en: "Document" },
  other: { fr: "Autre", en: "Other" },
};

export const MEDIA_ORIGIN_LABELS = {
  upload: { fr: "Fichier du studio", en: "Studio file" },
  "ai-generated": { fr: "Généré par IA", en: "AI generated" },
  "external-reference": { fr: "Référence externe", en: "External reference" },
  "colab-output": { fr: "Résultat Colab", en: "Colab output" },
  "flow-handoff": { fr: "Transfert Flow (IA)", en: "Flow handoff (AI)" },
};

const AI_ORIGINS = new Set(["ai-generated", "flow-handoff"]);

function safeHttps(url) {
  try {
    const parsed = new URL(String(url));
    return parsed.protocol === "https:" ? parsed.toString() : "";
  } catch { return ""; }
}

export function filterMedia(media = [], { origin = "all", kind = "all", query = "" } = {}) {
  const term = String(query).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  return media.filter((item) => (origin === "all" || item.origin === origin)
    && (kind === "all" || item.kind === kind)
    && (!term || [item.provenance?.title, item.model, item.prompt, item.license, item.url, item.record_id].some((value) => String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().includes(term))));
}

function mediaCard(item, { lang, recordTitle, canDelete }) {
  const fr = lang === "fr";
  const url = safeHttps(item.url);
  const source = safeHttps(item.source_url);
  const title = item.provenance?.title || (fr ? "Média sans titre" : "Untitled media");
  const ai = AI_ORIGINS.has(item.origin) || item.ai_previsualization;
  const preview = item.kind === "image" && url
    ? `<img src="${escapeHtml(url)}" alt="${escapeHtml(title)}" loading="lazy" referrerpolicy="no-referrer"/>`
    : `<span class="media-kind-badge">${escapeHtml(pick(MEDIA_KIND_LABELS[item.kind], lang))}</span>`;
  const linked = item.record_id ? `${pick(MODULES.find((module) => module.id === item.module_id)?.label, lang)} · ${recordTitle(item.module_id, item.record_id) || item.record_id}` : "";
  const facts = [
    [fr ? "Origine" : "Origin", pick(MEDIA_ORIGIN_LABELS[item.origin], lang)],
    item.model ? [fr ? "Modèle" : "Model", item.model] : null,
    item.seed ? [fr ? "Graine" : "Seed", item.seed] : null,
    [fr ? "Licence" : "Licence", item.license || (fr ? "à vérifier" : "to check")],
    linked ? [fr ? "Fiche liée" : "Linked record", linked] : null,
    [fr ? "Ajouté par" : "Added by", item.created_by],
  ].filter(Boolean);
  return `<article class="media-card${ai ? " is-ai" : ""}" data-media-id="${escapeHtml(item.id)}">
    <div class="media-card-preview">${url ? `<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${preview}</a>` : preview}</div>
    <div class="media-card-body"><div class="media-card-head"><h3>${escapeHtml(title)}</h3>${ai ? `<span class="media-ai-flag">${escapeHtml(fr ? "Prévisualisation IA" : "AI previsualization")}</span>` : ""}</div>
      <dl>${facts.map(([label, value]) => `<div><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd></div>`).join("")}</dl>
      ${item.prompt ? `<details><summary>${escapeHtml(fr ? "Prompt" : "Prompt")}</summary><p class="media-prompt">${escapeHtml(item.prompt)}</p></details>` : ""}
      ${item.provenance?.notes ? `<p class="record-summary">${escapeHtml(item.provenance.notes)}</p>` : ""}
      <div class="media-card-actions">${source ? `<a href="${escapeHtml(source)}" target="_blank" rel="noopener noreferrer">${escapeHtml(fr ? "Source" : "Source")} ↗</a>` : ""}${canDelete ? `<button type="button" class="button-danger small-button" data-media-delete="${escapeHtml(item.id)}">${escapeHtml(fr ? "Supprimer" : "Delete")}</button>` : ""}</div>
    </div>
  </article>`;
}

function mediaForm({ lang, records }) {
  const fr = lang === "fr";
  const kinds = Object.entries(MEDIA_KIND_LABELS).map(([id, label]) => `<option value="${id}">${escapeHtml(pick(label, lang))}</option>`).join("");
  const origins = Object.entries(MEDIA_ORIGIN_LABELS).map(([id, label]) => `<option value="${id}">${escapeHtml(pick(label, lang))}</option>`).join("");
  const modules = MODULES.filter(({ id }) => (records[id] || []).length).map((module) => `<option value="${escapeHtml(module.id)}">${escapeHtml(pick(module.label, lang))}</option>`).join("");
  return `<form class="media-form" data-media-form><h2 class="section-title">${escapeHtml(fr ? "Ajouter un média" : "Add media")}</h2><div class="project-fields">
    <label class="prod-field wide"><span>${escapeHtml(fr ? "Adresse du média (https) *" : "Media address (https) *")}</span><input name="url" type="url" required maxlength="2000" placeholder="https://"/></label>
    <label class="prod-field"><span>${escapeHtml(fr ? "Titre" : "Title")}</span><input name="title" maxlength="200"/></label>
    <label class="prod-field"><span>${escapeHtml(fr ? "Type" : "Type")}</span><select name="kind">${kinds}</select></label>
    <label class="prod-field"><span>${escapeHtml(fr ? "Origine" : "Origin")}</span><select name="origin" data-media-origin>${origins}</select></label>
    <label class="prod-field"><span>${escapeHtml(fr ? "Licence" : "Licence")}</span><input name="license" maxlength="300" placeholder="${escapeHtml(fr ? "à vérifier" : "to check")}"/></label>
    <label class="prod-field"><span>${escapeHtml(fr ? "Rubrique liée" : "Linked section")}</span><select name="moduleId" data-media-module><option value="">${escapeHtml(fr ? "Aucune" : "None")}</option>${modules}</select></label>
    <label class="prod-field"><span>${escapeHtml(fr ? "Fiche liée" : "Linked record")}</span><select name="recordId" data-media-record disabled><option value="">${escapeHtml(fr ? "Aucune" : "None")}</option></select></label>
    <label class="prod-field" data-media-ai-only hidden><span>${escapeHtml(fr ? "Modèle IA utilisé *" : "AI model used *")}</span><input name="model" maxlength="120"/></label>
    <label class="prod-field" data-media-ai-only hidden><span>${escapeHtml(fr ? "Graine (seed)" : "Seed")}</span><input name="seed" maxlength="100"/></label>
    <label class="prod-field wide" data-media-ai-only hidden><span>Prompt</span><textarea name="prompt" rows="3" maxlength="4000"></textarea></label>
    <label class="prod-field wide"><span>${escapeHtml(fr ? "Source ou page d’origine (https)" : "Source or origin page (https)")}</span><input name="sourceUrl" type="url" maxlength="2000"/></label>
    <label class="prod-field wide"><span>Notes</span><textarea name="notes" rows="2" maxlength="2000"></textarea></label>
  </div><p class="record-summary" data-media-ai-only hidden>${escapeHtml(fr ? "Un média généré par IA est toujours marqué comme prévisualisation, jamais comme image finale." : "AI-generated media is always marked as previsualization, never as a final image.")}</p>
  <button type="submit" class="button-primary">${escapeHtml(fr ? "Ajouter à la médiathèque" : "Add to the media library")}</button></form>`;
}

export function renderMediaPage({ media = null, error = "", projectName = "", lang = "fr", filters = {}, records = {}, recordTitle = () => "", canWrite = false, canDelete = false, supported = true } = {}) {
  const fr = lang === "fr";
  const head = `<div class="page-head"><div><div class="page-kicker">${escapeHtml(projectName)} · ${escapeHtml(fr ? "MÉDIATHÈQUE" : "MEDIA LIBRARY")}</div><h1 class="page-title">${escapeHtml(fr ? "Médiathèque" : "Media library")}</h1><p class="page-description">${escapeHtml(fr ? "Images, vidéos, sons et documents du projet, avec leur origine, leur licence et, pour l’IA, le modèle et le prompt utilisés." : "The project’s images, videos, sounds and documents, with their origin, licence and, for AI, the model and prompt used.")}</p></div></div>`;
  if (!supported) return `${head}<section class="google-services-notice" role="note"><strong>${escapeHtml(fr ? "Médiathèque indisponible" : "Media library unavailable")}</strong><p>${escapeHtml(fr ? "Elle demande la migration 003 sur la base." : "It needs migration 003 on the database.")}</p></section>`;
  const originOptions = [["all", fr ? "Toutes les origines" : "All origins"], ...Object.entries(MEDIA_ORIGIN_LABELS).map(([id, label]) => [id, pick(label, lang)])].map(([id, label]) => `<option value="${id}" ${filters.origin === id ? "selected" : ""}>${escapeHtml(label)}</option>`).join("");
  const kindOptions = [["all", fr ? "Tous les types" : "All types"], ...Object.entries(MEDIA_KIND_LABELS).map(([id, label]) => [id, pick(label, lang)])].map(([id, label]) => `<option value="${id}" ${filters.kind === id ? "selected" : ""}>${escapeHtml(label)}</option>`).join("");
  const list = media === null
    ? `<p class="record-summary">${escapeHtml(error || (fr ? "Chargement…" : "Loading…"))}</p>`
    : (() => {
      const shown = filterMedia(media, filters);
      if (!shown.length) return `<div class="empty-state"><strong>${escapeHtml(media.length ? (fr ? "Aucun média ne correspond aux filtres." : "No media matches the filters.") : (fr ? "Aucun média pour l’instant." : "No media yet."))}</strong></div>`;
      return `<div class="media-grid">${shown.map((item) => mediaCard(item, { lang, recordTitle, canDelete })).join("")}</div>`;
    })();
  const count = Array.isArray(media) ? (fr ? `${filterMedia(media, filters).length} sur ${media.length}` : `${filterMedia(media, filters).length} of ${media.length}`) : "";
  return `${head}<div class="media-toolbar"><input type="search" class="search-input" data-media-search value="${escapeHtml(filters.query || "")}" placeholder="${escapeHtml(fr ? "Chercher un titre, un modèle, une licence…" : "Search a title, a model, a licence…")}" aria-label="${escapeHtml(fr ? "Chercher" : "Search")}"/><select class="filter-select" data-media-filter="origin">${originOptions}</select><select class="filter-select" data-media-filter="kind">${kindOptions}</select><span class="record-count">${escapeHtml(count)}</span></div>
    ${list}
    ${canWrite ? `<section class="dashboard-panel">${mediaForm({ lang, records })}</section>` : ""}`;
}

export function readMediaForm(form) {
  const data = new FormData(form);
  const value = (key) => String(data.get(key) ?? "").trim();
  return { url: value("url"), title: value("title"), kind: value("kind"), origin: value("origin"), license: value("license"), moduleId: value("moduleId"), recordId: value("recordId"), model: value("model"), seed: value("seed"), prompt: value("prompt"), sourceUrl: value("sourceUrl"), notes: value("notes") };
}
