import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { EPISODES } from "../src/content.js";
import { SERIES_ONE_CAST } from "../src/series-one-cast.js";
import {
  MODULES,
  PRODUCTION_SEED_VERSION,
  STORAGE_KEY,
  createDemoStore,
  createRecord,
  deleteRecord,
  exportBackup,
  getScopedRecords,
  isValidStore,
  loadStore,
  migrateStore,
  moveEpisode,
  parseBackup,
  saveStore,
  updateRecord,
} from "../src/production-data.js";

class MemoryStorage {
  #data = new Map();
  getItem(key) { return this.#data.get(key) ?? null; }
  setItem(key, value) { this.#data.set(key, String(value)); }
}

test("le prototype démarre avec trois séries, 90 épisodes, des personnages et des sources partagées", () => {
  const store = createDemoStore();
  assert.equal(store.records.series.length, 3);
  assert.equal(store.records.episodes.length, 90);
  assert.ok(store.records.characters.length >= 12);
  assert.ok(store.records.research.length >= 5);
  assert.ok(store.records.research.some((item) => item.id === "source-user-naval-ram-aegates"));
  assert.ok(store.records.research.some((item) => item.id === "source-user-punic-stela-baal"));
  assert.equal(getScopedRecords(store, "episodes", "1").length, 30);
  assert.equal(getScopedRecords(store, "episodes", "3").length, 30);
  assert.equal(getScopedRecords(store, "research", "2").length, store.records.research.length);
});

test("le bloc récit et objectif dramatique est ordonné en bas du formulaire épisode", () => {
  const keys = MODULES.find((module) => module.id === "episodes").fields.map(({ key }) => key);
  assert.deepEqual(keys.slice(-4), ["cycle", "synopsis", "objective", "originalStory"]);
  assert.ok(keys.indexOf("roles") < keys.indexOf("cycle"));
  assert.ok(keys.indexOf("shootingDay") < keys.indexOf("cycle"));
});

test("le formulaire TXT propose un effacement éditorial confirmé qui préserve numéro, série et médias", () => {
  const adminApp = readFileSync(new URL("../src/production.js", import.meta.url), "utf8");
  assert.match(adminApp, /data-clear-episode-content/);
  assert.match(adminApp, /Effacer le contenu éditorial/);
  assert.match(adminApp, /window\.confirm\(t\(/);
  assert.match(adminApp, /Le numéro, la série, l’ordre, le statut et les médias seront conservés/);
  assert.match(adminApp, /Enregistre la fiche pour confirmer l’effacement/);
});

test("le casting de la série 1 est organisé par camp, type et niveau de rôle", () => {
  assert.ok(SERIES_ONE_CAST.length >= 70);
  assert.equal(new Set(SERIES_ONE_CAST.map(({ id }) => id)).size, SERIES_ONE_CAST.length);
  assert.ok(SERIES_ONE_CAST.some((item) => item.camp === "Rome" && item.characterType === "historical" && item.roleLevel === "role_1"));
  assert.ok(SERIES_ONE_CAST.some((item) => item.camp === "Carthage" && item.characterType === "fictional" && item.roleLevel === "role_3"));
  assert.ok(SERIES_ONE_CAST.some((item) => item.camp === "Sicile · Syracuse · Messine"));
  const store = createDemoStore();
  assert.ok(SERIES_ONE_CAST.every(({ id }) => store.records.characters.some((item) => item.id === id)));
});

test("un scénario se rattache à un épisode sans modifier sa fiche existante", () => {
  let store = createDemoStore();
  const episode = store.records.episodes[0];
  const originalEpisode = structuredClone(episode);
  store = createRecord(store, "script_studio", {
    series: episode.series,
    episodeId: episode.id,
    scriptTitle: episode.title,
    scriptText: "Texte de test non persisté.",
    versionsJson: "[]",
    analysisJson: "{}",
    storyboardJson: "[]",
    breakdownJson: "[]",
    status: "draft",
  });
  assert.equal(store.records.script_studio.length, 1);
  assert.equal(store.records.script_studio[0].episodeId, episode.id);
  assert.deepEqual(store.records.episodes[0], originalEpisode);
});

test("250 fiches de scène sourcées couvrent les 30 épisodes de la série 1 en brouillon", () => {
  const scenes = createDemoStore().records.scenes;
  assert.equal(scenes.length, 250);
  assert.equal(new Set(scenes.map((scene) => scene.id)).size, 250);
  assert.equal(new Set(scenes.map((scene) => scene.sceneCode)).size, 250);
  assert.ok(scenes.every((scene) => scene.series === "1" && scene.status === "draft"));
  assert.ok(scenes.every((scene) => scene.sourceRef.includes("Amilcarcoeurdelion.docx") && /p\. \d+/.test(scene.sourceRef)));
  assert.ok(scenes.every((scene) => scene.sourceSceneNumber >= 1 && scene.sourceSceneNumber <= 250));
  assert.equal(scenes.filter((scene) => scene.sourceVariant === "source-number-reuse").length, 29);
  for (let episodeNumber = 1; episodeNumber <= 30; episodeNumber += 1) {
    const episode = EPISODES.find((item) => item.series === 1 && item.number === episodeNumber);
    const episodeScenes = scenes.filter((scene) => scene.episodeRef.includes(`E${String(episodeNumber).padStart(2, "0")} — ${episode.title}`));
    assert.ok(episodeScenes.length > 0, `au moins une scène pour S1E${episodeNumber}`);
    assert.ok(episodeScenes.every((scene) => scene.alignmentNote.includes(episode.title)));
  }
  assert.ok(scenes.every((scene) => scene.safetyStatus === "not_checked" && scene.estimatedMinutes === ""));
});

test("les fiches de production sont filtrées par série et partagées sans mélanger les épisodes", () => {
  const store = createDemoStore();
  const first = getScopedRecords(store, "episodes", "1");
  const all = getScopedRecords(store, "episodes", "all");
  assert.equal(first.length, 30);
  assert.ok(first.every((item) => item.series === "1"));
  assert.equal(all.length, 90);
  const sharedCharacters = getScopedRecords(store, "characters", "shared");
  assert.equal(sharedCharacters.length, 18);
  assert.ok(sharedCharacters.every((item) => item.series === "shared"));
  assert.equal(store.records.characters.length, sharedCharacters.length + SERIES_ONE_CAST.length);
  assert.ok(store.records.characters.filter((item) => item.series === "1").every((item) => item.characterType && item.roleLevel));
});

test("les personnages publics lisent les fiches admin et le module conserve Modifier/Supprimer", () => {
  const publicApp = readFileSync(new URL("../src/app.js", import.meta.url), "utf8");
  const adminApp = readFileSync(new URL("../src/production.js", import.meta.url), "utf8");
  assert.match(publicApp, /fetch\("\/api\/public\/records"/);
  assert.match(publicApp, /renderCharacterGroups\(store\.records\?\.characters \|\| \[\], "fr"/);
  assert.doesNotMatch(publicApp, /CHARACTERS/);
  assert.match(adminApp, /data-edit="\$\{escapeHtml\(record\.id\)\}"/);
  assert.match(adminApp, /data-delete="\$\{escapeHtml\(record\.id\)\}"/);
  assert.match(adminApp, /closest\("\[data-edit\]"\)/);
  assert.match(adminApp, /closest\("\[data-delete\]"\)/);
});

test("l’accueil mappe les champs épisode enrichis et leur applique des panneaux colorés", () => {
  const publicApp = readFileSync(new URL("../src/app.js", import.meta.url), "utf8");
  const cardView = readFileSync(new URL("../src/episode-card-view.js", import.meta.url), "utf8");
  const styles = readFileSync(new URL("../src/styles.css", import.meta.url), "utf8");
  for (const field of ["originalStory", "dates", "events", "effects", "durationMinutes", "shootingDay"]) {
    assert.match(publicApp, new RegExp(`${field}: value\\("${field}"\\)`));
    assert.match(cardView, new RegExp(`episode\\.${field}`));
  }
  for (const category of ["narrative", "chronology", "characters", "locations", "history", "fiction", "effects"]) {
    assert.ok(styles.includes(`.ep-block--${category}`), `style public coloré pour ${category}`);
  }
  for (const block of [".ep-objective", ".ep-handoff", ".ep-original"]) assert.ok(styles.includes(block));
});

test("l’ordre des épisodes peut être déplacé sans changer leur numéro et reste limité à la série", () => {
  let store = createDemoStore();
  const firstId = store.records.episodes.find((episode) => episode.series === "1" && episode.episodeNumber === 1).id;
  const secondId = store.records.episodes.find((episode) => episode.series === "1" && episode.episodeNumber === 2).id;
  const thirdId = store.records.episodes.find((episode) => episode.series === "1" && episode.episodeNumber === 3).id;
  const seriesTwoId = store.records.episodes.find((episode) => episode.series === "2" && episode.episodeNumber === 1).id;

  store = moveEpisode(store, secondId, -1);
  const ordered = store.records.episodes.filter((episode) => episode.series === "1").sort((a, b) => a.displayOrder - b.displayOrder);
  assert.deepEqual(ordered.slice(0, 3).map((episode) => episode.id), [secondId, firstId, thirdId]);
  assert.equal(store.records.episodes.find((episode) => episode.id === firstId).episodeNumber, 1);
  assert.equal(moveEpisode(store, secondId, -1).records.episodes.find((episode) => episode.id === secondId).displayOrder, 1);
  assert.equal(moveEpisode(store, firstId, 1).records.episodes.find((episode) => episode.id === firstId).displayOrder, 3);
  assert.equal(moveEpisode(store, seriesTwoId, -1), store);
  assert.throws(() => moveEpisode(store, "missing", 1), /Episode not found/);
});

test("CRUD conserve la structure et refuse les modules inconnus", () => {
  let store = createDemoStore();
  store = createRecord(store, "scenes", { series: "1", sceneCode: "S1-E01-SC01", heading: "Arrivée au port", ignored: "not stored" });
  const created = store.records.scenes.at(-1);
  assert.equal(created.sceneCode, "S1-E01-SC01");
  assert.equal("ignored" in created, false);
  store = updateRecord(store, "scenes", created.id, { status: "planned", location: "Port reconstitué" });
  assert.equal(store.records.scenes.at(-1).status, "planned");
  assert.equal(store.records.scenes.at(-1).location, "Port reconstitué");
  store = deleteRecord(store, "scenes", created.id);
  assert.equal(store.records.scenes.length, 250);
  assert.throws(() => createRecord(store, "unknown", {}), /Unknown production module/);
});

test("les sauvegardes JSON sont exportables et leur schéma est vérifié avant import", () => {
  const store = createDemoStore();
  const backup = exportBackup(store);
  const parsed = parseBackup(JSON.stringify(backup));
  assert.equal(parsed.records.episodes.length, 90);
  assert.equal(isValidStore(parsed), true);
  assert.throws(() => parseBackup('{bad'), /valid JSON/);
  assert.throws(() => parseBackup(JSON.stringify({ schemaVersion: 99, records: {} })), /not supported/);
  assert.equal(MODULES.length, Object.keys(store.records).length);
});

test("l’inventaire de départ couvre unités, flotte et costumes de la série 1 sans inventer de quantités", () => {
  const store = createDemoStore();
  assert.equal(store.records.units.length, 11);
  assert.equal(store.records.ships.length, 7);
  assert.equal(store.records.costumes.length, 14);
  for (const moduleId of ["units", "ships", "costumes"]) {
    assert.ok(store.records[moduleId].every((item) => item.series === "1" && item.status === "draft"));
  }
  assert.ok(store.records.units.every((item) => item.estimatedSize === ""));
  assert.ok(store.records.ships.every((item) => item.dimensions === "À définir" || item.dimensions === "Non spécifiées" || item.dimensions.startsWith("À définir")));
  assert.ok(store.records.costumes.every((item) => item.duplicateCount === ""));
  assert.ok(store.records.costumes.every((item) => item.historicalStatus));
});

test("la bibliothèque d’armes contient des images locales créditées sans inventaire ni scène inventés", () => {
  const records = createDemoStore().records.props;
  assert.equal(records.length, 17);
  assert.equal(new Set(records.map((item) => item.id)).size, records.length);
  for (const item of records) {
    assert.equal(item.series, "1");
    assert.equal(item.status, "draft");
    assert.equal(item.quantity, "");
    assert.equal(item.sceneRefs, "");
    assert.ok(item.episodeRefs.includes("bibliothèque visuelle"));
    assert.ok(item.imageUrl.startsWith("/assets/weapons/"));
    assert.ok(existsSync(new URL(`../public${item.imageUrl}`, import.meta.url)));
    assert.ok(item.imageAlt);
    assert.ok(item.imageSourceTitle);
    assert.ok(item.imageSourceUrl.startsWith("https://"));
    assert.ok(item.imageCredit);
    assert.ok(item.imageLicense);
    assert.ok(item.imageHistoricalFit);
  }
  assert.ok(records.some((item) => item.historicalStatus === "to_review"));
  assert.ok(records.some((item) => item.historicalStatus === "reconstruction"));
});

test("la migration locale ajoute les fiches de départ sans écraser les données ni les réinsérer", () => {
  const storage = new MemoryStorage();
  const oldStore = createDemoStore();
  oldStore.productionSeedVersion = 0;
  oldStore.records.units = [{ id: "user-unit", series: "1", unitName: "Fiche locale conservée" }];
  oldStore.records.ships = [];
  oldStore.records.costumes = [];
  oldStore.records.props = [{ id: "user-prop", series: "1", assetName: "Fiche locale conservée" }];
  oldStore.records.research = [{ id: "user-research", series: "shared", subject: "Fiche historique conservée" }];
  saveStore(storage, oldStore);

  const migrated = loadStore(storage);
  assert.ok(migrated.records.units.some((item) => item.id === "user-unit"));
  assert.equal(migrated.records.units.length, 12);
  assert.equal(migrated.records.ships.length, 7);
  assert.equal(migrated.records.costumes.length, 14);
  assert.equal(migrated.records.scenes.length, 250);
  assert.equal(migrated.records.props.length, 18);
  assert.ok(migrated.records.props.some((item) => item.id === "user-prop"));
  assert.ok(migrated.records.research.some((item) => item.id === "user-research"));
  assert.equal(migrated.records.research.filter((item) => item.id.startsWith("source-user-")).length, 5);
  assert.equal(migrated.productionSeedVersion, PRODUCTION_SEED_VERSION);
  saveStore(storage, migrated);
  assert.equal(loadStore(storage).records.units.length, 12);
  assert.equal(loadStore(storage).records.props.length, 18);
  assert.equal(loadStore(storage).records.research.filter((item) => item.id.startsWith("source-user-")).length, 5);
  assert.equal(storage.getItem(STORAGE_KEY) !== null, true);
});

test("la migration de scènes ajoute les fiches manquantes tout en préservant les scènes locales", () => {
  const oldStore = createDemoStore();
  oldStore.productionSeedVersion = 3;
  oldStore.records.scenes = [
    { id: "scene-user-local", series: "1", sceneCode: "PERSONNEL-01", heading: "Fiche locale conservée" },
    { id: "scene-seed-s1e01-sc001", series: "1", sceneCode: "S1E01-SC001", heading: "Version locale modifiée" },
  ];
  const migrated = migrateStore(oldStore);
  assert.equal(migrated.productionSeedVersion, 5);
  assert.equal(migrated.records.scenes.length, 251);
  assert.ok(migrated.records.scenes.some((scene) => scene.id === "scene-user-local"));
  assert.equal(migrated.records.scenes.find((scene) => scene.id === "scene-seed-s1e01-sc001").heading, "Version locale modifiée");
  assert.equal(migrateStore(migrated).records.scenes.length, 251);
});

test("l’import d’une ancienne sauvegarde ajoute les références visuelles sans écraser les fiches locales", () => {
  const oldStore = createDemoStore();
  oldStore.productionSeedVersion = 1;
  oldStore.records.props = [{ id: "backup-prop", series: "1", assetName: "Accessoire saisi par l’utilisateur" }];
  const imported = parseBackup(JSON.stringify(exportBackup(oldStore)));
  assert.equal(imported.productionSeedVersion, PRODUCTION_SEED_VERSION);
  assert.equal(imported.records.props.length, 18);
  assert.ok(imported.records.props.some((item) => item.id === "backup-prop"));
  assert.equal(migrateStore(imported).records.props.length, 18);
});

test("les références reçues séparent images réutilisables, reconstitutions et sources sans image", () => {
  const records = createDemoStore().records.research.filter((item) => item.id.startsWith("source-user-"));
  assert.equal(records.length, 5);
  const ram = records.find((item) => item.id === "source-user-naval-ram-aegates");
  const corvus = records.find((item) => item.id === "source-user-corvus-reconstruction");
  const helmet = records.find((item) => item.id === "source-user-met-corinthian-helmet");
  const stela = records.find((item) => item.id === "source-user-punic-stela-baal");
  assert.ok(ram.referenceImages.includes("Sb2s3"));
  assert.ok(ram.referenceImages.includes("CC BY-SA 4.0"));
  assert.ok(corvus.referenceImages.includes("Lutatius"));
  assert.ok(corvus.corrections.includes("trirème"));
  assert.ok(helmet.referenceImages.includes("Aucune image"));
  assert.ok(helmet.period.includes("VIe–Ve"));
  assert.ok(stela.referenceImages.includes("© Trustees"));
  assert.ok(stela.corrections.includes("postérieure"));
  assert.ok(records.every((item) => item.status === "draft"));
});
