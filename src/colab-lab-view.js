import { COLAB_NOTEBOOKS } from "./colab-lab.js";

const escapeHtml = (value = "") => String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
const localized = (value, lang) => value?.[lang] || value?.fr || value?.en || "";
const episodeLabel = (episode, lang) => lang === "fr"
  ? `S${episode.series || "?"} · E${String(episode.episodeNumber || "?").padStart(2, "0")} — ${episode.title || "Épisode sans titre"}`
  : `S${episode.series || "?"} · E${String(episode.episodeNumber || "?").padStart(2, "0")} — ${episode.title || "Untitled episode"}`;
const episodeRef = (episode) => `S${episode.series || "?"} · E${String(episode.episodeNumber || "?").padStart(2, "0")} — ${episode.title || "Épisode sans titre"}`;

function notebookCards(lang) {
  return COLAB_NOTEBOOKS.map((notebook) => `<article class="colab-notebook-card" data-colab-notebook="${escapeHtml(notebook.id)}">
    <div class="colab-card-heading"><h3>${escapeHtml(localized(notebook.title, lang))}</h3><span>${escapeHtml(localized(notebook.status, lang))}</span></div>
    <p>${escapeHtml(localized(notebook.description, lang))}</p>
    <dl><div><dt>${escapeHtml(lang === "fr" ? "Modèle" : "Model")}</dt><dd>${escapeHtml(notebook.model)}</dd></div><div><dt>${escapeHtml(lang === "fr" ? "Dépendances" : "Dependencies")}</dt><dd>${escapeHtml(notebook.dependencies)}</dd></div><div><dt>${escapeHtml(lang === "fr" ? "Runtime" : "Runtime")}</dt><dd>${escapeHtml(notebook.accelerator)}</dd></div><div><dt>${escapeHtml(lang === "fr" ? "Version" : "Version")}</dt><dd>${escapeHtml(notebook.version)}</dd></div></dl>
    ${notebook.downloadable ? `<button type="button" class="button-secondary small-button" data-colab-download-notebook="${escapeHtml(notebook.id)}">${escapeHtml(lang === "fr" ? "Télécharger .ipynb" : "Download .ipynb")}</button>` : `<span class="colab-coming-soon">${escapeHtml(lang === "fr" ? "Pas de code exécutable installé" : "No executable code installed")}</span>`}
  </article>`).join("");
}

function historyRows(history = [], episodes = [], lang = "fr") {
  if (!history.length) return `<p class="colab-muted">${escapeHtml(lang === "fr" ? "Aucun résultat importé dans ce navigateur." : "No result imported in this browser.")}</p>`;
  const episodeById = new Map(episodes.map((item) => [item.id, item]));
  return history.map((item) => {
    const episode = episodeById.get(item.source.episodeId);
    const title = episode ? episodeLabel(episode, lang) : item.source.episodeId;
    const status = item.runtime.status;
    const runLabel = status === "completed" ? (lang === "fr" ? "Terminé — déclaré dans le fichier" : "Completed — declared in file") : status === "failed" ? (lang === "fr" ? "Échec — déclaré dans le fichier" : "Failed — declared in file") : status === "prepared" ? (lang === "fr" ? "Préparé — aucun modèle exécuté" : "Prepared — no model executed") : (lang === "fr" ? "Non exécuté" : "Not run");
    const runtimeLabel = item.runtime.elapsedSeconds === null ? (lang === "fr" ? "durée inconnue" : "duration unknown") : `${item.runtime.elapsedSeconds} s`;
    return `<article class="colab-history-item"><div><strong>${escapeHtml(title)}</strong><span>${escapeHtml(runLabel)}</span></div><p>${escapeHtml(item.source.notebookId)} · ${escapeHtml(item.runtime.accelerator)} · ${escapeHtml(runtimeLabel)} · ${escapeHtml(item.resultId)}</p>${item.runtime.error ? `<p class="colab-error">${escapeHtml(item.runtime.error)}</p>` : ""}${item.outputs?.length ? `<ul>${item.outputs.map((output) => `<li>${escapeHtml(output.name)} — ${escapeHtml(output.summary)}</li>`).join("")}</ul>` : ""}</article>`;
  }).join("");
}

export function renderColabLab({ episodes = [], scenes = [], history = [], lang = "fr" } = {}) {
  const title = "Colab AI Compute Lab";
  const episodeOptions = episodes.map((item) => `<option value="${escapeHtml(item.id)}" data-series="${escapeHtml(item.series || "")}" data-episode-number="${escapeHtml(item.episodeNumber || "")}">${escapeHtml(episodeLabel(item, lang))}</option>`).join("");
  const sceneOptions = scenes.map((scene) => {
    const matchedEpisode = episodes.find((episode) => scene.episodeRef === episodeRef(episode));
    if (!matchedEpisode) return "";
    return `<option value="${escapeHtml(scene.id)}" data-episode-id="${escapeHtml(matchedEpisode.id)}">${escapeHtml(`${scene.sceneCode || "Scène"} — ${scene.heading || ""}`)}</option>`;
  }).join("");
  return `<section class="colab-lab" aria-labelledby="colab-lab-title">
    <div class="colab-lab-head"><div><div class="page-kicker">CARTHAGO ONE · AI COMPUTE LAB · PHASE 5</div><h2 id="colab-lab-title">${escapeHtml(title)}</h2><p>${escapeHtml(lang === "fr" ? "Bibliothèque de notebooks et transfert de résultats contrôlé, sans serveur Colab permanent." : "Notebook library and controlled result transfer, without a persistent Colab server.")}</p></div><a class="button-secondary small-button" href="https://colab.research.google.com/" target="_blank" rel="noopener noreferrer">${escapeHtml(lang === "fr" ? "Ouvrir Google Colab" : "Open Google Colab")} ↗</a></div>
    <div class="colab-policy-notice"><strong>${escapeHtml(lang === "fr" ? "Garde-fous actifs" : "Active guardrails")}</strong><p>${escapeHtml(lang === "fr" ? "Les huit notebooks disponibles sont CPU-only et n’utilisent que des bibliothèques déjà présentes dans Colab. Aucun GPU/TPU, unité de calcul payante, API, Drive/OAuth ou exécution distante n’est activé. Le transfert de fichiers est manuel; les quotas réels de votre compte ne sont pas lisibles par CARTHAGO." : "The eight available notebooks are CPU-only and use only libraries already present in Colab. No GPU/TPU, paid compute unit, API, Drive/OAuth, or remote execution is enabled. File transfer is manual; CARTHAGO cannot read your account’s actual quotas.")}</p></div>
    <h3 class="colab-section-title">${escapeHtml(lang === "fr" ? "Bibliothèque de notebooks" : "Notebook library")}</h3><div class="colab-notebook-grid">${notebookCards(lang)}</div>
    <section class="colab-panel"><h3>${escapeHtml(lang === "fr" ? "Exporter une tâche vers Colab" : "Export a task to Colab")}</h3><p>${escapeHtml(lang === "fr" ? "Le paquet ne contient que les identifiants projet/épisode/scène et les règles CPU-only; aucun scénario, image ou secret n’est inclus." : "The package contains only project/episode/scene identifiers and CPU-only rules; no screenplay, image, or secret is included.")}</p>
      <div class="colab-export-controls"><label class="prod-field"><span>${escapeHtml(lang === "fr" ? "Épisode" : "Episode")}</span><select data-colab-episode>${episodeOptions}</select></label><label class="prod-field"><span>${escapeHtml(lang === "fr" ? "Scène (facultatif)" : "Scene (optional)")}</span><select data-colab-scene><option value="">${escapeHtml(lang === "fr" ? "Aucune scène" : "No scene")}</option>${sceneOptions}</select></label><label class="prod-field"><span>${escapeHtml(lang === "fr" ? "Notebook" : "Notebook")}</span><select data-colab-notebook-select>${COLAB_NOTEBOOKS.filter((item) => item.downloadable).map((item) => `<option value="${escapeHtml(item.id)}">${escapeHtml(localized(item.title, lang))} · ${escapeHtml(item.version)}</option>`).join("")}</select></label><button type="button" class="button-primary" data-colab-export-task>${escapeHtml(lang === "fr" ? "Télécharger le paquet de tâche" : "Download task package")}</button></div>
    </section>
    <section class="colab-panel"><h3>${escapeHtml(lang === "fr" ? "Importer un résultat Colab" : "Import a Colab result")}</h3><p>${escapeHtml(lang === "fr" ? "Choisis le résultat JSON exporté depuis le notebook. Le fichier est validé contre le projet et l’épisode choisis avant toute inscription locale." : "Choose the result JSON exported from the notebook. The file is checked against the selected project and episode before local logging.")}</p><label class="prod-field colab-import-episode"><span>${escapeHtml(lang === "fr" ? "Épisode cible du résultat" : "Result target episode")}</span><select data-colab-import-episode>${episodeOptions}</select></label>
      <label class="colab-file-picker">${escapeHtml(lang === "fr" ? "Choisir un JSON de résultat" : "Choose a result JSON")}<input type="file" accept="application/json,.json" data-colab-import-result/></label><div class="colab-import-preview" data-colab-import-preview role="status" aria-live="polite">${escapeHtml(lang === "fr" ? "Aucun résultat sélectionné." : "No result selected.")}</div>
      <div class="colab-import-actions"><button type="button" class="button-primary" data-colab-save-result disabled>${escapeHtml(lang === "fr" ? "Ajouter au journal local" : "Add to local log")}</button><button type="button" class="button-secondary" data-colab-download-storyboard hidden>${escapeHtml(lang === "fr" ? "Télécharger l’échange storyboard validé" : "Download validated storyboard exchange")}</button></div>
    </section>
    <section class="colab-panel"><div class="colab-history-heading"><h3>${escapeHtml(lang === "fr" ? "Historique d’exécution importé" : "Imported execution history")}</h3><span>${escapeHtml(lang === "fr" ? "Local à ce navigateur · non synchronisé avec Neon" : "Local to this browser · not synchronized with Neon")}</span></div><div class="colab-history-list" data-colab-history>${historyRows(history, episodes, lang)}</div></section>
    <p class="colab-footer-note">${escapeHtml(lang === "fr" ? "Phase 5 : huit notebooks CPU (contrôle, audio, animatique, images, vidéo, comparaison) et échanges manuels. Les six workflows génératifs attendent un choix de modèle, de licence et de GPU; la liaison Drive et la synchronisation distante restent à valider. Rien n’est présenté comme connecté." : "Phase 5: eight CPU notebooks (inspection, audio, animatic, images, video, comparison) and manual transfers. The six generative workflows await a model, licence, and GPU decision; Drive connection and remote synchronization remain to be validated. Nothing is represented as connected.")}</p>
  </section>`;
}
