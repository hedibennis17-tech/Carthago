# Architecture & direction artistique

## Produit et structure

Site de présentation en français, sous forme de dossier éditorial à une page, responsive et consultable au clavier. Les vues sont des sections ancrées plutôt que des routes distinctes : accueil, trilogie, épisodes, personnages, méthode historique, teaser et sources. Le conducteur et les fiches sont séparés des composants d’interface dans `src/content.js`, pour faciliter les révisions par l’auteur.

Le contenu reste local au projet, sans compte, API, base de données ni backend. Les interactions sont côté navigateur : navigation par ancres, filtres par série et par statut historique, recherche textuelle, ouverture d’une fiche épisode/personnage, et liens vers les sections. L’état « brouillon » reste visible dans l’interface. Pas de publication automatique.

Structure visée :

- `index.html` : squelette et métadonnées.
- `src/content.js` : séries, 90 épisodes, personnages, règles, teaser, notes historiques et sources.
- `src/app.js` : rendu et interactions.
- `src/styles.css` : système visuel responsive.
- `public/manus-routes.json` : manifeste de route pour l’aperçu.
- `public/assets/carthage-ruins.jpg` : photo de ruines avec crédit/licence.
- Visuel de couverture généré : URL publique fournie par l’outil d’image, conservée telle quelle dans le CSS ou le markup. Il reste une image de concept.

## Direction artistique

Trois directions envisagées (probabilités faibles, choix créatif parmi plusieurs pistes) : archive éditoriale de musée (0,07), fresque picturale épique (0,05), dossier de renseignement documentaire contemporain (0,04). Choix : **archive éditoriale de musée**, avec une image d’ouverture cinématographique qui donne une échelle épique sans transformer toute l’interface en affiche.

- **Mouvement :** édition muséale contemporaine, livre d’histoire de prestige et dossier de développement audiovisuel.
- **Principes :** lisibilité avant l’ornement; narration accessible sans effacer l’incertitude historique; points de vue multiples; détails graphiques inspirés des cartes, tablettes et sceaux sans prétendre reproduire un objet antique précis.
- **Couleurs :** fond ivoire chaud et papier clair pour la lecture; encre bleu nuit pour la profondeur; terre cuite et cuivre pour les appels visuels; or pâle réservé aux marqueurs d’état et aux détails. Les couleurs ne codent pas Rome contre Carthage.
- **Paradigme de mise en page :** rubans éditoriaux, titres à gauche et modules décalés en alternance; la carte de trilogie conduit vers un conducteur vertical à la manière d’un registre. Les épisodes peuvent être filtrés sans imposer une grille uniforme.
- **Éléments signature :** ligne chronologique à trois actes; cartouches de sources estampillés « HISTOIRE / TRADITION / FICTION »; filet fin évoquant une route maritime.
- **Interactions :** explicites et sobres; filtres visibles, boutons nommés; les détails d’un épisode s’ouvrent dans un panneau accessible, avec fermeture clavier et retour au focus.
- **Animation :** transitions courtes (150–220 ms), apparition discrète des panneaux, aucune animation automatique qui gêne la lecture; respecter `prefers-reduced-motion`.
- **Typographie :** titres en serif éditoriale (Georgia ou équivalent système) et texte/commandes en sans-serif système; chiffres et repères d’épisode à chasse fixe uniquement si disponibles.
- **Essence de marque :** une saga de pouvoir méditerranéen racontée depuis les décisions, les foyers et les conséquences, conçue comme une œuvre historique révisable. Personnalité : documentée, humaine, tendue.
- **Voix :** précise, évocatrice, jamais triomphaliste. Exemples : « Trois guerres. Une mémoire qui ne se rend pas. » / « Les batailles tracent la carte. Les choix en paient le prix. »
- **Wordmark :** nom en capitales espacées, accompagné d’un petit symbole de route maritime et de trois nœuds représentant les trois séries; éviter un faux sceau archéologique.
- **Couleur de marque :** bleu encre profond `#14242D`.

## Images et crédits

- L’image d’ouverture générée par IA représente une scène conceptuelle; elle n’est pas une photographie ni une reconstitution certifiée.
- La photo `public/assets/carthage-ruins.jpg` est créditée « Neil Rickards, CC BY 2.0, via Wikimedia Commons » et légendée « vestiges actuels de Carthage ».
- Les sources historiques sont listées en bas de page avec liens directs à Britannica.

## Démarrage et validation

Application statique sans dépendance serveur applicative. Le serveur de prévisualisation sert les fichiers statiques sur le port runtime du projet. Avant le premier démarrage, `public/manus-routes.json` doit être servi en JSON. Vérifier les diagnostics enregistrés (JavaScript, HTML, CSS, JSON), le statut HTTP de `/`, de la feuille CSS, du code JS, des images et du manifeste. Pas de publication dans cette phase.
