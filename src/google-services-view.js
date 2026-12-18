import { GOOGLE_SERVICES } from "./google-capabilities.js";

const escapeHtml = (value = "") => String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
const normalize = (value, lang) => String(value ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase(lang);
const localized = (value, lang) => value?.[lang] || value?.fr || value?.en || "";

export function filterGoogleServices(query = "", lang = "fr") {
  const term = normalize(query, lang).trim();
  if (!term) return GOOGLE_SERVICES;
  return GOOGLE_SERVICES.filter((service) => [
    service.name,
    service.status,
    service.description,
    service.mode,
    service.cost,
    service.sourceLabel,
  ].some((value) => normalize(localized(value, lang), lang).includes(term)));
}

export function renderGoogleServicesCards(query = "", lang = "fr", emptyText = "No Google service matches this search.") {
  const services = filterGoogleServices(query, lang);
  if (!services.length) return `<div class="empty-state" id="google-services-empty"><strong>${escapeHtml(emptyText)}</strong></div>`;
  return services.map((service) => `<article class="google-service-card" data-google-service="${escapeHtml(service.id)}">
    <div class="google-service-card-head"><h2>${escapeHtml(localized(service.name, lang))}</h2><span class="google-service-status">${escapeHtml(localized(service.status, lang))}</span></div>
    <p>${escapeHtml(localized(service.description, lang))}</p>
    <dl><div><dt>${escapeHtml(lang === "fr" ? "Mode prévu" : "Planned mode")}</dt><dd>${escapeHtml(localized(service.mode, lang))}</dd></div><div><dt>${escapeHtml(lang === "fr" ? "Coût et limites" : "Cost and limits")}</dt><dd>${escapeHtml(localized(service.cost, lang))}</dd></div></dl>
    <a href="${escapeHtml(service.source)}" target="_blank" rel="noopener noreferrer">${escapeHtml(localized(service.sourceLabel, lang))} ↗</a>
  </article>`).join("");
}
