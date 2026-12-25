import { SERIES, EPISODES, CHARACTERS, SOURCES } from "./content.js";
import { INITIAL_COSTUMES, INITIAL_RESEARCH, INITIAL_SHIPS, INITIAL_UNITS } from "./production-inventory.js";
import { INITIAL_WEAPON_REFERENCES } from "./weapon-visuals.js";
import { SCENE_BREAKDOWN_SOURCE } from "./scene-breakdowns.js";
import { SERIES_ONE_CAST } from "./series-one-cast.js";

export const STORAGE_KEY = "carthago-one.production.v1";
export const SCHEMA_VERSION = 1;
export const PRODUCTION_SEED_VERSION = 5;

// Norme officielle « Fiche épisode » v1.0, §2.4 : 12 états normalisés.
// Les anciennes valeurs (draft, planned, in_progress, ready, blocked, done, archived) restent valides.
const workflowOptions = [
  { value: "draft", fr: "Brouillon", en: "Draft" },
  { value: "planned", fr: "À planifier", en: "To schedule" },
  { value: "in_preparation", fr: "En préparation", en: "In preparation" },
  { value: "in_progress", fr: "En cours", en: "In progress" },
  { value: "in_review", fr: "En révision", en: "In review" },
  { value: "to_validate", fr: "À valider", en: "Awaiting approval" },
  { value: "ready", fr: "Prêt validé", en: "Ready / approved" },
  { value: "blocked", fr: "Bloqué", en: "Blocked" },
  { value: "shooting", fr: "En tournage", en: "Shooting" },
  { value: "postproduction", fr: "En postproduction", en: "In post-production" },
  { value: "done", fr: "Terminé", en: "Complete" },
  { value: "archived", fr: "Archivé", en: "Archived" },
];

export const WORKFLOW_STATUS_VALUES = Object.freeze(workflowOptions.map(({ value }) => value));

const scopeOptions = [
  { value: "1", fr: "Série 1 · La mer disputée", en: "Series 1 · The Disputed Sea" },
  { value: "2", fr: "Série 2 · La route d’Hannibal", en: "Series 2 · Hannibal’s Road" },
  { value: "3", fr: "Série 3 · La dernière cité", en: "Series 3 · The Last City" },
  { value: "shared", fr: "Bibliothèque historique partagée", en: "Shared historical library" },
];

const historyOptions = [
  { value: "attested", fr: "Attesté", en: "Attested" },
  { value: "debated", fr: "Débattu / incertain", en: "Debated / uncertain" },
  { value: "reconstruction", fr: "Reconstitution", en: "Reconstruction" },
  { value: "fiction", fr: "Fiction de série", en: "Series fiction" },
  { value: "to_review", fr: "À vérifier", en: "To review" },
];

const safetyOptions = [
  { value: "not_checked", fr: "Non inspecté", en: "Not inspected" },
  { value: "awaiting", fr: "Validation requise", en: "Approval required" },
  { value: "approved", fr: "Validé", en: "Approved" },
  { value: "restricted", fr: "Accès restreint", en: "Restricted access" },
];

const field = (key, fr, en, type = "text", options = null, required = false) => ({
  key,
  label: { fr, en },
  type,
  options,
  required,
});

const seriesField = field("series", "Espace de série", "Series workspace", "select", scopeOptions, true);
const statusField = field("status", "État de production", "Production status", "select", workflowOptions, true);
const historyField = field("historicalStatus", "Statut historique", "Historical status", "select", historyOptions);

function moduleDef(id, label, description, titleField, fields, listFields = []) {
  const mediaFields = [...fields];
  const imageFieldIndex = mediaFields.findIndex((item) => item.key === "imageUrl");
  if (imageFieldIndex >= 0) mediaFields[imageFieldIndex] = { ...mediaFields[imageFieldIndex], type: "media-image" };
  else mediaFields.push(field("imageUrl", "Image principale — URL ou téléversement", "Main image — URL or upload", "media-image"));
  if (!mediaFields.some((item) => item.key === "imageAlt")) mediaFields.push(field("imageAlt", "Description de l’image", "Image description"));
  const completeFields = [seriesField, ...mediaFields];
  if (!completeFields.some((item) => item.key === "status")) completeFields.push(statusField);
  return { id, label, description, titleField, fields: completeFields, listFields };
}

export const MODULES = [
  moduleDef("series", { fr: "Séries", en: "Series" }, { fr: "Trois espaces indépendants, chacun avec son arc, son format et ses jalons de production.", en: "Three independent workspaces, each with its own arc, format, and production milestones." }, "name", [
    field("name", "Titre de la série", "Series title", "text", null, true),
    field("historicalName", "Repère historique", "Historical reference"),
    field("years", "Période représentée", "Period represented"),
    field("logline", "Logline", "Logline", "textarea"),
    field("arc", "Arc de la série", "Series arc", "textarea"),
    field("targetEpisodes", "Épisodes prévus", "Planned episodes", "number"),
    field("targetMinutes", "Durée cible (min)", "Target runtime (min)", "number"),
    field("producerNotes", "Notes de production", "Production notes", "textarea"),
  ], ["historicalName", "years", "targetEpisodes"]),

  moduleDef("episodes", { fr: "Épisodes", en: "Episodes" }, { fr: "Fiches des 90 épisodes reliées à l’accueil public; seules les sessions administrateur peuvent les modifier.", en: "The 90 episode records power the public homepage; only an administrator session can edit them." }, "title", [
    field("title", "Titre", "Title", "text", null, true),
    field("episodeNumber", "Numéro dans la série", "Episode number", "number", null, true),
    { ...field("displayOrder", "Ordre d’affichage", "Display order", "number"), hidden: true },
    field("roles", "Personnages / rôles (un par ligne)", "Characters / roles (one per line)", "textarea"),
    field("locations", "Lieux / emplacements (un par ligne)", "Locations (one per line)", "textarea"),
    field("dates", "Dates / périodes", "Dates / periods", "textarea"),
    field("events", "Événements", "Events", "textarea"),
    field("dramaticSpices", "Épices dramatiques (une par ligne)", "Dramatic devices (one per line)", "textarea"),
    field("historicalNotes", "Repères historiques", "Historical grounding", "textarea"),
    field("fictionNotes", "Fiction / dramatisation", "Fiction / dramatization", "textarea"),
    field("effects", "Effets / conséquences", "Effects / consequences", "textarea"),
    field("cliffhanger", "Fin / relais vers la suite", "Ending / handoff to next episode", "textarea"),
    field("imageUrl", "Image principale — URL ou téléversement", "Main image — URL or upload", "media-image"),
    field("imageGallery", "Galerie de l’épisode — jusqu’à 10 images", "Episode image gallery — up to 10 images", "media-gallery"),
    field("imageAlt", "Description de l’image", "Image description", "text"),
    field("trailerUrl", "Bande-annonce — URL ou téléversement", "Trailer — URL or upload", "media-video"),
    field("trailerTitle", "Titre de la bande-annonce", "Trailer title", "text"),
    field("durationMinutes", "Durée prévue (min)", "Planned runtime (min)", "number"),
    field("shootingDay", "Journée(s) de tournage", "Shoot day(s)"),
    statusField,
    field("cycle", "Cycle narratif", "Story cycle"),
    field("synopsis", "Résumé détaillé", "Expanded synopsis", "textarea"),
    field("objective", "Objectif dramatique", "Dramatic objective", "textarea"),
    field("originalStory", "Récit original intégral — conservé tel quel", "Original story — kept verbatim", "textarea"),
  ], ["episodeNumber", "cycle", "objective"]),

  moduleDef("scenes", { fr: "Scènes", en: "Scenes" }, { fr: "Fiches de scène reliées aux départements, lieux, rôles, accessoires, costumes et validations.", en: "Scene breakdowns linked to departments, locations, roles, props, costumes, and approvals." }, "sceneCode", [
    field("sceneCode", "Code de scène", "Scene code", "text", null, true),
    field("episodeRef", "Épisode", "Episode reference"),
    field("sequence", "Séquence", "Sequence"),
    field("heading", "En-tête / description", "Heading / description", "textarea"),
    field("location", "Lieu / décor", "Location / set"),
    field("timeOfDay", "Moment", "Time of day"),
    field("estimatedMinutes", "Durée estimée (min)", "Estimated duration (min)", "number"),
    field("characters", "Personnages", "Characters", "textarea"),
    field("extras", "Figurants / unités", "Extras / units", "textarea"),
    field("departments", "Départements requis", "Required departments", "textarea"),
    field("sourceSceneNumber", "Numéro imprimé dans la source", "Printed source scene number", "number"),
    field("sourceRef", "Provenance précise dans le DOCX", "Exact DOCX source reference", "textarea"),
    field("sourceVariant", "État du repère source", "Source marker status", "select", [
      { value: "canonical", fr: "Repère de base — à vérifier", en: "Base marker — review" },
      { value: "source-number-reuse", fr: "Numéro réutilisé — variante à arbitrer", en: "Reused number — variant to resolve" },
    ]),
    field("alignmentNote", "Rattachement au synopsis", "Synopsis alignment", "textarea"),
    field("continuity", "Raccord / continuité", "Continuity notes", "textarea"),
    field("approvals", "Validations obligatoires", "Required approvals", "textarea"),
    field("safetyStatus", "Validation sécurité", "Safety approval", "select", safetyOptions),
  ], ["episodeRef", "location", "sourceRef"]),

  moduleDef("characters", { fr: "Personnages", en: "Characters" }, { fr: "Identité, camp, fonction, chronologie, apparence, costumes, accessoires, interprète et présence.", en: "Identity, side, function, chronology, appearance, costumes, props, performer, and availability." }, "name", [
    field("name", "Nom", "Name", "text", null, true),
    field("camp", "Camp / cité / faction", "Side / city / faction"),
    field("characterType", "Type de personnage", "Character type", "select", [
      { value: "historical", fr: "Historique", en: "Historical" },
      { value: "fictional", fr: "Fictionnel", en: "Fictional" },
      { value: "collective", fr: "Rôle collectif", en: "Collective role" },
    ]),
    field("roleLevel", "Niveau de rôle", "Role level", "select", [
      { value: "role_1", fr: "Rôle 1 · principal", en: "Role 1 · lead" },
      { value: "role_2", fr: "Rôle 2 · récurrent", en: "Role 2 · recurring" },
      { value: "role_3", fr: "Rôle 3 · soutien", en: "Role 3 · supporting" },
    ]),
    field("function", "Fonction narrative", "Narrative function"),
    field("rank", "Rang / statut", "Rank / status"),
    field("biography", "Biographie", "Biography", "textarea"),
    field("chronology", "Chronologie / trajectoire", "Chronology / arc", "textarea"),
    field("appearance", "Apparence / repères visuels", "Appearance / visual markers", "textarea"),
    field("costumeRefs", "Costumes", "Costume references", "textarea"),
    field("propWeaponRefs", "Accessoires / armes de scène", "Props / weapon props", "textarea"),
    field("performer", "Interprète pressenti", "Proposed performer"),
    field("availability", "Disponibilité", "Availability"),
    field("presence", "Épisodes / scènes", "Episodes / scenes", "textarea"),
    field("relations", "Liens structurants", "Key relationships", "textarea"),
    historyField,
    field("sourceNotes", "Sources / garde-fous", "Sources / continuity guardrails", "textarea"),
  ], ["camp", "function", "roleLevel", "characterType"]),

  moduleDef("casting", { fr: "Casting & figurants", en: "Cast & extras" }, { fr: "Affectations de casting, disponibilités et présences; éviter les données personnelles sensibles dans ce prototype.", en: "Casting assignments, availability, and attendance; avoid sensitive personal data in this prototype." }, "performer", [
    field("performer", "Nom d’usage / code casting", "Display name / casting code", "text", null, true),
    field("character", "Personnage / groupe", "Character / group"),
    field("kind", "Type", "Type"),
    field("roleDescription", "Description du rôle", "Role description", "textarea"),
    field("episodeRefs", "Épisodes / scènes affectés", "Assigned episodes / scenes", "textarea"),
    field("availability", "Disponibilités", "Availability", "textarea"),
    field("attendance", "Présence / absences", "Attendance / absences", "textarea"),
    field("contractStatus", "État administratif", "Administrative status"),
    field("notes", "Notes", "Notes", "textarea"),
  ], ["character", "kind", "availability"]),

  moduleDef("units", { fr: "Armées & unités", en: "Armies & units" }, { fr: "Armées, unités, contingents alliés et figurants collectifs, avec chaîne de responsabilité.", en: "Armies, units, allied contingents, and crowd groups, with an assigned chain of responsibility." }, "unitName", [
    field("unitName", "Nom de l’unité", "Unit name", "text", null, true),
    field("camp", "Camp / origine", "Side / origin"),
    field("unitType", "Type / fonction", "Type / function"),
    field("leader", "Chef / responsable", "Leader / lead"),
    field("estimatedSize", "Effectif de scène", "On-screen size", "number"),
    field("appearanceNotes", "Apparence / équipement", "Appearance / equipment", "textarea"),
    field("episodeRefs", "Épisodes / scènes", "Episodes / scenes", "textarea"),
    historyField,
    field("sourceReferences", "Références / sources", "References / sources", "textarea"),
    field("notes", "Notes de continuité", "Continuity notes", "textarea"),
  ], ["camp", "unitType", "leader"]),

  moduleDef("costumes", { fr: "Costumes & continuité", en: "Costumes & continuity" }, { fr: "Inventaire, affectations, variantes, état, entretien et raccord des costumes.", en: "Inventory, assignments, variants, condition, care, and costume continuity." }, "costumeName", [
    field("costumeCode", "Code inventaire", "Inventory code", "text", null, true),
    field("costumeName", "Nom / type", "Name / type"),
    field("character", "Personnage / unité", "Character / unit"),
    field("camp", "Camp", "Side"),
    field("period", "Période représentée", "Period represented"),
    field("appearance", "Couleurs, matières, éléments", "Colors, materials, elements", "textarea"),
    field("size", "Taille / variante", "Size / variant"),
    field("episodeRefs", "Épisodes / scènes", "Episodes / scenes", "textarea"),
    field("duplicateCount", "Doublons", "Duplicates", "number"),
    field("custodian", "Responsable", "Custodian"),
    field("condition", "État / réparation", "Condition / repair"),
    historyField,
    field("historicalReference", "Référence historique / reconstitution", "Historical reference / reconstruction", "textarea"),
    field("continuity", "Raccord / entretien", "Continuity / care", "textarea"),
  ], ["costumeCode", "character", "camp", "condition"]),

  moduleDef("props", { fr: "Accessoires & armes de scène", en: "Props & weapon props" }, { fr: "Accessoires de plateau et bibliothèque d’images libres; les fiches visuelles ne sont ni un stock ni des affectations de scène.", en: "Set props and an open-image reference library; visual records are not inventory or scene assignments." }, "assetName", [
    field("assetName", "Nom de l’objet", "Item name", "text", null, true),
    field("department", "Département", "Department"),
    field("category", "Catégorie", "Category"),
    field("propKind", "Type / description", "Type / description", "textarea"),
    field("quantity", "Quantité", "Quantity", "number"),
    field("responsible", "Responsable désigné", "Assigned custodian"),
    field("episodeRefs", "Scènes / épisodes affectés", "Assigned scenes / episodes", "textarea"),
    field("sceneRefs", "Scènes liées", "Linked scenes", "textarea"),
    field("storage", "Stockage sécurisé", "Secure storage", "textarea"),
    field("transportPlan", "Transport / transfert", "Transport / handoff", "textarea"),
    field("inspectionDate", "Date d’inspection", "Inspection date", "date"),
    field("safetyStatus", "Statut d’inspection", "Inspection status", "select", safetyOptions),
    field("condition", "État", "Condition"),
    field("historicalReference", "Référence / statut historique", "Historical reference / status", "textarea"),
    field("imageUrl", "Chemin / URL de l’image", "Image path / URL"),
    field("imageAlt", "Texte alternatif de l’image", "Image alt text", "textarea"),
    field("imageSourceTitle", "Titre de la source visuelle", "Image source title"),
    field("imageSourceUrl", "Lien de la source visuelle", "Image source link"),
    field("imageCredit", "Crédit photo", "Image credit", "textarea"),
    field("imageLicense", "Licence / conditions d’utilisation", "License / reuse terms", "textarea"),
    field("imageLicenseUrl", "Lien de licence", "License URL"),
    field("imageChanges", "Modifications de l’image", "Image changes", "textarea"),
    field("imageHistoricalFit", "Limites historiques de l’image", "Historical limits of image", "textarea"),
  ], ["department", "category", "safetyStatus"]),

  moduleDef("equipment", { fr: "Matériel technique", en: "Technical equipment" }, { fr: "Matériel image, son, éclairage, transport, sécurité et autres équipements de plateau.", en: "Camera, sound, lighting, transport, safety, and other production equipment." }, "equipmentName", [
    field("equipmentName", "Nom / code", "Name / code", "text", null, true),
    field("department", "Département", "Department"),
    field("category", "Catégorie", "Category"),
    field("quantity", "Quantité", "Quantity", "number"),
    field("supplier", "Fournisseur / loueur", "Supplier / rental"),
    field("responsible", "Responsable", "Responsible person"),
    field("location", "Lieu de stockage", "Storage location"),
    field("availability", "Disponibilité / réservation", "Availability / booking", "textarea"),
    field("condition", "État / maintenance", "Condition / maintenance"),
    field("notes", "Notes", "Notes", "textarea"),
  ], ["department", "category", "availability"]),

  moduleDef("ships", { fr: "Flotte & navires", en: "Fleet & ships" }, { fr: "Registre des navires réels, reconstitués ou numériques, avec affectations et contraintes de plateau.", en: "Register real, reconstructed, or digital vessels with assignments and production constraints." }, "vesselName", [
    field("vesselName", "Nom du navire", "Vessel name", "text", null, true),
    field("camp", "Camp / flotte", "Side / fleet"),
    field("vesselType", "Type de navire", "Vessel type"),
    field("historicalStatus", "Statut historique", "Historical status", "select", historyOptions),
    field("sourceReferences", "Références / sources", "References / sources", "textarea"),
    field("buildType", "Réel / décor / miniature / numérique", "Real / set / miniature / digital"),
    field("dimensions", "Dimensions / capacité", "Dimensions / capacity"),
    field("assignedScenes", "Épisodes / scènes", "Episodes / scenes", "textarea"),
    field("location", "Lieu / stockage", "Location / storage"),
    field("availability", "Disponibilité", "Availability"),
    field("safetyNotes", "Sécurité / autorisations", "Safety / permits", "textarea"),
    field("budget", "Budget prévisionnel", "Estimated budget", "number"),
  ], ["camp", "vesselType", "buildType"]),

  moduleDef("sets", { fr: "Décors & constructions", en: "Sets & construction" }, { fr: "Distinguer site historique, décor de studio, décor extérieur et environnement numérique.", en: "Distinguish historical site, studio set, exterior set, and digital environment." }, "setName", [
    field("setName", "Nom du décor", "Set name", "text", null, true),
    field("setType", "Type de décor", "Set type"),
    field("historicalPlace", "Lieu historique représenté", "Historical place represented"),
    field("productionLocation", "Site réel / studio / numérique", "Real site / studio / digital"),
    field("period", "Période représentée", "Period represented"),
    field("dimensions", "Dimensions", "Dimensions"),
    field("construction", "Construction / matériaux", "Construction / materials", "textarea"),
    field("crew", "Équipe / prestataire", "Crew / vendor"),
    field("permits", "Autorisations", "Permits", "textarea"),
    field("assemblyDates", "Montage / démontage", "Build / strike dates"),
    field("sceneRefs", "Scènes concernées", "Scenes using this set", "textarea"),
    field("budget", "Budget prévisionnel", "Estimated budget", "number"),
  ], ["setType", "productionLocation", "sceneRefs"]),

  moduleDef("locations", { fr: "Lieux & logistique", en: "Locations & logistics" }, { fr: "Séparer le lieu antique du site moderne de tournage; suivre accès, trajets, météo et plans de secours.", en: "Separate the ancient place from the modern shoot site; track access, travel, weather, and contingencies." }, "siteName", [
    field("siteName", "Nom du site de tournage", "Modern shoot site", "text", null, true),
    field("ancientPlace", "Lieu antique représenté", "Ancient place represented"),
    field("countryRegion", "Pays / région", "Country / region"),
    field("coordinates", "Coordonnées GPS", "GPS coordinates"),
    field("historicalDescription", "Description historique", "Historical description", "textarea"),
    field("scenes", "Scènes concernées", "Scenes using this location", "textarea"),
    field("shootDates", "Dates de tournage", "Shoot dates"),
    field("travelTime", "Temps de déplacement", "Travel time"),
    field("accommodation", "Hébergement / transport", "Accommodation / transport", "textarea"),
    field("permits", "Autorisations locales", "Local permits", "textarea"),
    field("weather", "Météo / contraintes", "Weather / constraints", "textarea"),
    field("contingency", "Plan de secours", "Contingency plan", "textarea"),
  ], ["ancientPlace", "countryRegion", "shootDates"]),

  moduleDef("crew", { fr: "Équipe & métiers", en: "Crew & departments" }, { fr: "Organigramme, métiers, départements, supervision, disponibilités et affectations; données limitées au prototype local.", en: "Organization, roles, departments, supervision, availability, and assignments; data is limited to this local prototype." }, "member", [
    field("member", "Nom d’usage / code équipe", "Display name / crew code", "text", null, true),
    field("job", "Fonction", "Job title"),
    field("department", "Département", "Department"),
    field("supervisor", "Responsable hiérarchique", "Supervisor"),
    field("vendor", "Prestataire / équipe externe", "Vendor / external team"),
    field("availability", "Disponibilités", "Availability", "textarea"),
    field("hours", "Horaires / heures", "Hours / shifts", "textarea"),
    field("episodeRefs", "Épisodes / journées", "Episodes / shoot days", "textarea"),
    field("contractStatus", "État administratif", "Administrative status"),
    field("workNotes", "Notes de travail", "Work notes", "textarea"),
  ], ["job", "department", "availability"]),

  moduleDef("schedule", { fr: "Planning & feuilles de service", en: "Schedule & call sheets" }, { fr: "Préparation, répétitions, essayages, tournage, déplacements, repos et postproduction.", en: "Preparation, rehearsals, fittings, shooting, travel, rest days, and post-production." }, "dayTitle", [
    field("dayTitle", "Journée / feuille de service", "Shoot day / call sheet", "text", null, true),
    field("shootDate", "Date", "Date", "date"),
    field("episodeRef", "Épisode", "Episode reference"),
    field("location", "Décor / lieu", "Set / location"),
    field("phase", "Phase", "Phase"),
    field("callTimes", "Convocations / horaires", "Calls / schedule", "textarea"),
    field("castCalls", "Casting / figurants", "Cast / extras", "textarea"),
    field("scenePlan", "Scènes prévues", "Planned scenes", "textarea"),
    field("safetyBrief", "Briefing sécurité", "Safety briefing", "textarea"),
    field("transport", "Déplacements / matériel", "Travel / equipment", "textarea"),
    field("changeLog", "Confirmations / changements", "Confirmations / changes", "textarea"),
  ], ["shootDate", "episodeRef", "location"]),

  moduleDef("budget", { fr: "Budgets & dépenses", en: "Budgets & expenses" }, { fr: "Budgets prévisionnels, approuvés, engagés et payés par série, épisode et département.", en: "Forecast, approved, committed, and paid budgets by series, episode, and department." }, "item", [
    field("item", "Poste / ligne budgétaire", "Budget item", "text", null, true),
    field("department", "Département", "Department"),
    field("episodeRef", "Série / épisode / scène", "Series / episode / scene"),
    field("category", "Catégorie", "Category"),
    field("currency", "Devise", "Currency"),
    field("forecast", "Prévisionnel", "Forecast", "number"),
    field("approved", "Approuvé", "Approved", "number"),
    field("committed", "Engagé", "Committed", "number"),
    field("paid", "Payé", "Paid", "number"),
    field("funding", "Financement / statut", "Funding / status"),
    field("invoiceRef", "Référence facture (sans document)", "Invoice reference (no document)"),
    field("notes", "Notes", "Notes", "textarea"),
  ], ["department", "category", "forecast"]),

  moduleDef("research", { fr: "Bibliothèque historique", en: "Historical library" }, { fr: "Registre partagé : sources, archéologie, collections, images de référence et validation historique.", en: "Shared register: sources, archaeology, collections, reference images, and historical review." }, "subject", [
    field("subject", "Sujet / élément", "Subject / item", "text", null, true),
    historyField,
    field("sourceTitle", "Source bibliographique", "Bibliographic source"),
    field("sourceUrl", "Lien de référence", "Reference URL"),
    field("archaeology", "Référence archéologique", "Archaeological reference", "textarea"),
    field("museum", "Musée / collection", "Museum / collection"),
    field("referenceImages", "Images de référence / crédits", "Reference images / credits", "textarea"),
    field("period", "Période d’utilisation", "Period of use"),
    field("region", "Zone géographique", "Geographic area"),
    field("reviewer", "Historien / relecteur", "Historian / reviewer"),
    field("validationDate", "Date de validation", "Validation date", "date"),
    field("corrections", "Commentaires / corrections", "Comments / corrections", "textarea"),
    field("imageUrl", "URL directe d’image (si réutilisable)", "Direct image URL (if reusable)"),
    field("imageAlt", "Texte alternatif", "Image alt text"),
    field("imageSourceTitle", "Titre de la source visuelle", "Image source title"),
    field("imageSourceUrl", "Page source de l’image", "Image source page"),
    field("imageCredit", "Crédit / auteur", "Credit / author"),
    field("imageLicense", "Licence / conditions", "License / terms"),
    field("imageLicenseUrl", "Lien de licence", "License URL"),
    field("imageHistoricalFit", "Limites chronologiques et historiques", "Historical and chronological limits", "textarea"),
  ], ["historicalStatus", "sourceTitle", "region"]),

  moduleDef("safety", { fr: "Sécurité & inspections", en: "Safety & inspections" }, { fr: "Suivi des inspections, responsables, autorisations et contrôles de plateau; aucune procédure d’armement n’est fournie.", en: "Track inspections, leads, permits, and set controls; no weapon-handling procedures are provided." }, "inspection", [
    field("inspection", "Inspection / contrôle", "Inspection / check", "text", null, true),
    field("category", "Catégorie de risque", "Risk category"),
    field("sceneRefs", "Scène / actif concerné", "Related scene / asset"),
    field("lead", "Responsable qualifié", "Qualified lead"),
    field("inspectionDate", "Date prévue / réalisée", "Planned / completed date", "date"),
    field("controls", "Contrôles / mesures", "Controls / measures", "textarea"),
    field("permits", "Autorisations / documents", "Permits / documents", "textarea"),
    field("result", "Résultat / suivi", "Result / follow-up", "textarea"),
    field("safetyStatus", "État de validation", "Approval status", "select", safetyOptions),
  ], ["category", "sceneRefs", "safetyStatus"]),

  moduleDef("documents", { fr: "Autorisations & documents", en: "Permits & documents" }, { fr: "Références et échéances de documents, sans téléversement ni stockage de contrat dans ce prototype.", en: "Document references and expiry dates; no contract upload or document storage in this prototype." }, "documentTitle", [
    field("documentTitle", "Titre / référence", "Title / reference", "text", null, true),
    field("documentType", "Type", "Type"),
    field("relatedTo", "Actif / lieu / personne concerné", "Related asset / location / person"),
    field("issuer", "Émetteur / autorité", "Issuer / authority"),
    field("issueDate", "Date d’émission", "Issue date", "date"),
    field("expiryDate", "Date d’expiration", "Expiry date", "date"),
    field("responsible", "Responsable", "Responsible person"),
    field("referenceCode", "Code de référence", "Reference code"),
    field("notes", "Notes (pas de données confidentielles)", "Notes (no confidential data)", "textarea"),
  ], ["documentType", "relatedTo", "expiryDate"]),

  moduleDef("script_studio", { fr: "Scénarios & écriture", en: "Script Studio" }, { fr: "Espace privé par épisode pour le texte, les versions, les plans et les propositions de dépouillement.", en: "Private episode workspace for script text, versions, storyboard panels, and breakdown proposals." }, "scriptTitle", [
    field("scriptTitle", "Titre de travail", "Working title", "text", null, true),
    field("episodeId", "Identifiant de l’épisode", "Episode ID", "text", null, true),
    field("scriptText", "Texte original du scénario", "Original screenplay text", "textarea"),
    field("versionsJson", "Versions du scénario (JSON interne)", "Script versions (internal JSON)", "textarea"),
    field("analysisJson", "Analyse source (JSON interne)", "Source analysis (internal JSON)", "textarea"),
    field("storyboardJson", "Plans du storyboard (JSON interne)", "Storyboard panels (internal JSON)", "textarea"),
    field("breakdownJson", "Propositions de dépouillement (JSON interne)", "Breakdown proposals (internal JSON)", "textarea"),
    field("formatJson", "Format Celtx des lignes (JSON interne)", "Celtx line format (internal JSON)", "textarea"),
    field("lastAnalyzedAt", "Dernière analyse", "Last analysis"),
    field("parserVersion", "Version du parseur", "Parser version"),
  ], ["episodeId", "status"]),
];

export const getModule = (id) => MODULES.find((item) => item.id === id);

function statusForCharacter(label = "") {
  const normalized = label.toLocaleLowerCase("fr");
  if (normalized.includes("fiction")) return "fiction";
  if (normalized.includes("tradition") || normalized.includes("incertain") || normalized.includes("romanc")) return "debated";
  if (normalized.includes("historique")) return "attested";
  return "to_review";
}

function makeId(prefix = "record") {
  const random = globalThis.crypto?.randomUUID?.() || `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}-${random}`;
}

function baseRecords() {
  return Object.fromEntries(MODULES.map(({ id }) => [id, []]));
}

export function createDemoStore() {
  const records = baseRecords();
  records.series = SERIES.map((item) => ({
    id: `series-${item.id}`,
    series: String(item.id),
    name: item.name,
    historicalName: item.historicalName,
    years: item.years,
    logline: item.logline,
    arc: item.arc,
    targetEpisodes: 30,
    targetMinutes: 60,
    producerNotes: "Format de travail indicatif; version brouillon.",
    status: "draft",
  }));
  records.episodes = EPISODES.map((item) => ({
    id: `episode-${item.globalNumber}`,
    series: String(item.series),
    title: item.title,
    episodeNumber: item.number,
    cycle: item.cycle,
    synopsis: item.synopsis,
    objective: item.objective,
    roles: item.roles.join(" · "),
    historicalNotes: item.history,
    fictionNotes: item.fiction,
    cliffhanger: item.cliff,
    durationMinutes: 60,
    shootingDay: "",
    status: "draft",
  }));
  records.scenes = SCENE_BREAKDOWN_SOURCE.map((item) => {
    const episode = EPISODES.find((candidate) => candidate.series === 1 && candidate.number === item.episodeNumber);
    const episodeNumber = String(item.episodeNumber).padStart(2, "0");
    const sceneNumber = String(item.orderInEpisode).padStart(3, "0");
    const sceneCode = `S1E${episodeNumber}-SC${sceneNumber}`;
    const episodeRef = `S1 · E${episodeNumber} — ${episode?.title || "Épisode à vérifier"}`;
    const variantNote = item.sourceVariant === "source-number-reuse"
      ? `Le document réutilise le numéro imprimé SCÈNE ${item.sourceSceneNumber}. Variante conservée séparément pour arbitrage; ne pas la fusionner ni la considérer comme validée.`
      : `Repère de base parmi les numéros imprimés; vérifier les passages voisins et les éventuelles versions concurrentes avant validation.`;
    return {
      id: `scene-seed-${sceneCode.toLowerCase()}`,
      series: "1",
      sceneCode,
      episodeRef,
      sequence: `Repère source SCÈNE ${item.sourceSceneNumber} · unité ${sceneNumber}`,
      heading: item.sourceHeading,
      location: item.sourceHeading,
      timeOfDay: item.timeOfDay,
      estimatedMinutes: "",
      characters: "À relever dans le passage source; aucune présence n’est déduite du seul en-tête.",
      extras: "",
      departments: "À déterminer lors du breakdown de production.",
      sourceSceneNumber: item.sourceSceneNumber,
      sourceRef: item.sourceRef,
      sourceVariant: item.sourceVariant,
      alignmentNote: `Affectation de travail au synopsis de l’épisode ${item.episodeNumber} « ${episode?.title || "à vérifier"} ». Vérifier la cohérence de l’action et de l’ordre avant validation.`,
      continuity: `${variantNote} Extrait structurel du scénario fourni, non validé comme fait historique; personnages, durée et raccords restent à relever dans le document.`,
      approvals: "Relecture du scénario et vérification historique requises.",
      safetyStatus: "not_checked",
      status: "draft",
    };
  });
  records.units = INITIAL_UNITS.map((item) => ({ ...item }));
  records.ships = INITIAL_SHIPS.map((item) => ({ ...item }));
  records.costumes = INITIAL_COSTUMES.map((item) => ({ ...item }));
  records.props = INITIAL_WEAPON_REFERENCES.map((item) => ({ ...item }));
  records.characters = CHARACTERS.map((item, index) => ({
    id: `character-${index + 1}`,
    series: "shared",
    name: item.name,
    camp: item.camp.trim(),
    function: item.role,
    biography: item.arc,
    chronology: item.arc,
    historicalStatus: statusForCharacter(item.label),
    sourceNotes: item.guardrail,
    presence: "À affecter aux épisodes et scènes de production.",
    status: "draft",
  })).concat(SERIES_ONE_CAST);
  records.research = SOURCES.map((item, index) => ({
    id: `source-${index + 1}`,
    series: "shared",
    subject: item.name,
    historicalStatus: "to_review",
    sourceTitle: `${item.name} — ${item.publisher}`,
    sourceUrl: item.url,
    corrections: item.note,
    status: "draft",
  })).concat(INITIAL_RESEARCH.map((item) => ({ ...item })));
  return {
    schemaVersion: SCHEMA_VERSION,
    productionSeedVersion: PRODUCTION_SEED_VERSION,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    records,
  };
}

export function isValidStore(value) {
  if (!value || typeof value !== "object" || value.schemaVersion !== SCHEMA_VERSION || !value.records || typeof value.records !== "object") return false;
  return MODULES.filter(({ id }) => id !== "script_studio").every(({ id }) => Array.isArray(value.records[id]) && value.records[id].every((item) => item && typeof item === "object" && typeof item.id === "string"))
    && (value.records.script_studio === undefined || (Array.isArray(value.records.script_studio) && value.records.script_studio.every((item) => item && typeof item === "object" && typeof item.id === "string")));
}

export function migrateStore(parsed) {
  if (!isValidStore(parsed)) throw new Error("Local data uses an unsupported structure. Keep it unchanged and restore from a valid backup.");
  const seedVersion = Number(parsed.productionSeedVersion) || 0;
  if (seedVersion >= PRODUCTION_SEED_VERSION && Array.isArray(parsed.records.script_studio)) return parsed;
  const starter = createDemoStore();
  const records = { ...parsed.records, script_studio: parsed.records.script_studio || [] };
  const mergeMissing = (moduleId) => {
    const existing = new Set(records[moduleId].map((item) => item.id));
    const missing = starter.records[moduleId].filter((item) => !existing.has(item.id));
    records[moduleId] = [...records[moduleId], ...missing];
  };
  if (seedVersion < 1) {
    for (const moduleId of ["units", "ships", "costumes", "research"]) mergeMissing(moduleId);
  }
  if (seedVersion < 2) mergeMissing("props");
  if (seedVersion < 3) mergeMissing("research");
  if (seedVersion < 4) mergeMissing("scenes");
  if (seedVersion < 5) mergeMissing("characters");
  return { ...parsed, productionSeedVersion: PRODUCTION_SEED_VERSION, records };
}

export function loadStore(storage) {
  const raw = storage.getItem(STORAGE_KEY);
  if (!raw) return createDemoStore();
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error("Local data is not valid JSON. Keep it unchanged and restore from a valid backup.");
  }
  if (!isValidStore(parsed)) throw new Error("Local data uses an unsupported structure. Keep it unchanged and restore from a valid backup.");
  return migrateStore(parsed);
}

export function saveStore(storage, store) {
  if (!isValidStore(store)) throw new Error("Refusing to save invalid production data.");
  const next = { ...store, updatedAt: new Date().toISOString() };
  storage.setItem(STORAGE_KEY, JSON.stringify(next));
  return next;
}

export function parseBackup(text) {
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error("The selected file is not valid JSON.");
  }
  const candidate = parsed?.data?.records ? parsed.data : parsed;
  if (!isValidStore(candidate)) throw new Error("Backup version or module structure is not supported.");
  return migrateStore(candidate);
}

export function exportBackup(store) {
  if (!isValidStore(store)) throw new Error("Cannot export invalid production data.");
  return {
    product: "Carthago One Production Desk",
    schemaVersion: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    data: store,
  };
}

export function getScopedRecords(store, moduleId, scope = "all") {
  const source = store.records[moduleId] || [];
  if (scope === "all") return [...source];
  if (scope === "shared") return source.filter((item) => item.series === "shared");
  return source.filter((item) => item.series === scope || (moduleId === "research" && item.series === "shared"));
}

export function createRecord(store, moduleId, values) {
  const definition = getModule(moduleId);
  if (!definition) throw new Error(`Unknown production module: ${moduleId}`);
  const allowed = new Set(definition.fields.map((item) => item.key));
  const clean = Object.fromEntries(Object.entries(values).filter(([key]) => allowed.has(key)));
  const record = { id: makeId(moduleId), ...clean, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
  return { ...store, records: { ...store.records, [moduleId]: [...store.records[moduleId], record] } };
}

export function updateRecord(store, moduleId, recordId, values) {
  const definition = getModule(moduleId);
  if (!definition) throw new Error(`Unknown production module: ${moduleId}`);
  const allowed = new Set(definition.fields.map((item) => item.key));
  const clean = Object.fromEntries(Object.entries(values).filter(([key]) => allowed.has(key)));
  let found = false;
  const records = store.records[moduleId].map((item) => {
    if (item.id !== recordId) return item;
    found = true;
    return { ...item, ...clean, updatedAt: new Date().toISOString() };
  });
  if (!found) throw new Error(`Record not found: ${recordId}`);
  return { ...store, records: { ...store.records, [moduleId]: records } };
}

export function deleteRecord(store, moduleId, recordId) {
  if (!getModule(moduleId)) throw new Error(`Unknown production module: ${moduleId}`);
  const current = store.records[moduleId];
  if (!current.some((item) => item.id === recordId)) throw new Error(`Record not found: ${recordId}`);
  return { ...store, records: { ...store.records, [moduleId]: current.filter((item) => item.id !== recordId) } };
}

export function moveEpisode(store, recordId, direction) {
  if (![-1, 1].includes(direction)) throw new Error("Episode direction must be -1 or 1.");
  const episodes = store.records.episodes;
  const episode = episodes.find((item) => item.id === recordId);
  if (!episode) throw new Error(`Episode not found: ${recordId}`);
  const orderOf = (item) => Number.isFinite(Number(item.displayOrder)) ? Number(item.displayOrder) : Number(item.episodeNumber) || 0;
  const seriesEpisodes = episodes
    .filter((item) => item.series === episode.series)
    .sort((a, b) => orderOf(a) - orderOf(b) || Number(a.episodeNumber) - Number(b.episodeNumber));
  const index = seriesEpisodes.findIndex((item) => item.id === recordId);
  const targetIndex = index + direction;
  if (targetIndex < 0 || targetIndex >= seriesEpisodes.length) return store;
  [seriesEpisodes[index], seriesEpisodes[targetIndex]] = [seriesEpisodes[targetIndex], seriesEpisodes[index]];
  const positions = new Map(seriesEpisodes.map((item, position) => [item.id, position + 1]));
  const reordered = episodes.map((item) => positions.has(item.id) ? { ...item, displayOrder: positions.get(item.id) } : item);
  return { ...store, records: { ...store.records, episodes: reordered } };
}
