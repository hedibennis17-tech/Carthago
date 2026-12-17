import test from "node:test";
import assert from "node:assert/strict";
import { SERIES, EPISODES, CHARACTERS, TEASER } from "../src/content.js";

test("la trilogie contient trois séries de trente épisodes", () => {
  assert.equal(SERIES.length, 3);
  assert.equal(EPISODES.length, 90);
  for (const series of SERIES) {
    const episodes = EPISODES.filter((item) => item.series === series.id);
    assert.equal(episodes.length, 30, `série ${series.id}`);
    assert.deepEqual(episodes.map((item) => item.number), Array.from({length:30}, (_, i) => i + 1));
  }
  assert.deepEqual(EPISODES.map((item) => item.globalNumber), Array.from({length:90}, (_, i) => i + 1));
});

test("chaque fiche d'épisode porte objectif, rôles, ancrage, fiction et relais", () => {
  for (const episode of EPISODES) {
    for (const key of ["title", "cycle", "synopsis", "objective", "roles", "cliff", "history", "fiction"]) {
      assert.ok(episode[key], `épisode ${episode.globalNumber}: ${key}`);
    }
    assert.ok(episode.roles.length > 0, `rôles épisode ${episode.globalNumber}`);
  }
});

test("les fiches de personnages et le storyboard sont renseignés", () => {
  assert.ok(CHARACTERS.length >= 12);
  assert.equal(TEASER.length, 7);
  assert.ok(CHARACTERS.every((character) => character.name && character.role && character.arc && character.guardrail));
});

test("chaque carte de série contient un récit développé et distingue histoire et fiction", () => {
  assert.equal(SERIES.length, 3);
  for (const series of SERIES) {
    assert.ok(Array.isArray(series.longSynopsis), `synopsis en paragraphes pour la série ${series.id}`);
    assert.ok(series.longSynopsis.length >= 5, `récit étoffé pour la série ${series.id}`);
    assert.ok(series.longSynopsis.join(" ").length >= 1800, `synopsis suffisamment développé pour la série ${series.id}`);
    assert.ok(series.synopsisHistory, `repères historiques de la série ${series.id}`);
    assert.ok(series.synopsisFiction, `limites de fiction de la série ${series.id}`);
  }
});
