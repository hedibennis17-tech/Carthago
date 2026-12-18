import test from "node:test";
import assert from "node:assert/strict";
import { addStoryboardScene, deleteStoryboardShot, duplicateStoryboardShot, parseScript, syncStoryboardAnalysis } from "../src/script-studio.js";

test("le parseur repère uniquement les en-têtes explicites et conserve les extraits source", () => {
  const script = [
    "SCÈNE 1 EXT. CHAMP DE BATAILLE - JOUR",
    "GROS PLAN sur Appius Claudius.",
    "",
    "SCÈNE 2 INT. CURIE DE ROME - NUIT",
    "TRAVELLING dans la salle.",
  ].join("\n");
  const result = parseScript(script);
  assert.equal(result.scenes.length, 2);
  assert.deepEqual(result.scenes.map((scene) => scene.sceneNumber), [1, 2]);
  assert.equal(result.scenes[0].interiorExterior, "EXT");
  assert.equal(result.scenes[0].timeOfDay, "JOUR");
  assert.equal(result.scenes[1].interiorExterior, "INT");
  assert.equal(result.scenes[1].timeOfDay, "NUIT");
  assert.ok(result.scenes[0].sourceExcerpt.includes("Appius Claudius"));
  assert.deepEqual(result.storyboard.map((shot) => shot.cameraDirection), ["GROS PLAN", "TRAVELLING"]);
});

test("les références existantes sont proposées avec preuve, sans créer de fiches maîtres", () => {
  const storeRecords = {
    characters: [{ id: "character-appius", name: "Appius Claudius" }],
    props: [{ id: "prop-helmet", assetName: "Casque grec" }],
  };
  const result = parseScript("SCÈNE 1 EXT. CHAMP - JOUR\nAppius Claudius ramasse un casque grec cassé.", storeRecords);
  assert.deepEqual(result.breakdown.map((item) => [item.moduleId, item.recordId]), [
    ["characters", "character-appius"],
    ["props", "prop-helmet"],
  ]);
  assert.ok(result.breakdown.every((item) => item.reviewStatus === "proposed" && item.sourceExcerpt));
  assert.equal(result.scenes[0].reviewStatus, "proposed");
});

test("sans en-tête explicite le parseur ne fabrique pas de scènes", () => {
  const result = parseScript("Un paragraphe narratif sans en-tête de scène.");
  assert.equal(result.scenes.length, 0);
  assert.equal(result.storyboard.length, 0);
  assert.equal(result.breakdown.length, 0);
  assert.match(result.warnings[0], /Aucun en-tête/);
});

test("les entrées vides et les scènes sans numéro restent signalées", () => {
  assert.match(parseScript("").warnings[0], /vide/);
  const result = parseScript("EXT. PORT - AUBE\nDes marins attendent.");
  assert.equal(result.scenes.length, 1);
  assert.equal(result.scenes[0].explicitNumber, false);
  assert.ok(result.warnings.some((warning) => warning.includes("pas de numéro explicite")));
});

test("une nouvelle scène crée un premier plan numéroté après les scènes existantes", () => {
  const shots = addStoryboardScene([{ id: "shot-1", sceneNumber: 2, shotNumber: 1 }]);
  assert.equal(shots.length, 2);
  assert.equal(shots[1].sceneNumber, 3);
  assert.equal(shots[1].shotNumber, 1);
  assert.equal(shots[1].visualDescription, "");
});

test("la duplication conserve le contenu, crée un nouvel identifiant et prend le prochain numéro de plan", () => {
  const original = { id: "shot-a", sceneNumber: 4, shotNumber: 1, visualDescription: "La citadelle au lever du jour", imageReference: "https://blob.test/image.jpg" };
  const shots = duplicateStoryboardShot([original], 0);
  assert.equal(shots.length, 2);
  assert.notEqual(shots[1].id, original.id);
  assert.equal(shots[1].sceneNumber, 4);
  assert.equal(shots[1].shotNumber, 2);
  assert.equal(shots[1].visualDescription, original.visualDescription);
  assert.equal(shots[1].imageReference, original.imageReference);
});

test("la suppression retire le plan et renumérote seulement les autres plans de sa scène", () => {
  const shots = deleteStoryboardShot([
    { id: "a", sceneNumber: 1, shotNumber: 1 },
    { id: "b", sceneNumber: 1, shotNumber: 2 },
    { id: "c", sceneNumber: 2, shotNumber: 1 },
  ], 0);
  assert.deepEqual(shots.map(({ id, sceneNumber, shotNumber }) => [id, sceneNumber, shotNumber]), [
    ["b", 1, 1],
    ["c", 2, 1],
  ]);
});

test("l’analyse reste alignée avec les plans édités et intègre les nouvelles scènes", () => {
  const analysis = syncStoryboardAnalysis({ scenes: [{ id: "scene-1", sceneNumber: 1, heading: "SCÈNE 1 INT. CURIE" }] }, [
    { id: "shot-a", sceneNumber: 1, shotNumber: 1, cameraDirection: "GROS PLAN", visualDescription: "Regard de Marcia" },
    { id: "shot-b", sceneNumber: 2, shotNumber: 1, cameraDirection: "TRAVELLING", visualDescription: "Entrée dans le port" },
  ]);
  assert.equal(analysis.scenes.length, 2);
  assert.equal(analysis.scenes[0].shots[0].visualDescription, "Regard de Marcia");
  assert.equal(analysis.scenes[1].heading, "SCÈNE 2");
  assert.deepEqual(analysis.storyboard.map((shot) => shot.id), ["shot-a", "shot-b"]);
});

test("la renumérotation d’un plan met à jour l’en-tête de scène dans l’analyse", () => {
  const sourceShot = { id: "shot-a", sceneNumber: 1, shotNumber: 1, cameraDirection: "PLAN LARGE" };
  const analysis = syncStoryboardAnalysis({ scenes: [{ id: "scene-1", sceneNumber: 1, heading: "SCÈNE 1 INT. CURIE", shots: [sourceShot] }], storyboard: [sourceShot] }, [
    { id: "shot-a", sceneNumber: 5, shotNumber: 1, cameraDirection: "PLAN LARGE" },
  ]);
  assert.equal(analysis.scenes.find((scene) => scene.sceneNumber === 5).heading, "SCÈNE 5 INT. CURIE");
});
