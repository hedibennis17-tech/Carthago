import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const frenchHome = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const englishHome = readFileSync(new URL("../public/en/index.html", import.meta.url), "utf8");
const styles = readFileSync(new URL("../src/styles.css", import.meta.url), "utf8");
const menuScript = readFileSync(new URL("../src/mobile-menu.js", import.meta.url), "utf8");

test("les accueils français et anglais relient la gestion et exposent toutes les rubriques dans le menu hamburger", () => {
  const variants = [
    { html: frenchHome, production: "/production.html", language: "Ouvrir le menu", label: "Gestion de production" },
    { html: englishHome, production: "/en/production.html", language: "Open menu", label: "Production desk" },
  ];
  const requiredLinks = ["#trilogie", "#conducteur", "#personnages", "#reseaux", "#methode", "#teaser"];

  for (const variant of variants) {
    assert.match(variant.html, /class="menu-toggle"[^>]*aria-expanded="false"[^>]*aria-controls="primary-navigation"/);
    assert.match(variant.html, /id="primary-navigation"/);
    assert.match(variant.html, new RegExp(`href="${variant.production.replaceAll("/", "\\/")}"`));
    assert.match(variant.html, new RegExp(`class="text-link light-link production-cta" href="${variant.production.replaceAll("/", "\\/")}"`));
    for (const link of requiredLinks) assert.ok(variant.html.includes(`href="${link}"`), `${link} missing`);
    assert.match(variant.html, /src="\/src\/mobile-menu\.js"/);
  }
});

test("le menu mobile est visible au petit écran et permet la fermeture accessible", () => {
  assert.match(styles, /@media\(max-width:640px\)/);
  assert.match(styles, /\.menu-toggle\{display:inline-flex/);
  assert.match(styles, /\.main-nav\.is-open\{display:flex\}/);
  assert.ok(menuScript.includes('event.key === "Escape"'));
  assert.ok(menuScript.includes('setAttribute("aria-expanded", String(open))'));
  assert.ok(menuScript.includes('navigation.addEventListener("click"'));
});
