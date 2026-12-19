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

function storyboardId(prefix) {
  const token = globalThis.crypto?.randomUUID?.() || `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}-${token}`;
}

function positiveInteger(value, fallback = 1) {
  const number = Number(value);
  return Number.isInteger(number) && number > 0 ? number : fallback;
}

export function addStoryboardScene(shots = []) {
  const sceneNumber = Math.max(0, ...shots.map((shot) => Number(shot.sceneNumber) || 0)) + 1;
  return [...shots, {
    id: storyboardId(`manual-scene-${sceneNumber}-shot-1`),
    sceneNumber,
    shotNumber: 1,
    cameraDirection: "",
    visualDescription: "",
    sourceExcerpt: "",
    imageReference: "",
    imageAlt: "",
    imageSource: "",
    status: "proposed",
  }];
}

export function duplicateStoryboardShot(shots = [], index) {
  if (!Number.isInteger(index) || index < 0 || index >= shots.length) return [...shots];
  const source = shots[index];
  const sceneNumber = positiveInteger(source.sceneNumber);
  const shotNumber = Math.max(0, ...shots.filter((shot) => Number(shot.sceneNumber) === sceneNumber).map((shot) => Number(shot.shotNumber) || 0)) + 1;
  const duplicate = { ...source, id: storyboardId("duplicated-shot"), sceneNumber, shotNumber };
  return [...shots.slice(0, index + 1), duplicate, ...shots.slice(index + 1)];
}

export function deleteStoryboardShot(shots = [], index) {
  if (!Number.isInteger(index) || index < 0 || index >= shots.length) return [...shots];
  const removedScene = Number(shots[index].sceneNumber);
  let shotNumber = 0;
  return shots.filter((_, currentIndex) => currentIndex !== index).map((shot) => {
    if (Number(shot.sceneNumber) !== removedScene) return shot;
    shotNumber += 1;
    return { ...shot, shotNumber };
  });
}

export function syncStoryboardAnalysis(analysis = {}, shots = []) {
  const source = analysis && typeof analysis === "object" && !Array.isArray(analysis) ? analysis : {};
  const scenes = new Map((Array.isArray(source.scenes) ? source.scenes : [])
    .filter((scene) => scene && Number.isInteger(Number(scene.sceneNumber)))
    .map((scene) => [Number(scene.sceneNumber), scene]));
  const sourceSceneByShotId = new Map();
  for (const scene of Array.isArray(source.scenes) ? source.scenes : []) {
    for (const shot of Array.isArray(scene?.shots) ? scene.shots : []) {
      if (shot?.id) sourceSceneByShotId.set(shot.id, Number(scene.sceneNumber));
    }
  }
  for (const shot of Array.isArray(source.storyboard) ? source.storyboard : []) {
    if (shot?.id && !sourceSceneByShotId.has(shot.id)) sourceSceneByShotId.set(shot.id, Number(shot.sceneNumber));
  }
  for (const shot of shots) {
    const sceneNumber = positiveInteger(shot.sceneNumber);
    if (!scenes.has(sceneNumber)) {
      const sourceScene = scenes.get(sourceSceneByShotId.get(shot.id));
      scenes.set(sceneNumber, sourceScene ? {
        ...sourceScene,
        id: storyboardId(`manual-scene-${sceneNumber}`),
        sceneNumber,
      } : {
        id: storyboardId(`manual-scene-${sceneNumber}`),
        sceneNumber,
        explicitNumber: true,
        heading: `SCÈNE ${sceneNumber}`,
        interiorExterior: "",
        timeOfDay: "",
        sourceStart: null,
        sourceEnd: null,
        sourceExcerpt: shot.sourceExcerpt || "",
        dialogueCues: [],
        cameraDirections: [],
        reviewStatus: "proposed",
      });
    }
  }
  const synchronizedScenes = [...scenes.entries()].sort(([a], [b]) => a - b).map(([sceneNumber, scene]) => {
    const sceneShots = shots.filter((shot) => Number(shot.sceneNumber) === sceneNumber).map((shot) => ({ ...shot }));
    const heading = typeof scene.heading === "string" ? scene.heading.replace(/^SC[EÈ]NE(?:\s+\d+)?\b/i, `SCÈNE ${sceneNumber}`) : scene.heading;
    return { ...scene, sceneNumber, heading, shots: sceneShots, cameraDirections: [...new Set(sceneShots.map((shot) => shot.cameraDirection).filter(Boolean))] };
  });
  return { ...source, scenes: synchronizedScenes, storyboard: shots.map((shot) => ({ ...shot })) };
}
