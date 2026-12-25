import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  createEpisodeExtractionPrompt,
  parseEpisodeExtraction,
  mergeEpisodeExtraction,
  parseEpisodeStoryText,
  EPISODE_AI_FIELDS,
} from "../src/episode-story-import.js";
import { extractEpisodeFields } from "../api/admin/gemini.js";
import handler from "../api/admin/episode-story-diagnostic.js";
import { setSession } from "../api/_lib/security.js";

process.env.ADMIN_EMAIL ||= "admin@example.test";

const SOURCE = `ÉPISODE 1 — La porte du détroit
Personnages
Messine / Sicile   Hiéron II, Brutus, Marisso, chefs mamertins, officiers de Syracuse, messagers
Sélection initiale
- Sabotage et opération clandestine romaine.`;

const AI_JSON = JSON.stringify({
  series: "1",
  title: "La porte du détroit",
  episodeNumber: 1,
  roles: ["Hiéron II — roi de Syracuse", "Brutus — officier romain", "Marisso", "chefs mamertins", "officiers de Syracuse", "messagers"],
  locations: ["Messine", "Sicile"],
  dates: ["264 av. J.-C."],
  events: ["- Sabotage et opération clandestine romaine."],
  historicalNotes: "",
  durationMinutes: "60 min",
  synopsis: "Résumé.",
  originalStory: "TEXTE RÉÉCRIT PAR L’IA",
  imageUrl: "https://evil.example/x.png",
});

test("le prompt IA liste chaque rubrique du formulaire et contient le document", () => {
  const prompt = createEpisodeExtractionPrompt(SOURCE);
  for (const { key } of EPISODE_AI_FIELDS) assert.match(prompt, new RegExp(`"${key}"`));
  assert.ok(prompt.includes(SOURCE));
  assert.match(prompt, /n’invente rien/);
  assert.throws(() => createEpisodeExtractionPrompt("  "));
});

test("la réponse IA range lieux et personnages séparément, garde le récit tel quel et ignore les clés inconnues", () => {
  const fields = parseEpisodeExtraction("```json\n" + AI_JSON + "\n```", SOURCE);
  assert.equal(fields.series, "1");
  assert.equal(fields.episodeNumber, 1);
  assert.equal(fields.locations, "Messine\nSicile");
  assert.ok(!fields.roles.includes("Messine"));
  assert.equal(fields.roles.split("\n").length, 6);
  assert.equal(fields.events, "Sabotage et opération clandestine romaine.");
  assert.equal(fields.durationMinutes, 60);
  assert.equal(fields.originalStory, SOURCE);
  assert.equal(fields.historicalNotes, undefined);
  assert.equal(fields.imageUrl, undefined);
  assert.throws(() => parseEpisodeExtraction("pas du json", SOURCE), /JSON/);
});

test("une série ou un numéro invalide de l’IA est ignoré au lieu de bloquer l’import", () => {
  const fields = parseEpisodeExtraction(JSON.stringify({ series: "7", episodeNumber: "abc", title: "T" }), SOURCE);
  assert.equal(fields.series, undefined);
  assert.equal(fields.episodeNumber, undefined);
  assert.equal(fields.title, "T");
});

test("la fusion garde les champs IA et complète avec le parseur", () => {
  const merged = mergeEpisodeExtraction({ roles: "A", originalStory: SOURCE }, { roles: "mauvais", cycle: "I", originalStory: SOURCE });
  assert.deepEqual(merged, { roles: "A", cycle: "I", originalStory: SOURCE });
});

test("extractEpisodeFields appelle Gemini et valide sa réponse; sans clé il renvoie une erreur", async () => {
  const none = await extractEpisodeFields(SOURCE, { env: {} });
  assert.equal(none.ok, false);
  let body;
  const fetchImpl = async (url, init) => {
    body = JSON.parse(init.body);
    return { ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text: AI_JSON }] } }] }) };
  };
  const result = await extractEpisodeFields(SOURCE, { env: { GEMINI_API_KEY: "k" }, fetchImpl });
  assert.equal(result.ok, true);
  assert.equal(result.fields.locations, "Messine\nSicile");
  assert.ok(body.contents[0].parts[0].text.includes("Hiéron II"));
});

function mockResponse() {
  return {
    statusCode: 0, headers: {}, body: "",
    setHeader(k, v) { this.headers[k] = v; },
    getHeader(k) { return this.headers[k]; },
    end(b) { this.body = b; },
  };
}

async function postDiagnostic(body, extract, type = "txt") {
  const previous = process.env.SESSION_SECRET;
  process.env.SESSION_SECRET = "episode-ai-import-secret-at-least-32-characters-long";
  try {
    const sessionResponse = mockResponse();
    setSession(sessionResponse, "admin@example.test");
    const cookie = sessionResponse.headers["Set-Cookie"].split(";")[0];
    const response = mockResponse();
    await handler({
      method: "POST",
      headers: { host: "carthago.test", origin: "https://carthago.test", cookie, "content-type": "text/plain; charset=utf-8" },
      query: { type },
      body,
    }, response, { extract });
    return { status: response.statusCode, report: JSON.parse(response.body) };
  } finally {
    if (previous === undefined) delete process.env.SESSION_SECRET; else process.env.SESSION_SECRET = previous;
  }
}

test("le diagnostic utilise l’IA pour le TXT, sans sauvegarder", async () => {
  const { status, report } = await postDiagnostic(SOURCE, async (text) => ({ ok: true, model: "gemini-test", fields: parseEpisodeExtraction(AI_JSON, text) }));
  assert.equal(status, 200);
  assert.equal(report.ai.used, true);
  assert.equal(report.analysis.persisted, false);
  assert.equal(report.parsed.fields.locations, "Messine\nSicile");
  assert.equal(report.parsed.fields.originalStory, SOURCE);
  assert.match(report.analysis.sourceFormat, /gemini/);
});

test("si l’IA échoue, le parseur classique remplit quand même la fiche", async () => {
  const { status, report } = await postDiagnostic(SOURCE, async () => ({ ok: false, error: "Quota Gemini atteint." }));
  assert.equal(status, 200);
  assert.equal(report.ai.used, false);
  assert.equal(report.ai.error, "Quota Gemini atteint.");
  assert.equal(report.parsed.fields.originalStory, SOURCE);
  assert.equal(report.parsed.fields.title, "La porte du détroit");
});

test("un JSON au format Carthago n’appelle pas l’IA; un JSON libre refusé par le parseur passe par l’IA", async () => {
  let calls = 0;
  const extract = async (text) => { calls += 1; return { ok: true, model: "m", fields: parseEpisodeExtraction(AI_JSON, text) }; };
  const free = await postDiagnostic(JSON.stringify({ histoire: SOURCE }), extract, "json");
  assert.equal(free.status, 200);
  assert.equal(calls, 1);
  assert.equal(free.report.parsed.fields.title, "La porte du détroit");
});

test("l’écran affiche si l’IA a été utilisée ou si le repli classique a servi", () => {
  const source = readFileSync(new URL("../src/production.js", import.meta.url), "utf8");
  assert.match(source, /Extraction par IA \(Gemini\)/);
  assert.match(source, /extraction classique utilisée/);
});
