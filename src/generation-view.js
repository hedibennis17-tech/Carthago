const escapeHtml = (value = "") => String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);

export const OPEN_STATUSES = new Set(["queued", "running", "saving"]);

const STATUS_LABELS = {
  queued: { fr: "En file", en: "Queued" },
  running: { fr: "En cours chez Google…", en: "Running at Google…" },
  saving: { fr: "Enregistrement…", en: "Saving…" },
  ready: { fr: "Prêt", en: "Ready" },
  failed: { fr: "Erreur", en: "Error" },
};

function safeHttps(url) {
  try {
    const parsed = new URL(String(url));
    return parsed.protocol === "https:" ? parsed.toString() : "";
  } catch { return ""; }
}

function money(value, lang) {
  const number = Number(value);
  if (!Number.isFinite(number)) return "";
  return lang === "fr" ? `≈ ${number.toFixed(2).replace(".", ",")} $` : `≈ $${number.toFixed(2)}`;
}

// Latest job per (kind, shot) or (music, scene); jobs arrive newest first.
export const jobKind = (job) => (job.kind === "image" && job.options?.variant === "bw" ? "image-bw" : job.kind);
const jobKey = (job) => (job.kind === "music" ? `music:${job.scene_number}` : `${jobKind(job)}:${job.shot_id}`);

export function latestJobs(jobs = []) {
  const map = new Map();
  for (const job of jobs) {
    const key = jobKey(job);
    if (!map.has(key)) map.set(key, job);
  }
  return map;
}

function readyFor(jobs, key) {
  return jobs.find((job) => jobKey(job) === key && job.status === "ready");
}

export function summarizeProgress(shots = [], jobs = []) {
  const scenes = [...new Set(shots.map((shot) => Number(shot.sceneNumber)).filter(Number.isInteger))].sort((a, b) => a - b);
  const images = shots.filter((shot) => shot.imageReference || readyFor(jobs, `image:${shot.id}`)).length;
  const videos = shots.filter((shot) => readyFor(jobs, `video:${shot.id}`)).length;
  const music = scenes.filter((scene) => readyFor(jobs, `music:${scene}`)).length;
  const total = shots.length * 2 + scenes.length;
  const done = images + videos + music;
  const spent = jobs.filter((job) => job.status !== "failed").reduce((sum, job) => sum + (Number(job.cost_estimate_usd) || 0), 0);
  return {
    shots: shots.length, scenes: scenes.length, sceneNumbers: scenes, images, videos, music,
    percent: total ? Math.round((done / total) * 100) : 0,
    open: jobs.filter((job) => OPEN_STATUSES.has(job.status)).length,
    spent,
  };
}

const pct = (part, whole) => (whole ? Math.round((part / whole) * 100) : 0);

export function renderProgress(summary, { lang = "fr", state = {} } = {}) {
  const fr = lang === "fr";
  const bar = (label, part, whole) => `<div class="gen-progress-row"><span>${escapeHtml(label)}</span><div class="gen-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct(part, whole)}"><i style="width:${pct(part, whole)}%"></i></div><strong>${part} / ${whole}</strong></div>`;
  const notice = state.error
    ? `<p class="gen-notice is-error">${escapeHtml(state.error)}</p>`
    : !state.configured
      ? `<p class="gen-notice is-error">${escapeHtml(fr ? "Gemini n’est pas configuré sur ce déploiement : les boutons de génération sont désactivés." : "Gemini is not configured on this deployment: generation buttons are disabled.")}</p>`
      : !state.storageReady
        ? `<p class="gen-notice is-error">${escapeHtml(fr ? "Le stockage des médias n’est pas prêt sur ce déploiement." : "Media storage is not ready on this deployment.")}</p>`
        : "";
  return `<section class="gen-progress" aria-label="${escapeHtml(fr ? "Progression du storyboard" : "Storyboard progress")}">
    <div class="gen-progress-head"><strong>${escapeHtml(fr ? `Progression du storyboard · ${summary.percent} %` : `Storyboard progress · ${summary.percent}%`)}</strong><span>${escapeHtml(summary.open ? (fr ? `${summary.open} génération(s) en cours` : `${summary.open} generation(s) running`) : (fr ? "Aucune génération en cours" : "No generation running"))}${summary.spent ? ` · ${escapeHtml(fr ? "coût estimé" : "estimated cost")} ${escapeHtml(money(summary.spent, lang))}` : ""}</span></div>
    ${bar(fr ? "Plans avec image" : "Shots with image", summary.images, summary.shots)}
    ${bar(fr ? "Plans avec vidéo" : "Shots with video", summary.videos, summary.shots)}
    ${bar(fr ? "Scènes avec musique" : "Scenes with music", summary.music, summary.scenes)}
    ${notice}
  </section>`;
}

function statusLine(job, lang) {
  if (!job) return "";
  const label = STATUS_LABELS[job.status]?.[lang] || job.status;
  return `<span class="gen-status" data-gen-status="${escapeHtml(job.status)}">${escapeHtml(label)}${job.status === "failed" && job.error ? ` : ${escapeHtml(job.error)}` : ""}</span>`;
}

function mediaPreview(job, kind, lang) {
  const url = job?.status === "ready" ? safeHttps(job.result_url) : "";
  if (!url) return "";
  if (kind === "video") return `<video class="gen-video" src="${escapeHtml(url)}" controls preload="metadata" playsinline></video>`;
  if (kind === "music") return `<audio class="gen-audio" src="${escapeHtml(url)}" controls preload="none"></audio>`;
  return `<a class="gen-image-link" href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(lang === "fr" ? "Ouvrir l’image générée" : "Open the generated image")} ↗</a>`;
}

export function renderShotGeneration(shot, jobs, { lang = "fr", state = {}, saved = true } = {}) {
  const fr = lang === "fr";
  const latest = latestJobs(jobs);
  const imageJob = latest.get(`image:${shot.id}`);
  const videoJob = latest.get(`video:${shot.id}`);
  const bwJob = latest.get(`image-bw:${shot.id}`);
  const disabled = !state.configured || !state.storageReady || !saved;
  const busy = (job) => job && OPEN_STATUSES.has(job.status);
  const button = (kind, label, job, variant = "") => `<button type="button" class="button-secondary small-button" data-generate="${kind}"${variant ? ` data-variant="${variant}"` : ""} data-shot-id="${escapeHtml(shot.id)}" ${disabled || busy(job) ? "disabled" : ""}>${escapeHtml(label)} <small>${escapeHtml(money(state.costs?.[kind], lang))}</small></button>`;
  const useButton = (job, current) => job?.status === "ready" && safeHttps(job.result_url) && job.result_url !== current ? `<button type="button" class="button-secondary small-button" data-apply-generation="${escapeHtml(job.id)}">${escapeHtml(fr ? "Mettre sur le plan" : "Use on this shot")}</button>` : "";
  return `<div class="gen-shot" data-shot-generation="${escapeHtml(shot.id)}"><strong>${escapeHtml(fr ? "Génération IA" : "AI generation")}</strong>
    <div class="gen-actions">${button("image", fr ? (shot.imageReference ? "Regénérer l’image" : "Générer l’image") : (shot.imageReference ? "Regenerate image" : "Generate image"), imageJob)}${button("image", fr ? (shot.imageBwReference ? "Regénérer noir et blanc" : "Générer noir et blanc") : (shot.imageBwReference ? "Regenerate black and white" : "Generate black and white"), bwJob, "bw")}${button("video", fr ? "Générer la vidéo" : "Generate video", videoJob)}</div>
    ${!saved ? `<small class="gen-hint">${escapeHtml(fr ? "Enregistre le storyboard pour générer ce plan." : "Save the storyboard to generate this shot.")}</small>` : ""}
    ${imageJob ? `<div class="gen-line">${escapeHtml(fr ? "Image" : "Image")} · ${statusLine(imageJob, lang)} ${mediaPreview(imageJob, "image", lang)}${useButton(imageJob, shot.imageReference)}</div>` : ""}
    ${bwJob ? `<div class="gen-line">${escapeHtml(fr ? "Noir et blanc" : "Black and white")} · ${statusLine(bwJob, lang)} ${mediaPreview(bwJob, "image", lang)}${useButton(bwJob, shot.imageBwReference)}</div>` : ""}
    ${videoJob ? `<div class="gen-line">${escapeHtml(fr ? "Vidéo" : "Video")} · ${statusLine(videoJob, lang)}${shot.imageReference ? "" : ` <small>${escapeHtml(fr ? "(sans image de départ)" : "(no starting image)")}</small>`}</div>${mediaPreview(videoJob, "video", lang)}` : ""}
  </div>`;
}

export function renderSceneMusic(summary, jobs, { lang = "fr", state = {} } = {}) {
  const fr = lang === "fr";
  if (!summary.sceneNumbers.length) return "";
  const latest = latestJobs(jobs);
  const disabled = !state.configured || !state.storageReady;
  const rows = summary.sceneNumbers.map((scene) => {
    const job = latest.get(`music:${scene}`);
    const busy = job && OPEN_STATUSES.has(job.status);
    return `<div class="gen-scene"><span>${escapeHtml(fr ? `Scène ${scene}` : `Scene ${scene}`)}</span><button type="button" class="button-secondary small-button" data-generate="music" data-scene-number="${scene}" ${disabled || busy ? "disabled" : ""}>${escapeHtml(fr ? (job?.status === "ready" ? "Regénérer la musique" : "Générer la musique") : (job?.status === "ready" ? "Regenerate music" : "Generate music"))} <small>${escapeHtml(money(state.costs?.music, lang))}</small></button>${statusLine(job, lang)}${mediaPreview(job, "music", lang)}</div>`;
  }).join("");
  return `<section class="gen-music"><strong>${escapeHtml(fr ? "Musique par scène (clip de 30 s)" : "Music per scene (30 s clip)")}</strong>${rows}</section>`;
}
