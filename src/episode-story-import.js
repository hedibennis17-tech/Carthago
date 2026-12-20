export const EPISODE_STORY_FORMAT = "carthago-episode-v1";
export const EPISODE_STORY_TEXT_FORMAT = "carthago-episode-text-v1";

export const EPISODE_STORY_CATEGORIES = Object.freeze([
  { id: "identity", label: { fr: "Identité de l’épisode", en: "Episode identity" }, fields: ["series", "episodeNumber", "title", "cycle"] },
  { id: "narrative", label: { fr: "Récit et objectif dramatique", en: "Story and dramatic objective" }, fields: ["synopsis", "objective", "originalStory"] },
  { id: "chronology", label: { fr: "Dates, événements et repères historiques", en: "Dates, events, and historical references" }, fields: ["dates", "events", "historicalNotes"] },
  { id: "characters", label: { fr: "Personnages", en: "Characters" }, fields: ["roles"] },
  { id: "locations", label: { fr: "Lieux", en: "Locations" }, fields: ["locations"] },
  { id: "fiction", label: { fr: "Fiction et dramatisation", en: "Fiction and dramatization" }, fields: ["fictionNotes"] },
  { id: "effects", label: { fr: "Effets, conséquences et fin", en: "Effects, consequences, and ending" }, fields: ["effects", "cliffhanger"] },
]);

const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const hasValue = (value) => value !== undefined && value !== null && value !== "";

function normalizeTextLabel(value) {
  return String(value).replace(/[*_`]/g, "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "");
}

const TEXT_LABELS = new Map([
  ["serie", "series"], ["series", "series"],
  ["numeroepisode", "episodeNumber"], ["numerodepisode", "episodeNumber"], ["numerodanslaserie", "episodeNumber"], ["episodenumber", "episodeNumber"],
  ["titre", "title"], ["title", "title"],
  ["cyclenarratif", "cycle"], ["cycle", "cycle"], ["narrativecycle", "cycle"],
  ["recitoriginal", "sourceStory"], ["histoirecomplete", "sourceStory"], ["texteintegral", "sourceStory"], ["originalstory", "sourceStory"],
  ["synopsis", "synopsis"], ["resume", "synopsis"], ["summary", "synopsis"], ["recit", "synopsis"], ["histoire", "synopsis"],
  ["objectifdramatique", "objective"], ["objectif", "objective"], ["dramaticobjective", "objective"],
  ["dates", "dates"], ["datesetperiodes", "dates"], ["datesperiodes", "dates"], ["repereschronologiques", "dates"], ["chronology", "dates"],
  ["evenements", "events"], ["evenement", "events"], ["events", "events"],
  ["personnages", "roles"], ["personnage", "roles"], ["roles", "roles"], ["characters", "roles"],
  ["lieux", "locations"], ["locations", "locations"],
  ["repereshistoriques", "historicalNotes"], ["referenceshistoriques", "historicalNotes"], ["historicalreferences", "historicalNotes"], ["historicalnotes", "historicalNotes"],
  ["fiction", "fictionNotes"], ["fictionetdramatisation", "fictionNotes"], ["fictiondramatisation", "fictionNotes"], ["elementsfictionnels", "fictionNotes"], ["fictionnotes", "fictionNotes"],
  ["effets", "effects"], ["consequences", "effects"], ["effetsetconsequences", "effects"], ["effects", "effects"],
  ["fin", "cliffhanger"], ["finetrelai", "cliffhanger"], ["finrelai", "cliffhanger"], ["cliffhanger", "cliffhanger"],
]);

function textHeading(line) {
  const clean = line.trim().replace(/^(?:[-*+]\s+|>\s+)/, "");
  const colon = clean.match(/^(?:#{1,6}\s*)?(.+?)\s*[:：]\s*(.*)$/);
  const markdown = clean.match(/^#{1,6}\s+(.+?)\s*$/);
  const match = colon || markdown;
  if (!match) return null;
  const label = match[1].trim();
  const key = TEXT_LABELS.get(normalizeTextLabel(label));
  return { key, label, value: colon ? match[2] : "" };
}

export function parseEpisodeStoryText(text) {
  if (typeof text !== "string") throw new Error("Le contenu TXT doit être du texte.");
  if (!text.trim()) throw new Error("Le fichier TXT est vide.");

  const sections = new Map();
  const recognized = new Set();
  const unrecognized = new Set();
  let current = null;
  for (const line of text.split(/\r\n|\n|\r/)) {
    const heading = textHeading(line);
    if (heading?.key) {
      current = heading.key;
      recognized.add(current);
      if (!sections.has(current)) sections.set(current, []);
      if (heading.value.trim()) sections.get(current).push(heading.value.trim());
    } else if (current) {
      sections.get(current).push(line);
    }
    if (heading && !heading.key && unrecognized.size < 25) unrecognized.add(heading.label.slice(0, 80));
  }
  const readSection = (key) => (sections.get(key) || []).join("\n").trim();
  const fields = { originalStory: text };
  for (const key of ["title", "cycle", "synopsis", "objective", "cliffhanger", "dates", "events", "roles", "locations", "historicalNotes", "fictionNotes", "effects"]) {
    const value = readSection(key);
    if (value) fields[key] = value;
  }

  const seriesText = readSection("series");
  if (seriesText) {
    const series = seriesValue(seriesText);
    if (!series) throw new Error("La rubrique « Série » doit indiquer 1, 2 ou 3.");
    fields.series = series;
  }
  const numberText = readSection("episodeNumber");
  if (numberText) {
    const match = numberText.match(/(?:épisode|episode)?\s*(\d+)/i);
    const number = match ? Number(match[1]) : Number.NaN;
    if (!Number.isInteger(number) || number < 1) throw new Error("La rubrique « Numéro d’épisode » doit contenir un entier positif.");
    fields.episodeNumber = number;
  }

  return {
    format: EPISODE_STORY_TEXT_FORMAT,
    fields,
    structured: recognized.size > 0,
    recognizedHeadings: [...recognized],
    unrecognizedHeadings: [...unrecognized],
  };
}

function seriesValue(value) {
  if (!hasValue(value)) return null;
  const text = String(value).trim();
  if (["1", "2", "3"].includes(text)) return text;
  const match = text.match(/^(?:s[eé]rie|series)\s*([1-3])$/i);
  return match ? match[1] : null;
}

function itemText(item, keys) {
  if (typeof item === "string" || typeof item === "number") return String(item).trim();
  if (!isObject(item)) return "";
  const valueKeys = keys.filter((key) => key !== "date");
  const first = valueKeys.map((key) => item[key]).find((value) => typeof value === "string" && value.trim());
  const extras = [];
  if (item.historicalName && item.historicalName !== first) extras.push(`Nom historique : ${String(item.historicalName).trim()}`);
  if (item.role) extras.push(String(item.role).trim());
  if (item.note) extras.push(String(item.note).trim());
  if (item.context) extras.push(String(item.context).trim());
  if (item.description && !valueKeys.includes("description")) extras.push(String(item.description).trim());
  if (item.status) extras.push(String(item.status).trim());
  if (item.certainty) extras.push(String(item.certainty).trim());
  if (item.modernName) extras.push(`Nom moderne : ${String(item.modernName).trim()}`);
  const parts = [item.date ? String(item.date).trim() : "", first ? String(first).trim() : "", ...extras.filter(Boolean)];
  return parts.filter(Boolean).join(" — ");
}

function asLines(value, keys, fieldName) {
  if (typeof value === "string") return value.length ? value : null;
  if (!Array.isArray(value)) throw new Error(`« ${fieldName} » doit être un texte ou une liste.`);
  const lines = value.map((item) => itemText(item, keys)).filter(Boolean);
  return lines.length ? lines.join("\n") : null;
}

function addText(fields, source, sourceKey, targetKey = sourceKey) {
  const value = source[sourceKey];
  if (!hasValue(value)) return;
  if (typeof value !== "string") throw new Error(`« ${sourceKey} » doit être un texte.`);
  fields[targetKey] = value;
}

export function parseEpisodeStoryJson(text) {
  if (typeof text !== "string") throw new Error("Le contenu JSON doit être du texte.");
  let parsed;
  try { parsed = JSON.parse(text); }
  catch { throw new Error("Le fichier sélectionné n’est pas un JSON valide."); }
  if (!isObject(parsed) || parsed.format !== EPISODE_STORY_FORMAT || !isObject(parsed.episode)) {
    throw new Error(`Format non reconnu. Le fichier doit utiliser « ${EPISODE_STORY_FORMAT} » et contenir un objet « episode ».`);
  }

  const episode = parsed.episode;
  const fields = {};
  addText(fields, episode, "title");
  addText(fields, episode, "cycle");
  addText(fields, episode, "synopsis");
  addText(fields, episode, "objective");
  addText(fields, episode, "cliffhanger");

  if (hasValue(episode.episodeNumber)) {
    const number = Number(episode.episodeNumber);
    if (!Number.isInteger(number) || number < 1) throw new Error("« episodeNumber » doit être un entier positif.");
    fields.episodeNumber = number;
  }
  if (hasValue(episode.series)) {
    const series = seriesValue(episode.series);
    if (!series) throw new Error("« series » doit être 1, 2, 3 ou « Série 1 », « Série 2 », « Série 3 ».");
    fields.series = series;
  }

  // Keep the source story string untouched: no trimming, rewriting, or newline normalization.
  const originalStory = episode.originalStory ?? episode.story;
  if (hasValue(originalStory)) {
    if (typeof originalStory !== "string") throw new Error("« originalStory » doit être un texte.");
    fields.originalStory = originalStory;
  }

  const roles = episode.characters ?? episode.roles;
  if (hasValue(roles)) {
    const value = asLines(roles, ["name", "character"], "characters");
    if (value !== null) fields.roles = value;
  }
  if (hasValue(episode.locations)) {
    const value = asLines(episode.locations, ["name", "historicalName"], "locations");
    if (value !== null) fields.locations = value;
  }
  if (hasValue(episode.dates)) {
    const value = asLines(episode.dates, ["date", "period", "label"], "dates");
    if (value !== null) fields.dates = value;
  }
  if (hasValue(episode.events)) {
    const value = asLines(episode.events, ["title", "name", "event"], "events");
    if (value !== null) fields.events = value;
  }
  if (hasValue(episode.effects ?? episode.consequences)) {
    const value = asLines(episode.effects ?? episode.consequences, ["effect", "consequence", "title", "description"], "effects");
    if (value !== null) fields.effects = value;
  }

  const history = episode.historicalReferences ?? episode.historicalNotes;
  if (hasValue(history)) {
    const value = asLines(history, ["reference", "title", "description", "note"], "historicalReferences");
    if (value !== null) fields.historicalNotes = value;
  }
  const fiction = episode.fictionalElements ?? episode.fictionNotes;
  if (hasValue(fiction)) {
    const value = asLines(fiction, ["element", "title", "description", "note"], "fictionalElements");
    if (value !== null) fields.fictionNotes = value;
  }

  if (!Object.keys(fields).length) throw new Error("Le fichier ne contient aucun champ d’épisode à importer.");
  return { format: EPISODE_STORY_FORMAT, fields };
}
