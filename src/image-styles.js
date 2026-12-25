// Visual styles for storyboard images. The style goes first in the prompt sent to the
// image model, so one storyboard can be realistic previz or a cartoon animatic.
export const IMAGE_STYLES = [
  { id: "realistic", fr: "Image réaliste", en: "Realistic image", prompt: "Style visuel : photographie de cinéma réaliste, éclairage naturel, textures crédibles, rendu de prévisualisation de film historique." },
  { id: "cartoon", fr: "Cartoon", en: "Cartoon", prompt: "Style visuel : dessin animé cartoon coloré, traits nets et lisibles, formes simplifiées, couleurs franches, ambiance de film d’animation; pas de photoréalisme." },
  { id: "sketch", fr: "Croquis crayon", en: "Pencil sketch", prompt: "Style visuel : croquis de storyboard au crayon graphite sur papier blanc, hachures, traits rapides de dessinateur de storyboard, sans couleur." },
  { id: "bw", fr: "Noir et blanc", en: "Black and white", prompt: "Style visuel : image de cinéma en noir et blanc, fort contraste, grain argentique, lumière dramatique." },
  { id: "comic", fr: "Bande dessinée", en: "Graphic novel", prompt: "Style visuel : roman graphique / bande dessinée, encrage noir marqué, aplats de couleur, cadrage dynamique de case de BD." },
  { id: "painting", fr: "Peinture", en: "Painting", prompt: "Style visuel : peinture numérique de concept art, touches visibles, palette chaude, atmosphère épique." },
];

export const DEFAULT_IMAGE_STYLE = "realistic";
const STYLE_IDS = new Set(IMAGE_STYLES.map((style) => style.id));
const STYLE_LINE = /^Style visuel\s*:.*$/gim;

export function normalizeImageStyle(value) {
  return STYLE_IDS.has(value) ? value : DEFAULT_IMAGE_STYLE;
}

export function imageStyleById(value) {
  return IMAGE_STYLES.find((style) => style.id === normalizeImageStyle(value));
}

// Removes any earlier style line, then puts the chosen one first, so a prompt saved
// with another style never carries two contradictory instructions.
export function applyImageStyle(prompt = "", style = DEFAULT_IMAGE_STYLE, { characterRefs = 0 } = {}) {
  const body = String(prompt).replace(STYLE_LINE, "").replace(/\n{3,}/g, "\n\n").trim();
  const consistency = characterRefs > 0 ? `Cohérence : les ${characterRefs} image(s) jointe(s) montrent les personnages de référence; garder exactement leurs visages, coiffures et costumes, dans le style demandé.` : "";
  return [imageStyleById(style).prompt, consistency, body].filter(Boolean).join("\n");
}
