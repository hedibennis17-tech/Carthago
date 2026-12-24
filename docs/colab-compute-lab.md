# Colab AI Compute Lab — Carthago One

## État

Le laboratoire Colab est un flux manuel : CARTHAGO exporte un paquet de tâche (identifiants projet/épisode/scène et politique CPU-only), le notebook s’exécute dans le Colab de l’utilisateur, puis le résultat JSON est réimporté et validé. Aucun runtime n’est lancé par CARTHAGO, aucun GPU/TPU, unité de calcul payante, Drive/OAuth ou synchronisation Neon n’est activé.

## Notebooks disponibles (CPU-only, v1.0.0)

Les notebooks n’installent rien et n’utilisent que ce qui est déjà présent dans Colab (bibliothèque standard Python, numpy, Pillow, ffmpeg). Chacun vérifie que le paquet de tâche est au format CARTHAGO, respecte la politique CPU-only sans service payant et a été préparé pour ce notebook.

| Notebook | Entrée | Sortie locale | Résultat importé |
| --- | --- | --- | --- |
| `cpu-runtime-preflight` | aucune | rapport affiché | — |
| `storyboard-package-inspector` | paquet de tâche | — | `task-review` |
| `audio-analysis` | WAV PCM 16 bits (20 max.) | rapport JSON : durée, crête, RMS, saturation, part de silence | `report` |
| `animatic-preparation` | paquet storyboard Phase 4 du même épisode | archive `timeline.json` + `timeline.csv` (timecodes 24 i/s, 3 s par défaut si durée absente) | `timeline` |
| `batch-image-processing` | images (200 max.) | archive JPEG redimensionnés (2048 px), métadonnées retirées, manifest | `archive` |
| `image-enhancement` | images (200 max.) | archive PNG : contraste automatique et netteté, sans IA | `archive` |
| `video-frames` | vidéos (5 max.) | archive d’images extraites toutes les 2 s (300 max. par vidéo), manifest | `archive` |
| `model-evaluation` | résultats Colab CARTHAGO | archive `comparison.json` + `comparison.csv` par notebook | `report` |

Les fichiers produits restent chez l’utilisateur; le résultat importé ne contient que des résumés, jamais de données binaires.

## En attente d’une décision

`comfyui-experiments`, `storyboard-images`, `character-reference`, `historical-environments`, `background-generation` et `image-segmentation` demandent un modèle d’IA (licence à vérifier) et très probablement un GPU. Ils restent des entrées de catalogue sans code exécutable jusqu’au choix explicite du modèle, de la licence et du runtime.

## Validation

`npm test` couvre le catalogue, les paquets de tâche, la forme des résultats et la syntaxe Python des notebooks (test sauté si `python3` est absent). Les six notebooks CPU ont aussi été exécutés de bout en bout hors Colab avec un module `google.colab.files` simulé.
