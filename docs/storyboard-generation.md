# Génération dans le storyboard

- Migration 005 : `carthago.generation_jobs` (file des générations, état, coût estimé, lien vers le média).
- `POST /api/admin/generate` lance une génération en arrière-plan chez Google (API Interactions, `background: true`) :
  - image d'un plan : `gemini-nano-banana-2.1` (remplace Imagen, fermé), 16:9, 1K, ≈ 0,034 $ ;
  - vidéo d'un plan : `gemini-omni-1.1-flash` (remplace Veo preview, fermé), 16:9, 720p, avec l'image du plan si elle est dans notre stockage, ≈ 0,07 $/s (estimation 0,56 $) ;
  - musique d'une scène : `lyria-3-clip-preview`, clip de 30 s, ≈ 0,04 $.
  Modèles changeables avec `GEMINI_IMAGE_MODEL`, `GEMINI_VIDEO_MODEL`, `GEMINI_MUSIC_MODEL`.
- `GET /api/admin/generate?episodeId=` liste les générations et interroge Google pour celles en cours (3 par appel). Un résultat terminé est copié dans Vercel Blob, ajouté à la Médiathèque (origine IA, modèle, prompt, date) et, pour une image, posé sur le plan.
- Le storyboard affiche la progression (plans avec image, avec vidéo, scènes avec musique), l'état de chaque génération et le message de Google en cas d'erreur. Il se rafraîchit toutes les 6 s tant qu'une génération tourne.
