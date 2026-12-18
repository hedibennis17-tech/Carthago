const CAMERA_TERMS = [
  "TRÈS GROS PLAN", "TRES GROS PLAN", "GROS PLAN", "PLAN RAPPROCHÉ", "PLAN RAPPROCHE",
  "PLAN AMÉRICAIN", "PLAN AMERICAIN", "PLAN D'ENSEMBLE", "PLAN D’ENSEMBLE", "PLAN GÉNÉRAL", "PLAN GENERAL",
  "PLAN MOYEN", "PLAN SUBJECTIF", "PLAN AÉRIEN", "PLAN AERIEN", "PLAN DE DRONE", "STEADICAM",
  "TRAVELLING", "TRAVELING", "CAMÉRA PORTÉE", "CAMERA PORTEE", "PANORAMIQUE", "ZOOM", "DRONE",
];

const ENTITY_FIELDS = {
  characters: ["name"],
  units: ["unitName"],
  costumes: ["costumeName", "costumeCode"],
  props: ["assetName"],
  equipment: ["equipmentName"],
  ships: ["vesselName"],
  sets: ["setName"],
  locations: ["siteName", "ancientPlace"],
  research: ["subject"],
};

const normalize = (value = "") => String(value).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleUpperCase("fr");
const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function lineRecords(text) {
  const rawLines = String(text).split("\n");
  let offset = 0;
  return rawLines.map((raw) => {
    const line = raw.replace(/\r$/, "");
    const record = { text: line, start: offset, end: offset + line.length };
    offset += raw.length + 1;
    return record;
  });
}

function isSceneHeading(line) {
  return /^(?:SC[EÈ]NE(?:\s+\d+)?\b|(?:INT|EXT)(?:\.|\/|\b))/i.test(line.trim());
}

function matchOccurrence(text, term) {
  const value = normalize(term).trim();
  if (!value || value.length < 2) return null;
  const expression = new RegExp(`(^|[^\\p{L}\\p{N}])${escapeRegExp(value)}(?=$|[^\\p{L}\\p{N}])`, "iu");
  const match = expression.exec(normalize(text));
  return match ? match.index + match[1].length : null;
}

function excerptAt(text, index, term) {
  if (index === null || index === undefined) return "";
  const start = Math.max(0, index - 90);
  const end = Math.min(text.length, index + term.length + 110);
  return text.slice(start, end).replace(/\s+/g, " ").trim();
}

function explicitMatches(block, terms) {
  const normalizedBlock = normalize(block);
  return terms.filter((term) => {
    const normalizedTerm = normalize(term);
    return new RegExp(`(^|[^\\p{L}\\p{N}])${escapeRegExp(normalizedTerm)}(?=$|[^\\p{L}\\p{N}])`, "iu").test(normalizedBlock);
  });
}

function titleFor(moduleId, record) {
  return (ENTITY_FIELDS[moduleId] || []).map((key) => record?.[key]).find((value) => typeof value === "string" && value.trim()) || "";
}

function knownEntitySuggestions(block, sceneNumber, records) {
  const suggestions = [];
  for (const [moduleId, keys] of Object.entries(ENTITY_FIELDS)) {
    for (const record of records?.[moduleId] || []) {
      for (const key of keys) {
        const label = String(record?.[key] || "").trim();
        if (!label || label.length < 3) continue;
        const occurrence = matchOccurrence(block, label);
        if (occurrence === null) continue;
        suggestions.push({
          id: `${moduleId}:${record.id}:scene-${sceneNumber}`,
          moduleId,
          recordId: record.id,
          label: titleFor(moduleId, record) || label,
          sceneNumber,
          sourceExcerpt: excerptAt(block, occurrence, label),
          confidence: "exact_name_match",
          reviewStatus: "proposed",
        });
        break;
      }
    }
  }
  return suggestions;
}

export function parseScript(text, records = {}) {
  const source = String(text || "");
  const lines = lineRecords(source);
  const headingIndexes = lines.map((line, index) => isSceneHeading(line.text) ? index : -1).filter((index) => index >= 0);
  const scenes = headingIndexes.map((lineIndex, index) => {
    const first = lines[lineIndex];
    const lastLineIndex = headingIndexes[index + 1] ?? lines.length;
    const last = lastLineIndex < lines.length ? lines[lastLineIndex] : null;
    const end = last ? last.start - 1 : source.length;
    const block = source.slice(first.start, end).trim();
    const heading = first.text.trim();
    const explicitNumber = heading.match(/^SC[EÈ]NE\s+(\d+)/i)?.[1] || null;
    const sceneNumber = explicitNumber ? Number(explicitNumber) : index + 1;
    const intExt = heading.match(/\b(INT\.?\/EXT\.?|EXT\.?\/INT\.?|INT\.?|EXT\.?)\b/i)?.[1] || "";
    const timeOfDay = heading.match(/\b(JOUR|NUIT|AUBE|CR[EÉ]PUSCULE|DAY|NIGHT|DAWN|DUSK)\b/i)?.[1] || "";
    const cameraDirections = explicitMatches(block, CAMERA_TERMS);
    const normalizedCamera = [...new Set(cameraDirections.map((item) => normalize(item)))];
    const cameraTermByNormalized = new Map(CAMERA_TERMS.map((item) => [normalize(item), item]));
    const shots = normalizedCamera.map((cameraDirection, shotIndex) => {
      const rawTerm = cameraTermByNormalized.get(cameraDirection) || cameraDirection;
      const occurrence = matchOccurrence(block, rawTerm);
      return {
        id: `scene-${sceneNumber}-shot-${shotIndex + 1}`,
        sceneNumber,
        shotNumber: shotIndex + 1,
        cameraDirection: rawTerm,
        visualDescription: "",
        sourceExcerpt: excerptAt(block, occurrence, rawTerm),
        imageReference: "",
        imageAlt: "",
        imageSource: "",
        status: "proposed",
      };
    });
    const dialogueCues = block.split(/\r?\n/).map((line) => line.trim()).filter((line) =>
      line.length >= 2 && line.length <= 60 && /^[A-ZÀ-ÖØ-Þ][A-ZÀ-ÖØ-Þ0-9 .’'()-]+$/.test(line)
      && !/^(SC[EÈ]NE|INT\.?|EXT\.?|PLAN |GROS PLAN|TRAVELLING|STEADICAM|FONDU|COUPURE|MUSIQUE|SON )/.test(line),
    );
    return {
      id: `parsed-scene-${index + 1}`,
      sceneNumber,
      explicitNumber: Boolean(explicitNumber),
      heading,
      interiorExterior: intExt,
      timeOfDay,
      sourceStart: first.start,
      sourceEnd: end,
      sourceExcerpt: block.slice(0, 360),
      dialogueCues: [...new Set(dialogueCues)],
      cameraDirections: [...new Set(cameraDirections)],
      shots,
      reviewStatus: "proposed",
    };
  });

  const breakdown = scenes.flatMap((scene) => {
    const block = source.slice(scene.sourceStart, scene.sourceEnd);
    return knownEntitySuggestions(block, scene.sceneNumber, records);
  });
  const warnings = [];
  if (!source.trim()) warnings.push("Le texte du scénario est vide.");
  else if (!scenes.length) warnings.push("Aucun en-tête de scène explicite INT./EXT. ou SCÈNE n’a été détecté; rien n’a été créé.");
  if (scenes.some((scene) => !scene.explicitNumber)) warnings.push("Certaines scènes n’ont pas de numéro explicite; leur rang d’apparition est seulement un repère de travail.");

  return {
    parserVersion: "deterministic-1",
    analyzedAt: new Date().toISOString(),
    scenes,
    storyboard: scenes.flatMap((scene) => scene.shots),
    breakdown,
    warnings,
  };
}

export function parseJsonArray(value) {
  try {
    const parsed = JSON.parse(String(value || "[]"));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}
