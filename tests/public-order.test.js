import test from "node:test";
import assert from "node:assert/strict";
import { sortEpisodeRecords, sortSeriesRecords } from "../src/record-order.js";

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

test("les fiches des séries sont ordonnées 1, 2, 3, pas 3, 2, 1", () => {
  const records = [
    { id: "series-3", series: "3", name: "De l’après-guerre" },
    { id: "series-2", series: "2", name: "Deuxième Guerre" },
    { id: "series-1", series: "1", name: "Première Guerre" },
  ];
  assert.deepEqual(sortSeriesRecords(records).map(({ series }) => series), ["1", "2", "3"]);
});
