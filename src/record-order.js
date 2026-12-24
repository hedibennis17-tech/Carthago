export function compareEpisodeRecords(a, b) {
  const seriesA = Number(a.series);
  const seriesB = Number(b.series);
  if (Number.isFinite(seriesA) && Number.isFinite(seriesB) && seriesA !== seriesB) return seriesA - seriesB;

  const orderA = Number.isFinite(Number(a.displayOrder)) ? Number(a.displayOrder) : Number(a.episodeNumber);
  const orderB = Number.isFinite(Number(b.displayOrder)) ? Number(b.displayOrder) : Number(b.episodeNumber);
  if (Number.isFinite(orderA) && Number.isFinite(orderB) && orderA !== orderB) return orderA - orderB;

  return String(a.title || "").localeCompare(String(b.title || ""), "fr");
}

export function compareSeriesRecords(a, b) {
  return compareRecordsBySeries(a, b, a.name, b.name);
}

function seriesOrder(record) {
  const value = String(record?.series || "");
  const numbered = ["1", "2", "3"].indexOf(value);
  if (numbered >= 0) return numbered;
  if (value === "shared") return 3;
  return 4;
}

export function compareRecordsBySeries(a, b, titleA = "", titleB = "", locale = "fr") {
  const seriesDifference = seriesOrder(a) - seriesOrder(b);
  if (seriesDifference !== 0) return seriesDifference;
  return String(titleA || "").localeCompare(String(titleB || ""), locale, { numeric: true, sensitivity: "base" });
}

export function sortEpisodeRecords(records) {
  return [...records].sort(compareEpisodeRecords);
}

export function sortSeriesRecords(records) {
  return [...records].sort(compareSeriesRecords);
}

export function sortRecordsBySeries(records, titleFor, locale = "fr") {
  return [...records].sort((a, b) => compareRecordsBySeries(a, b, titleFor(a), titleFor(b), locale));
}
