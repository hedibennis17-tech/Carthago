import test from "node:test";
import assert from "node:assert/strict";
import { GOOGLE_SERVICES } from "../src/google-capabilities.js";
import { filterGoogleServices, renderGoogleServicesCards } from "../src/google-services-view.js";

const serviceById = (id) => GOOGLE_SERVICES.find((service) => service.id === id);

test("Google services catalog has unique IDs and only HTTPS references", () => {
  const ids = GOOGLE_SERVICES.map((service) => service.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(ids.length >= 15);
  for (const service of GOOGLE_SERVICES) {
    assert.equal(new URL(service.source).protocol, "https:", `${service.id} must use HTTPS`);
    assert.ok(service.name.fr && service.name.en, `${service.id} must be bilingual`);
  }
});

test("Gemini API and AI Studio are explicitly not connected or billed", () => {
  assert.match(serviceById("gemini-api").status.fr, /non configurée/i);
  assert.match(serviceById("gemini-api").cost.fr, /aucune activation/i);
  assert.match(serviceById("ai-studio").cost.fr, /aucun crédit API réclamé/i);
  assert.match(serviceById("ai-studio").cost.fr, /facturation Cloud activée/i);
});

test("Colab is an included-resource workflow and explicitly excludes paid GPU", () => {
  const colab = serviceById("colab");
  assert.match(colab.status.fr, /Avantage AI Pro/i);
  assert.match(colab.cost.fr, /Aucun GPU payant/i);
  assert.match(colab.cost.fr, /unité de calcul payante/i);
});

test("Google services search is bilingual, accent-insensitive and renders a clear empty state", () => {
  assert.ok(filterGoogleServices("colab", "fr").some((service) => service.id === "colab"));
  assert.ok(filterGoogleServices("google docs", "en").some((service) => service.id === "docs"));
  assert.ok(filterGoogleServices("geographiques", "fr").some((service) => service.id === "earth"));
  const empty = renderGoogleServicesCards("not-a-google-service-xyz", "fr", "Aucun service ne correspond.");
  assert.match(empty, /google-services-empty/);
  assert.match(empty, /Aucun service ne correspond\./);
});

test("Google services cards use escaped content and safe external-link attributes", () => {
  const html = renderGoogleServicesCards("colab", "fr");
  assert.match(html, /data-google-service="colab"/);
  assert.match(html, /target="_blank" rel="noopener noreferrer"/);
  assert.match(html, /aucun GPU payant/i);
});
