import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseEpisodeStoryJson, parseEpisodeStoryText } from "../src/episode-story-import.js";
import { looksLikeNormEpisode, normSeries, normStatus } from "../src/episode-norm-import.js";
import handler from "../api/admin/episode-story-diagnostic.js";
import { setSession } from "../api/_lib/security.js";

process.env.ADMIN_EMAIL ||= "admin@example.test";

const NORM_JSON = {
  format: "carthago-episode-norme-v1",
  identification: { espaceDeSerie: "Série 1 — Les Deux Géants se Défient", titre: "Le passage vers l’Afrique", numeroDansLaSerie: 12, etatDeProduction: "En préparation", cycleNarratif: "IV — L’expédition de Regulus" },
  resumeDetaille: { situationInitiale: "La flotte romaine se rassemble.", evenementCentral: "La traversée vers l’Afrique." },
  objectifDramatique: "Donner un objectif logistique clair à la traversée.",
  recitOriginal: "Récit original\n\n  avec ses espaces et ses lignes.\n",
  personnages: [
    { nom: "Marcus Atilius Regulus", camp: "Rome", fonction: "consul", categorie: "principal", statut: "historique", objectif: "Débarquer en Afrique" },
    "Livia Veturia — Rome — financière — secondaire — fictif",
    { nom: "Marins", categorie: "figuration" },
  ],
  lieux: [{ nom: "Messine", categorie: "port", region: "Sicile" }, { nom: "Cap Ecnome", categorie: "espace maritime" }],
  dates: [{ date: "256 av. J.-C.", saison: "Été", incertaine: true }],
  evenements: [{ titre: "Rassemblement de la flotte", description: "Les navires se regroupent à Messine.", lieu: "Messine", personnages: ["Regulus", "Livia"], categorie: "militaire", statut: "historique" }],
  epices: [{ nom: "Trahison", personnages: ["Livia"], evenement: "Rassemblement de la flotte", intensite: "forte" }],
  reperesHistoriques: [{ sujet: "Bataille d’Ecnome", explication: "Grande bataille navale.", date: "256 av. J.-C.", source: "Polybe", fiabilite: "attesté" }],
  fiction: [{ element: "personnage fictif", description: "Livia Veturia est inventée.", justification: "Point de vue civil." }],
  effets: { militaires: ["Rome prend l’initiative"], politiques: ["Le Sénat s’enhardit"] },
  finRelais: { ouSeTermine: "Près du cap Ecnome", type: "cliffhanger" },
  imagePrincipale: { description: "La flotte romaine au large", url: "https://exemple.test/img.png" },
  bandeAnnonce: { titre: "Vers l’Afrique", duree: "30 s" },
  dureePrevue: "60 minutes",
  journeesTournage: "3 jours",
  champInconnu: "x",
};

test("un JSON au format de la norme remplit chaque rubrique dans son champ, sans IA", () => {
  const { format, fields, unrecognizedHeadings } = parseEpisodeStoryJson(JSON.stringify(NORM_JSON));
  assert.equal(format, "carthago-episode-norme-v1");
  assert.equal(fields.series, "1");
  assert.equal(fields.title, "Le passage vers l’Afrique");
  assert.equal(fields.episodeNumber, 12);
  assert.equal(fields.status, "in_preparation");
  assert.equal(fields.cycle, "IV — L’expédition de Regulus");
  assert.match(fields.synopsis, /^Situation initiale : La flotte romaine se rassemble\.\nÉvénement central : La traversée/);
  assert.equal(fields.objective, "Donner un objectif logistique clair à la traversée.");
  assert.equal(fields.originalStory, NORM_JSON.recitOriginal);
  const roles = fields.roles.split("\n");
  assert.equal(roles.length, 3);
  assert.equal(roles[0], "Marcus Atilius Regulus — Rome — consul — principal — historique · Objectif : Débarquer en Afrique");
  assert.equal(roles[1], "Livia Veturia — Rome — financière — secondaire — fictif");
  assert.equal(fields.locations, "Messine — port — Sicile\nCap Ecnome — espace maritime");
  assert.equal(fields.dates, "256 av. J.-C. — Été · Incertaine : oui");
  assert.match(fields.events, /^Rassemblement de la flotte — Les navires se regroupent à Messine\. · Lieu : Messine · Personnages : Regulus, Livia · Catégorie : militaire · Statut : historique$/);
  assert.match(fields.dramaticSpices, /^Trahison · Personnages : Livia · Événement : Rassemblement de la flotte · Intensité : forte$/);
  assert.match(fields.historicalNotes, /Bataille d’Ecnome — Grande bataille navale\. · Date : 256 av\. J\.-C\. · Source : Polybe · Fiabilité : attesté/);
  assert.match(fields.fictionNotes, /personnage fictif — Livia Veturia est inventée\. · Justification : Point de vue civil\./);
  assert.equal(fields.effects, "Militaires : Rome prend l’initiative\nPolitiques : Le Sénat s’enhardit");
  assert.equal(fields.cliffhanger, "Où se termine l’épisode : Près du cap Ecnome\nType de fin : cliffhanger");
  assert.equal(fields.imageAlt, "La flotte romaine au large");
  assert.equal(fields.trailerTitle, "Vers l’Afrique");
  assert.equal(fields.durationMinutes, 60);
  assert.equal(fields.shootingDay, "3 jours");
  assert.equal("imageUrl" in fields, false);
  assert.ok(unrecognizedHeadings.some((note) => /champInconnu/.test(note)));
  assert.ok(unrecognizedHeadings.some((note) => /URL de l’image/.test(note)));
  assert.ok(unrecognizedHeadings.some((note) => /duree/.test(note)));
});

test("le JSON de la norme est reconnu même sans la clé format, et une clé imprévue n’est pas perdue", () => {
  const { format: _f, ...withoutFormat } = NORM_JSON;
  assert.equal(looksLikeNormEpisode(withoutFormat), true);
  const { fields } = parseEpisodeStoryJson(JSON.stringify({ personnages: [{ nom: "Hannon", surnom: "le Grand" }], evenements: ["Conseil à Carthage"] }));
  assert.equal(fields.roles, "Hannon · surnom : le Grand");
  assert.equal(fields.events, "Conseil à Carthage");
});

test("états et séries de la norme : libellés français et nouveaux noms de séries", () => {
  assert.equal(normStatus("Prêt validé"), "ready");
  assert.equal(normStatus("En postproduction"), "postproduction");
  assert.equal(normStatus("n’importe quoi"), null);
  assert.equal(normSeries("Série 2 — L'Empire des Barcides"), "2");
  assert.equal(normSeries("La Dernière Cité"), "3");
});

test("un TXT avec les rubriques numérotées de la norme remplit chaque champ, sans IA", () => {
  const source = [
    "CARTHAGO ONE — FICHE ÉPISODE",
    "2. IDENTIFICATION DE L'ÉPISODE",
    "2.1 Espace de série : Série 1 — Les Deux Géants se Défient",
    "2.2 Titre de l'épisode : Le passage vers l’Afrique",
    "2.3 Numéro dans la série : 12",
    "2.4 État de production : En révision",
    "2.5 Cycle narratif : IV — L’expédition de Regulus",
    "3. RÉSUMÉ DÉTAILLÉ",
    "La flotte romaine se rassemble à Messine.",
    "4. OBJECTIF DRAMATIQUE",
    "Donner un objectif logistique clair.",
    "6. PERSONNAGES / RÔLES",
    "Marcus Atilius Regulus — Rome — consul — principal — historique",
    "Marins — figuration",
    "7. LIEUX / EMPLACEMENTS",
    "Messine — port — Sicile",
    "8. DATES / PÉRIODES",
    "Été 256 av. J.-C. (date incertaine)",
    "9. ÉVÉNEMENTS",
    "Rassemblement de la flotte — militaire — historique",
    "10. ÉPICES DRAMATIQUES",
    "Trahison — Livia",
    "11. REPÈRES HISTORIQUES",
    "Bataille d’Ecnome — Polybe — attesté",
    "12. FICTION / DRAMATISATION",
    "Livia Veturia est inventée.",
    "13. EFFETS / CONSÉQUENCES",
    "Rome prend l’initiative.",
    "14. FIN / RELAIS VERS LA SUITE",
    "Les flottes se rejoignent près du cap Ecnome.",
    "18. DURÉE ET TOURNAGE",
    "Durée prévue : 60 minutes",
    "Journées de tournage : 3 jours",
  ].join("\n");
  const { fields } = parseEpisodeStoryText(source);
  assert.equal(fields.series, "1");
  assert.equal(fields.title, "Le passage vers l’Afrique");
  assert.equal(fields.episodeNumber, 12);
  assert.equal(fields.status, "in_review");
  assert.equal(fields.cycle, "IV — L’expédition de Regulus");
  assert.equal(fields.synopsis, "La flotte romaine se rassemble à Messine.");
  assert.equal(fields.objective, "Donner un objectif logistique clair.");
  assert.equal(fields.roles, "Marcus Atilius Regulus — Rome — consul — principal — historique\nMarins — figuration");
  assert.equal(fields.locations, "Messine — port — Sicile");
  assert.equal(fields.dates, "Été 256 av. J.-C. (date incertaine)");
  assert.equal(fields.events, "Rassemblement de la flotte — militaire — historique");
  assert.equal(fields.dramaticSpices, "Trahison — Livia");
  assert.equal(fields.historicalNotes, "Bataille d’Ecnome — Polybe — attesté");
  assert.equal(fields.fictionNotes, "Livia Veturia est inventée.");
  assert.equal(fields.effects, "Rome prend l’initiative.");
  assert.equal(fields.cliffhanger, "Les flottes se rejoignent près du cap Ecnome.");
  assert.equal(fields.durationMinutes, 60);
  assert.equal(fields.shootingDay, "3 jours");
  assert.equal(fields.originalStory, source);
});

test("les modèles JSON et TXT de la norme sont lus sans erreur", () => {
  const json = readFileSync(new URL("../public/templates/carthago-episode-norme-v1.json", import.meta.url), "utf8");
  assert.equal(parseEpisodeStoryJson(json).format, "carthago-episode-norme-v1");
  const txt = readFileSync(new URL("../public/templates/carthago-episode-norme-v1.txt", import.meta.url), "utf8");
  assert.equal(parseEpisodeStoryText(txt).fields.durationMinutes, 60);
});

function mockResponse() {
  return { statusCode: 0, headers: {}, body: "", setHeader(k, v) { this.headers[k] = v; }, end(b) { this.body = b; } };
}

test("« Analyser et extraire » n’appelle jamais Gemini; seule l’option ai=1 le fait", async () => {
  const previous = process.env.SESSION_SECRET;
  process.env.SESSION_SECRET = "episode-norm-import-secret-at-least-32-characters";
  try {
    const session = mockResponse();
    setSession(session, "admin@example.test");
    const cookie = session.headers["Set-Cookie"].split(";")[0];
    let calls = 0;
    const extract = async () => { calls += 1; return { ok: false, error: "non" }; };
    const call = async (query, body) => {
      const res = mockResponse();
      await handler({ method: "POST", headers: { host: "carthago.test", origin: "https://carthago.test", cookie, "content-type": "text/plain; charset=utf-8" }, query, body }, res, { extract });
      return { status: res.statusCode, report: JSON.parse(res.body) };
    };
    const json = await call({ type: "json" }, JSON.stringify(NORM_JSON));
    assert.equal(json.status, 200);
    assert.equal(json.report.parsed.fields.title, "Le passage vers l’Afrique");
    const txt = await call({ type: "txt", ai: "0" }, "Titre : Test\nPersonnages :\nHannon\n");
    assert.equal(txt.status, 200);
    assert.equal(calls, 0);
    await call({ type: "txt", ai: "1" }, "Titre : Test\n");
    assert.equal(calls, 1);
  } finally {
    if (previous === undefined) delete process.env.SESSION_SECRET; else process.env.SESSION_SECRET = previous;
  }
});

test("l’écran sépare le bouton sans IA et l’option Gemini, et pointe vers les modèles de la norme", () => {
  const source = readFileSync(new URL("../src/production.js", import.meta.url), "utf8");
  assert.match(source, /episode-story-diagnostic\?type=\$\{type\}&ai=\$\{ai \? 1 : 0\}/);
  assert.match(source, /data-extract-episode-story-ai/);
  assert.match(source, /carthago-episode-norme-v1\.json/);
  assert.match(source, /carthago-episode-norme-v1\.txt/);
});
