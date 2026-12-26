// Lecture déterministe (sans IA) d'une fiche épisode au format de la
// « Norme officielle — Fiche épisode » v1.0 de Carthago One.
// Chaque rubrique de la norme va dans son champ du formulaire. Rien n'est
// résumé ni réécrit : les valeurs sont reprises telles quelles, mises en
// lignes (une par personnage, lieu, date, événement, épice…).

export const EPISODE_NORM_FORMAT = "carthago-episode-norme-v1";

const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const hasValue = (value) => value !== undefined && value !== null && !(typeof value === "string" && !value.trim()) && !(Array.isArray(value) && !value.length);

function fold(key) {
  return String(key).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "");
}

// Retrouve une clé quelle que soit son écriture (accents, majuscules, _ ou -).
function pick(object, names, used) {
  if (!isObject(object)) return undefined;
  const wanted = names.map(fold);
  for (const key of Object.keys(object)) {
    if (wanted.includes(fold(key))) {
      used?.add(key);
      return object[key];
    }
  }
  return undefined;
}

function text(value) {
  if (!hasValue(value)) return "";
  if (Array.isArray(value)) return value.map(text).filter(Boolean).join(", ");
  if (isObject(value)) return Object.values(value).map(text).filter(Boolean).join(", ");
  if (typeof value === "boolean") return value ? "oui" : "non";
  return String(value).trim();
}

// Un élément d'une liste : les parties principales séparées par « — »,
// puis chaque détail sous la forme « Libellé : valeur ».
function formatItem(item, main, details) {
  if (!isObject(item)) return text(item);
  const used = new Set();
  const head = main.map((names) => text(pick(item, names, used))).filter(Boolean).join(" — ");
  const extra = details.map(([label, names]) => {
    const value = text(pick(item, names, used));
    return value ? `${label} : ${value}` : "";
  }).filter(Boolean);
  // Une clé imprévue n'est pas perdue : elle est gardée avec son nom.
  for (const [key, value] of Object.entries(item)) {
    if (used.has(key) || !hasValue(value)) continue;
    const valueText = text(value);
    if (valueText) extra.push(`${key} : ${valueText}`);
  }
  return [head, ...extra].filter(Boolean).join(" · ");
}

function lines(value, main, details) {
  if (!hasValue(value)) return "";
  const list = Array.isArray(value) ? value : (isObject(value) ? [value] : String(value).split(/\r?\n/));
  return list.map((item) => formatItem(item, main, details).replace(/\s*\n\s*/g, " ")).map((line) => line.trim()).filter(Boolean).join("\n");
}

// Texte libre, ou objet découpé en sous-rubriques « Libellé : valeur ».
function block(value, labels = []) {
  if (!hasValue(value)) return "";
  if (typeof value === "string") return value.trim();
  if (Array.isArray(value)) return value.map((item) => block(item, labels)).filter(Boolean).join("\n");
  if (!isObject(value)) return text(value);
  const used = new Set();
  const parts = labels.map(([label, names]) => {
    const part = pick(value, names, used);
    if (!hasValue(part)) return "";
    const body = Array.isArray(part) ? part.map(text).filter(Boolean).join("\n") : text(part);
    return body ? `${label} : ${body}` : "";
  }).filter(Boolean);
  for (const [key, part] of Object.entries(value)) {
    if (used.has(key) || !hasValue(part)) continue;
    parts.push(`${key} : ${Array.isArray(part) ? part.map(text).join("\n") : text(part)}`);
  }
  return parts.join("\n");
}

const STATUS_BY_LABEL = new Map([
  ["brouillon", "draft"], ["draft", "draft"],
  ["aplanifier", "planned"], ["planned", "planned"],
  ["enpreparation", "in_preparation"], ["inpreparation", "in_preparation"],
  ["encours", "in_progress"], ["inprogress", "in_progress"],
  ["enrevision", "in_review"], ["inreview", "in_review"],
  ["avalider", "to_validate"], ["tovalidate", "to_validate"],
  ["pretvalide", "ready"], ["pret", "ready"], ["ready", "ready"],
  ["bloque", "blocked"], ["blocked", "blocked"],
  ["entournage", "shooting"], ["shooting", "shooting"],
  ["enpostproduction", "postproduction"], ["postproduction", "postproduction"],
  ["termine", "done"], ["done", "done"],
  ["archive", "archived"], ["archived", "archived"],
]);

export function normStatus(value) {
  return STATUS_BY_LABEL.get(fold(text(value))) || null;
}

export function normSeries(value) {
  const raw = text(value);
  if (!raw) return null;
  if (["1", "2", "3"].includes(raw)) return raw;
  const match = raw.match(/s[eé]rie\s*([1-3])\b/i) || raw.match(/^([1-3])\b/);
  if (match) return match[1];
  const folded = fold(raw);
  if (folded.includes("deuxgeants") || folded.includes("merdisputee")) return "1";
  if (folded.includes("barcides") || folded.includes("routedhannibal")) return "2";
  if (folded.includes("dernierecite")) return "3";
  return null;
}

function number(value) {
  const match = text(value).replace(",", ".").match(/\d+(?:\.\d+)?/);
  return match ? Number(match[0]) : null;
}

// Clés de premier niveau reconnues par la norme (et leurs variantes).
const SECTIONS = {
  identification: ["identification", "identificationdelepisode", "episode", "administratif"],
  synopsis: ["resumeDetaille", "resume", "synopsis"],
  objective: ["objectifDramatique", "objectif", "objective"],
  originalStory: ["recitOriginal", "recitOriginalIntegral", "originalStory", "recit"],
  roles: ["personnages", "personnagesRoles", "roles", "characters"],
  locations: ["lieux", "lieuxEmplacements", "emplacements", "locations"],
  dates: ["dates", "datesPeriodes", "periodes", "chronologie"],
  events: ["evenements", "events"],
  dramaticSpices: ["epices", "epicesDramatiques", "dramaticSpices"],
  historicalNotes: ["reperesHistoriques", "repereshistoriques", "historicalReferences", "historicalNotes"],
  fictionNotes: ["fiction", "fictionDramatisation", "dramatisation", "fictionalElements", "fictionNotes"],
  effects: ["effets", "consequences", "effetsConsequences", "effects"],
  cliffhanger: ["fin", "finRelais", "finRelaisVersLaSuite", "relais", "cliffhanger"],
  image: ["imagePrincipale", "image"],
  trailer: ["bandeAnnonce", "trailer"],
  production: ["dureeEtTournage", "production", "tournage"],
  duration: ["dureePrevue", "duree", "durationMinutes"],
  shooting: ["journeesTournage", "journeesDeTournage", "shootingDay"],
};
const IGNORED_TOP = ["format", "version", "norme", "$schema", "commentaire", "notes", "galerie", "relations", "relationsModules", "historique", "sauvegarde", "controleQualite"];
const IDENTITY_KEYS = { series: ["serie", "espaceDeSerie", "series"], title: ["titre", "titreDeLepisode", "title"], episodeNumber: ["numero", "numeroDansLaSerie", "episodeNumber"], status: ["etat", "etatDeProduction", "status"], cycle: ["cycle", "cycleNarratif"] };

export function looksLikeNormEpisode(parsed) {
  if (!isObject(parsed)) return false;
  if (parsed.format === EPISODE_NORM_FORMAT) return true;
  const body = isObject(parsed.fiche) ? parsed.fiche : parsed;
  const keys = Object.keys(body).map(fold);
  const normKeys = ["identification", "resumedetaille", "objectifdramatique", "recitoriginal", "personnages", "lieux", "evenements", "epices", "repereshistoriques", "finrelais"];
  return normKeys.filter((key) => keys.includes(key)).length >= 2;
}

export function parseNormEpisodeJson(parsed) {
  const body = isObject(parsed.fiche) ? parsed.fiche : parsed;
  const fields = {};
  const notes = [];
  const recognized = new Set();
  const used = new Set();
  const get = (section) => {
    const value = pick(body, SECTIONS[section], used);
    if (hasValue(value)) recognized.add(section);
    return value;
  };

  // 2. Identification (dans « identification » ou au premier niveau).
  const identity = get("identification");
  const idSource = isObject(identity) ? identity : {};
  const idUsed = new Set();
  const idValue = (key) => pick(idSource, IDENTITY_KEYS[key], idUsed) ?? pick(body, IDENTITY_KEYS[key], used);
  const series = idValue("series");
  if (hasValue(series)) {
    const value = normSeries(series);
    if (value) fields.series = value;
    else notes.push(`Espace de série non reconnu : « ${text(series)} » (attendu : Série 1, 2 ou 3).`);
  }
  const title = text(idValue("title"));
  if (title) {
    if (/^[ée]pisode\s*\d+$/i.test(title)) notes.push("Titre générique (« Épisode N ») : la norme demande un titre identifiable.");
    fields.title = title;
  }
  const numberValue = idValue("episodeNumber");
  if (hasValue(numberValue)) {
    const value = Number(text(numberValue).match(/\d+/)?.[0]);
    if (Number.isInteger(value) && value > 0) fields.episodeNumber = value;
    else notes.push(`Numéro dans la série non reconnu : « ${text(numberValue)} ».`);
  }
  const statusValue = idValue("status");
  if (hasValue(statusValue)) {
    const value = normStatus(statusValue);
    if (value) fields.status = value;
    else notes.push(`État de production non reconnu : « ${text(statusValue)} ».`);
  }
  const cycle = text(idValue("cycle"));
  if (cycle) fields.cycle = cycle;
  for (const key of Object.keys(idSource)) if (!idUsed.has(key) && hasValue(idSource[key])) notes.push(`Clé non reconnue dans « identification » : ${key}.`);

  // 3–5. Résumé, objectif, récit original (conservé à l'identique).
  const synopsis = block(get("synopsis"), [["Situation initiale", ["situationInitiale"]], ["Déclencheur", ["declencheur", "declencheurPrincipal"]], ["Développement", ["developpement", "developpementDesIntrigues"]], ["Pressions et conflits", ["pressions", "pressionsEtConflits"]], ["Événement central", ["evenementCentral"]], ["Réactions", ["reactions", "reactionsDesCamps"]], ["Conséquences", ["consequences"]], ["Situation finale", ["situationFinale", "ouverture"]]]);
  if (synopsis) fields.synopsis = synopsis;
  const objective = block(get("objective"), [["Changement principal", ["changementPrincipal"]], ["Conflit central", ["conflitCentral"]], ["Enjeux humains", ["enjeuxHumains"]], ["Enjeux", ["enjeux", "enjeuxMilitaires", "enjeuxPolitiques"]], ["Évolution des personnages", ["evolutionPersonnages", "evolutionDesPersonnages"]], ["Ce que le spectateur doit comprendre", ["spectateur", "ceQueLeSpectateurDoitComprendre"]], ["Conséquence pour la suite", ["consequenceSuite", "consequencePourLaSuite"]]]);
  if (objective) fields.objective = objective;
  const original = get("originalStory");
  if (hasValue(original)) {
    if (typeof original === "string") fields.originalStory = original; // jamais retouché
    else notes.push("« recitOriginal » doit être un texte : il n’a pas été importé.");
  }

  // 6–10. Personnages, lieux, dates, événements, épices : une ligne par élément.
  const roles = lines(get("roles"), [["nom", "identite", "name"], ["camp", "faction"], ["fonction", "role"], ["categorie", "categorieDeRole"], ["statut", "statutHistorique", "historiqueOuFictif"]], [["Objectif", ["objectif", "objectifDansLepisode"]], ["Actions", ["actions", "actionsPrincipales"]], ["Relations", ["relations"]], ["Présence", ["presence"]], ["Début", ["etatDebut", "etatAuDebut"]], ["Évolution", ["evolution"]], ["Fin", ["etatFin", "etatALaFin"]]]);
  if (roles) fields.roles = roles;
  const locations = lines(get("locations"), [["nom", "name"], ["categorie"], ["villeOuTerritoire", "ville", "territoire"], ["region", "pays", "regionHistorique"]], [["Description", ["description"]], ["Contrôlé par", ["campControlant", "controlePar"]], ["État historique", ["etatHistorique"]], ["Reconstitution", ["etatFictif", "reconstitue"]], ["Fonction dramatique", ["fonctionDramatique"]], ["Scènes", ["scenes", "scenesAssociees"]]]);
  if (locations) fields.locations = locations;
  const dates = lines(get("dates"), [["date", "annee"], ["saison"], ["mois"], ["jour"], ["periode", "periodeApproximative"]], [["Durée", ["duree"]], ["Événement", ["evenement", "contexte"]], ["Statut", ["statut"]], ["Incertaine", ["incertaine", "incertitude"]], ["Note", ["note"]]]);
  if (dates) fields.dates = dates;
  const events = lines(get("events"), [["titre", "title", "nom"], ["description"]], [["Date", ["date", "periode"]], ["Lieu", ["lieu"]], ["Personnages", ["personnages", "personnagesImpliques"]], ["Camp", ["camp"]], ["Catégorie", ["categorie", "nature"]], ["Importance", ["importance", "importanceNarrative"]], ["Conséquence immédiate", ["consequenceImmediate"]], ["Conséquence future", ["consequenceFuture"]], ["Scènes", ["scenes"]], ["Référence historique", ["referenceHistorique"]], ["Statut", ["statut"]]]);
  if (events) fields.events = events;
  const spices = lines(get("dramaticSpices"), [["nom", "epice", "name"], ["categorie"]], [["Description", ["description"]], ["Personnages", ["personnages"]], ["Événement", ["evenement", "evenementAssocie"]], ["Scène", ["scene"]], ["Intensité", ["intensite"]], ["Conséquence", ["consequence"]]]);
  if (spices) fields.dramaticSpices = spices;

  // 11–14. Repères historiques, fiction, effets, fin.
  const history = lines(get("historicalNotes"), [["sujet", "subject"], ["explication", "description"]], [["Date", ["date"]], ["Source", ["source", "sources"]], ["Fiabilité", ["fiabilite", "degreDeCertitude", "certitude"]], ["Utilisation", ["utilisation", "utilisationDansLepisode"]], ["Écart", ["ecart", "ecartDramatique"]]]);
  if (history) fields.historicalNotes = history;
  const fiction = lines(get("fictionNotes"), [["element", "type"], ["description"]], [["Justification", ["justification", "justificationDramatique"]], ["Rapport avec l’histoire", ["rapportAvecLhistoire", "rapportHistoire"]], ["Écart historique", ["ecart", "ecartHistorique"]], ["Personnages", ["personnages"]]]);
  if (fiction) fields.fictionNotes = fiction;
  const effectsValue = get("effects");
  const effects = isObject(effectsValue)
    ? block(effectsValue, [["Militaires", ["militaires"]], ["Politiques", ["politiques"]], ["Économiques", ["economiques"]], ["Sociales", ["sociales"]], ["Personnelles", ["personnelles"]], ["Stratégiques", ["strategiques"]]])
    : lines(effectsValue, [["consequence", "effet", "description"]], [["Catégorie", ["categorie"]], ["Événement", ["evenement"]]]);
  if (effects) fields.effects = effects;
  const ending = block(get("cliffhanger"), [["Où se termine l’épisode", ["ouSeTermine", "lieuDeFin"]], ["Situation des camps", ["situationCamps", "situationDesCamps"]], ["Personnages qui ont changé", ["personnagesChanges"]], ["Conflits ouverts", ["conflitsOuverts"]], ["Annonces", ["evenementsAnnonces", "annonces"]], ["Départ de l’épisode suivant", ["departSuivant", "situationDeDepart"]], ["Type de fin", ["type", "typeDeFin"]]]);
  if (ending) fields.cliffhanger = ending;

  // 15–18. Image, bande-annonce, durée, tournage (les URL ne sont jamais importées).
  const image = get("image");
  if (hasValue(image)) {
    const imageText = isObject(image)
      ? formatItem(Object.fromEntries(Object.entries(image).filter(([key]) => !/^(url|lien|fichier|src)$/i.test(fold(key)))), [["description"]], [["Sujet", ["sujet", "sujetPrincipal"]], ["Personnages", ["personnages", "personnagesVisibles"]], ["Lieu", ["lieu"]], ["Période", ["periode"]], ["Camp", ["camp"]], ["Fonction", ["fonction"]]])
      : text(image);
    if (imageText) fields.imageAlt = imageText.slice(0, 300);
    if (isObject(image) && Object.keys(image).some((key) => /^(url|lien|fichier|src)$/i.test(fold(key)))) notes.push("L’URL de l’image n’est pas importée : téléverse l’image dans la fiche.");
  }
  const trailer = get("trailer");
  if (hasValue(trailer)) {
    const trailerTitle = isObject(trailer) ? text(pick(trailer, ["titre", "title"])) : text(trailer);
    if (trailerTitle) fields.trailerTitle = trailerTitle.slice(0, 300);
    if (isObject(trailer)) {
      const rest = Object.keys(trailer).filter((key) => !["titre", "title"].includes(fold(key)) && hasValue(trailer[key]));
      if (rest.length) notes.push(`Bande-annonce : ${rest.join(", ")} non importé(s) (le formulaire n’a que le titre).`);
    }
  }
  const production = get("production");
  const productionSource = isObject(production) ? production : {};
  const duration = get("duration") ?? pick(productionSource, ["dureePrevue", "duree"]);
  if (hasValue(duration)) {
    const minutes = number(duration);
    if (minutes) fields.durationMinutes = minutes;
  }
  const shooting = get("shooting") ?? pick(productionSource, ["journeesTournage", "journeesDeTournage", "journees"]);
  if (hasValue(shooting)) fields.shootingDay = block(shooting).replace(/\n/g, " · ").slice(0, 300);

  const unrecognized = Object.keys(body).filter((key) => !used.has(key) && !IGNORED_TOP.map(fold).includes(fold(key)) && hasValue(body[key]) && !(isObject(parsed.fiche) && key === "fiche"));
  for (const key of unrecognized) notes.push(`Rubrique non reconnue (non importée) : ${key}.`);
  if (!Object.keys(fields).length) throw new Error("Le fichier ne contient aucune rubrique de la norme Fiche épisode.");
  return { fields, recognized: [...recognized], notes, unrecognized };
}
