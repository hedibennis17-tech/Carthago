import test from "node:test";
import assert from "node:assert/strict";
import { createDemoStore, updateRecord } from "../src/production-data.js";
import { EPISODE_STORY_FORMAT, EPISODE_STORY_TEXT_FORMAT, parseEpisodeStoryJson, parseEpisodeStoryText } from "../src/episode-story-import.js";
import { sanitizePublicRecord } from "../src/public-fields.js";

const sample = (episode = {}) => JSON.stringify({
  format: EPISODE_STORY_FORMAT,
  episode: {
    series: "Série 2",
    episodeNumber: 7,
    title: "Un titre de test",
    cycle: "Cycle de test",
    originalStory: "  Première ligne\r\nDeuxième ligne — ponctuation conservée.\n",
    synopsis: "Résumé de test",
    objective: "Objectif dramatique de test",
    dates: [{ date: "vers 240 av. J.-C.", context: "repère du récit", certainty: "approximative" }],
    events: [{ title: "Événement de test", date: null, description: "Conséquence narrative", status: "incertain" }],
    characters: [{ name: "Personnage test", role: "messager", status: "fiction" }],
    locations: [{ name: "Lieu test", historicalName: "Nom ancien", modernName: "Nom actuel", note: "À vérifier" }],
    historicalReferences: ["Repère fourni par l’auteur"],
    fictionalElements: ["Élément inventé"],
    effects: ["Conséquence indiquée"],
    cliffhanger: "Fin de test",
    ...episode,
  },
});

test("le JSON Carthago v1 mappe les rubriques d’épisode et conserve le récit à l’identique", () => {
  const source = "  Première ligne\r\nDeuxième ligne — ponctuation conservée.\n";
  const result = parseEpisodeStoryJson(sample({ originalStory: source }));
  assert.equal(result.format, EPISODE_STORY_FORMAT);
  assert.equal(result.fields.series, "2");
  assert.equal(result.fields.episodeNumber, 7);
  assert.equal(result.fields.title, "Un titre de test");
  assert.equal(result.fields.dates, "vers 240 av. J.-C. — repère du récit — approximative");
  assert.equal(result.fields.events, "Événement de test — Conséquence narrative — incertain");
  assert.equal(result.fields.roles, "Personnage test — messager — fiction");
  assert.equal(result.fields.locations, "Lieu test — Nom historique : Nom ancien — À vérifier — Nom moderne : Nom actuel");
  assert.equal(result.fields.historicalNotes, "Repère fourni par l’auteur");
  assert.equal(result.fields.fictionNotes, "Élément inventé");
  assert.equal(result.fields.effects, "Conséquence indiquée");
  assert.equal(result.fields.originalStory, source);
});

test("le TXT structuré remplit les mêmes rubriques et conserve le fichier source verbatim", () => {
  const source = [
    "Série : Série 1", "Numéro d’épisode : 1", "Titre : Les ombres de Messine", "Cycle narratif : Messana entre deux puissances",
    "Synopsis :", "La crise s’installe à Messine.", "Objectif dramatique :", "Présenter les deux puissances.",
    "Dates et périodes :", "264 av. J.-C. — crise de Messine", "Événements :", "Intervention romaine — à confirmer",
    "Personnages :", "Hamilcar — commandant", "Lieux :", "Messine", "Repères historiques :", "Contexte mamertin",
    "Fiction et dramatisation :", "Le marchand espion est fictif", "Effets et conséquences :", "La tension augmente",
    "Cliffhanger :", "Un rapport part vers Rome.", "Récit original :", "  Première ligne conservée.  ", "Deuxième ligne.", "",
  ].join("\r\n");
  const result = parseEpisodeStoryText(source);

  assert.equal(result.format, EPISODE_STORY_TEXT_FORMAT);
  assert.equal(result.structured, true);
  assert.deepEqual(result.fields, {
    originalStory: source,
    series: "1",
    episodeNumber: 1,
    title: "Les ombres de Messine",
    cycle: "Messana entre deux puissances",
    synopsis: "La crise s’installe à Messine.",
    objective: "Présenter les deux puissances.",
    dates: "264 av. J.-C. — crise de Messine",
    events: "Intervention romaine — à confirmer",
    roles: "Hamilcar — commandant",
    locations: "Messine",
    historicalNotes: "Contexte mamertin",
    fictionNotes: "Le marchand espion est fictif",
    effects: "La tension augmente",
    cliffhanger: "Un rapport part vers Rome.",
  });
});

test("un TXT libre est accepté et conservé intégralement sans inventer de catégories", () => {
  const source = "  Récit libre sans étiquette.\r\nUne seconde ligne, inchangée.\n";
  const result = parseEpisodeStoryText(source);
  assert.equal(result.structured, false);
  assert.deepEqual(result.fields, { originalStory: source });
});

test("le TXT vide et les rubriques de série ou numéro invalides sont refusés", () => {
  assert.throws(() => parseEpisodeStoryText(" \r\n "), /vide/);
  assert.throws(() => parseEpisodeStoryText("Série : Série 8"), /rubrique « Série »/);
  assert.throws(() => parseEpisodeStoryText("Numéro d’épisode : premier"), /entier positif/);
});

test("les champs absents ou nuls ne sont pas proposés et un JSON ne peut pas importer des scènes ou médias", () => {
  const result = parseEpisodeStoryJson(JSON.stringify({
    format: EPISODE_STORY_FORMAT,
    episode: { title: "Titre", originalStory: "Texte intact", dates: [], events: [], characters: [], locations: [], effects: [], imageGallery: ["https://example.com/a.jpg"], displayOrder: 999, scenes: [{ sceneCode: "S1E1-SC1" }] },
  }));
  assert.deepEqual(result.fields, { title: "Titre", originalStory: "Texte intact" });
  assert.equal("imageGallery" in result.fields, false);
  assert.equal("displayOrder" in result.fields, false);
  assert.equal("scenes" in result.fields, false);
});

test("les JSON invalides, mauvais formats, numéros non entiers et séries inconnues sont refusés", () => {
  assert.throws(() => parseEpisodeStoryJson("{broken"), /JSON valide/);
  assert.throws(() => parseEpisodeStoryJson(JSON.stringify({ format: "backup-v1", episode: { title: "x" } })), /Format non reconnu/);
  assert.throws(() => parseEpisodeStoryJson(sample({ episodeNumber: 1.5 })), /entier positif/);
  assert.throws(() => parseEpisodeStoryJson(sample({ series: "Série 8" })), /series/);
  assert.throws(() => parseEpisodeStoryJson(JSON.stringify({ format: EPISODE_STORY_FORMAT, episode: {} })), /aucun champ/);
});

test("l’application des valeurs proposées conserve les médias, l’ordre, les autres épisodes et toutes les scènes", () => {
  const store = createDemoStore();
  const target = store.records.episodes.find((episode) => episode.series === "2" && episode.episodeNumber === 7);
  const original = structuredClone(target);
  const otherEpisodes = structuredClone(store.records.episodes.filter((episode) => episode.id !== target.id));
  const scenesBefore = structuredClone(store.records.scenes);
  const gallery = JSON.stringify(["https://example.com/existing-image.jpg"]);
  const withGallery = updateRecord(store, "episodes", target.id, { imageGallery: gallery, displayOrder: 12 });
  const result = parseEpisodeStoryJson(sample({ originalStory: "Récit source conservé." }));
  const next = updateRecord(withGallery, "episodes", target.id, result.fields);
  const updated = next.records.episodes.find((episode) => episode.id === target.id);

  assert.equal(updated.title, "Un titre de test");
  assert.equal(updated.originalStory, "Récit source conservé.");
  assert.equal(updated.imageGallery, gallery);
  assert.equal(updated.displayOrder, 12);
  assert.deepEqual(next.records.episodes.filter((episode) => episode.id !== target.id), otherEpisodes);
  assert.deepEqual(next.records.scenes, scenesBefore);
  assert.equal(original.title, target.title);
  assert.equal(sanitizePublicRecord("episodes", updated).originalStory, undefined);
  assert.equal(sanitizePublicRecord("episodes", updated).events, undefined);
});
