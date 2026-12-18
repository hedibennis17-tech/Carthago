import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { SERIES, EPISODES } from "../src/content.js";
import { SERIES as SERIES_EN, EPISODES as EPISODES_EN } from "../src/content.en.js";

const root = new URL("../", import.meta.url);

 test("the English mirror preserves all three series and the full 90-episode outline", () => {
  assert.equal(SERIES_EN.length, 3);
  assert.equal(EPISODES_EN.length, 90);
  assert.deepEqual(EPISODES_EN.map((item) => item.globalNumber), EPISODES.map((item) => item.globalNumber));
  assert.deepEqual(EPISODES_EN.map((item) => item.series), EPISODES.map((item) => item.series));
  assert.ok(SERIES_EN.every((series) => series.longSynopsis.length >= 5));
  assert.ok(SERIES_EN.every((series) => series.longSynopsis.join(" ").length >= 1800));
  assert.ok(EPISODES_EN.every((episode) => episode.title && episode.synopsis && episode.objective && episode.history && episode.fiction && episode.cliff && episode.roles.length));
  assert.notEqual(EPISODES_EN[0].title, EPISODES[0].title);
});

test("English routes are static, language-marked, and do not load a translation widget", async () => {
  const home = await readFile(new URL("../public/en/index.html", import.meta.url), "utf8");
  const story = await readFile(new URL("../public/en/history.html", import.meta.url), "utf8");
  const production = await readFile(new URL("../public/en/production.html", import.meta.url), "utf8");
  const admin = await readFile(new URL("../public/en/admin/production.html", import.meta.url), "utf8");
  const routes = JSON.parse(await readFile(new URL("../public/manus-routes.json", import.meta.url), "utf8"));
  assert.match(home, /<html lang="en">/);
  assert.match(home, /\/src\/app\.en\.js/);
  assert.match(story, /<html lang="en">/);
  assert.match(production, /<html lang="en">/);
  assert.match(production, /\/src\/public-production\.js/);
  assert.doesNotMatch(production, /\/src\/production\.js|admin-login-form/);
  assert.match(admin, /\/src\/production\.bundle\.js/);
  assert.match(admin, /admin-login-form/);
  assert.ok(routes.routes.some((route) => route.path === "/en/"));
  assert.ok(routes.routes.some((route) => route.path === "/en/history.html"));
  assert.ok(routes.routes.some((route) => route.path === "/production.html"));
  assert.ok(routes.routes.some((route) => route.path === "/en/production.html"));
  assert.ok(routes.routes.some((route) => route.path === "/admin/production.html"));
  assert.ok(routes.routes.some((route) => route.path === "/en/admin/production.html"));
  assert.doesNotMatch(home + story + production, /translate\.google|translate_a\/element|googleapis\.com\/language/i);
});

test("les vues publiques et l’administration sont des pages distinctes dans les deux langues", async () => {
  const homeFr = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const homeEn = await readFile(new URL("../public/en/index.html", import.meta.url), "utf8");
  const productionFr = await readFile(new URL("../public/production.html", import.meta.url), "utf8");
  const adminFr = await readFile(new URL("../public/admin/production.html", import.meta.url), "utf8");
  assert.match(productionFr, /<html lang="fr">/);
  assert.match(productionFr, /consultation publique|lecture seule/i);
  assert.match(productionFr, /public-production\.js/);
  assert.doesNotMatch(productionFr, /\/src\/production\.js|admin-login-form/);
  assert.match(adminFr, /Connexion requise|Connexion à l’espace/i);
  assert.match(adminFr, /admin-login-form/);
  assert.match(adminFr, /id="admin-workspace" hidden/);
  assert.match(homeFr, /href="\/production\.html"/);
  assert.match(homeEn, /href="\/en\/production\.html"/);
});
