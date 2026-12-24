import { GOOGLE_SERVICES } from "./google-capabilities.js";

const escapeHtml = (value = "") => String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
const normalize = (value, lang) => String(value ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase(lang);
const localized = (value, lang) => value?.[lang] || value?.fr || value?.en || "";

const text = (fr, en) => ({ fr, en });

export function geminiLiveService(live) {
  if (!live) return null;
  if (live.error) return { state: "unknown", status: text("État inconnu · vérification impossible", "Unknown status · check failed"), description: text("Le serveur n’a pas pu indiquer si Gemini est configuré.", "The server could not report whether Gemini is configured."), mode: text(live.error, live.error) };
  if (live.configured) return { state: "connected", status: text(`Connecté · ${live.model}`, `Connected · ${live.model}`), description: text("Script Studio peut analyser un scénario avec Gemini depuis le serveur. Chaque analyse reste une proposition à vérifier.", "Script Studio can analyse a screenplay with Gemini from the server. Each analysis stays a proposal to review."), mode: text("Appel serveur depuis Script Studio, après ta confirmation. La clé reste dans Vercel.", "Server call from Script Studio, after your confirmation. The key stays in Vercel.") };
  return { state: "missing", status: text("Clé manquante · non connecté", "Key missing · not connected"), description: text("Ajoute la variable GEMINI_API_KEY dans Vercel pour activer l’analyse Gemini de Script Studio. En attendant, le copier-coller vers AI Studio reste disponible.", "Add the GEMINI_API_KEY variable in Vercel to enable Script Studio’s Gemini analysis. Until then, copy and paste to AI Studio remains available."), mode: text("Variable Vercel GEMINI_API_KEY (et GEMINI_MODEL en option), puis redéploiement.", "Vercel variable GEMINI_API_KEY (and optional GEMINI_MODEL), then redeploy.") };
}

function withLive(live) {
  const override = geminiLiveService(live?.gemini);
  if (!override) return GOOGLE_SERVICES;
  const services = GOOGLE_SERVICES.map((service) => (service.id === "gemini-api" ? { ...service, ...override } : service));
  const index = services.findIndex((service) => service.id === "gemini-api");
  return index > 0 ? [services[index], ...services.slice(0, index), ...services.slice(index + 1)] : services;
}

export function filterGoogleServices(query = "", lang = "fr", live = null) {
  const term = normalize(query, lang).trim();
  const all = withLive(live);
  if (!term) return all;
  return all.filter((service) => [
    service.name,
    service.status,
    service.description,
    service.mode,
    service.cost,
    service.sourceLabel,
  ].some((value) => normalize(localized(value, lang), lang).includes(term)));
}

export function renderGoogleServicesCards(query = "", lang = "fr", emptyText = "No Google service matches this search.", live = null) {
  const services = filterGoogleServices(query, lang, live);
  if (!services.length) return `<div class="empty-state" id="google-services-empty"><strong>${escapeHtml(emptyText)}</strong></div>`;
  return services.map((service) => `<article class="google-service-card${service.state ? ` is-${escapeHtml(service.state)}` : ""}" data-google-service="${escapeHtml(service.id)}"${service.state ? ` data-live-state="${escapeHtml(service.state)}"` : ""}>
    <div class="google-service-card-head"><h2>${escapeHtml(localized(service.name, lang))}</h2><span class="google-service-status">${escapeHtml(localized(service.status, lang))}</span></div>
    <p>${escapeHtml(localized(service.description, lang))}</p>
    <dl><div><dt>${escapeHtml(service.state ? (lang === "fr" ? "Fonctionnement" : "How it works") : (lang === "fr" ? "Mode prévu" : "Planned mode"))}</dt><dd>${escapeHtml(localized(service.mode, lang))}</dd></div><div><dt>${escapeHtml(lang === "fr" ? "Coût et limites" : "Cost and limits")}</dt><dd>${escapeHtml(localized(service.cost, lang))}</dd></div></dl>
    <a href="${escapeHtml(service.source)}" target="_blank" rel="noopener noreferrer">${escapeHtml(localized(service.sourceLabel, lang))} ↗</a>
  </article>`).join("");
}
