// New film / TV project setup, modelled on Celtx's project opening:
// 1) choose the project intention (Film & TV screenplay or multi-column A/V),
// 2) give the title page and format details,
// 3) get a ready structure: seasons/episodes or a single film script, a title page
//    document and shared "master" spaces (catalogue, cast & crew, schedule, budget)
//    that every episode reuses.

export const DEFAULT_PROJECT_ID = "carthago-one";
export const PROJECT_ID_PATTERN = /^[a-z0-9][a-z0-9-]{1,62}$/;
export const MAX_SEASONS = 20;
export const MAX_EPISODES_PER_SEASON = 100;

const text = (fr, en) => ({ fr, en });

export const PROJECT_TYPES = [
  { id: "feature-film", kind: "film", episodic: false, defaultFormat: "screenplay", defaultRuntime: 100, label: text("Long métrage", "Feature film"), hint: text("Un scénario au format cinéma standard.", "One screenplay in standard film format.") },
  { id: "short-film", kind: "film", episodic: false, defaultFormat: "screenplay", defaultRuntime: 15, label: text("Court métrage", "Short film"), hint: text("Un scénario court au format cinéma standard.", "One short screenplay in standard film format.") },
  { id: "tv-series", kind: "series", episodic: true, defaultFormat: "screenplay", defaultRuntime: 52, label: text("Série télévisée", "TV series"), hint: text("Saisons et épisodes qui partagent un catalogue, une distribution, un planning et un budget.", "Seasons and episodes sharing one catalogue, cast, schedule and budget.") },
  { id: "mini-series", kind: "series", episodic: true, defaultFormat: "screenplay", defaultRuntime: 52, label: text("Mini-série", "Limited series"), hint: text("Une saison fermée, épisodes partageant les mêmes ressources.", "One closed season whose episodes share resources.") },
  { id: "web-series", kind: "series", episodic: true, defaultFormat: "screenplay", defaultRuntime: 10, label: text("Websérie", "Web series"), hint: text("Épisodes courts au format scénario.", "Short episodes in screenplay format.") },
  { id: "documentary", kind: "documentary", episodic: false, defaultFormat: "av-two-column", defaultRuntime: 90, label: text("Documentaire", "Documentary"), hint: text("Script A/V à deux colonnes avec storyboard et liste de plans.", "Two-column A/V script with storyboard and shot list.") },
  { id: "documentary-series", kind: "documentary", episodic: true, defaultFormat: "av-two-column", defaultRuntime: 52, label: text("Série documentaire", "Documentary series"), hint: text("Épisodes A/V à deux colonnes.", "Two-column A/V episodes.") },
];

export const SCRIPT_FORMATS = [
  { id: "screenplay", label: text("Film et TV — scénario standard", "Film & TV — standard screenplay"), hint: text("Courier 12, une page ≈ une minute, mise en page de type Academy Nicholl.", "Courier 12, one page ≈ one minute, Academy Nicholl style layout.") },
  { id: "av-two-column", label: text("A/V multicolonne", "Multi-column A/V"), hint: text("Colonne image et colonne son, storyboard et liste de plans intégrés.", "Video and audio columns with integrated storyboard and shot list.") },
];

export const ASPECT_RATIOS = ["2.39:1", "1.85:1", "16:9", "4:3", "9:16", "1:1"];
export const FRAME_RATES = [23.976, 24, 25, 29.97, 30, 50, 60];
export const LANGUAGES = ["fr", "en", "es", "ar", "it", "de"];

export const MASTER_SPACES = [
  { moduleId: "characters", label: text("Catalogue maître — personnages", "Master catalogue — characters") },
  { moduleId: "props", label: text("Catalogue maître — accessoires", "Master catalogue — props") },
  { moduleId: "locations", label: text("Catalogue maître — lieux", "Master catalogue — locations") },
  { moduleId: "casting", label: text("Distribution", "Cast") },
  { moduleId: "crew", label: text("Équipe technique", "Crew") },
  { moduleId: "schedule", label: text("Planning de tournage", "Shooting schedule") },
  { moduleId: "budget", label: text("Budget", "Budget") },
];

const clean = (value, field, max, { required = false } = {}) => {
  if (value === undefined || value === null) value = "";
  if (typeof value !== "string") throw new Error(`${field} : texte attendu.`);
  const result = value.trim();
  if (required && !result) throw new Error(`${field} : valeur obligatoire.`);
  if (result.length > max) throw new Error(`${field} : ${max} caractères au maximum.`);
  return result;
};

const integer = (value, field, min, max, fallback) => {
  if (value === undefined || value === null || value === "") return fallback;
  const number = Number(value);
  if (!Number.isInteger(number) || number < min || number > max) throw new Error(`${field} : nombre entier entre ${min} et ${max} attendu.`);
  return number;
};

const lines = (value, field) => clean(value, field, 2000).split(/\r?\n/).map((item) => item.trim()).filter(Boolean).slice(0, 30);

export function slugifyProjectId(title) {
  const slug = String(title || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60).replace(/-+$/g, "");
  return slug.length >= 2 ? slug : `projet-${slug || "nouveau"}`;
}

export function uniqueProjectId(title, existingIds = []) {
  const taken = new Set(existingIds);
  const base = slugifyProjectId(title).slice(0, 56).replace(/-+$/g, "");
  if (!taken.has(base)) return base;
  for (let index = 2; index < 1000; index += 1) {
    const candidate = `${base}-${index}`;
    if (!taken.has(candidate)) return candidate;
  }
  throw new Error("Impossible de trouver un identifiant de projet libre.");
}

export function getProjectType(id) {
  return PROJECT_TYPES.find((item) => item.id === id) || null;
}

export function validateProjectSetup(input = {}) {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error("Formulaire de projet invalide.");
  const type = getProjectType(input.type);
  if (!type) throw new Error("Choisis un type de projet.");
  const format = input.format || type.defaultFormat;
  if (!SCRIPT_FORMATS.some((item) => item.id === format)) throw new Error("Format de script inconnu.");
  const aspectRatio = input.aspectRatio || "16:9";
  if (!ASPECT_RATIOS.includes(aspectRatio)) throw new Error("Format d’image inconnu.");
  const frameRate = input.frameRate === undefined || input.frameRate === "" ? 24 : Number(input.frameRate);
  if (!FRAME_RATES.includes(frameRate)) throw new Error("Cadence d’images inconnue.");
  const language = input.language || "fr";
  if (!LANGUAGES.includes(language)) throw new Error("Langue inconnue.");
  const title = clean(input.title, "Titre", 200, { required: true });
  const seasons = type.episodic ? integer(input.seasons, "Nombre de saisons", 1, type.id === "mini-series" ? 1 : MAX_SEASONS, 1) : 1;
  const episodesPerSeason = type.episodic ? integer(input.episodesPerSeason, "Épisodes par saison", 1, MAX_EPISODES_PER_SEASON, 6) : 1;
  const runtimeMinutes = integer(input.runtimeMinutes, "Durée cible", 1, 600, type.defaultRuntime);
  const draftDate = clean(input.draftDate, "Date de version", 10) || new Date().toISOString().slice(0, 10);
  if (Number.isNaN(Date.parse(draftDate))) throw new Error("Date de version invalide.");
  return {
    type: type.id,
    kind: type.kind,
    episodic: type.episodic,
    format,
    title,
    logline: clean(input.logline, "Logline", 1000),
    genre: clean(input.genre, "Genre", 120),
    language,
    aspectRatio,
    frameRate,
    runtimeMinutes,
    seasons,
    episodesPerSeason,
    writtenBy: lines(input.writtenBy, "Écrit par"),
    basedOn: clean(input.basedOn, "D’après", 300),
    director: clean(input.director, "Réalisation", 200),
    producers: lines(input.producers, "Production"),
    productionCompany: clean(input.productionCompany, "Société de production", 200),
    contact: clean(input.contact, "Coordonnées", 500),
    draftDate,
    setting: clean(input.setting, "Époque et lieux", 300),
    notes: clean(input.notes, "Notes", 4000),
  };
}

export function buildProjectSkeleton(setupInput, { projectId, now = new Date().toISOString() } = {}) {
  const setup = validateProjectSetup(setupInput);
  if (!PROJECT_ID_PATTERN.test(projectId || "")) throw new Error("Identifiant de projet invalide.");
  const id = (suffix) => `${projectId}--${suffix}`;
  const stamp = { createdAt: now, updatedAt: now, status: "draft" };
  const type = getProjectType(setup.type);
  const records = { series: [], episodes: [], documents: [] };

  for (let season = 1; season <= setup.seasons; season += 1) {
    const seasonName = setup.episodic ? (setup.seasons > 1 ? `${setup.title} — Saison ${season}` : setup.title) : setup.title;
    records.series.push({
      id: id(`season-${season}`),
      series: String(season),
      name: seasonName,
      historicalName: setup.setting,
      years: "",
      logline: setup.logline,
      arc: "",
      targetEpisodes: setup.episodesPerSeason,
      targetMinutes: setup.runtimeMinutes,
      producerNotes: `${type.label.fr} · ${setup.format === "screenplay" ? "scénario standard" : "A/V multicolonne"} · ${setup.aspectRatio} · ${setup.frameRate} i/s`,
      ...stamp,
    });
    for (let number = 1; number <= setup.episodesPerSeason; number += 1) {
      records.episodes.push({
        id: setup.episodic ? id(`s${season}-e${String(number).padStart(2, "0")}`) : id("film"),
        series: String(season),
        title: setup.episodic ? `Épisode ${number}` : setup.title,
        episodeNumber: number,
        displayOrder: number,
        durationMinutes: setup.runtimeMinutes,
        synopsis: setup.episodic ? "" : setup.logline,
        ...stamp,
      });
    }
  }

  const titlePage = [
    setup.title.toUpperCase(),
    setup.writtenBy.length ? `Écrit par ${setup.writtenBy.join(", ")}` : "",
    setup.basedOn ? `D’après ${setup.basedOn}` : "",
    `Version du ${setup.draftDate}`,
    setup.contact,
  ].filter(Boolean).join("\n");
  records.documents.push({
    id: id("title-page"),
    series: "shared",
    documentTitle: `Page titre — ${setup.title}`,
    documentType: "Page titre",
    relatedTo: setup.title,
    responsible: setup.writtenBy.join(", "),
    issueDate: setup.draftDate,
    notes: titlePage,
    ...stamp,
  });
  records.documents.push({
    id: id("project-bible"),
    series: "shared",
    documentTitle: `Bible du projet — ${setup.title}`,
    documentType: "Bible de projet",
    relatedTo: setup.title,
    responsible: [setup.director, ...setup.producers].filter(Boolean).join(", "),
    issueDate: setup.draftDate,
    notes: [setup.logline, setup.genre ? `Genre : ${setup.genre}` : "", setup.setting ? `Époque et lieux : ${setup.setting}` : "", setup.notes].filter(Boolean).join("\n\n"),
    ...stamp,
  });

  return {
    project: {
      id: projectId,
      name: setup.title,
      kind: setup.kind,
      description: setup.logline,
      settings: {
        setupVersion: 1,
        type: setup.type,
        episodic: setup.episodic,
        format: setup.format,
        language: setup.language,
        aspectRatio: setup.aspectRatio,
        frameRate: setup.frameRate,
        runtimeMinutes: setup.runtimeMinutes,
        seasons: setup.seasons,
        episodesPerSeason: setup.episodesPerSeason,
        genre: setup.genre,
        writtenBy: setup.writtenBy,
        basedOn: setup.basedOn,
        director: setup.director,
        producers: setup.producers,
        productionCompany: setup.productionCompany,
        draftDate: setup.draftDate,
        setting: setup.setting,
        masterSpaces: MASTER_SPACES.map((item) => item.moduleId),
      },
    },
    records,
    summary: {
      seasons: setup.seasons,
      episodes: records.episodes.length,
      documents: records.documents.length,
      masterSpaces: MASTER_SPACES.length,
    },
  };
}
