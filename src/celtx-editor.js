// Celtx-style screenplay model. The screenplay text itself is never rewritten: each line
// keeps its exact characters and only its element type (scene, action, character…) is
// stored beside it, so the 90 existing episodes stay byte for byte as they are.

export const ELEMENTS = [
  { id: "scene", fr: "Scène", en: "Scene heading", key: "1" },
  { id: "action", fr: "Action", en: "Action", key: "2" },
  { id: "character", fr: "Personnage", en: "Character", key: "3" },
  { id: "parenthetical", fr: "Parenthèse", en: "Parenthetical", key: "4" },
  { id: "dialogue", fr: "Dialogue", en: "Dialogue", key: "5" },
  { id: "transition", fr: "Transition", en: "Transition", key: "6" },
  { id: "shot", fr: "Plan", en: "Shot", key: "7" },
];

const ELEMENT_IDS = new Set(ELEMENTS.map((element) => element.id));
const TAB_ORDER = ["action", "character", "parenthetical", "dialogue", "transition", "shot", "scene"];
// What Celtx offers on the next line after Entrée.
export const NEXT_ON_ENTER = { scene: "action", action: "action", character: "dialogue", parenthetical: "dialogue", dialogue: "character", transition: "scene", shot: "action" };

const CAMERA_START = /^(TR[EÈ]S GROS PLAN|GROS PLAN|PLAN (RAPPROCH[EÉ]|AM[EÉ]RICAIN|D[’']ENSEMBLE|G[EÉ]N[EÉ]RAL|MOYEN|SUBJECTIF|A[EÉ]RIEN|DRONE|DE DRONE)|STEADICAM|TRAVELLING|TRAVELING|CAM[EÉ]RA PORT[EÉ]E|PANORAMIQUE|INSERT|POV)\b/i;
const TRANSITION = /^(FONDU( AU NOIR| ENCHA[IÎ]N[EÉ])?|ENCHA[IÎ]N[EÉ]|COUPE( FRANCHE)?|CUT TO|FADE (IN|OUT|TO BLACK)|DISSOLVE TO|SMASH CUT)\b.*$|^[A-ZÀ-ÖØ-Þ ]+ (À|A|TO):$/;

export function isSceneHeadingLine(line = "") {
  return /^(?:SC[EÈ]NE(?:\s+\d+)?\b|(?:INT|EXT)(?:\.|\/|\b)|I\/E\b)/i.test(line.trim());
}

function isUpperCue(text) {
  const bare = text.replace(/\((?:CONT|SUITE|V\.?O\.?|O\.?S\.?|H\.?C\.?|OFF|CONT'D|CONT’D)[^)]*\)/gi, "").trim();
  return bare.length >= 2 && bare.length <= 40 && /^[A-ZÀ-ÖØ-Þ][A-ZÀ-ÖØ-Þ0-9 .’'\-]+$/.test(bare) && /[A-ZÀ-ÖØ-Þ]{2}/.test(bare);
}

export function normalizeElement(value, fallback = "action") {
  return ELEMENT_IDS.has(value) ? value : fallback;
}

// Guesses each line's element from the text alone (used when no saved format matches).
export function detectElements(lines = []) {
  const types = [];
  let previous = "";
  for (let index = 0; index < lines.length; index += 1) {
    const text = String(lines[index] ?? "").trim();
    const next = String(lines[index + 1] ?? "").trim();
    let type = "action";
    if (!text) type = "action";
    else if (isSceneHeadingLine(text)) type = "scene";
    else if (TRANSITION.test(text)) type = "transition";
    else if (/^\(.*\)$/.test(text) && ["character", "dialogue", "parenthetical"].includes(previous)) type = "parenthetical";
    else if (["character", "parenthetical"].includes(previous) || (previous === "dialogue" && lines[index - 1]?.trim())) type = previous === "dialogue" && isUpperCue(text) && next ? "character" : "dialogue";
    else if (CAMERA_START.test(text) && text === text.toUpperCase().slice(0, text.length)) type = "shot";
    else if (isUpperCue(text) && next && !isSceneHeadingLine(next)) type = "character";
    types.push(type);
    previous = text ? type : "";
  }
  return types;
}

export function parseFormat(value) {
  try {
    const parsed = typeof value === "string" ? JSON.parse(value || "{}") : value;
    return parsed && typeof parsed === "object" && Array.isArray(parsed.types) ? parsed : null;
  } catch { return null; }
}

// The saved types are used only when they still describe the same number of lines,
// otherwise the text was changed elsewhere and the types are guessed again.
export function elementsFor(text = "", formatJson = "") {
  const lines = String(text).split("\n");
  const saved = parseFormat(formatJson);
  const types = saved && saved.types.length === lines.length ? saved.types.map((type) => normalizeElement(type)) : detectElements(lines);
  return { lines, types };
}

export function serializeFormat(types = []) {
  return JSON.stringify({ version: 1, types: types.map((type) => normalizeElement(type)) });
}

export function cycleElement(type, direction = 1) {
  const index = TAB_ORDER.indexOf(normalizeElement(type));
  return TAB_ORDER[(index + (direction < 0 ? -1 : 1) + TAB_ORDER.length) % TAB_ORDER.length];
}

// Scene numbers follow an explicit "SCÈNE 12" when present, otherwise the running count.
export function sceneNumbers(lines = [], types = []) {
  const numbers = [];
  let count = 0;
  lines.forEach((line, index) => {
    if (types[index] !== "scene") { numbers.push(null); return; }
    const explicit = String(line).trim().match(/^SC[EÈ]NE\s+(\d+)/i)?.[1];
    count = explicit ? Number(explicit) : count + 1;
    numbers.push(count);
  });
  return numbers;
}

const WIDTH = { scene: 61, action: 61, shot: 61, transition: 61, character: 38, parenthetical: 26, dialogue: 35 };
const SPACE_BEFORE = new Set(["scene", "action", "character", "transition", "shot"]);
export const LINES_PER_PAGE = 55;

const wordCount = (text = "") => (String(text).match(/[\p{L}\p{N}][\p{L}\p{N}’'\-]*/gu) || []).length;

// Estimated pages in Courier 12 (≈ 55 printed lines a page, ≈ 1 minute a page).
// These are indications: nothing is ever cut or blocked to fit a length.
export function screenplayStats(lines = [], types = [], { targetMinutes = 60 } = {}) {
  let printed = 0;
  let words = 0;
  const scenes = [];
  let current = null;
  let previous = "";
  lines.forEach((line, index) => {
    const text = String(line).trim();
    const type = normalizeElement(types[index]);
    if (type === "scene") {
      current = { lineIndex: index, heading: text, printed: 0, words: 0 };
      scenes.push(current);
    }
    if (!text) { previous = ""; return; }
    const count = Math.max(1, Math.ceil(text.length / WIDTH[type]));
    const gap = SPACE_BEFORE.has(type) && previous && !(type === "action" && previous === "action") ? 1 : 0;
    printed += count + gap;
    const lineWords = wordCount(text);
    words += lineWords;
    if (current) { current.printed += count + gap; current.words += lineWords; }
    previous = type;
  });
  const pages = printed / LINES_PER_PAGE;
  const numbers = sceneNumbers(lines, types);
  return {
    words,
    pages: Math.round(pages * 10) / 10,
    minutes: Math.round(pages),
    targetMinutes,
    targetPages: targetMinutes,
    scenes: scenes.map((scene) => {
      const scenePages = scene.printed / LINES_PER_PAGE;
      return { ...scene, number: numbers[scene.lineIndex], pages: Math.round(scenePages * 10) / 10, dense: scenePages > 4 || (scenePages > 0.3 && scene.words / scenePages > 260) };
    }),
  };
}

// Breakdown categories, each tied to the production module that holds its records.
export const BREAKDOWN_CATEGORIES = [
  { id: "characters", fr: "Personnages", en: "Characters", moduleId: "characters", color: "#f6c4c0" },
  { id: "units", fr: "Armées & figurants", en: "Armies & extras", moduleId: "units", color: "#f8d7a8" },
  { id: "locations", fr: "Lieux", en: "Locations", moduleId: "locations", color: "#c9e7c4" },
  { id: "sets", fr: "Décors", en: "Sets", moduleId: "sets", color: "#bfe3df" },
  { id: "costumes", fr: "Costumes & continuité", en: "Costumes", moduleId: "costumes", color: "#ddc9ef" },
  { id: "props", fr: "Accessoires & armes", en: "Props & weapons", moduleId: "props", color: "#f6eba0" },
  { id: "ships", fr: "Navires & véhicules", en: "Ships & vehicles", moduleId: "ships", color: "#bcd6f2" },
  { id: "animals", fr: "Animaux", en: "Animals", moduleId: null, color: "#e2cdb6" },
  { id: "equipment", fr: "Matériel technique", en: "Equipment", moduleId: "equipment", color: "#d9dde0" },
  { id: "sfx", fr: "Effets spéciaux & cascades", en: "SFX & stunts", moduleId: "safety", color: "#f5c2dc" },
  { id: "crew", fr: "Équipe & métiers", en: "Crew", moduleId: "crew", color: "#bfe8f2" },
];

export const categoryById = (id) => BREAKDOWN_CATEGORIES.find((category) => category.id === id) || null;
export const categoryForModule = (moduleId) => BREAKDOWN_CATEGORIES.find((category) => category.moduleId === moduleId) || null;

export const foldText = (value = "") => String(value).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[’']/g, "'").replace(/\s+/g, " ").trim();

// Finds every whole-word occurrence of the tagged terms in one line, longest first and
// without overlaps, so the editor can color them.
export function findTagRanges(line = "", tags = []) {
  const folded = String(line).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/’/g, "'");
  // NFD folding can change length only for decomposed letters, which we strip; map back by index.
  const map = [];
  for (let index = 0; index < line.length; index += 1) {
    const piece = line[index].normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    for (let k = 0; k < piece.length; k += 1) map.push(index);
  }
  const ranges = [];
  const sorted = [...tags].filter((tag) => foldText(tag.label).length >= 2).sort((a, b) => foldText(b.label).length - foldText(a.label).length);
  for (const tag of sorted) {
    const needle = foldText(tag.label);
    let from = 0;
    while (from <= folded.length) {
      const at = folded.indexOf(needle, from);
      if (at < 0) break;
      const before = folded[at - 1];
      const after = folded[at + needle.length];
      const boundary = (char) => char === undefined || !/[\p{L}\p{N}]/u.test(char);
      const start = map[at] ?? at;
      const end = (map[at + needle.length - 1] ?? at + needle.length - 1) + 1;
      if (boundary(before) && boundary(after) && !ranges.some((range) => start < range.end && end > range.start)) ranges.push({ start, end, tag });
      from = at + needle.length;
    }
  }
  return ranges.sort((a, b) => a.start - b.start);
}

// Looks for an existing record before anyone creates one: exact name, then a name that
// contains or is contained in the term, folded for accents and case.
export function matchRecords(term, records = [], titleOf = (record) => record.name || "") {
  const needle = foldText(term);
  if (!needle) return [];
  const scored = [];
  for (const record of records) {
    const names = [titleOf(record), ...(String(record.aliases || record.alias || "").split(/[,;\n]/))].map(foldText).filter(Boolean);
    let score = 0;
    for (const name of names) {
      if (name === needle) score = Math.max(score, 3);
      else if (name.split(" ").includes(needle) || needle.split(" ").includes(name)) score = Math.max(score, 2);
      else if (name.includes(needle) || needle.includes(name)) score = Math.max(score, 1);
    }
    if (score) scored.push({ record, score });
  }
  return scored.sort((a, b) => b.score - a.score).slice(0, 8).map((item) => item.record);
}

export function sceneNumberAt(lines = [], types = [], lineIndex = 0) {
  const numbers = sceneNumbers(lines, types);
  for (let index = Math.min(lineIndex, lines.length - 1); index >= 0; index -= 1) if (numbers[index]) return numbers[index];
  return null;
}

const NOT_A_NAME = /^(SC[EÈ]NE|INT|EXT|PLAN|GROS|TR[EÈ]S|STEADICAM|TRAVELLING|DRONE|FONDU|COUPE|CUT|FADE|ENCHA|INSERT|POV|MUSIQUE|SON|TITRE|CARTON|NOIR|FIN)\b/;
const INLINE_CUE = /^([A-ZÀ-ÖØ-Þ][A-ZÀ-ÖØ-Þ0-9’'\-]*(?: [A-ZÀ-ÖØ-Þ0-9][A-ZÀ-ÖØ-Þ0-9’'\-]*){0,4})\s*(\([^)]{1,160}\))?\s+(.+)$/;

// Optional reformatting, only on an explicit click: splits lines written as
// "BRUTUS (Pointant) Ils ne donneront…" into character, parenthetical and dialogue
// lines. Everything else is kept exactly as written.
export function splitInlineDialogue(lines = [], types = []) {
  const outLines = [];
  const outTypes = [];
  let changed = 0;
  lines.forEach((line, index) => {
    const type = normalizeElement(types[index]);
    const text = String(line).trim();
    const match = type === "action" ? text.match(INLINE_CUE) : null;
    const name = match?.[1]?.trim() || "";
    const rest = match?.[3]?.trim() || "";
    const looksSpoken = match && name.length >= 2 && !NOT_A_NAME.test(name) && (match[2] || /^[A-ZÀ-ÖØ-Þ«"“¿¡][a-zà-öø-ÿ«"“ ,'’!?.…]/.test(rest) || /^[«"“]/.test(rest));
    if (looksSpoken) {
      outLines.push(name); outTypes.push("character");
      if (match[2]) { outLines.push(match[2]); outTypes.push("parenthetical"); }
      outLines.push(rest); outTypes.push("dialogue");
      changed += 1;
    } else {
      outLines.push(line); outTypes.push(type);
    }
  });
  return { lines: outLines, types: outTypes, changed };
}

export const TAG_SCENE_MAX_CHARS = 20_000;

export function createSceneTagPrompt({ sceneText = "", catalog = {}, episodeLabel = "" } = {}) {
  const categories = BREAKDOWN_CATEGORIES.map((category) => `- ${category.id} : ${category.fr}`).join("\n");
  const known = Object.entries(catalog).map(([categoryId, rows]) => `${categoryId} : ${(rows || []).slice(0, 300).map((row) => `${row.id}=${row.name}`).join(" | ")}`).join("\n");
  return [
    "Tu fais le dépouillement de production (breakdown) d’une scène de scénario, comme dans Celtx.",
    episodeLabel ? `Épisode : ${episodeLabel}` : "",
    "Repère les éléments utiles à la production : personnages, armées et figurants, lieux, décors, costumes, accessoires et armes, navires et véhicules, animaux, matériel technique, effets spéciaux et cascades, équipe.",
    "Règles :",
    "1. « text » doit être recopié EXACTEMENT tel qu’il apparaît dans la scène (même orthographe), 1 à 6 mots.",
    "2. « category » doit être l’un de ces identifiants :",
    categories,
    "3. Si l’élément correspond à une fiche existante de la liste ci-dessous (même personne/objet, nom ou variante de nom), mets son identifiant dans « recordId ». Sinon mets null. N’invente jamais d’identifiant.",
    "4. Un même élément n’apparaît qu’une fois. Pas de mots vides, pas de verbes seuls.",
    "5. « confidence » entre 0 et 1.",
    "Réponds uniquement en JSON : {\"tags\":[{\"text\":\"…\",\"category\":\"…\",\"recordId\":null,\"confidence\":0.8}]}",
    "Fiches existantes par catégorie (id=nom) :",
    known || "(aucune)",
    "Scène :",
    "<<<",
    String(sceneText).slice(0, TAG_SCENE_MAX_CHARS),
    ">>>",
  ].filter(Boolean).join("\n");
}

// Keeps only what can be checked: the text must be in the scene, the category must
// exist, and a record id must be one of the ids that were sent. Nothing is created.
export function parseSceneTags(raw, sceneText = "", catalog = {}) {
  let parsed;
  const cleaned = String(raw || "").trim().replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "");
  try { parsed = JSON.parse(cleaned); } catch { throw new Error("la réponse n’est pas un JSON valide."); }
  const list = Array.isArray(parsed) ? parsed : parsed?.tags;
  if (!Array.isArray(list)) throw new Error("la liste « tags » manque.");
  const scene = foldText(sceneText);
  const seen = new Set();
  const tags = [];
  for (const item of list.slice(0, 200)) {
    if (!item || typeof item !== "object") continue;
    const text = String(item.text || "").replace(/\s+/g, " ").trim().slice(0, 120);
    const category = categoryById(String(item.category || ""));
    if (!text || text.length < 2 || !category || !scene.includes(foldText(text))) continue;
    const key = `${category.id}:${foldText(text)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const ids = new Set((catalog[category.id] || []).map((row) => row.id));
    const recordId = typeof item.recordId === "string" && ids.has(item.recordId) ? item.recordId : null;
    const confidence = Number.isFinite(Number(item.confidence)) ? Math.max(0, Math.min(1, Number(item.confidence))) : null;
    tags.push({ text, category: category.id, recordId, confidence });
    if (tags.length >= 80) break;
  }
  return tags;
}
