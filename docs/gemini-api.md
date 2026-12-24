# Gemini API dans l’admin

- `GET /api/admin/gemini` (session admin) : indique si Gemini est configuré et quel modèle est utilisé. La clé n’est jamais renvoyée.
- `POST /api/admin/gemini` avec `action: "analyze-script"` : envoie le scénario à Gemini depuis le serveur (`generateContent`, clé dans l’en-tête `x-goog-api-key`), puis valide la réponse avec `parseGeminiManualResponse` (citations exactes obligatoires). Le résultat est enregistré dans Script Studio comme propositions à vérifier, avec `provenance: "gemini-api"`.
- Variables Vercel : `GEMINI_API_KEY` (obligatoire), `GEMINI_MODEL` (optionnelle, défaut `gemini-3.5-flash`). Après ajout, redéployer.
- Sans clé : la carte Gemini API de Services Google affiche « Clé manquante » et Script Studio garde le copier-coller vers AI Studio.
