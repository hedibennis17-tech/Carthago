import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

test("le style premium laisse défiler la fenêtre de modification des fiches", async () => {
  const css = await readFile(new URL("../src/premium.css", import.meta.url), "utf8");
  const rules = [...css.matchAll(/\.editor-dialog\{([^}]*)\}/g)].map((m) => m[1]);
  assert.ok(rules.length > 0);
  for (const rule of rules) assert.doesNotMatch(rule, /overflow(-y)?:\s*hidden/);
  assert.ok(rules.some((rule) => /overflow-y:\s*auto/.test(rule)));
});

test("le style premium est chargé sur toutes les pages, admin compris", async () => {
  for (const page of ["index.html", "histoire.html", "public/production.html", "public/admin/production.html", "public/en/index.html", "public/en/history.html", "public/en/production.html"]) {
    const html = await readFile(new URL(`../${page}`, import.meta.url), "utf8");
    assert.match(html, /\/src\/premium\.css/, page);
  }
});

test("le menu du haut premium est le même sur toutes les pages, avec langue, état actif et version mobile", async () => {
  const pages = ["index.html", "histoire.html", "public/production.html", "public/admin/production.html", "public/en/index.html", "public/en/history.html", "public/en/production.html", "public/en/admin/production.html"];
  for (const page of pages) {
    const html = await readFile(new URL(`../${page}`, import.meta.url), "utf8");
    assert.match(html, /<header class="(site-header|global-site-bar)" data-topbar>/, page);
    assert.match(html, /class="tb-links"/, page);
    assert.match(html, /class="tb-more"/, page);
    assert.match(html, /class="tb-lang" role="group"/, page);
    assert.match(html, /class="tb-cta"/, page);
    assert.match(html, /\/src\/top-nav\.css/, page);
    assert.equal((html.match(/<header/g) || []).length, 1, page);
  }
  const css = await readFile(new URL("../src/top-nav.css", import.meta.url), "utf8");
  assert.match(css, /#primary-navigation\.is-open\{display:flex\}/);
  assert.match(css, /aria-current="page"\]/);
  const script = await readFile(new URL("../src/mobile-menu.js", import.meta.url), "utf8");
  assert.match(script, /max-width: 1060px/);
  assert.match(script, /IntersectionObserver/);
});
