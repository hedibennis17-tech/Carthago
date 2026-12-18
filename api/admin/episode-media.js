import { handleUpload } from "@vercel/blob/client";
import { getSession, json, originAllowed } from "../_lib/security.js";

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];
const VIDEO_TYPES = ["video/mp4", "video/webm", "video/quicktime"];
const MAX_IMAGE_BYTES = 20 * 1024 * 1024;
const MAX_VIDEO_BYTES = 200 * 1024 * 1024;

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return json(res, 405, { error: "Méthode non autorisée." });
  }

  const isBlobCompletionCallback = req.body?.type === "blob.upload-completed";
  if (!isBlobCompletionCallback) {
    if (!getSession(req)) return json(res, 401, { error: "Authentification requise." });
    if (!req.headers.origin || !originAllowed(req)) return json(res, 403, { error: "Origine non autorisée." });
  }
  if (!process.env.BLOB_READ_WRITE_TOKEN) return json(res, 503, { error: "Le stockage média n’est pas prêt sur ce déploiement." });

  try {
    const response = await handleUpload({
      body: req.body,
      request: req,
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        const session = getSession(req);
        if (!session) throw Object.assign(new Error("Authentification requise."), { status: 401 });
        if (!req.headers.origin || !originAllowed(req)) throw Object.assign(new Error("Origine non autorisée."), { status: 403 });

        if (typeof pathname !== "string" || pathname.length > 300 || pathname.startsWith("/") || pathname.includes("..") || pathname.includes("\\") || !pathname.startsWith("episode-media/episodes/")) {
          throw Object.assign(new Error("Chemin de fichier invalide."), { status: 400 });
        }

        let payload;
        try { payload = JSON.parse(clientPayload || "{}"); }
        catch { throw Object.assign(new Error("Type de média invalide."), { status: 400 }); }
        const isImage = payload.purpose === "image";
        const isTrailer = payload.purpose === "trailer";
        if (!isImage && !isTrailer) throw Object.assign(new Error("Type de média invalide."), { status: 400 });

        return {
          allowedContentTypes: isImage ? IMAGE_TYPES : VIDEO_TYPES,
          maximumSizeInBytes: isImage ? MAX_IMAGE_BYTES : MAX_VIDEO_BYTES,
          addRandomSuffix: true,
          tokenPayload: JSON.stringify({ purpose: payload.purpose }),
        };
      },
    });
    return json(res, 200, response);
  } catch (error) {
    const status = [400, 401, 403, 413].includes(error.status) ? error.status : 400;
    return json(res, status, { error: status === 400 && error.message ? error.message : "Téléversement refusé." });
  }
}
