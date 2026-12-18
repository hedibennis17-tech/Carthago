import { getModule } from "../../src/production-data.js";

export const MODULE_IDS = ["series","episodes","scenes","characters","casting","units","costumes","props","equipment","ships","sets","locations","crew","schedule","budget","research","safety","documents"];

export function validateRecord(moduleId, record) {
  const definition = getModule(moduleId);
  if (!definition || !record || typeof record !== "object" || Array.isArray(record)) throw new Error("Fiche ou module invalide.");
  if (typeof record.id !== "string" || !record.id || record.id.length > 200) throw new Error("Identifiant de fiche invalide.");
  const cleaned = { id: record.id };
  for (const field of definition.fields) {
    const value = record[field.key];
    if (value === undefined || value === null) {
      if (field.required) throw new Error(`Champ obligatoire manquant : ${field.key}.`);
      continue;
    }
    if (value === "") {
      if (field.required) throw new Error(`Champ obligatoire manquant : ${field.key}.`);
      cleaned[field.key] = "";
      continue;
    }
    if (field.type === "number") {
      if (typeof value !== "number" || !Number.isFinite(value)) throw new Error(`Valeur numérique invalide : ${field.key}.`);
    } else {
      if (typeof value !== "string" || value.length > 100_000) throw new Error(`Texte invalide ou trop long : ${field.key}.`);
      if (field.type === "select" && field.options && !field.options.some((option) => option.value === value)) throw new Error(`Option invalide : ${field.key}.`);
      if (field.type === "date" && Number.isNaN(Date.parse(value))) throw new Error(`Date invalide : ${field.key}.`);
    }
    cleaned[field.key] = value;
  }
  cleaned.createdAt = typeof record.createdAt === "string" ? record.createdAt : new Date().toISOString();
  cleaned.updatedAt = new Date().toISOString();
  if (Buffer.byteLength(JSON.stringify(cleaned)) > 512_000) throw new Error("La fiche dépasse la taille maximale de 512 Ko.");
  return cleaned;
}
