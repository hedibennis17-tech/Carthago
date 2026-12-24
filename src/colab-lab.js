import { parseStoryboardExchange } from "./script-studio.js";
import { COLAB_CPU_WORKFLOWS, cpuWorkflowCells } from "./colab-notebooks.js";

export const COLAB_TASK_FORMAT = "carthago-one-colab-task";
export const COLAB_RESULT_FORMAT = "carthago-one-colab-result";
export const COLAB_FORMAT_VERSION = 1;
export const COLAB_HISTORY_STORAGE_KEY = "carthago-one.colab-history.v1";
export const COLAB_RESULT_MAX_CHARS = 1_000_000;
export const COLAB_HISTORY_MAX_ITEMS = 100;
export const COLAB_OUTPUT_KINDS = ["task-review", "manifest", "storyboard-exchange", "report", "archive", "timeline"];

const localized = (fr, en) => ({ fr, en });

export const COLAB_NOTEBOOKS = [
  {
    id: "cpu-runtime-preflight",
    title: localized("Préflight Colab — CPU", "Colab preflight — CPU"),
    version: "1.0.0",
    status: localized("Notebook disponible", "Notebook available"),
    description: localized("Vérifie l’environnement Python sans demander ni activer d’accélérateur.", "Checks the Python environment without requesting or enabling an accelerator."),
    model: "Aucun modèle",
    dependencies: "Python standard library",
    accelerator: "CPU only",
    downloadable: true,
  },
  {
    id: "storyboard-package-inspector",
    title: localized("Inspecteur de paquet storyboard", "Storyboard package inspector"),
    version: "1.0.0",
    status: localized("Notebook disponible", "Notebook available"),
    description: localized("Lit un paquet CARTHAGO choisi manuellement et prépare un résultat JSON sans données binaires.", "Reads a manually selected CARTHAGO package and prepares a JSON result without binary data."),
    model: "Aucun modèle",
    dependencies: "Python standard library + interface d’import Colab",
    accelerator: "CPU only",
    downloadable: true,
  },
  ...[
    ["audio-analysis", "Analyse audio", "Audio analysis", "Mesure durée, crête, RMS, saturation et silence de fichiers WAV choisis manuellement.", "Measures duration, peak, RMS, clipping, and silence of manually selected WAV files.", "Python standard library + numpy (préinstallé)"],
    ["animatic-preparation", "Préparation d’animatique", "Animatic preparation", "Transforme un paquet storyboard Phase 4 en minutage plan par plan (JSON + CSV, timecodes 24 i/s), sans générer d’image.", "Turns a Phase 4 storyboard package into a shot-by-shot timing (JSON + CSV, 24 fps timecodes) without generating images.", "Python standard library"],
    ["batch-image-processing", "Traitement d’images par lots", "Batch image processing", "Redimensionne et convertit en JPEG des images choisies, retire les métadonnées et produit une archive avec manifest.", "Resizes and converts selected images to JPEG, strips metadata, and produces an archive with a manifest.", "Python standard library + Pillow (préinstallé)"],
    ["image-enhancement", "Amélioration d’images", "Image enhancement", "Retouche classique (contraste automatique, netteté) sans IA; les originaux ne sont pas modifiés.", "Classic adjustment (auto-contrast, sharpness) without AI; originals are not modified.", "Python standard library + Pillow (préinstallé)"],
    ["video-frames", "Traitement d’images vidéo", "Video frame processing", "Extrait une image toutes les N secondes de vidéos choisies avec ffmpeg, en archive avec manifest.", "Extracts one frame every N seconds from selected videos with ffmpeg, as an archive with a manifest.", "Python standard library + ffmpeg (préinstallé)"],
    ["model-evaluation", "Évaluation et comparaison de modèles", "Model evaluation and comparison", "Compare des résultats Colab CARTHAGO déjà produits (état, durée, modèle déclaré) sans exécuter de modèle.", "Compares already produced CARTHAGO Colab results (status, duration, declared model) without running a model.", "Python standard library"],
  ].map(([id, fr, en, descriptionFr, descriptionEn, dependencies]) => ({
    id,
    title: localized(fr, en),
    version: "1.0.0",
    status: localized("Notebook disponible", "Notebook available"),
    description: localized(descriptionFr, descriptionEn),
    model: "Aucun modèle",
    dependencies,
    accelerator: "CPU only",
    downloadable: true,
  })),
  ...[
    ["comfyui-experiments", "ComfyUI — expérimentation", "ComfyUI experimentation"],
    ["storyboard-images", "Images de storyboard", "Storyboard image generation"],
    ["character-reference", "Traitement de références personnages", "Character reference processing"],
    ["historical-environments", "Environnements historiques", "Historical environments"],
    ["background-generation", "Génération de décors", "Background generation"],
    ["image-segmentation", "Segmentation d’images", "Image segmentation"],
  ].map(([id, fr, en]) => ({
    id,
    title: localized(fr, en),
    version: "à préparer",
    status: localized("À préparer — modèle, licence et GPU à décider", "To prepare — model, licence and GPU to decide"),
    description: localized("Demande un modèle d’IA (licence à vérifier) et très probablement un GPU; rien n’est téléchargé ni exécuté avant une décision explicite.", "Requires an AI model (licence to check) and most likely a GPU; nothing is downloaded or run before an explicit decision."),
    model: "Non sélectionné",
    dependencies: "À documenter avant toute expérience",
    accelerator: "Non demandé",
    downloadable: false,
  })),
];

const supportedNotebookIds = new Set(COLAB_NOTEBOOKS.filter((item) => item.downloadable).map((item) => item.id));
const cleanString = (value, field, maximum = 300, { required = true } = {}) => {
  if (typeof value !== "string") throw new Error(`${field}: texte attendu.`);
  const result = value.trim();
  if (required && !result) throw new Error(`${field}: valeur obligatoire.`);
  if (result.length > maximum) throw new Error(`${field}: limite de ${maximum} caractères dépassée.`);
  return result;
};
const isIsoDate = (value) => typeof value === "string" && Number.isFinite(Date.parse(value));
const optionalPositiveNumber = (value, field, maximum) => {
  if (value === null || value === undefined || value === "") return null;
  const number = Number(value);
  if (!Number.isFinite(number) || number < 0 || number > maximum) throw new Error(`${field}: valeur numérique invalide.`);
  return number;
};

export function createColabTaskPackage({ episode, scene = null, notebookId, createdAt = new Date().toISOString(), project = { id: "carthago-one", name: "CARTHAGO ONE" } } = {}) {
  if (!project || !/^[a-z0-9][a-z0-9-]{1,62}$/.test(project.id || "")) throw new Error("Projet actif invalide pour le paquet Colab.");
  if (!episode || typeof episode.id !== "string" || !episode.id.trim()) throw new Error("Sélectionne un épisode CARTHAGO avant l’export.");
  if (!supportedNotebookIds.has(notebookId)) throw new Error("Ce notebook n’est pas disponible au téléchargement.");
  if (scene && (typeof scene.id !== "string" || !scene.id.trim() || scene.episodeId !== episode.id)) throw new Error("La scène sélectionnée ne correspond pas à cet épisode.");
  if (!isIsoDate(createdAt)) throw new Error("Date de création du paquet invalide.");
  const notebook = COLAB_NOTEBOOKS.find((item) => item.id === notebookId);
  return {
    format: COLAB_TASK_FORMAT,
    schemaVersion: COLAB_FORMAT_VERSION,
    taskId: `colab-task-${Date.parse(createdAt).toString(36)}-${episode.id.replace(/[^a-zA-Z0-9_-]/g, "-").slice(0, 48)}`,
    createdAt,
    project: { id: project.id, name: String(project.name || project.id).slice(0, 200), series: String(episode.series || "") },
    episode: { id: episode.id, projectId: project.id, episodeId: episode.id, title: String(episode.title || "").slice(0, 500), episodeNumber: String(episode.episodeNumber || "") },
    scene: scene ? { id: scene.id, code: String(scene.sceneCode || "").slice(0, 120), heading: String(scene.heading || "").slice(0, 500) } : null,
    notebook: { id: notebook.id, version: notebook.version },
    policy: {
      transferMode: "manual-file-transfer",
      driveIntegration: "not-connected",
      dataIncluded: "project-and-scene-identifiers-only; no-screenplay-text-or-binary-media",
      accelerator: "cpu-only",
      paidServices: false,
      backgroundWorkers: false,
    },
  };
}

export function createColabNotebook(notebookId) {
  if (!supportedNotebookIds.has(notebookId)) throw new Error("Notebook indisponible au téléchargement.");
  const notebook = COLAB_NOTEBOOKS.find((item) => item.id === notebookId);
  const cells = COLAB_CPU_WORKFLOWS[notebookId] ? cpuWorkflowCells(notebookId, notebook.version) : notebookId === "cpu-runtime-preflight"
    ? [
      { cell_type: "markdown", metadata: {}, source: ["# CARTHAGO ONE — préflight Colab CPU\n", "\n", "Notebook de diagnostic uniquement. Il n’installe rien, ne demande pas d’accélérateur et n’envoie aucune donnée."] },
      { cell_type: "code", execution_count: null, metadata: {}, outputs: [], source: ["import json, platform, sys\n", "report = {\n", "    'python_version': sys.version.split()[0],\n", "    'platform': platform.platform(),\n", "    'accelerator_policy': 'CPU only — aucune demande GPU/TPU',\n", "    'external_packages_installed': False,\n", "    'paid_services_enabled': False,\n", "}\n", "print(json.dumps(report, ensure_ascii=False, indent=2))"] },
    ]
    : [
      { cell_type: "markdown", metadata: {}, source: ["# CARTHAGO ONE — inspecteur de paquet storyboard\n", "\n", "Importe manuellement un JSON de tâche exporté par CARTHAGO ONE. Cette cellule ne lance aucun modèle et reste CPU-only."] },
      { cell_type: "code", execution_count: null, metadata: {}, outputs: [], source: ["import json, platform, sys\n", "from google.colab import files\n", "uploaded = files.upload()\n", "if len(uploaded) != 1:\n", "    raise ValueError('Sélectionne exactement un fichier JSON de tâche.')\n", "task_name, task_bytes = next(iter(uploaded.items()))\n", "task = json.loads(task_bytes.decode('utf-8'))\n", "if task.get('format') != 'carthago-one-colab-task' or task.get('schemaVersion') != 1:\n", "    raise ValueError('Format de tâche CARTHAGO non pris en charge.')\n", "if task.get('policy', {}).get('paidServices') is not False or task.get('policy', {}).get('accelerator') != 'cpu-only':\n", "    raise ValueError('La politique CPU-only sans service payant doit être respectée.')\n", "result = {\n", "  'format': 'carthago-one-colab-result',\n", "  'schemaVersion': 1,\n", "  'resultId': 'colab-result-' + task.get('taskId', 'unknown'),\n", "  'createdAt': __import__('datetime').datetime.now(__import__('datetime').timezone.utc).isoformat(),\n", "  'source': {**task.get('project', {}), **task.get('episode', {}), 'taskId': task.get('taskId'), 'notebookId': task.get('notebook', {}).get('id'), 'notebookVersion': task.get('notebook', {}).get('version'), 'scene': task.get('scene')},\n", "  'runtime': {'status': 'prepared', 'accelerator': 'cpu', 'elapsedSeconds': 0, 'computeUnitsUsed': None, 'model': 'none', 'dependencies': ['Python standard library']},\n", "  'outputs': [{'kind': 'task-review', 'name': task_name, 'summary': 'Paquet lu; aucun calcul de modèle exécuté.'}],\n", "}\n", "result_name = 'carthago-colab-result-' + task.get('taskId', 'task') + '.json'\n", "with open(result_name, 'w', encoding='utf-8') as handle:\n", "    json.dump(result, handle, ensure_ascii=False, indent=2)\n", "files.download(result_name)"] },
    ];
  return {
    cells,
    metadata: {
      kernelspec: { display_name: "Python 3", language: "python", name: "python3" },
      language_info: { name: "python", version: "3" },
      colab: { name: `${notebookId}.ipynb`, provenance: [], include_colab_link: false },
    },
    nbformat: 4,
    nbformat_minor: 5,
  };
}

export function parseColabResultPackage(input, { expectedProjectId = "carthago-one", expectedEpisodeId, expectedRecordId = null } = {}) {
  const raw = typeof input === "string" ? input : JSON.stringify(input);
  if (raw.length > COLAB_RESULT_MAX_CHARS) throw new Error("Le résultat Colab dépasse la limite de 1 Mo.");
  let parsed;
  try { parsed = typeof input === "string" ? JSON.parse(input) : input; }
  catch { throw new Error("Le résultat Colab n’est pas un JSON valide."); }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed) || parsed.format !== COLAB_RESULT_FORMAT || parsed.schemaVersion !== COLAB_FORMAT_VERSION) throw new Error("Format ou version du résultat Colab non pris en charge.");
  if (!parsed.source || typeof parsed.source !== "object" || (parsed.source.projectId || parsed.source.id) !== expectedProjectId || (parsed.source.episodeId || parsed.source.id) !== expectedEpisodeId) throw new Error("Le résultat ne correspond pas au projet et à l’épisode sélectionnés.");
  const resultId = cleanString(parsed.resultId, "resultId", 220);
  if (!resultId.startsWith("colab-result-")) throw new Error("Identifiant de résultat Colab invalide.");
  if (!isIsoDate(parsed.createdAt)) throw new Error("Date de création du résultat invalide.");
  const taskId = cleanString(parsed.source.taskId, "source.taskId", 220);
  const notebookId = cleanString(parsed.source.notebookId, "source.notebookId", 100);
  if (!supportedNotebookIds.has(notebookId)) throw new Error("Notebook source non reconnu ou pas encore disponible.");
  if (!parsed.runtime || typeof parsed.runtime !== "object" || Array.isArray(parsed.runtime)) throw new Error("Informations de runtime manquantes.");
  const status = cleanString(parsed.runtime.status, "runtime.status", 30);
  if (!["prepared", "completed", "failed", "not-run"].includes(status)) throw new Error("État de runtime invalide.");
  const accelerator = cleanString(parsed.runtime.accelerator, "runtime.accelerator", 30);
  if (!["cpu", "unknown"].includes(accelerator)) throw new Error("Cette version n’accepte que les résultats CPU ou runtime inconnu; aucun GPU/TPU n’est autorisé.");
  const elapsedSeconds = optionalPositiveNumber(parsed.runtime.elapsedSeconds, "runtime.elapsedSeconds", 7 * 24 * 3600);
  const computeUnitsUsed = optionalPositiveNumber(parsed.runtime.computeUnitsUsed, "runtime.computeUnitsUsed", 1_000_000);
  const model = cleanString(parsed.runtime.model ?? "none", "runtime.model", 160, { required: false });
  const dependencies = parsed.runtime.dependencies ?? [];
  if (!Array.isArray(dependencies) || dependencies.length > 50) throw new Error("Liste de dépendances invalide.");
  const normalizedDependencies = dependencies.map((item, index) => cleanString(item, `runtime.dependencies[${index}]`, 200));
  const error = cleanString(parsed.runtime.error ?? "", "runtime.error", 2000, { required: false });
  const outputs = parsed.outputs ?? [];
  if (!Array.isArray(outputs) || outputs.length > 50) throw new Error("Liste de résultats invalide.");
  const normalizedOutputs = outputs.map((item, index) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) throw new Error(`outputs[${index}]: objet attendu.`);
    const kind = cleanString(item.kind, `outputs[${index}].kind`, 60);
    if (!COLAB_OUTPUT_KINDS.includes(kind)) throw new Error(`outputs[${index}].kind: type non pris en charge.`);
    return {
      kind,
      name: cleanString(item.name, `outputs[${index}].name`, 180),
      summary: cleanString(item.summary ?? "", `outputs[${index}].summary`, 1000, { required: false }),
    };
  });
  let storyboardExchange = null;
  if (parsed.storyboardExchange !== undefined && parsed.storyboardExchange !== null) {
    storyboardExchange = parseStoryboardExchange(parsed.storyboardExchange, { expectedEpisodeId, expectedRecordId });
  }
  const scene = parsed.source.scene === null || parsed.source.scene === undefined ? null : {
    id: cleanString(parsed.source.scene.id, "source.scene.id", 200),
    code: cleanString(parsed.source.scene.code ?? "", "source.scene.code", 120, { required: false }),
  };
  return {
    resultId,
    createdAt: parsed.createdAt,
    source: { projectId: expectedProjectId, episodeId: expectedEpisodeId, taskId, notebookId, scene },
    runtime: { status, accelerator, elapsedSeconds, computeUnitsUsed, model, dependencies: normalizedDependencies, error },
    outputs: normalizedOutputs,
    storyboardExchange,
    importedAt: new Date().toISOString(),
  };
}

export function loadColabHistory(storage) {
  let parsed;
  try { parsed = JSON.parse(storage.getItem(COLAB_HISTORY_STORAGE_KEY) || "[]"); }
  catch { return []; }
  if (!Array.isArray(parsed)) return [];
  return parsed.filter((item) => item && typeof item === "object" && typeof item.resultId === "string"
    && typeof item.source?.episodeId === "string" && typeof item.source?.notebookId === "string"
    && item.runtime && typeof item.runtime.status === "string" && typeof item.runtime.accelerator === "string"
    && Array.isArray(item.outputs)).slice(0, COLAB_HISTORY_MAX_ITEMS);
}

export function saveColabHistory(storage, history) {
  if (!Array.isArray(history)) throw new Error("Historique Colab invalide.");
  const normalized = history.slice(0, COLAB_HISTORY_MAX_ITEMS);
  storage.setItem(COLAB_HISTORY_STORAGE_KEY, JSON.stringify(normalized));
  return normalized;
}

export function appendColabHistory(history, result) {
  if (!Array.isArray(history) || !result || typeof result.resultId !== "string") throw new Error("Résultat Colab invalide pour l’historique.");
  const withoutDuplicate = history.filter((item) => item?.resultId !== result.resultId);
  return [result, ...withoutDuplicate].slice(0, COLAB_HISTORY_MAX_ITEMS);
}
