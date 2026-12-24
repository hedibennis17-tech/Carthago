import test from "node:test";
import assert from "node:assert/strict";
import { sortEpisodeRecords, sortRecordsBySeries, sortSeriesRecords } from "../src/record-order.js";
import { PUBLIC_FIELDS, sanitizePublicRecord } from "../src/public-fields.js";

test("les épisodes sont triés série 1, 2, 3 puis par numéro, pas par titre", () => {
  const records = [
    { id: "s3e2", series: "3", episodeNumber: 2, title: "Alpha" },
    { id: "s1e10", series: "1", episodeNumber: 10, title: "Bravo" },
    { id: "s2e2", series: "2", episodeNumber: 2, title: "Aardvark" },
    { id: "s1e2", series: "1", episodeNumber: 2, title: "Zulu" },
    { id: "s3e1", series: "3", episodeNumber: 1, title: "Beta" },
    { id: "s2e1", series: "2", episodeNumber: 1, title: "Yankee" },
  ];
  assert.deepEqual(sortEpisodeRecords(records).map(({ id }) => id), ["s1e2", "s1e10", "s2e1", "s2e2", "s3e1", "s3e2"]);
  assert.equal(records[0].id, "s3e2", "le tri ne modifie pas le tableau original");
});

test("displayOrder réordonne l’épisode public sans changer son numéro éditorial", () => {
  const records = [
    { id: "episode-1", series: "1", episodeNumber: 1, displayOrder: 2, title: "Premier" },
    { id: "episode-2", series: "1", episodeNumber: 2, displayOrder: 1, title: "Deuxième" },
  ];
  assert.deepEqual(sortEpisodeRecords(records).map(({ id }) => id), ["episode-2", "episode-1"]);
  assert.deepEqual(records.map(({ episodeNumber }) => episodeNumber), [1, 2]);
  assert.ok(PUBLIC_FIELDS.episodes.includes("displayOrder"));
  assert.equal(sanitizePublicRecord("episodes", records[0]).displayOrder, 2);
});

test("les fiches des séries sont ordonnées 1, 2, 3, pas 3, 2, 1", () => {
  const records = [
    { id: "series-3", series: "3", name: "De l’après-guerre" },
    { id: "series-2", series: "2", name: "Deuxième Guerre" },
    { id: "series-1", series: "1", name: "Première Guerre" },
  ];
  assert.deepEqual(sortSeriesRecords(records).map(({ series }) => series), ["1", "2", "3"]);
});

test("les autres modules regroupent par série 1, 2, 3 puis bibliothèque partagée", () => {
  const records = [
    { id: "three", series: "3", title: "Alpha" },
    { id: "shared", series: "shared", title: "Aardvark" },
    { id: "two", series: "2", title: "Beta" },
    { id: "one-z", series: "1", title: "Zulu" },
    { id: "one-a", series: "1", title: "Alpha" },
  ];
  assert.deepEqual(sortRecordsBySeries(records, (record) => record.title).map(({ id }) => id), ["one-a", "one-z", "two", "three", "shared"]);
});
