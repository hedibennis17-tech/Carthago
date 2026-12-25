import { handleUpload } from "@vercel/blob/client";
import { getSession, isAdminSession, json, originAllowed } from "../_lib/security.js";
import { getModule } from "../../src/production-data.js";

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];
const VIDEO_TYPES = ["video/mp4", "video/webm", "video/quicktime"];
const MAX_IMAGE_BYTES = 20 * 1024 * 1024;
const MAX_VIDEO_BYTES = 200 * 1024 * 1024;

export function matchMediaPath(pathname) {
  if (typeof pathname !== "string") return null;
  return pathname.match(/^production-media\/([a-z_-]+)\/([A-Za-z0-9_-]{1,160})\/(image|trailer)-\d{10,}\.(jpg|png|webp|avif|mp4|webm|mov)$/);
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return json(res, 405, { error: "Méthode non autorisée." });
  }

  const isBlobCompletionCallback = req.body?.type === "blob.upload-completed";
  if (!isBlobCompletionCallback) {
    if (!isAdminSession(getSession(req))) return json(res, 401, { error: "Authentification requise." });
    if (!req.headers.origin || !originAllowed(req)) return json(res, 403, { error: "Origine non autorisée." });
  }
  if (!process.env.BLOB_READ_WRITE_TOKEN) return json(res, 503, { error: "Le stockage média n’est pas prêt sur ce déploiement." });

  try {
    const response = await handleUpload({
      body: req.body,
      request: req,
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        const session = getSession(req);
        if (!isAdminSession(session)) throw Object.assign(new Error("Authentification requise."), { status: 401 });
        if (!req.headers.origin || !originAllowed(req)) throw Object.assign(new Error("Origine non autorisée."), { status: 403 });

        const pathMatch = matchMediaPath(pathname);
        if (!pathMatch || pathname.length > 300 || pathname.includes("..") || !getModule(pathMatch[1])) {
          throw Object.assign(new Error("Chemin de fichier invalide."), { status: 400 });
        }

        let payload;
        try { payload = JSON.parse(clientPayload || "{}"); }
        catch { throw Object.assign(new Error("Type de média invalide."), { status: 400 }); }
        const [, moduleId, , purpose, extension] = pathMatch;
        const isImage = purpose === "image";
        const isTrailer = purpose === "trailer";
        const allowedExtensions = isImage ? ["jpg", "png", "webp", "avif"] : ["mp4", "webm", "mov"];
        if ((!isImage && !isTrailer) || (isTrailer && moduleId !== "episodes") || payload.moduleId !== moduleId || payload.purpose !== purpose || !allowedExtensions.includes(extension)) {
          throw Object.assign(new Error("Type de média invalide."), { status: 400 });
        }

        return {
          allowedContentTypes: isImage ? IMAGE_TYPES : VIDEO_TYPES,
          maximumSizeInBytes: isImage ? MAX_IMAGE_BYTES : MAX_VIDEO_BYTES,
          addRandomSuffix: true,
          tokenPayload: JSON.stringify({ purpose, moduleId }),
        };
      },
    });
    return json(res, 200, response);
  } catch (error) {
    const status = [400, 401, 403, 413].includes(error.status) ? error.status : 400;
    return json(res, status, { error: status === 400 && error.message ? error.message : "Téléversement refusé." });
  }
}
