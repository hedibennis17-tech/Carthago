import test from "node:test";
import assert from "node:assert/strict";
import { detectElements, elementsFor, findTagRanges, matchRecords, parseSceneTags, screenplayStats, serializeFormat, splitInlineDialogue, sceneNumbers, cycleElement } from "../src/celtx-editor.js";

const sample = ["SCÈNE 11 EXT. MURS DE MESSANA - JOUR", "", "LÉGAT CLAUDIUS et BRUTUS observent.", "", "BRUTUS", "(Pointant vers le nord)", "Ils ne donneront même pas l'assaut.", "", "FONDU AU NOIR.", "", "INT. PALAIS - NUIT", "HIÉRON regarde."];

test("elements are detected from the text without changing it", () => {
  const types = detectElements(sample);
  assert.deepEqual([types[0], types[2], types[4], types[5], types[6], types[8], types[10]], ["scene", "action", "character", "parenthetical", "dialogue", "transition", "scene"]);
  assert.deepEqual(sceneNumbers(sample, types).filter(Boolean), [11, 12]);
  const { lines } = elementsFor(sample.join("\n"), "");
  assert.equal(lines.join("\n"), sample.join("\n"), "the text stays byte for byte");
});

test("saved types are used only when the line count still matches", () => {
  const text = "INT. TENTE - NUIT\nMARCUS";
  assert.deepEqual(elementsFor(text, serializeFormat(["scene", "action"])).types, ["scene", "action"]);
  assert.deepEqual(elementsFor(text + "\nde plus", serializeFormat(["scene", "action"])).types.length, 3);
  assert.equal(cycleElement("action"), "character");
  assert.equal(cycleElement("action", -1), "scene");
});

test("page, word and minute counts are estimates and flag dense scenes", () => {
  const stats = screenplayStats(sample, detectElements(sample));
  assert.equal(stats.scenes.length, 2);
  assert.ok(stats.words > 10);
  assert.equal(stats.targetPages, 60);
  const long = ["INT. PALAIS - JOUR", ...Array.from({ length: 300 }, () => "Une très longue description d’action qui remplit la ligne entière de la page.")];
  assert.equal(screenplayStats(long, detectElements(long)).scenes[0].dense, true);
});

test("single-line dialogue is split only on request and only when it reads as speech", () => {
  const lines = ["LÉGAT CLAUDIUS et BRUTUS observent.", "BRUTUS (Pointant) Ils ne donneront rien.", "CAIUS Regardez !", "BATAILE BRUTALE. Caius meurt.", "PLAN DRONE qui suit son regard."];
  const result = splitInlineDialogue(lines, detectElements(lines));
  assert.equal(result.changed, 2);
  assert.deepEqual(result.lines, ["LÉGAT CLAUDIUS et BRUTUS observent.", "BRUTUS", "(Pointant)", "Ils ne donneront rien.", "CAIUS", "Regardez !", "BATAILE BRUTALE. Caius meurt.", "PLAN DRONE qui suit son regard."]);
});

test("tags color whole words, accents ignored, longest first", () => {
  const ranges = findTagRanges("Hiéron prend l’épée de Hieron II.", [{ label: "Hieron", category: "characters" }, { label: "Hiéron II", category: "characters" }, { label: "épée", category: "props" }]);
  assert.deepEqual(ranges.map((range) => [range.start, range.end, range.tag.label]), [[0, 6, "Hieron"], [15, 19, "épée"], [23, 32, "Hiéron II"]]);
  assert.equal(findTagRanges("Brutusien", [{ label: "Brutus", category: "characters" }]).length, 0);
});

test("existing records are found before anyone creates a duplicate", () => {
  const records = [{ id: "c1", name: "Hiéron II" }, { id: "c2", name: "Brutus" }, { id: "c3", name: "Appius Claudius", aliases: "Appiaus Claudius, le Consul" }];
  assert.equal(matchRecords("hieron ii", records)[0].id, "c1");
  assert.equal(matchRecords("Appiaus Claudius", records)[0].id, "c3");
  assert.equal(matchRecords("Brutus", records)[0].id, "c2");
  assert.deepEqual(matchRecords("Marcus", records), []);
});

test("Gemini proposals keep only text found in the scene and ids that were sent", () => {
  const scene = "BRUTUS saisit son glaive près du port de Messine.";
  const catalog = { characters: [{ id: "c2", name: "Brutus" }], props: [] };
  const tags = parseSceneTags(JSON.stringify({ tags: [
    { text: "BRUTUS", category: "characters", recordId: "c2", confidence: 0.9 },
    { text: "glaive", category: "props", recordId: "invented", confidence: 0.7 },
    { text: "dragon", category: "props", recordId: null },
    { text: "Messine", category: "locations", recordId: null },
    { text: "Brutus", category: "characters", recordId: "c2" },
    { text: "port", category: "nope" },
  ] }), scene, catalog);
  assert.deepEqual(tags.map((tag) => [tag.text, tag.category, tag.recordId]), [["BRUTUS", "characters", "c2"], ["glaive", "props", null], ["Messine", "locations", null]]);
  assert.throws(() => parseSceneTags("pas du json", scene, catalog), /JSON/);
});
