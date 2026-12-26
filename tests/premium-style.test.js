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
