import test from "node:test";
import assert from "node:assert/strict";
import { EPISODE_CARD_LABELS, excerpt, plainText, renderEpisodeCard, richText } from "../src/episode-card-view.js";

const MARKDOWN = "# CARTHAGO — INTRODUCTION HISTORIQUE\n## Avant la première guerre punique\n**Durée cible : 2 minutes — Narration cinématographique**\nBien avant que Rome et Carthage…\n\n* Point un\n* Point deux\n| Personnage | Camp |\n| --- | --- |\n| Hamilcar | Carthage |";

test("le résumé court n’affiche plus de Markdown brut (#, **, tableaux)", () => {
  const text = excerpt(MARKDOWN, 400);
  assert.doesNotMatch(text, /[#*|]/);
  assert.match(text, /^Bien avant que Rome et Carthage/);
  assert.match(excerpt("# Seul titre"), /^Seul titre$/);
  assert.equal(plainText("Titre\\. avec \\*échappé\\*"), "Titre. avec échappé");
});

test("le détail met le Markdown en forme sans laisser passer de HTML", () => {
  const html = richText(MARKDOWN + "\n<script>alert(1)</script>");
  assert.match(html, /<h5 class="ep-rich-heading">CARTHAGO — INTRODUCTION HISTORIQUE<\/h5>/);
  assert.match(html, /<strong>Durée cible : 2 minutes — Narration cinématographique<\/strong>/);
  assert.match(html, /<li>Point un<\/li><li>Point deux<\/li>/);
  assert.match(html, /<li>Hamilcar — Carthage<\/li>/);
  assert.doesNotMatch(html, /<script>/);
  assert.match(html, /&lt;script&gt;/);
});

test("la carte sépare numéro et rang, colore les rôles par camp et garde le récit original intact", () => {
  const html = renderEpisodeCard({
    number: 1, title: "La porte du détroit", cycle: "I — Messana entre deux puissances", synopsis: MARKDOWN,
    objective: "Faire du contrôle du détroit un choix politique.", roles: ["Hiéron II — roi de Syracuse", "Marcus (fiction)", "Appius Claudius — consul romain"],
    locations: "Messine\nSicile", dates: "264 av. J.-C.", events: "Appel des Mamertins", history: "En 264…", fiction: "Marcia est inventée.",
    effects: "La guerre commence.", cliff: "Deux messagers partent.", originalStory: "# Récit\n**brut**", durationMinutes: 60,
  }, { rank: 1, total: 30, labels: EPISODE_CARD_LABELS.fr });
  assert.match(html, /<b class="ep-number">01<\/b><small class="ep-rank">Rang 1 \/ 30<\/small>/);
  assert.match(html, /ep-camp--sicily/);
  assert.match(html, /ep-camp--rome/);
  assert.match(html, /<em class="ep-role-tag">fiction<\/em>/);
  assert.match(html, /<span class="ep-chip">60 min<\/span>/);
  assert.match(html, /<span class="ep-chip">3 rôles<\/span>/);
  assert.match(html, /<div class="ep-original-body"># Récit\n\*\*brut\*\*<\/div>/);
  assert.doesNotMatch(html.split('class="ep-excerpt"')[1].split("</span>")[0], /[#*]/);
});

test("une fiche vide n’affiche pas de bloc vide et l’anglais a ses libellés", () => {
  const html = renderEpisodeCard({ number: 2, title: "T", roles: [], synopsis: "" }, { rank: 2, total: 30, labels: EPISODE_CARD_LABELS.en });
  assert.match(html, /Rank 2 \/ 30/);
  assert.doesNotMatch(html, /ep-block--/);
  assert.doesNotMatch(html, /ep-original/);
});

test("tableaux de rôles, sous-titres et titres répétés sont nettoyés à l’affichage", () => {
  const html = renderEpisodeCard({
    number: 2, title: "T", synopsis: "ÉPISODE 2 — LA NUIT DU DÉTROIT\nRésumé détaillé\nÀ Carthage, les nouvelles venues de Sicile inquiètent.",
    roles: ["| Personnage | Fonction |", "| --- | --- |", "| Brutus | Chef des Mamertins |", "Seconds rôles", "Hannibal Gisco — général carthaginois"],
    locations: "Lieux / emplacements\nMessine", fiction: "Fiction / dramatisation\n* Brutus : personnage fictif.",
  }, { rank: 2, total: 30, labels: EPISODE_CARD_LABELS.fr });
  assert.match(html, /<span class="ep-excerpt">À Carthage, les nouvelles venues de Sicile inquiètent\.<\/span>/);
  assert.match(html, /<strong>Brutus<\/strong><small>Chef des Mamertins<\/small>/);
  assert.doesNotMatch(html, /<strong>Personnage<\/strong>/);
  assert.match(html, /<li class="ep-roles-group">Seconds rôles<\/li>/);
  assert.match(html, /<span class="ep-chip">2 rôles<\/span>/);
  assert.doesNotMatch(html, /<li>Lieux \/ emplacements<\/li>/);
  assert.doesNotMatch(html, /<p>Fiction \/ dramatisation<\/p>/);
});
