import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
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
  assert.equal(getScopedRecords(store, "episodes", "1").length, 30);
  assert.equal(getScopedRecords(store, "episodes", "3").length, 30);
  assert.equal(getScopedRecords(store, "research", "2").length, store.records.research.length);
});

test("les fiches de production sont filtrées par série et partagées sans mélanger les épisodes", () => {
  const store = createDemoStore();
  const first = getScopedRecords(store, "episodes", "1");
  const all = getScopedRecords(store, "episodes", "all");
  assert.equal(first.length, 30);
  assert.ok(first.every((item) => item.series === "1"));
  assert.equal(all.length, 90);
  assert.equal(getScopedRecords(store, "characters", "shared").length, store.records.characters.length);
});

test("CRUD conserve la structure et refuse les modules inconnus", () => {
  let store = createDemoStore();
  store = createRecord(store, "scenes", { series: "1", sceneCode: "S1-E01-SC01", heading: "Arrivée au port", ignored: "not stored" });
  const created = store.records.scenes[0];
  assert.equal(created.sceneCode, "S1-E01-SC01");
  assert.equal("ignored" in created, false);
  store = updateRecord(store, "scenes", created.id, { status: "planned", location: "Port reconstitué" });
  assert.equal(store.records.scenes[0].status, "planned");
  assert.equal(store.records.scenes[0].location, "Port reconstitué");
  store = deleteRecord(store, "scenes", created.id);
  assert.equal(store.records.scenes.length, 0);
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
  saveStore(storage, oldStore);

  const migrated = loadStore(storage);
  assert.ok(migrated.records.units.some((item) => item.id === "user-unit"));
  assert.equal(migrated.records.units.length, 12);
  assert.equal(migrated.records.ships.length, 7);
  assert.equal(migrated.records.costumes.length, 14);
  assert.equal(migrated.records.props.length, 18);
  assert.ok(migrated.records.props.some((item) => item.id === "user-prop"));
  assert.equal(migrated.productionSeedVersion, PRODUCTION_SEED_VERSION);
  saveStore(storage, migrated);
  assert.equal(loadStore(storage).records.units.length, 12);
  assert.equal(loadStore(storage).records.props.length, 18);
  assert.equal(storage.getItem(STORAGE_KEY) !== null, true);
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
