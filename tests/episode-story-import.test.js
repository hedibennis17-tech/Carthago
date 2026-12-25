import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createDemoStore, updateRecord } from "../src/production-data.js";
import { EPISODE_STORY_FORMAT, EPISODE_STORY_TEXT_FORMAT, parseEpisodeStoryJson, parseEpisodeStoryText } from "../src/episode-story-import.js";
import { sanitizePublicRecord } from "../src/public-fields.js";
import { validateRecord } from "../api/_lib/validation.js";

const sample = (episode = {}) => JSON.stringify({
  format: EPISODE_STORY_FORMAT,
  episode: {
    series: "Série 2",
    episodeNumber: 7,
    title: "Un titre de test",
    cycle: "Cycle de test",
    originalStory: "  Première ligne\r\nDeuxième ligne — ponctuation conservée.\n",
    synopsis: "Résumé de test",
    objective: "Objectif dramatique de test",
    dates: [{ date: "vers 240 av. J.-C.", context: "repère du récit", certainty: "approximative" }],
    events: [{ title: "Événement de test", date: null, description: "Conséquence narrative", status: "incertain" }],
    characters: [{ name: "Personnage test", role: "messager", status: "fiction" }],
    locations: [{ name: "Lieu test", historicalName: "Nom ancien", modernName: "Nom actuel", note: "À vérifier" }],
    historicalReferences: ["Repère fourni par l’auteur"],
    fictionalElements: ["Élément inventé"],
    effects: ["Conséquence indiquée"],
    cliffhanger: "Fin de test",
    ...episode,
  },
});

test("le JSON Carthago v1 mappe les rubriques d’épisode et conserve le récit à l’identique", () => {
  const source = "  Première ligne\r\nDeuxième ligne — ponctuation conservée.\n";
  const result = parseEpisodeStoryJson(sample({ originalStory: source }));
  assert.equal(result.format, EPISODE_STORY_FORMAT);
  assert.equal(result.fields.series, "2");
  assert.equal(result.fields.episodeNumber, 7);
  assert.equal(result.fields.title, "Un titre de test");
  assert.equal(result.fields.dates, "vers 240 av. J.-C. — repère du récit — approximative");
  assert.equal(result.fields.events, "Événement de test — Conséquence narrative — incertain");
  assert.equal(result.fields.roles, "Personnage test — messager — fiction");
  assert.equal(result.fields.locations, "Lieu test — Nom historique : Nom ancien — À vérifier — Nom moderne : Nom actuel");
  assert.equal(result.fields.historicalNotes, "Repère fourni par l’auteur");
  assert.equal(result.fields.fictionNotes, "Élément inventé");
  assert.equal(result.fields.effects, "Conséquence indiquée");
  assert.equal(result.fields.originalStory, source);
});

test("le JSON de production `carthago.episode-import` mappe les structures imbriquées de l’épisode 1", () => {
  const result = parseEpisodeStoryJson(JSON.stringify({
    format: "carthago.episode-import",
    project: { series: 1, historical_fiction_policy: { distinguish_historical_facts_from_fiction: true } },
    episode: {
      episode_number: 1,
      title: "Les ombres de Messine",
      working_title: "Titre secondaire ignoré si titre présent",
      status: "draft",
      period: { display: "Crise de Messine", start_year_bce: 265, end_year_bce: 264, chronology_note: "Vérifier la transition." },
      logline: "Un marchand transmet des renseignements à Rome.",
      objective: "Présenter les deux puissances.",
      synopsis: { short: "Résumé bref.", detailed: "Résumé détaillé.", source_text: "Source à vérifier." },
      core_story: { premise: "Prémisse.", central_conflict: "Conflit central.", dramatic_question: "Question dramatique ?", ending_hook: "Un rapport quitte Carthage." },
      camps: [{ name: "Rome", characters: [{ name: "Appius Claudius", role: "Responsable politique", importance: "principal", historical_status: "historical" }] }],
      synchronized_events: [{ title: "Préparation romaine", objective: "Préparer une action.", actions: ["Réunir les responsables"], locations: ["Rome", "Curie"], spices: ["Espionnage"], consequence: "Rome obtient des renseignements.", continuity: "À poursuivre." }],
      spices_selected: [{ name: "Espion sous couverture", category: "espionnage", purpose: "Créer un réseau." }],
      locations: [{ name: "Rome", type: "city", camp_id: "rome", purpose: "Centre politique." }],
      historical_review: [{ topic: "Chronologie", note: "À valider.", status: "to_verify" }],
      continuity: { next_episode_hooks: ["Hamilcar reçoit un rapport."] },
      visual_assets: { images: [{ asset_id: "IMG-01", status: "to_create" }] },
      scenes: [{ scene_code: "S1E01-SC01" }],
    },
  }));

  assert.equal(result.sourceFormat, "carthago.episode-import");
  assert.equal(result.fields.series, "1");
  assert.equal(result.fields.episodeNumber, 1);
  assert.equal(result.fields.title, "Les ombres de Messine");
  assert.equal(result.fields.status, "draft");
  assert.match(result.fields.synopsis, /Résumé détaillé\./);
  assert.match(result.fields.synopsis, /Prémisse\./);
  assert.match(result.fields.objective, /Question dramatique/);
  assert.match(result.fields.dates, /265–264/);
  assert.match(result.fields.events, /Réunir les responsables/);
  assert.match(result.fields.roles, /Appius Claudius — Responsable politique — Camp : Rome/);
  assert.equal(result.fields.locations.split("\n").filter((line) => line.startsWith("Rome")).length, 1);
  assert.match(result.fields.historicalNotes, /À valider/);
  assert.match(result.fields.fictionNotes, /Distinguer faits historiques et fiction : oui/);
  assert.match(result.fields.effects, /Espion sous couverture/);
  assert.match(result.fields.cliffhanger, /Hamilcar reçoit un rapport/);
  assert.equal("scenes" in result.fields, false);
  assert.equal("imageGallery" in result.fields, false);
  assert.equal("originalStory" in result.fields, false);

  const store = createDemoStore();
  const target = store.records.episodes.find((item) => item.series === "1" && item.episodeNumber === 1);
  const otherEpisodes = structuredClone(store.records.episodes.filter((item) => item.id !== target.id));
  const scenesBefore = structuredClone(store.records.scenes);
  const gallery = JSON.stringify(["https://example.test/existing-episode-image.jpg"]);
  const withExistingMedia = updateRecord(store, "episodes", target.id, { imageGallery: gallery, displayOrder: 27 });
  const applied = updateRecord(withExistingMedia, "episodes", target.id, result.fields);
  const updated = applied.records.episodes.find((item) => item.id === target.id);
  assert.equal(updated.title, "Les ombres de Messine");
  assert.equal(updated.imageGallery, gallery);
  assert.equal(updated.displayOrder, 27);
  assert.deepEqual(applied.records.episodes.filter((item) => item.id !== target.id), otherEpisodes);
  assert.deepEqual(applied.records.scenes, scenesBefore);
});

test("le TXT structuré remplit les mêmes rubriques et conserve le fichier source verbatim", () => {
  const source = [
    "Série : Série 1", "Numéro d’épisode : 1", "Titre : Les ombres de Messine", "Cycle narratif : Messana entre deux puissances",
    "Synopsis :", "La crise s’installe à Messine.", "Objectif dramatique :", "Présenter les deux puissances.",
    "Dates et périodes :", "264 av. J.-C. — crise de Messine", "Événements :", "Intervention romaine — à confirmer",
    "Personnages :", "Hamilcar — commandant", "Lieux :", "Messine", "Repères historiques :", "Contexte mamertin",
    "Fiction et dramatisation :", "Le marchand espion est fictif", "Effets et conséquences :", "La tension augmente",
    "Cliffhanger :", "Un rapport part vers Rome.", "Récit original :", "  Première ligne conservée.  ", "Deuxième ligne.", "",
  ].join("\r\n");
  const result = parseEpisodeStoryText(source);

  assert.equal(result.format, EPISODE_STORY_TEXT_FORMAT);
  assert.equal(result.structured, true);
  assert.deepEqual(result.fields, {
    originalStory: source,
    series: "1",
    episodeNumber: 1,
    title: "Les ombres de Messine",
    cycle: "Messana entre deux puissances",
    synopsis: "La crise s’installe à Messine.",
    objective: "Présenter les deux puissances.",
    dates: "264 av. J.-C. — crise de Messine",
    events: "Intervention romaine — à confirmer",
    roles: "Hamilcar — commandant",
    locations: "Messine",
    historicalNotes: "Contexte mamertin",
    fictionNotes: "Le marchand espion est fictif",
    effects: "La tension augmente",
    cliffhanger: "Un rapport part vers Rome.",
  });
});

test("le dossier Markdown joint mappe ses titres numérotés, ses sous-rubriques et les champs de production", () => {
  const source = [
    "### CARTHAGO — SÉRIE 1", "### ÉPISODE 3 — LE PIÈGE DU DÉTROIT", "![Image](https://example.test/photo.jpg)",
    "### 1\\. Résumé détaillé", "Résumé complet de l’épisode.",
    "### 2\\. Objectif dramatique", "Montrer le basculement vers la guerre.",
    "### 3\\. Récit original intégral — conservé tel quel", "Le texte original est une référence.",
    "### 4\\. Personnages et rôles", "### Rôles principaux — 2", "1. Hamilcar Barca — Carthage", "2. Appius Claudius — Rome",
    "### Deuxièmes rôles", "* Sophon — informateur.", "### 5\\. Lieux et emplacements", "* Messine.", "### 6\\. Dates et périodes", "* Cadre historique : 264 av. J.-C.",
    "### 7\\. Événements — 15 points essentiels", "* Arrivée de la flotte romaine.",
    "### 8\\. Épices dramatiques", "* Espionnage.", "### 9\\. Repères historiques", "* La guerre commence en 264.",
    "### 10\\. Fiction / dramatisation", "* La scène privée est inventée.", "### 11\\. Effets / conséquences", "* Rome contrôle Messine.",
    "### 12\\. Fin / relais vers la suite", "Les consuls prennent le commandement.",
    "### 13\\. Images et bande-annonce", "* Image principale : les légions encerclent le camp.", "* Titre de bande-annonce : Le Piège du détroit.", "* Durée prévue : 30 secondes.", "* Journées de tournage : à déterminer.",
    "### 14\\. Éléments complémentaires de civilisation et de production", "| Religions | Tanit, Baal et rites |",
  ].join("\n");
  const result = parseEpisodeStoryText(source);

  assert.equal(result.structured, true);
  assert.equal(result.fields.series, "1");
  assert.equal(result.fields.episodeNumber, 3);
  assert.equal(result.fields.title, "LE PIÈGE DU DÉTROIT");
  assert.match(result.fields.synopsis, /Résumé complet/);
  assert.match(result.fields.objective, /basculement vers la guerre/);
  assert.match(result.fields.roles, /Hamilcar Barca/);
  assert.match(result.fields.roles, /Sophon/);
  assert.match(result.fields.locations, /Messine/);
  assert.match(result.fields.dates, /264 av\. J\.-C\./);
  assert.match(result.fields.events, /Arrivée de la flotte/);
  assert.match(result.fields.dramaticSpices, /Espionnage/);
  assert.doesNotMatch(result.fields.effects, /Espionnage/);
  assert.match(result.fields.effects, /Rome contrôle Messine/);
  assert.match(result.fields.historicalNotes, /La guerre commence/);
  assert.match(result.fields.historicalNotes, /Tanit/);
  assert.match(result.fields.fictionNotes, /inventée/);
  assert.match(result.fields.cliffhanger, /prennent le commandement/);
  assert.equal(result.fields.imageAlt, "les légions encerclent le camp.");
  assert.equal(result.fields.trailerTitle, "Le Piège du détroit.");
  assert.equal(result.fields.durationMinutes, 0.5);
  assert.equal(result.fields.shootingDay, "à déterminer.");
  assert.equal(result.fields.originalStory, source);
  assert.equal("imageGallery" in result.fields, false, "une image externe de Markdown n’est pas prise à tort pour un téléversement média");
});

test("le format Markdown gras réellement enregistré pour l’épisode 4 mappe le récit, le fil conducteur et le tableau des rôles", () => {
  const source = [
    "Bro, cette nouvelle partie devient l’épisode de préparation de la guerre d’Agrigente.",
    "Le fil conducteur sera clair : **Rome avance sur terre et Carthage mobilise sa flotte.**",
    "# **ÉPISODE — LES LOUPS DE CARTHAGE**",
    "## **Résumé détaillé complet**",
    "Après plusieurs semaines de campagne, Hiéron II conclut une alliance avec Rome.",
    "### **Rome construit sa puissance terrestre**",
    "Les consuls consolident les routes et préparent leur progression vers Agrigente.",
    "### **Carthage prépare sa revanche**",
    "Hannibal Gisco recrute des mercenaires pour défendre les positions carthaginoises.",
    "**L’épisode s’achève sur deux images parallèles :**",
    "- Les légions romaines se mettent en marche vers Agrigente.",
    "- Les navires carthaginois chargent les troupes et les provisions.",
    "## **Personnages et rôles à maintenir au premier plan**",
    "| Personnage | Camp | Fonction dans cet épisode |",
    "| ---------------- | -------- | ------------------------- |",
    "| Hamilcar Barca | Carthage | Prépare la défense de la cité |",
    "| Hannibal Gisco | Carthage | Organise le recrutement |",
    "## **Points de continuité à verrouiller**",
    "Hanno le général et Hannon le suffète sont deux personnages distincts.",
    "## **Images de référence pour cet épisode**",
    "[Une référence visuelle](https://example.test/image.jpg)",
    "Repère historique de production : l’alliance de Hiéron II et la campagne d’Agrigente appartiennent à la première guerre punique.",
  ].join("\n");
  const result = parseEpisodeStoryText(source);

  assert.equal(result.structured, true);
  assert.equal(result.fields.title, "LES LOUPS DE CARTHAGE");
  assert.match(result.fields.objective, /Rome avance sur terre/);
  assert.match(result.fields.synopsis, /Hiéron II conclut une alliance/);
  assert.match(result.fields.synopsis, /progression vers Agrigente/);
  assert.doesNotMatch(result.fields.synopsis, /Hamilcar Barca/);
  assert.match(result.fields.roles, /Hamilcar Barca — Carthage — Prépare la défense/);
  assert.match(result.fields.roles, /Hannibal Gisco — Carthage/);
  assert.doesNotMatch(result.fields.roles, /\|[- ]+\|/);
  assert.match(result.fields.cliffhanger, /légions romaines se mettent en marche/);
  assert.match(result.fields.cliffhanger, /deux personnages distincts/);
  assert.match(result.fields.historicalNotes, /première guerre punique/);
  assert.equal(result.fields.originalStory, source);
  assert.equal("imageGallery" in result.fields, false);
});

test("le TXT complet réel de l’épisode 4 remplit personnages, lieux, période, événements, histoire, fiction, effets et fin", () => {
  const source = readFileSync(new URL("./fixtures/episode-4-original.txt", import.meta.url), "utf8");
  const result = parseEpisodeStoryText(source);

  assert.equal(result.fields.originalStory, source);
  assert.match(result.fields.roles, /Hamilcar Barca — Carthage/);
  assert.match(result.fields.roles, /La servante infiltrée — Carthage/);
  assert.match(result.fields.locations, /Agrigente/);
  assert.match(result.fields.locations, /Syracuse/);
  assert.match(result.fields.locations, /Afrique du Nord/);
  assert.match(result.fields.dates, /Première guerre punique — phase initiale/);
  assert.match(result.fields.events, /Rome construit sa puissance terrestre/);
  assert.match(result.fields.events, /Les premières attaques contre les positions romaines/);
  assert.match(result.fields.historicalNotes, /50 000 combattants/);
  assert.match(result.fields.fictionNotes, /éléments de dramatisation/);
  assert.match(result.fields.effects, /change l['’]équilibre militaire/);
  assert.match(result.fields.effects, /attaques provoquent des représailles/);
  assert.match(result.fields.cliffhanger, /les légions se mettent en marche vers Agrigente/);
});

test("les libellés TXT reprenant les noms exacts des champs du formulaire sont reconnus", () => {
  const source = [
    "Personnages / rôles", "Hamilcar — commandant",
    "**Lieux / emplacements**", "Carthage",
    "Dates / périodes", "264 av. J.-C.",
    "Événements", "Alliance conclue.",
    "Repères historiques", "Première guerre punique.",
    "**Fiction / dramatique**", "Servante infiltrée fictive.",
    "Effets / conséquences", "L’alliance modifie le rapport de force.",
    "Fin / relais vers la suite", "Les armées marchent vers Agrigente.",
  ].join("\n");
  const result = parseEpisodeStoryText(source);

  assert.equal(result.fields.roles, "Hamilcar — commandant");
  assert.equal(result.fields.locations, "Carthage");
  assert.equal(result.fields.dates, "264 av. J.-C.");
  assert.equal(result.fields.events, "Alliance conclue.");
  assert.equal(result.fields.historicalNotes, "Première guerre punique.");
  assert.equal(result.fields.fictionNotes, "Servante infiltrée fictive.");
  assert.equal(result.fields.effects, "L’alliance modifie le rapport de force.");
  assert.equal(result.fields.cliffhanger, "Les armées marchent vers Agrigente.");
});

test("un TXT libre est accepté et conservé intégralement sans inventer de catégories", () => {
  const source = "  Récit libre sans étiquette.\r\nUne seconde ligne, inchangée.\n";
  const result = parseEpisodeStoryText(source);
  assert.equal(result.structured, false);
  assert.deepEqual(result.fields, { originalStory: source });
});

test("le TXT vide et les rubriques de série ou numéro invalides sont refusés", () => {
  assert.throws(() => parseEpisodeStoryText(" \r\n "), /vide/);
  assert.throws(() => parseEpisodeStoryText("Série : Série 8"), /rubrique « Série »/);
  assert.throws(() => parseEpisodeStoryText("Numéro d’épisode : premier"), /entier positif/);
});

test("les champs absents ou nuls ne sont pas proposés et un JSON ne peut pas importer des scènes ou médias", () => {
  const result = parseEpisodeStoryJson(JSON.stringify({
    format: EPISODE_STORY_FORMAT,
    episode: { title: "Titre", originalStory: "Texte intact", dates: [], events: [], characters: [], locations: [], effects: [], imageGallery: ["https://example.com/a.jpg"], displayOrder: 999, scenes: [{ sceneCode: "S1E1-SC1" }] },
  }));
  assert.deepEqual(result.fields, { title: "Titre", originalStory: "Texte intact" });
  assert.equal("imageGallery" in result.fields, false);
  assert.equal("displayOrder" in result.fields, false);
  assert.equal("scenes" in result.fields, false);
});

test("les JSON invalides, mauvais formats, numéros non entiers et séries inconnues sont refusés", () => {
  assert.throws(() => parseEpisodeStoryJson("{broken"), /JSON valide/);
  assert.throws(() => parseEpisodeStoryJson(JSON.stringify({ format: "backup-v1", episode: { title: "x" } })), /Format non reconnu/);
  assert.throws(() => parseEpisodeStoryJson(sample({ episodeNumber: 1.5 })), /entier positif/);
  assert.throws(() => parseEpisodeStoryJson(sample({ series: "Série 8" })), /series/);
  assert.throws(() => parseEpisodeStoryJson(JSON.stringify({ format: EPISODE_STORY_FORMAT, episode: {} })), /aucun champ/);
});

test("l’application des valeurs proposées conserve les médias, l’ordre, les autres épisodes et toutes les scènes", () => {
  const store = createDemoStore();
  const target = store.records.episodes.find((episode) => episode.series === "2" && episode.episodeNumber === 7);
  const original = structuredClone(target);
  const otherEpisodes = structuredClone(store.records.episodes.filter((episode) => episode.id !== target.id));
  const scenesBefore = structuredClone(store.records.scenes);
  const gallery = JSON.stringify(["https://example.com/existing-image.jpg"]);
  const withGallery = updateRecord(store, "episodes", target.id, { imageGallery: gallery, displayOrder: 12 });
  const result = parseEpisodeStoryJson(sample({ originalStory: "Récit source conservé." }));
  const next = updateRecord(withGallery, "episodes", target.id, result.fields);
  const updated = next.records.episodes.find((episode) => episode.id === target.id);

  assert.equal(updated.title, "Un titre de test");
  assert.equal(updated.originalStory, "Récit source conservé.");
  assert.equal(updated.imageGallery, gallery);
  assert.equal(updated.displayOrder, 12);
  assert.deepEqual(next.records.episodes.filter((episode) => episode.id !== target.id), otherEpisodes);
  assert.deepEqual(next.records.scenes, scenesBefore);
  assert.equal(original.title, target.title);
  assert.equal(sanitizePublicRecord("episodes", updated).originalStory, "Récit source conservé.");
  assert.equal(sanitizePublicRecord("episodes", updated).events, "Événement de test — Conséquence narrative — incertain");
});

test("le parcours TXT → fiche sauvegardée → projection publique conserve toutes les catégories et les récits longs", () => {
  const longText = `Récit original intégral :\n${"Le récit se poursuit sans être tronqué. ".repeat(650)}`;
  const source = [
    "Série : Série 1", "Numéro d’épisode : 2", "Titre : Épisode TXT de contrôle", "Cycle narratif : Cycle de contrôle",
    "Synopsis :", "Résumé conservé.", "Objectif dramatique :", "Objectif conservé.", "Dates et périodes :", "264 av. J.-C.",
    "Événements :", "La traversée commence.", "Personnages :", "Hamilcar — général", "Lieux :", "Messine",
    "Repères historiques :", "Intervention romaine.", "Fiction et dramatisation :", "Scène privée inventée.",
    "Effets et conséquences :", "La tension augmente.", "Cliffhanger :", "Les navires approchent.", longText,
  ].join("\n");
  const parsed = parseEpisodeStoryText(source);
  const store = createDemoStore();
  const target = store.records.episodes.find((episode) => episode.series === "1" && episode.episodeNumber === 2);
  const merged = updateRecord(store, "episodes", target.id, parsed.fields).records.episodes.find((episode) => episode.id === target.id);
  const saved = validateRecord("episodes", merged);
  const published = sanitizePublicRecord("episodes", saved);

  for (const key of ["title", "cycle", "synopsis", "objective", "originalStory", "roles", "locations", "dates", "events", "historicalNotes", "fictionNotes", "effects", "cliffhanger"]) {
    assert.equal(published[key], saved[key], `${key} doit être conservé à travers la validation et la projection publique`);
  }
  assert.ok(published.originalStory.length > 20_000);
  assert.equal(published.originalStory, source);
});
