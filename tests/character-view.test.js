import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { renderCharacterGroups } from "../src/character-view.js";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

test("le bloc public rend uniquement des fiches admin, groupées par camp en cartes autonomes", () => {
  const records = [
    { name: "Marcus", camp: "Rome", function: "Consul", characterType: "historical", roleLevel: "role_1", imageUrl: "https://images.example/portrait.jpg", imageAlt: "Portrait de Marcus" },
    { name: "Marcia", camp: "Rome", function: "Courrière", characterType: "fictional", roleLevel: "role_3" },
    { name: "Hannibal", camp: "Carthage", function: "Commandant", characterType: "historical", roleLevel: "role_1" },
  ];
  const html = renderCharacterGroups(records, "fr", (url) => url.startsWith("https://") ? url : "");
  assert.equal((html.match(/class="character-camp-group"/g) || []).length, 2);
  assert.equal((html.match(/class="character-card"/g) || []).length, 3);
  assert.ok(html.indexOf("Rome") < html.indexOf("Carthage"));
  assert.match(html, /class="character-camp-cards"/);
  assert.match(html, /class="character-portrait"[^>]+width="200" height="200"/);
  assert.match(html, /class="[^"]*character-portrait-placeholder"/);
  assert.match(html, /Récurrent|Soutien|Principal/);
  assert.match(html, /Fictionnel/);
  assert.doesNotMatch(html, /https?:\/\/(?!images\.example)/);
});

test("les deux accueils n’utilisent plus une liste personnage locale en secours", () => {
  for (const path of ["../src/app.js", "../src/app.en.js"]) {
    const source = read(path);
    assert.match(source, /fetch\("\/api\/public\/records"/);
    assert.match(source, /renderCharacterGroups\(store\.records\?\.characters \|\| \[\]/);
    assert.doesNotMatch(source, /import \{[^}]*CHARACTERS[^}]*\} from "\.\/content/);
    assert.doesNotMatch(source, /renderCharacters\(\);/);
  }
});

test("les portraits personnages sont réellement convertis en 200×200 et les anciennes images s’affichent carrées", () => {
  const admin = read("../src/production.js");
  const publicCss = read("../src/styles.css");
  const adminCss = read("../src/production.css");
  assert.match(admin, /async function squareCharacterPortrait\(file\)/);
  assert.match(admin, /canvas\.width = size;\s*canvas\.height = size/);
  assert.match(admin, /moduleId === "characters" && isImage/);
  assert.match(publicCss, /\.character-portrait\{[^}]*width:200px;height:200px/);
  assert.match(publicCss, /\.character-camp-cards\{display:grid;grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/);
  assert.match(adminCss, /\.record-character-image img\{[^}]*aspect-ratio:1\/1;object-fit:cover/);
});

test("aucune donnée statique ne s’affiche si l’API renvoie une liste vide", () => {
  const html = renderCharacterGroups([], "fr");
  assert.match(html, /Aucune fiche personnage publiée/);
  assert.doesNotMatch(html, /Scipion|Hannibal|Marcus/);
});
