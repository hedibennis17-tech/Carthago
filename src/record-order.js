export function compareEpisodeRecords(a, b) {
  const seriesA = Number(a.series);
  const seriesB = Number(b.series);
  if (Number.isFinite(seriesA) && Number.isFinite(seriesB) && seriesA !== seriesB) return seriesA - seriesB;

  const numberA = Number(a.episodeNumber);
  const numberB = Number(b.episodeNumber);
  if (Number.isFinite(numberA) && Number.isFinite(numberB) && numberA !== numberB) return numberA - numberB;

  return String(a.title || "").localeCompare(String(b.title || ""), "fr");
}

export function compareSeriesRecords(a, b) {
  const seriesA = Number(a.series);
  const seriesB = Number(b.series);
  if (Number.isFinite(seriesA) && Number.isFinite(seriesB) && seriesA !== seriesB) return seriesA - seriesB;
  return String(a.name || "").localeCompare(String(b.name || ""), "fr");
}

export function sortEpisodeRecords(records) {
  return [...records].sort(compareEpisodeRecords);
}

export function sortSeriesRecords(records) {
  return [...records].sort(compareSeriesRecords);
}
