import { neon } from "@neondatabase/serverless";
import { json, originAllowed, requireSession } from "../_lib/security.js";

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];
const MAX_IMAGE_BYTES = 20 * 1024 * 1024;
const MAX_EPISODE_IMAGES = 10;

function safeErrorCode(error) {
  return /^[A-Z0-9_]{1,32}$/.test(String(error?.code || "")) ? String(error.code) : "DATABASE_ERROR";
}

function countGalleryImages(value) {
  if (typeof value !== "string" || !value.trim()) return 0;
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? Math.min(parsed.length, MAX_EPISODE_IMAGES) : 0;
  } catch {
    return 0;
  }
}

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return json(res, 405, { ok: false, error: "Méthode non autorisée.", allowedMethod: "GET" });
  }
  if (!originAllowed(req)) return json(res, 403, { ok: false, error: "Origine non autorisée." });
  const session = requireSession(req, res);
  if (!session) return;

  const result = {
    ok: true,
    diagnostic: "carthago-admin-v1",
    checkedAt: new Date().toISOString(),
    authentication: { status: "ok" },
    configuration: {
      sessionSecret: Boolean(process.env.SESSION_SECRET),
      databaseUrl: Boolean(process.env.DATABASE_URL),
      blobReadWriteToken: Boolean(process.env.BLOB_READ_WRITE_TOKEN),
      adminEmail: Boolean(process.env.ADMIN_EMAIL),
      adminPasswordHash: Boolean(process.env.ADMIN_PASSWORD_HASH),
    },
    media: {
      endpoint: "/api/admin/episode-media",
      status: process.env.BLOB_READ_WRITE_TOKEN ? "configured" : "missing_blob_token",
      multipleImagesSupported: true,
      maxImagesPerEpisode: MAX_EPISODE_IMAGES,
      maxImageBytes: MAX_IMAGE_BYTES,
      allowedImageTypes: IMAGE_TYPES,
      note: "La présence du token est vérifiée; aucun fichier de test n’est envoyé par cet endpoint.",
    },
    database: {
      status: "not_checked",
      totalRecords: null,
      recordsByModule: {},
      episodes: { count: null, withGallery: null, galleryImageCount: null },
    },
    privacy: "Aucun titre, identifiant, texte de fiche, URL média, adresse courriel ou secret n’est renvoyé.",
  };

  if (!process.env.DATABASE_URL) {
    result.ok = false;
    result.database.status = "missing_database_url";
    return json(res, 200, result);
  }

  try {
    const sql = neon(process.env.DATABASE_URL);
    const rows = await sql`SELECT module_id, count(*)::int AS record_count FROM carthago.production_records GROUP BY module_id ORDER BY module_id`;
    const galleryRows = await sql`SELECT payload->>'imageGallery' AS gallery FROM carthago.production_records WHERE module_id = 'episodes' AND COALESCE(payload->>'imageGallery', '[]') <> '[]'`;
    const recordsByModule = Object.fromEntries(rows.map((row) => [String(row.module_id), Number(row.record_count) || 0]));
    const episodeCount = recordsByModule.episodes || 0;
    const imageCounts = galleryRows.map((row) => countGalleryImages(row.gallery));
    result.database = {
      status: "ok",
      totalRecords: Object.values(recordsByModule).reduce((sum, count) => sum + count, 0),
      recordsByModule,
      episodes: {
        count: episodeCount,
        withGallery: imageCounts.filter((count) => count > 0).length,
        galleryImageCount: imageCounts.reduce((sum, count) => sum + count, 0),
      },
    };
    return json(res, 200, result);
  } catch (error) {
    result.ok = false;
    result.database.status = "error";
    result.database.errorCode = safeErrorCode(error);
    return json(res, 200, result);
  }
}
