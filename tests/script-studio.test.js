import test from "node:test";
import assert from "node:assert/strict";
import { parseScript } from "../src/script-studio.js";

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
