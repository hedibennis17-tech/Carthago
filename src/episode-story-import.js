import { EPISODE_NORM_FORMAT, looksLikeNormEpisode, normSeries, normStatus, parseNormEpisodeJson } from "./episode-norm-import.js";

export const EPISODE_STORY_FORMAT = "carthago-episode-v1";
export const EPISODE_STORY_TEXT_FORMAT = "carthago-episode-text-v1";
export const EPISODE_STORY_IMPORT_FORMAT = "carthago.episode-import";
export const EPISODE_STORY_JSON_FORMATS = Object.freeze([EPISODE_NORM_FORMAT, EPISODE_STORY_FORMAT, EPISODE_STORY_IMPORT_FORMAT]);

export const EPISODE_STORY_CATEGORIES = Object.freeze([
  { id: "identity", label: { fr: "Identité de l’épisode", en: "Episode identity" }, fields: ["series", "episodeNumber", "title", "cycle", "status"] },
  { id: "chronology", label: { fr: "Dates, événements et repères historiques", en: "Dates, events, and historical references" }, fields: ["dates", "events", "dramaticSpices", "historicalNotes"] },
  { id: "characters", label: { fr: "Personnages", en: "Characters" }, fields: ["roles"] },
  { id: "locations", label: { fr: "Lieux", en: "Locations" }, fields: ["locations"] },
  { id: "fiction", label: { fr: "Fiction et dramatisation", en: "Fiction and dramatization" }, fields: ["fictionNotes"] },
  { id: "effects", label: { fr: "Effets, conséquences et fin", en: "Effects, consequences, and ending" }, fields: ["effects", "cliffhanger"] },
  { id: "production", label: { fr: "Images et informations de production", en: "Images and production information" }, fields: ["imageAlt", "trailerTitle", "durationMinutes", "shootingDay"] },
  { id: "narrative", label: { fr: "Récit et objectif dramatique", en: "Story and dramatic objective" }, fields: ["synopsis", "objective", "originalStory"] },
]);

const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const hasValue = (value) => value !== undefined && value !== null && value !== "";

function normalizeTextLabel(value) {
  return String(value).replace(/[*_`]/g, "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "");
}

const TEXT_LABELS = new Map([
  ["serie", "series"], ["series", "series"], ["espacedeserie", "series"],
  ["titredelepisode", "title"], ["etatdeproduction", "status"], ["etat", "status"],
  ["repereshistoriques", "historicalNotes"], ["finrelaisverslasuite", "cliffhanger"], ["finrelais", "cliffhanger"],
  ["bandeannonce", "trailerTitle"], ["titredelabandeannonce", "trailerTitle"], ["imageprincipale", "imageAlt"],
  ["identificationdelepisode", "ignore"], ["identification", "ignore"], ["galeriedelepisode", "ignore"], ["dureeettournage", "ignore"],
  ["relationsaveclesmodulesdeproduction", "ignore"], ["controlequaliteavantvalidation", "ignore"],
  ["numeroepisode", "episodeNumber"], ["numerodepisode", "episodeNumber"], ["numerodanslaserie", "episodeNumber"], ["episodenumber", "episodeNumber"],
  ["titre", "title"], ["title", "title"],
  ["cyclenarratif", "cycle"], ["cycle", "cycle"], ["narrativecycle", "cycle"],
  ["recitoriginal", "sourceStory"], ["histoirecomplete", "sourceStory"], ["texteintegral", "sourceStory"], ["originalstory", "sourceStory"],
  ["recitoriginalintegralconservetelquel", "sourceStory"], ["recitoriginalintegral", "sourceStory"],
  ["synopsis", "synopsis"], ["resume", "synopsis"], ["summary", "synopsis"], ["recit", "synopsis"], ["histoire", "synopsis"],
  ["resumedetaille", "synopsis"], ["resumedetaillecomplet", "synopsis"],
  ["lefilconducteurseraclair", "objective"], ["filconducteur", "objective"],
  ["objectifdramatique", "objective"], ["objectif", "objective"], ["dramaticobjective", "objective"],
  ["dates", "dates"], ["datesetperiodes", "dates"], ["datesperiodes", "dates"], ["repereschronologiques", "dates"], ["chronology", "dates"],
  ["evenements", "events"], ["evenement", "events"], ["events", "events"], ["evenements15pointsessentiels", "events"],
  ["personnages", "roles"], ["personnage", "roles"], ["roles", "roles"], ["characters", "roles"], ["personnagesroles", "roles"], ["personnagesetroles", "roles"], ["personnagesetrolesamainteniraupremierplan", "roles"],
  ["lieu", "locations"], ["lieux", "locations"], ["emplacement", "locations"], ["emplacements", "locations"], ["locations", "locations"], ["lieuxemplacements", "locations"], ["lieuxetemplacements", "locations"],
  ["repereshistoriques", "historicalNotes"], ["referenceshistoriques", "historicalNotes"], ["historicalreferences", "historicalNotes"], ["historicalnotes", "historicalNotes"],
  ["fiction", "fictionNotes"], ["fictionetdramatisation", "fictionNotes"], ["fictiondramatisation", "fictionNotes"], ["fictiondramatique", "fictionNotes"], ["elementsfictionnels", "fictionNotes"], ["fictionnotes", "fictionNotes"],
  ["effets", "effects"], ["consequences", "effects"], ["effetsetconsequences", "effects"], ["effetsconsequences", "effects"], ["effects", "effects"], ["epicesdramatiques", "dramaticSpices"], ["epices", "dramaticSpices"], ["dramaticspices", "dramaticSpices"],
  ["fin", "cliffhanger"], ["finetrelai", "cliffhanger"], ["finrelai", "cliffhanger"], ["finrelaisverslasuite", "cliffhanger"], ["finrelaiverslasuite", "cliffhanger"], ["cliffhanger", "cliffhanger"],
  ["episodesachevesurdeuximagesparalleles", "cliffhanger"], ["lepisodesachevesurdeuximagesparalleles", "cliffhanger"], ["pointsdecontinuiteaverrouiller", "cliffhanger"],
  ["imagesetbandeannonce", "media"], ["imagesdereferencepourcettepisode", "media"],
  ["imageprincipale", "imageAlt"], ["descriptionimage", "imageAlt"], ["titrebandeannonce", "trailerTitle"], ["titredebandeannonce", "trailerTitle"],
  ["duree", "durationMinutes"], ["dureeprevue", "durationMinutes"], ["dureeprevueepisode", "durationMinutes"],
  ["journeedetournage", "shootingDay"], ["journeesdetournage", "shootingDay"],
  ["elementscomplementairesdecivilisationetdeproduction", "historicalNotes"], ["reperehistoriquedeproduction", "historicalNotes"],
]);

function textHeading(line) {
  const clean = line.trim().replace(/^(?:[-*+]\s+|>\s+)/, "");
  if (clean.startsWith("![") || /^https?:\/\//i.test(clean)) return null;
  const colon = clean.match(/^(?:#{1,6}\s*)?(.+?)\s*[:：]\s*(.*)$/);
  const markdown = clean.match(/^#{1,6}\s+(.+?)\s*$/);
  const bold = !colon && !markdown ? clean.match(/^\*\*(.+?)\*\*\s*$/) : null;
  const rawLabel = (colon || markdown ? (colon || markdown)[1] : bold ? bold[1] : clean).trim();
  const numberedLabel = rawLabel.match(/^\d+(?:\.\d+)+\.?\s+(\D.*)$/) || rawLabel.match(/^\d+(?:\\?\.\d+)*\\?\.\s*(.*)$/);
  const label = (numberedLabel ? numberedLabel[1] : rawLabel).replace(/\\([.*_])/g, "$1").replace(/^\*{1,2}\s*(.*?)\s*\*{1,2}$/, "$1").trim();
  const normalizedLabel = normalizeTextLabel(label);
  const key = TEXT_LABELS.get(normalizedLabel)
    || (normalizedLabel.startsWith("personnagesetroles") ? "roles" : null)
    || (normalizedLabel.startsWith("imagesdereference") ? "media" : null);
  if (!colon && !markdown && !bold && !key) return null;
  const value = (colon ? colon[2] : "").trim().replace(/^\*{1,2}\s*/, "").replace(/\s*\*{1,2}$/, "");
  return { key, label, value, markdown: Boolean(markdown || bold || (!colon && key)), numbered: Boolean(numberedLabel), preserveLabel: ["elementscomplementairesdecivilisationetdeproduction"].includes(normalizedLabel) };
}

function normalizeRoleTable(value) {
  return value.split("\n").map((line) => {
    const trimmed = line.trim();
    if (!trimmed.startsWith("|")) return line;
    const cells = trimmed.split("|").slice(1, -1).map((cell) => cell.trim());
    if (!cells.length || cells.every((cell) => /^:?-{2,}:?$/.test(cell))) return "";
    if (/^personnage$/i.test(cells[0]) && /^camp$/i.test(cells[1] || "")) return "";
    return cells.filter(Boolean).join(" — ");
  }).filter(Boolean).join("\n").trim();
}

function inferLocations(text) {
  const normalized = text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const places = [
    ["Sicile", "sicil[a-z]*"], ["Syracuse", "syracus[a-z]*"], ["Rome", "rome|romain[a-z]*"],
    ["Carthage", "carthag[a-z]*"], ["Agrigente", "agrigent[a-z]*"], ["Messine", "messin[a-z]*"],
    ["Himère", "himer[a-z]*"], ["Italie", "ital[a-z]*"], ["Espagne", "espagn[a-z]*"],
    ["Afrique du Nord", "afrique\\s+du\\s+nord"], ["Numidie", "numid[a-z]*"], ["Libye", "liby[a-z]*"],
    ["Gaule", "gaul[a-z]*"], ["Ibérie", "iber[a-z]*"],
  ];
  return places.map(([label, pattern]) => {
    const match = new RegExp(`\\b(?:${pattern})\\b`).exec(normalized);
    return match ? { label, index: match.index } : null;
  }).filter(Boolean).sort((a, b) => a.index - b.index).map(({ label }) => label).join("\n");
}

function inferDates(text) {
  const folded = text.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const exactDates = [...folded.matchAll(/\b\d{1,4}\s+(?:av\.?\s*j\.?\s*-?\s*c\.?|ap\.?\s*j\.?\s*-?\s*c\.?)\b/gi)].map(([date]) => date.replace(/\s+/g, " ").trim());
  const period = folded.match(/\bpremiere guerre punique\b/i) ? "Première guerre punique"
    : folded.match(/\bdeuxieme guerre punique\b/i) ? "Deuxième guerre punique"
      : folded.match(/\btroisieme guerre punique\b/i) ? "Troisième guerre punique" : "";
  if (period) exactDates.push(`${period}${/phase initiale|periode initiale/i.test(folded) ? " — phase initiale" : ""}${exactDates.length ? "" : " (aucune année précise indiquée dans le texte)"}`);
  return [...new Set(exactDates)].join("\n");
}

function sentences(text) {
  return text.replace(/\r/g, "").replace(/^\s*#{1,6}\s+.*$/gm, "").split(/(?<=[.!?])\s+(?=[A-ZÀ-ÖØ-Þ0-9])/u).map((sentence) => sentence.replace(/^\s*[-*+]\s+/, "").trim()).filter(Boolean);
}

function inferFromStory(text, summarySections, fields) {
  if (!fields.events && summarySections.length) {
    fields.events = summarySections.map(({ title, lines }) => {
      const firstParagraph = lines.join(" ").replace(/\s+/g, " ").trim();
      const firstSentence = sentences(firstParagraph)[0] || firstParagraph;
      return firstSentence ? `${title} — ${firstSentence}` : title;
    }).filter(Boolean).join("\n");
  }
  if (!fields.locations) {
    const locations = inferLocations(text);
    if (locations) fields.locations = locations;
  }
  if (!fields.dates) {
    const dates = inferDates(text);
    if (dates) fields.dates = dates;
  }
  if (!fields.fictionNotes) {
    const fiction = sentences(text).filter((sentence) => /\b(?:dramatisation|dramatis[eé]|fictionnel|fictionnels|fictif|fictive|invent[eé]|invent[eé]e|sc[eè]ne[s]? priv[eé]e[s]?)\b/i.test(sentence));
    if (fiction.length) fields.fictionNotes = [...new Set(fiction)].join("\n");
  }
  if (!fields.effects) {
    const consequences = sentences(text).filter((sentence) => /\b(?:cons[eé]quence[s]?|provoqu[eé]|entra[iî]n[eé]|change l['’]?[eé]quilibre|fragilis[eé]|menac[eé]|repr[eé]sailles|perte[s]? de|aboutit [àa]|permettent? de)\b/i.test(sentence));
    if (consequences.length) fields.effects = [...new Set(consequences)].slice(0, 14).join("\n");
  }
}

export function parseEpisodeStoryText(text) {
  if (typeof text !== "string") throw new Error("Le contenu TXT doit être du texte.");
  if (!text.trim()) throw new Error("Le fichier TXT est vide.");

  const sections = new Map();
  const recognized = new Set();
  const unrecognized = new Set();
  const summarySections = [];
  let current = null;
  let currentSummarySection = null;
  for (const line of text.split(/\r\n|\n|\r/)) {
    if (line.trim().startsWith("![")) continue;
    const metadata = line.trim().replace(/^#{1,6}\s*/, "").replace(/\\([.*_])/g, "$1").replace(/^\*{1,2}(.*?)\*{1,2}$/, "$1").trim();
    const seriesHeading = metadata.match(/^CARTHAGO\s*[—–-]\s*S[ÉE]RIE\s+([1-3])\s*$/i);
    const episodeHeading = metadata.match(/^ÉPISODE\s+(\d+)\s*[—–-]\s*(.+?)\s*$/i);
    const episodeTitleHeading = metadata.match(/^ÉPISODE\s*[—–-]\s*(.+?)\s*$/i);
    if (seriesHeading || episodeHeading || episodeTitleHeading) {
      const key = seriesHeading ? "series" : "episodeNumber";
      if (episodeTitleHeading && !episodeHeading && !seriesHeading) {
        current = "title";
        sections.set("title", [episodeTitleHeading[1].trim()]);
        recognized.add("title");
      } else {
        current = key;
        recognized.add(key);
        if (!sections.has(key)) sections.set(key, []);
        if (seriesHeading) sections.get(key).push(seriesHeading[1]);
        else {
        sections.get(key).push(episodeHeading[1]);
        sections.set("title", [episodeHeading[2].trim()]);
        recognized.add("title");
        }
      }
      continue;
    }
    const heading = textHeading(line);
    if (heading?.key === "ignore") {
      current = null;
      currentSummarySection = null;
      continue;
    }
    if (heading?.key) {
      current = heading.key;
      currentSummarySection = null;
      recognized.add(current);
      if (!sections.has(current)) sections.set(current, []);
      if (heading.preserveLabel) sections.get(current).push(`— ${heading.label} —`);
      if (heading.value.trim()) sections.get(current).push(heading.value.trim());
    } else if (heading?.markdown && current === "synopsis") {
      currentSummarySection = { title: heading.label, lines: [] };
      summarySections.push(currentSummarySection);
      if (unrecognized.size < 25) unrecognized.add(heading.label.slice(0, 80));
    } else if (heading?.markdown && heading.numbered) {
      current = null;
      currentSummarySection = null;
      if (unrecognized.size < 25) unrecognized.add(heading.label.slice(0, 80));
    } else if (current) {
      sections.get(current).push(line);
      if (current === "synopsis" && currentSummarySection) currentSummarySection.lines.push(line);
    }
    if (heading?.markdown && !heading.key && unrecognized.size < 25) unrecognized.add(heading.label.slice(0, 80));
  }
  const readSection = (key) => (sections.get(key) || []).join("\n").trim();
  const fields = { originalStory: text };
  for (const key of ["title", "cycle", "synopsis", "objective", "cliffhanger", "dates", "events", "dramaticSpices", "roles", "locations", "historicalNotes", "fictionNotes", "effects", "imageAlt", "trailerTitle", "shootingDay"]) {
    const rawValue = readSection(key);
    const value = key === "roles" ? normalizeRoleTable(rawValue) : rawValue;
    if (value) fields[key] = value;
  }
  inferFromStory(text, summarySections, fields);

  const durationText = readSection("durationMinutes");
  if (durationText) {
    const duration = durationText.match(/(\d+(?:[.,]\d+)?)\s*(secondes?|seconds?|sec\.?|minutes?|mins?\.?|heures?|hours?|h\.?)/i);
    if (duration) {
      const amount = Number(duration[1].replace(",", "."));
      const unit = duration[2].toLowerCase();
      fields.durationMinutes = /^(?:s|sec\.?|secondes?|seconds?)$/.test(unit) ? amount / 60 : /^(?:h\.?|heures?|hours?)$/.test(unit) ? amount * 60 : amount;
    } else {
      const amount = Number(durationText.trim().match(/^\d+(?:[.,]\d+)?/)?.[0]?.replace(",", "."));
      if (Number.isFinite(amount)) fields.durationMinutes = amount;
    }
  }

  const statusText = readSection("status");
  if (statusText) {
    const status = normStatus(statusText.split("\n")[0]);
    if (status) fields.status = status;
  }

  const seriesText = readSection("series");
  if (seriesText) {
    const series = seriesValue(seriesText) || normSeries(seriesText.split("\n")[0]);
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

function textValue(value) {
  return typeof value === "string" || typeof value === "number" ? String(value).trim() : "";
}

function block(label, value) {
  const text = textValue(value);
  return text ? `${label} : ${text}` : "";
}

function stringList(value) {
  if (typeof value === "string") return value.trim() ? [value.trim()] : [];
  return Array.isArray(value) ? value.map((item) => textValue(item)).filter(Boolean) : [];
}

function recordValue(item, keys) {
  if (typeof item === "string" || typeof item === "number") return String(item).trim();
  if (!isObject(item)) return "";
  const parts = [];
  for (const key of keys) {
    const value = textValue(item[key]);
    if (value && !parts.includes(value)) parts.push(value);
  }
  return parts.join(" — ");
}

function parseCarthagoEpisodeImport(source) {
  const episode = source.episode;
  const project = isObject(source.project) ? source.project : {};
  const fields = {};

  addText(fields, episode, "title");
  if (!fields.title) addText(fields, episode, "working_title", "title");

  const seriesValueInput = episode.series ?? project.series;
  if (hasValue(seriesValueInput)) {
    const series = seriesValue(seriesValueInput);
    if (!series) throw new Error("« project.series » doit être 1, 2 ou 3.");
    fields.series = series;
  }
  const episodeNumber = episode.episodeNumber ?? episode.episode_number;
  if (hasValue(episodeNumber)) {
    const number = Number(episodeNumber);
    if (!Number.isInteger(number) || number < 1) throw new Error("« episode.episode_number » doit être un entier positif.");
    fields.episodeNumber = number;
  }
  const status = textValue(episode.status);
  if (["draft", "planned", "in_progress", "ready", "blocked", "done", "archived"].includes(status)) fields.status = status;

  const synopsis = isObject(episode.synopsis) ? episode.synopsis : {};
  const core = isObject(episode.core_story) ? episode.core_story : {};
  const synopsisParts = [
    block("Logline", episode.logline),
    block("Résumé", synopsis.short),
    block("Résumé détaillé", synopsis.detailed),
    block("Prémisse", core.premise),
  ].filter(Boolean);
  if (synopsisParts.length) fields.synopsis = synopsisParts.join("\n\n");

  const objectiveParts = [
    block("Objectif dramatique", episode.objective),
    block("Conflit central", core.central_conflict),
    block("Question dramatique", core.dramatic_question),
  ].filter(Boolean);
  for (const camp of (Array.isArray(episode.camps) ? episode.camps : [])) {
    if (!isObject(camp)) continue;
    const campObjective = block(`Objectif — ${textValue(camp.name ?? camp.id) || "camp"}`, camp.objective);
    if (campObjective) objectiveParts.push(campObjective);
  }
  if (objectiveParts.length) fields.objective = objectiveParts.join("\n\n");

  const originalStory = episode.originalStory ?? episode.original_story ?? episode.story ?? source.originalStory ?? source.original_story;
  if (hasValue(originalStory)) {
    if (typeof originalStory !== "string") throw new Error("« original_story » doit être un texte.");
    fields.originalStory = originalStory;
  }

  const dateParts = [];
  const period = isObject(episode.period) ? episode.period : {};
  if (period.display) dateParts.push(block("Période", period.display));
  const startYear = textValue(period.start_year_bce);
  const endYear = textValue(period.end_year_bce);
  if (startYear || endYear) dateParts.push(block("Années av. J.-C.", startYear && endYear ? `${startYear}–${endYear}` : startYear || endYear));
  if (period.chronology_note) dateParts.push(block("Note chronologique", period.chronology_note));
  const dates = episode.dates ?? episode.date_references;
  for (const item of (Array.isArray(dates) ? dates : [])) {
    const value = recordValue(item, ["date", "period", "label", "context", "certainty", "note"]);
    if (value) dateParts.push(value);
  }
  if (dateParts.length) fields.dates = dateParts.join("\n");

  const events = [];
  const eventList = episode.synchronized_events ?? episode.events;
  for (const event of (Array.isArray(eventList) ? eventList : [])) {
    if (!isObject(event)) {
      const value = textValue(event);
      if (value) events.push(value);
      continue;
    }
    const title = textValue(event.title ?? event.name ?? event.event);
    const details = [
      block("Objectif", event.objective),
      ...stringList(event.actions).map((item) => `Action : ${item}`),
      ...stringList(event.locations).map((item) => `Lieu : ${item}`),
      ...stringList(event.spices).map((item) => `Ressort : ${item}`),
      block("Conséquence", event.consequence),
      block("Continuité", event.continuity),
    ].filter(Boolean);
    if (title || details.length) events.push([title, ...details].filter(Boolean).join("\n"));
  }
  if (events.length) fields.events = events.join("\n\n");

  const roleLines = [];
  for (const camp of (Array.isArray(episode.camps) ? episode.camps : [])) {
    if (!isObject(camp)) continue;
    const campName = textValue(camp.name ?? camp.id);
    for (const character of (Array.isArray(camp.characters) ? camp.characters : [])) {
      if (typeof character === "string") {
        roleLines.push(campName ? `${character.trim()} — ${campName}` : character.trim());
      } else if (isObject(character)) {
        const name = textValue(character.name ?? character.character);
        if (!name) continue;
        const details = [
          textValue(character.role),
          campName ? `Camp : ${campName}` : "",
          textValue(character.importance) ? `Importance : ${textValue(character.importance)}` : "",
          textValue(character.historical_status) ? `Statut historique : ${textValue(character.historical_status)}` : "",
        ].filter(Boolean);
        roleLines.push([name, ...details].join(" — "));
      }
    }
  }
  if (!roleLines.length && (episode.characters ?? episode.roles)) {
    roleLines.push(...stringList(episode.characters ?? episode.roles));
  }
  if (roleLines.length) fields.roles = [...new Set(roleLines)].join("\n");

  const locationLines = [];
  const locationSeen = new Set();
  const addLocation = (item) => {
    const line = recordValue(item, ["name", "historicalName", "modernName", "type", "camp_id", "purpose", "note"]);
    if (!line) return;
    const key = line.split(" — ", 1)[0].normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    if (locationSeen.has(key)) return;
    locationSeen.add(key);
    locationLines.push(line);
  };
  for (const item of (Array.isArray(episode.locations) ? episode.locations : [])) addLocation(item);
  for (const event of (Array.isArray(eventList) ? eventList : [])) {
    if (isObject(event)) for (const item of stringList(event.locations)) addLocation(item);
  }
  if (locationLines.length) fields.locations = locationLines.join("\n");

  const historicalLines = [];
  for (const item of (Array.isArray(episode.historical_review) ? episode.historical_review : [])) {
    const line = recordValue(item, ["topic", "note", "status"]);
    if (line) historicalLines.push(line);
  }
  if (synopsis.source_text) historicalLines.push(block("Source du synopsis", synopsis.source_text));
  const civilization = isObject(episode.civilization_and_production) ? episode.civilization_and_production : {};
  for (const item of (Array.isArray(civilization.religion) ? civilization.religion : [])) {
    const line = recordValue(item, ["name", "use"]);
    if (line) historicalLines.push(`Religion / référence — ${line}`);
  }
  for (const [key, label] of [["traditions", "Traditions"], ["economy", "Économie"], ["crafts_and_industry", "Artisanat et industrie"], ["costume_notes", "Costumes"]]) {
    const items = stringList(civilization[key]);
    if (items.length) historicalLines.push(`${label} : ${items.join("; ")}`);
  }
  if (isObject(civilization.visual_palette)) {
    const palette = Object.entries(civilization.visual_palette).map(([key, values]) => {
      const items = stringList(values);
      return items.length ? `${key} : ${items.join(", ")}` : "";
    }).filter(Boolean);
    if (palette.length) historicalLines.push(`Palette visuelle indicative : ${palette.join("; ")}`);
  }
  if (historicalLines.length) fields.historicalNotes = historicalLines.join("\n");

  const fictionLines = [];
  const policy = isObject(project.historical_fiction_policy) ? project.historical_fiction_policy : {};
  const policyLabels = [
    ["preserve_original_episode_story", "Préserver le récit original"],
    ["distinguish_historical_facts_from_fiction", "Distinguer faits historiques et fiction"],
    ["do_not_invent_historical_certainties", "Ne pas inventer de certitudes historiques"],
    ["allow_dramatic_improvisation", "Improvisation dramatique autorisée"],
  ];
  for (const [key, label] of policyLabels) if (typeof policy[key] === "boolean") fictionLines.push(`${label} : ${policy[key] ? "oui" : "non"}`);
  for (const item of (Array.isArray(episode.fictional_elements) ? episode.fictional_elements : [])) {
    const line = recordValue(item, ["element", "title", "description", "note", "status"]);
    if (line) fictionLines.push(line);
  }
  for (const camp of (Array.isArray(episode.camps) ? episode.camps : [])) {
    if (!isObject(camp)) continue;
    for (const character of (Array.isArray(camp.characters) ? camp.characters : [])) {
      if (!isObject(character)) continue;
      const status = textValue(character.historical_status);
      const name = textValue(character.name ?? character.character);
      if (name && status && !/^historical$/i.test(status)) fictionLines.push(`${name} — statut historique : ${status}`);
    }
  }
  if (fictionLines.length) fields.fictionNotes = [...new Set(fictionLines)].join("\n");

  const effectLines = [];
  for (const event of (Array.isArray(eventList) ? eventList : [])) {
    if (!isObject(event)) continue;
    const title = textValue(event.title ?? event.name ?? event.event);
    const consequence = textValue(event.consequence);
    if (consequence) effectLines.push(`${title ? `${title} — ` : ""}${consequence}`);
  }
  const selectedSpices = episode.spices_selected ?? episode.spices;
  for (const item of (Array.isArray(selectedSpices) ? selectedSpices : [])) {
    const line = recordValue(item, ["name", "category", "purpose"]);
    if (line) effectLines.push(`Ressort dramatique — ${line}`);
  }
  for (const item of stringList(episode.effects ?? episode.consequences)) effectLines.push(item);
  if (effectLines.length) fields.effects = [...new Set(effectLines)].join("\n");

  const cliffhangerParts = [
    block("Fin / relais", core.ending_hook),
    ...stringList(isObject(episode.continuity) ? episode.continuity.next_episode_hooks : []).map((item) => `Suite : ${item}`),
  ].filter(Boolean);
  const continuity = isObject(episode.continuity) ? episode.continuity : {};
  for (const thread of (Array.isArray(continuity.threads_opened) ? continuity.threads_opened : [])) {
    const line = recordValue(thread, ["name", "planned_followup"]);
    if (line) cliffhangerParts.push(`Fil ouvert : ${line}`);
  }
  for (const thread of (Array.isArray(continuity.threads_resolved) ? continuity.threads_resolved : [])) {
    const line = recordValue(thread, ["name", "resolution", "note"]);
    if (line) cliffhangerParts.push(`Fil résolu : ${line}`);
  }
  if (cliffhangerParts.length) fields.cliffhanger = cliffhangerParts.join("\n");

  if (!Object.keys(fields).length) throw new Error("Le fichier ne contient aucun champ d’épisode à importer.");
  return fields;
}

export function parseEpisodeStoryJson(text) {
  if (typeof text !== "string") throw new Error("Le contenu JSON doit être du texte.");
  let parsed;
  try { parsed = JSON.parse(text); }
  catch { throw new Error("Le fichier sélectionné n’est pas un JSON valide."); }
  // Norme officielle « Fiche épisode » : lecture déterministe, sans IA.
  if (looksLikeNormEpisode(parsed)) {
    const norm = parseNormEpisodeJson(parsed);
    return { format: EPISODE_NORM_FORMAT, sourceFormat: EPISODE_NORM_FORMAT, fields: norm.fields, structured: true, recognizedHeadings: norm.recognized, unrecognizedHeadings: norm.notes };
  }
  if (!isObject(parsed) || !EPISODE_STORY_JSON_FORMATS.includes(parsed.format) || !isObject(parsed.episode)) {
    throw new Error(`Format non reconnu. Utilise le modèle JSON de la norme (« ${EPISODE_NORM_FORMAT} »), ou « ${EPISODE_STORY_FORMAT} » / « ${EPISODE_STORY_IMPORT_FORMAT} » avec un objet « episode ».`);
  }

  const episode = parsed.episode;
  if (parsed.format === EPISODE_STORY_IMPORT_FORMAT) {
    return { format: EPISODE_STORY_IMPORT_FORMAT, sourceFormat: parsed.format, fields: parseCarthagoEpisodeImport(parsed) };
  }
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
  return { format: EPISODE_STORY_FORMAT, sourceFormat: parsed.format, fields };
}

// ---------------------------------------------------------------------------
// Extraction par IA (Gemini) : chaque rubrique du formulaire « Épisodes ».
// Le parseur ci-dessus reste le repli et complète les champs que l’IA laisse vides.
// ---------------------------------------------------------------------------

export const EPISODE_AI_MAX_SOURCE_CHARS = 150_000;

// Consignes alignées sur la « Norme officielle — Fiche épisode » v1.0 de Carthago One.
export const EPISODE_AI_FIELDS = Object.freeze([
  { key: "series", kind: "series", help: "\"1\", \"2\" ou \"3\" seulement si le document nomme la série; sinon \"\"." },
  { key: "title", kind: "text", help: "Titre de l’épisode, sans « Épisode » ni numéro. Jamais un titre générique du type « Épisode 19 »." },
  { key: "episodeNumber", kind: "integer", help: "Numéro dans la série (entier) ou null." },
  { key: "cycle", kind: "text", help: "Cycle narratif tel qu’écrit (ex. « III — Le siège de Carthage »)." },
  { key: "synopsis", kind: "text", help: "Résumé détaillé chronologique repris du document : situation initiale, déclencheur, intrigues, événement central, réactions, conséquences, situation finale. Pas de liste de personnages ni de découpage scène par scène." },
  { key: "objective", kind: "text", help: "Objectif dramatique : changement principal, conflit central, enjeux, évolution des personnages, ce que le spectateur doit comprendre, conséquence pour la suite." },
  { key: "roles", kind: "lines", help: "UN personnage par élément, au format « Nom — camp — fonction — catégorie (principal / secondaire / tertiaire / figuration) — historique ou fictif » (laisse vide une partie inconnue). Les groupes (soldats, marchands, foule…) sont de la figuration. JAMAIS un lieu ici." },
  { key: "locations", kind: "lines", help: "UN lieu par élément, au format « Nom — catégorie (ville, palais, port, temple, camp militaire, champ de bataille, marché, navire, espace maritime…) — région ». Un lieu qui sert d’en-tête de groupe de personnages (ex. « Messine / Sicile ») va ici." },
  { key: "dates", kind: "lines", help: "UNE date ou période par élément (année, saison, mois si connus, ou période approximative). N’invente jamais une date précise; ajoute « (date incertaine) » quand le document l’indique ou quand ce n’est pas sûr, et « (fictive) » pour une date inventée." },
  { key: "events", kind: "lines", help: "UN événement par élément, dans l’ordre chronologique, au format « Titre — description courte — catégorie (militaire, politique, espionnage, civil, religieux, personnel) — historique ou fictif ». Vise au moins 10 événements si le document en contient autant; n’en invente pas." },
  { key: "dramaticSpices", kind: "lines", help: "Épices dramatiques présentes (trahison, espionnage, infiltration, sabotage, embuscade, poursuite, évasion, otage, corruption, chantage, manipulation, rivalité politique, romance, relation secrète, vengeance, jalousie, loyauté, mutinerie, révolte, suspicion, révélation d’un secret…), UNE par élément : « Épice — personnages concernés — événement associé »." },
  { key: "historicalNotes", kind: "text", help: "Repères historiques cités par le document, chacun avec son niveau de fiabilité s’il est indiqué (attesté, rapporté par une source ancienne, débattu, reconstruction, non confirmé). Ne présente jamais une tradition contestée comme un fait." },
  { key: "fictionNotes", kind: "text", help: "Inventions et libertés : personnages fictifs, relations, missions, chronologie condensée, événements déplacés, avec l’écart historique quand le document le dit." },
  { key: "effects", kind: "text", help: "Effets et conséquences (militaires, politiques, économiques, sociales, personnelles, stratégiques)." },
  { key: "cliffhanger", kind: "text", help: "Fin / relais : où se termine l’épisode, situation des camps, conflits ouverts, ce qui est annoncé pour la suite." },
  { key: "imageAlt", kind: "text", help: "Description de l’image principale si le document en donne une." },
  { key: "trailerTitle", kind: "text", help: "Titre de la bande-annonce si le document en donne un." },
  { key: "durationMinutes", kind: "number", help: "Durée prévue en minutes (nombre) ou null." },
  { key: "shootingDay", kind: "text", help: "Journée(s) de tournage si le document en parle." },
]);

export const EPISODE_AI_CONFIDENCE = Object.freeze(["haute", "moyenne", "basse"]);

export function createEpisodeExtractionPrompt(sourceText) {
  const text = String(sourceText || "");
  if (!text.trim()) throw new Error("Le fichier est vide.");
  if (text.length > EPISODE_AI_MAX_SOURCE_CHARS) throw new Error("Texte trop long pour l’extraction IA.");
  const schema = EPISODE_AI_FIELDS.map(({ key, help }) => `- "${key}": ${help}`).join("\n");
  return [
    "Tu prépares les propositions d’une fiche épisode de la série historique Carthago One (guerres puniques), selon la norme officielle de la fiche épisode.",
    "Règles absolues :",
    "- Range chaque information dans SA rubrique. Utilise uniquement ce qui est écrit dans le document : n’invente rien, ne complète pas avec tes connaissances.",
    "- Si une rubrique n’est pas couverte, renvoie une valeur vide (\"\", [] ou null). Ne remplis jamais un champ pour le remplir.",
    "- Distingue toujours l’historique du fictif.",
    "- Reprends les formulations du document quand c’est possible, en français.",
    "",
    "Réponds UNIQUEMENT par un objet JSON. Pour chaque clé ci-dessous, donne un objet {\"value\": ..., \"source\": \"passage exact du document (200 caractères max) qui justifie la valeur\", \"confidence\": \"haute\" | \"moyenne\" | \"basse\"} :",
    schema,
    "Les rubriques de type liste ont une \"value\" qui est un tableau de chaînes.",
    "Ajoute aussi la clé \"unmapped\" : tableau des passages importants du document (200 caractères max chacun) qui n’entrent dans aucune rubrique.",
    "",
    "DOCUMENT :",
    "<<<",
    text,
    ">>>",
  ].join("\n");
}

function stripJsonFence(text) {
  const raw = String(text || "").trim();
  const fenced = raw.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  const body = fenced ? fenced[1] : raw;
  const start = body.indexOf("{");
  const end = body.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("aucun objet JSON");
  return body.slice(start, end + 1);
}

function cleanAiText(value, max = 20_000) {
  if (value === null || value === undefined) return "";
  if (Array.isArray(value)) value = value.map((item) => cleanAiText(item, 2_000)).filter(Boolean).join("\n");
  else if (typeof value === "object") value = Object.values(value).map((item) => cleanAiText(item, 2_000)).filter(Boolean).join(" — ");
  return String(value).replace(/\r\n?/g, "\n").replace(/\u0000/g, "").trim().slice(0, max);
}

function normalizeSnippet(value, max = 240) {
  return String(value ?? "").replace(/\s+/g, " ").trim().slice(0, max);
}

function foldForMatch(value) {
  return String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

// Renvoie les champs proposés, et à part le passage source et la confiance de chaque champ.
export function parseEpisodeExtractionDetailed(responseText, sourceText) {
  let data;
  try {
    data = JSON.parse(stripJsonFence(responseText));
  } catch (error) {
    throw new Error(`réponse non JSON (${error.message})`);
  }
  if (!isObject(data)) throw new Error("la réponse n’est pas un objet");
  const foldedSource = foldForMatch(sourceText);
  const fields = {};
  const sources = {};
  for (const { key, kind } of EPISODE_AI_FIELDS) {
    const entry = data[key];
    const wrapped = isObject(entry) && Object.hasOwn(entry, "value");
    const value = wrapped ? entry.value : entry;
    if (!hasValue(value) || (Array.isArray(value) && !value.length)) continue;
    let accepted = false;
    if (kind === "series") {
      const series = seriesValue(value);
      if (series) { fields.series = series; accepted = true; }
    } else if (kind === "integer") {
      const number = Number(String(value).match(/\d+/)?.[0]);
      if (Number.isInteger(number) && number > 0 && number < 1000) { fields.episodeNumber = number; accepted = true; }
    } else if (kind === "number") {
      const number = Number(String(value).replace(",", ".").match(/\d+(?:\.\d+)?/)?.[0]);
      if (Number.isFinite(number) && number > 0 && number < 1000) { fields[key] = number; accepted = true; }
    } else if (kind === "lines") {
      const items = (Array.isArray(value) ? value : String(value).split(/\n+/))
        .map((item) => cleanAiText(item, 500).replace(/^\s*(?:[-*•]|\d+[.)])\s+/, "").replace(/\s+/g, " ").replace(/(?:\s+—\s*)+$/, "").trim())
        .filter(Boolean);
      const unique = [...new Set(items)].slice(0, 200);
      if (unique.length) { fields[key] = unique.join("\n"); accepted = true; }
    } else {
      const text = cleanAiText(value, ["title", "cycle", "trailerTitle", "imageAlt", "shootingDay"].includes(key) ? 300 : 20_000);
      if (text) { fields[key] = text; accepted = true; }
    }
    if (accepted && wrapped) {
      const source = normalizeSnippet(entry.source);
      const confidence = EPISODE_AI_CONFIDENCE.includes(String(entry.confidence).toLowerCase()) ? String(entry.confidence).toLowerCase() : "";
      // Un passage source qui n’existe pas dans le document n’est pas montré comme preuve.
      const found = source && foldedSource.includes(foldForMatch(source).slice(0, 120));
      sources[key] = { source: found ? source : "", sourceFound: Boolean(found), confidence: found ? confidence : (confidence === "haute" ? "moyenne" : confidence || "basse") };
    }
  }
  const unmapped = (Array.isArray(data.unmapped) ? data.unmapped : [])
    .map((item) => normalizeSnippet(typeof item === "string" ? item : item?.text ?? item?.source ?? "", 240))
    .filter(Boolean).slice(0, 30);
  // Le récit original n’est jamais réécrit par l’IA : c’est le fichier tel quel.
  fields.originalStory = String(sourceText);
  return { fields, sources, unmapped };
}

export function parseEpisodeExtraction(responseText, sourceText) {
  return parseEpisodeExtractionDetailed(responseText, sourceText).fields;
}

// Norme §20 « Réextraction » : ne jamais écraser une valeur déjà présente.
// Les champs vides reçoivent la proposition; les autres restent tels quels et la proposition est à valider.
export function planEpisodeImport(proposed, current = {}) {
  const fill = {};
  const review = {};
  const same = [];
  for (const [key, value] of Object.entries(proposed || {})) {
    if (!hasValue(value)) continue;
    const before = String(current[key] ?? "").trim();
    const after = String(value).trim();
    if (!before) fill[key] = value;
    else if (before === after || (key === "durationMinutes" && Number(before) === Number(after))) same.push(key);
    else review[key] = value;
  }
  return { fill, review, same };
}

// L’IA gagne là où elle a rempli une rubrique; le parseur comble les vides.
export function mergeEpisodeExtraction(aiFields, parserFields = {}) {
  const merged = { ...parserFields };
  for (const [key, value] of Object.entries(aiFields || {})) {
    if (hasValue(value)) merged[key] = value;
  }
  return merged;
}
