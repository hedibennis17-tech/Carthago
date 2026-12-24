import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const frenchHome = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const englishHome = readFileSync(new URL("../public/en/index.html", import.meta.url), "utf8");
const styles = readFileSync(new URL("../src/styles.css", import.meta.url), "utf8");
const menuScript = readFileSync(new URL("../src/mobile-menu.js", import.meta.url), "utf8");

test("les accueils français et anglais relient la consultation publique et exposent les rubriques dans le menu", () => {
  const variants = [
    { html: frenchHome, production: "/production.html", language: "Ouvrir le menu", label: "Production publique" },
    { html: englishHome, production: "/en/production.html", language: "Open menu", label: "Public production" },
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


test("les pages de récits et de gestion possèdent la navigation globale et un retour accueil dans les deux langues", () => {
  const secondaryPages = [
    { path: "../public/production.html", home: "/", language: "/en/production.html" },
    { path: "../public/en/production.html", home: "/en/", language: "/production.html" },
    { path: "../histoire.html", home: "/", language: "/en/history.html" },
    { path: "../public/en/history.html", home: "/en/", language: "/histoire.html" },
  ];
  for (const page of secondaryPages) {
    const html = readFileSync(new URL(page.path, import.meta.url), "utf8");
    assert.match(html, /class="global-site-bar"/);
    assert.match(html, /class="menu-toggle"[^>]*aria-controls="primary-navigation"/);
    assert.match(html, /class="global-nav" id="primary-navigation"/);
    assert.ok(html.includes(`href="${page.home}"`), `home link missing in ${page.path}`);
    assert.ok(html.includes(`href="${page.language}"`), `language link missing in ${page.path}`);
    assert.match(html, /src="\/src\/mobile-menu\.js"/);
    assert.match(html, /src\/site-nav\.css/);
  }
  const productionHtml = readFileSync(new URL("../public/production.html", import.meta.url), "utf8");
  assert.match(productionHtml, /id="module-nav" class="module-nav"/);
});

test("les pages publiques ne chargent que le lecteur et les pages admin gardent connexion et édition séparées", () => {
  const variants = [
    { publicPath: "../public/production.html", adminPath: "../public/admin/production.html", adminHref: "/admin/login" },
    { publicPath: "../public/en/production.html", adminPath: "../public/en/admin/production.html", adminHref: "/admin/login" },
  ];
  for (const variant of variants) {
    const publicHtml = readFileSync(new URL(variant.publicPath, import.meta.url), "utf8");
    const adminHtml = readFileSync(new URL(variant.adminPath, import.meta.url), "utf8");
    assert.match(publicHtml, /name="robots" content="noindex,nofollow"/);
    assert.match(publicHtml, /public-production\.js/);
    assert.doesNotMatch(publicHtml, /src="\/src\/production\.js"|admin-login-form|data-create-record|data-delete-record/);
    assert.match(publicHtml, new RegExp(`href="${variant.adminHref.replaceAll("/", "\\/")}"`));
    assert.match(publicHtml, /18 rubriques de production|18 production sections/i);
    assert.match(adminHtml, /name="robots" content="noindex,nofollow"/);
    assert.match(adminHtml, /src="\/src\/production\.bundle\.js"/);
    assert.match(adminHtml, /id="admin-login-form"/);
    assert.match(adminHtml, /id="admin-workspace" hidden/);
    assert.match(adminHtml, /id="admin-logout"/);
    assert.match(adminHtml, /public view|vue publique/i);
  }
  const vercel = JSON.parse(readFileSync(new URL("../vercel.json", import.meta.url), "utf8"));
  for (const route of ["/admin/login", "/admin/production"]) {
    assert.ok(vercel.rewrites.some((rewrite) => rewrite.source === route && rewrite.destination === "/admin/production.html"), `${route} must resolve to the admin page`);
  }
});
