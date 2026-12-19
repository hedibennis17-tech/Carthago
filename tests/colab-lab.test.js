import test from "node:test";
import assert from "node:assert/strict";
import {
  appendColabHistory,
  COLAB_HISTORY_MAX_ITEMS,
  COLAB_HISTORY_STORAGE_KEY,
  COLAB_NOTEBOOKS,
  createColabNotebook,
  createColabTaskPackage,
  loadColabHistory,
  parseColabResultPackage,
  saveColabHistory,
} from "../src/colab-lab.js";
import { renderColabLab } from "../src/colab-lab-view.js";
import { createStoryboardExchange } from "../src/script-studio.js";

const episode = { id: "episode-s1-e01", series: "1", episodeNumber: 1, title: "La porte du détroit" };
const scene = { id: "scene-s1-e01-001", episodeId: episode.id, sceneCode: "S1E01-SC001", heading: "EXT. MESSANA — JOUR" };
const task = createColabTaskPackage({ episode, scene, notebookId: "storyboard-package-inspector", createdAt: "2026-12-18T12:00:00.000Z" });

function sampleResult(overrides = {}) {
  return {
    format: "carthago-one-colab-result",
    schemaVersion: 1,
    resultId: "colab-result-test-001",
    createdAt: "2026-12-18T12:30:00.000Z",
    source: {
      id: episode.id,
      projectId: "carthago-one",
      episodeId: episode.id,
      taskId: task.taskId,
      notebookId: "storyboard-package-inspector",
      scene: { id: scene.id, code: scene.sceneCode },
    },
    runtime: { status: "prepared", accelerator: "cpu", elapsedSeconds: 0, computeUnitsUsed: null, model: "none", dependencies: ["Python standard library"], error: "" },
    outputs: [{ kind: "task-review", name: "task.json", summary: "Package reviewed; no model was run." }],
    ...overrides,
  };
}

const memoryStorage = () => {
  const data = new Map();
  return {
    getItem: (key) => data.has(key) ? data.get(key) : null,
    setItem: (key, value) => data.set(key, String(value)),
  };
};

test("Colab catalogue includes 12 declared workflows and marks only CPU-safe templates downloadable", () => {
  assert.ok(COLAB_NOTEBOOKS.length >= 12);
  const downloadable = COLAB_NOTEBOOKS.filter((item) => item.downloadable);
  assert.equal(downloadable.length, 2);
  assert.ok(downloadable.every((item) => item.accelerator === "CPU only" && item.model === "Aucun modèle"));
  assert.ok(COLAB_NOTEBOOKS.filter((item) => !item.downloadable).every((item) => /À préparer/.test(item.status.fr)));
});

test("task package associates project, episode and scene without screenplay, media, credentials or paid compute", () => {
  assert.equal(task.format, "carthago-one-colab-task");
  assert.equal(task.project.id, "carthago-one");
  assert.equal(task.episode.id, episode.id);
  assert.equal(task.scene.id, scene.id);
  assert.equal(task.policy.accelerator, "cpu-only");
  assert.equal(task.policy.paidServices, false);
  assert.equal(task.policy.driveIntegration, "not-connected");
  assert.doesNotMatch(JSON.stringify(task), /"(?:scriptText|screenplay|imageBytes|apiKey|token)"\s*:/i);
  assert.throws(() => createColabTaskPackage({ episode, scene: { ...scene, episodeId: "other-episode" }, notebookId: "cpu-runtime-preflight" }), /ne correspond pas/);
  assert.throws(() => createColabTaskPackage({ episode, notebookId: "comfyui-experiments" }), /pas disponible/);
});

test("downloadable notebooks are valid nbformat documents and do not request GPU or install dependencies", () => {
  for (const id of ["cpu-runtime-preflight", "storyboard-package-inspector"]) {
    const notebook = createColabNotebook(id);
    assert.equal(notebook.nbformat, 4);
    assert.equal(JSON.parse(JSON.stringify(notebook)).cells.length, 2);
    assert.equal(notebook.cells.filter((cell) => cell.cell_type === "code").length, 1);
    const code = notebook.cells.find((cell) => cell.cell_type === "code").source.join("");
    assert.doesNotMatch(code, /pip install|nvidia-smi|cuda|torch\.cuda|runtime\.accelerator/i);
  }
  const inspectorCode = createColabNotebook("storyboard-package-inspector").cells[1].source.join("");
  assert.match(inspectorCode, /files\.upload/);
  assert.match(inspectorCode, /carthago-one-colab-result/);
  assert.match(inspectorCode, /'accelerator': 'cpu'/);
  assert.match(inspectorCode, /files\.download/);
  assert.throws(() => createColabNotebook("model-evaluation"), /indisponible/);
});

test("Colab result import validates exact project/episode association and strips unrecognized fields", () => {
  const parsed = parseColabResultPackage(sampleResult({ apiKey: "do-not-store" }), { expectedEpisodeId: episode.id });
  assert.equal(parsed.source.projectId, "carthago-one");
  assert.equal(parsed.source.episodeId, episode.id);
  assert.equal(parsed.runtime.accelerator, "cpu");
  assert.equal("apiKey" in parsed, false);
  assert.equal(JSON.stringify(parsed).includes("do-not-store"), false);
  const notebookReturn = sampleResult({
    resultId: `colab-result-${task.taskId}`,
    source: { ...task.project, ...task.episode, taskId: task.taskId, notebookId: task.notebook.id, scene: task.scene },
  });
  assert.equal(parseColabResultPackage(notebookReturn, { expectedEpisodeId: episode.id }).source.episodeId, episode.id);
  assert.throws(() => parseColabResultPackage(sampleResult(), { expectedEpisodeId: "episode-s1-e02" }), /ne correspond pas/);
  assert.throws(() => parseColabResultPackage(sampleResult({ source: { ...sampleResult().source, projectId: "other-project" } }), { expectedEpisodeId: episode.id }), /ne correspond pas/);
  assert.throws(() => parseColabResultPackage("pas-json", { expectedEpisodeId: episode.id }), /JSON valide/);
  assert.throws(() => parseColabResultPackage({ ...sampleResult(), schemaVersion: 2 }, { expectedEpisodeId: episode.id }), /Format ou version/);
  assert.throws(() => parseColabResultPackage(sampleResult({ runtime: { ...sampleResult().runtime, accelerator: "included-gpu" } }), { expectedEpisodeId: episode.id }), /aucun GPU\/TPU n’est autorisé/);
  assert.throws(() => parseColabResultPackage(sampleResult({ source: { ...sampleResult().source, notebookId: "unknown-notebook" } }), { expectedEpisodeId: episode.id }), /Notebook source non reconnu/);
});

test("storyboard result remains episode- and record-bound before the Phase 4 import handoff", () => {
  const exchange = createStoryboardExchange({ episodeId: episode.id, episodeLabel: "S1 · E01", recordId: "studio-01", scriptTitle: episode.title, shots: [{ id: "shot-1", sceneNumber: 1, shotNumber: 1, imageReference: "", estimatedDurationSeconds: null }] });
  const result = sampleResult({ storyboardExchange: exchange });
  const parsed = parseColabResultPackage(result, { expectedEpisodeId: episode.id, expectedRecordId: "studio-01" });
  assert.equal(parsed.storyboardExchange.source.recordId, "studio-01");
  assert.equal(parsed.storyboardExchange.shots.length, 1);
  assert.throws(() => parseColabResultPackage(result, { expectedEpisodeId: episode.id, expectedRecordId: "studio-02" }), /source ne correspond pas/);
});

test("history is browser-local, bounded, and duplicate result IDs are replaced rather than duplicated", () => {
  const storage = memoryStorage();
  assert.deepEqual(loadColabHistory(storage), []);
  assert.equal(saveColabHistory(storage, [parseColabResultPackage(sampleResult(), { expectedEpisodeId: episode.id })]).length, 1);
  assert.equal(storage.getItem(COLAB_HISTORY_STORAGE_KEY) !== null, true);
  const first = loadColabHistory(storage)[0];
  const second = { ...first, runtime: { ...first.runtime, status: "completed" } };
  const replaced = appendColabHistory([first], second);
  assert.equal(replaced.length, 1);
  assert.equal(replaced[0].runtime.status, "completed");
  const many = Array.from({ length: COLAB_HISTORY_MAX_ITEMS + 5 }, (_, index) => ({ ...first, resultId: `colab-result-${index}` }));
  assert.equal(saveColabHistory(storage, many).length, COLAB_HISTORY_MAX_ITEMS);
  assert.equal(loadColabHistory({ getItem: () => "not-json" }).length, 0);
  assert.equal(loadColabHistory({ getItem: () => JSON.stringify([{ resultId: "broken", source: { episodeId: episode.id } }]) }).length, 0);
});

test("Colab interface states manual transfer, local history and actual non-connected permissions", () => {
  const html = renderColabLab({ episodes: [episode], scenes: [{ ...scene, episodeRef: "S1 · E01 — La porte du détroit" }], lang: "fr" });
  assert.match(html, /data-colab-download-notebook="cpu-runtime-preflight"/);
  assert.match(html, /data-colab-export-task/);
  assert.match(html, /data-colab-import-result/);
  assert.match(html, /data-colab-import-episode/);
  assert.match(html, /non synchronisé avec Neon/);
  assert.match(html, /aucun GPU\/TPU/i);
  assert.match(html, /aucun scénario, image ou secret/i);
  assert.match(html, /target="_blank" rel="noopener noreferrer"/);
});
