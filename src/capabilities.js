// Central capability registry (cahier des charges, section 9). Every feature carries
// its real state so no module is rebuilt because someone did not know it existed.

export const CAPABILITY_STATES = {
  present: { fr: "Déjà présent", en: "Already present" },
  improve: { fr: "À améliorer", en: "To improve" },
  google: { fr: "Intégration Google", en: "Google integration" },
  openSource: { fr: "Open source", en: "Open source" },
  noApi: { fr: "Pas d’API", en: "No API" },
  billing: { fr: "Facturation séparée", en: "Separate billing" },
  later: { fr: "Plus tard", en: "Later" },
};

const cap = (id, state, department, fr, en, modules = [], dependsOn = []) => ({ id, state, department, label: { fr, en }, modules, dependsOn });

export const CAPABILITIES = [
  cap("projects", "present", "executive", "Projets multiples (films, séries, documentaires)", "Multiple projects (films, series, documentaries)", [], []),
  cap("project-setup", "present", "executive", "Ouverture de projet type Celtx", "Celtx-style project opening", [], ["projects"]),
  cap("series-episodes", "present", "development", "Séries, saisons, épisodes, bible", "Series, seasons, episodes, bible", ["series", "episodes"], ["projects"]),
  cap("screenplay", "present", "screenwriting", "Écriture de scénario par épisode", "Screenplay writing per episode", ["script_studio"], ["series-episodes"]),
  cap("storyboard", "present", "storyboard", "Storyboard : plans, cadrage, durée", "Storyboard: shots, framing, duration", ["script_studio"], ["screenplay"]),
  cap("catalogue", "present", "production", "Catalogue maître : personnages, costumes, armes, navires, unités, décors", "Master catalogue: characters, costumes, weapons, ships, units, sets", ["characters", "costumes", "props", "ships", "units", "sets", "locations"], ["projects"]),
  cap("colab-cpu", "present", "compute", "Colab Compute Lab, notebooks CPU", "Colab Compute Lab, CPU notebooks", [], ["storyboard"]),
  cap("audit-log", "present", "administration", "Journal d’audit des modifications", "Change audit log", [], []),
  cap("roles", "improve", "administration", "Rôles et permissions par projet", "Roles and permissions per project", [], ["projects"]),
  cap("media-provenance", "improve", "art", "Provenance et licence des médias", "Media provenance and licence", [], ["projects"]),
  cap("breakdown-ai", "improve", "breakdown", "Découpage automatique du scénario", "Automatic script breakdown", ["script_studio", "scenes"], ["screenplay", "gemini-api"]),
  cap("research", "improve", "research", "Recherche historique et paquets de sources", "Historical research and source packages", ["research"], ["projects"]),
  cap("schedule", "improve", "planning", "Ordre de tournage, feuilles de service", "Shooting order, call sheets", ["schedule"], ["breakdown-ai"]),
  cap("budget", "improve", "finance", "Budget, dépenses, écarts", "Budget, expenses, variances", ["budget"], ["schedule"]),
  cap("colab-history", "improve", "compute", "Historique Colab partagé dans la base", "Colab history stored in the database", [], ["colab-cpu"]),
  cap("gemini-api", "google", "ai", "API Gemini côté serveur", "Server-side Gemini API", [], ["projects"]),
  cap("drive", "google", "workspace", "Archive Drive (OAuth)", "Drive archive (OAuth)", [], ["media-provenance"]),
  cap("docs-sheets-slides", "google", "workspace", "Export Docs, Sheets, Slides", "Docs, Sheets, Slides export", [], ["drive"]),
  cap("calendar-tasks", "google", "workspace", "Calendrier de tournage et tâches", "Shooting calendar and tasks", ["schedule"], ["schedule"]),
  cap("forms-gmail", "google", "workspace", "Formulaires de casting, Gmail confirmé", "Casting forms, confirmed Gmail", ["casting"], ["roles"]),
  cap("comfyui", "openSource", "compute", "ComfyUI et modèles d’images via Colab GPU", "ComfyUI and image models via Colab GPU", [], ["colab-cpu", "media-provenance"]),
  cap("flow-handoff", "noApi", "previz", "Flow, Flow Music, Earth : échange de fichiers", "Flow, Flow Music, Earth: file handoff", [], ["storyboard", "media-provenance"]),
  cap("veo", "billing", "previz", "Vidéo Veo par l’API Gemini", "Veo video through the Gemini API", [], ["gemini-api"]),
  cap("lyria", "billing", "sound", "Musique Lyria par l’API Gemini", "Lyria music through the Gemini API", [], ["gemini-api"]),
  cap("timeline", "later", "previz", "Timeline vidéo et animatique visuelle", "Video timeline and visual animatic", ["script_studio"], ["storyboard"]),
  cap("postproduction", "later", "post", "Postproduction, sous-titres, livrables", "Post-production, subtitles, deliverables", [], ["timeline"]),
  cap("cost-dashboard", "later", "administration", "Tableau des coûts IA", "AI cost dashboard", [], ["gemini-api"]),
  cap("mobile", "later", "production", "Application mobile de tournage", "On-set mobile app", [], ["roles", "schedule"]),
];

export function capabilitiesByState() {
  const groups = Object.fromEntries(Object.keys(CAPABILITY_STATES).map((state) => [state, []]));
  for (const item of CAPABILITIES) groups[item.state].push(item);
  return groups;
}

export function missingDependencies() {
  const ids = new Set(CAPABILITIES.map((item) => item.id));
  return CAPABILITIES.flatMap((item) => item.dependsOn.filter((dep) => !ids.has(dep)).map((dep) => `${item.id} → ${dep}`));
}
