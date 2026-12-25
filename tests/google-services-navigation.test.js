import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const productionSource = await readFile(new URL("../src/production.js", import.meta.url), "utf8");

test("Google directory is a navigation utility, not a production-record module", () => {
  assert.match(productionSource, /id: "google_services", label: \{ fr: TEXT\.googleServices, en: TEXT\.googleServices \}, count: null/);
  assert.match(productionSource, /currentModule === "google_services"\) renderGoogleServices\(\)/);
  assert.match(productionSource, /scopeSelect\.disabled = currentModule === "google_services"/);
});

test("Google directory supports direct URL entry and local search rendering", () => {
  assert.match(productionSource, /savedModule === "google_services"/);
  assert.match(productionSource, /currentModule = getModule\(moduleId\) \|\| \["dashboard", "google_services", "projects", "media"\]\.includes\(moduleId\)/);
  assert.match(productionSource, /renderGoogleServicesCards\(currentSearch, lang, TEXT\.googleServicesNoResults, \{ gemini: geminiLive \}\)/);
  assert.match(productionSource, /updateGoogleServicesResults\(\)/);
});

test("the existing admin session gate remains active before workspace display", () => {
  assert.match(productionSource, /checkSession\(\)\.then\(\(session\) => \{[\s\S]{0,200}return loadAuthenticatedWorkspace\(\);/);
  assert.match(productionSource, /workspacePanel\.hidden = false/);
});
