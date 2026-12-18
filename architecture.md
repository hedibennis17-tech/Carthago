# Architecture & direction artistique

## Produit et structure

Site de présentation bilingue français/anglais, sous forme de dossier éditorial responsive et consultable au clavier, complété par un prototype local de gestion de production. Chaque langue possède une page d’accueil (`/` et `/en/`), une page de récit développé (`/histoire.html` et `/en/history.html`) et une page de gestion (`/production.html` et `/en/production.html`). Les accueils offrent un lien direct vers la gestion et une navigation hamburger accessible sur petit écran, avec les rubriques complètes et le sélecteur de langue.

La vitrine narrative reste statique. L’espace de gestion fonctionne côté navigateur, sans API, compte, serveur, base de données ou chiffrement. Il sauvegarde les fiches dans `localStorage` sous une clé versionnée; les origines FR et EN partagent les données sur un même profil de navigateur. Le modèle organise trois espaces par série et une bibliothèque historique partagée. Les sauvegardes JSON peuvent être exportées/importées. Le prototype avertit que les données locales ne sont ni privées ni synchronisées; il ne faut pas y stocker de données personnelles/confidentielles.

La gestion inclut le CRUD, la recherche et les filtres pour séries, épisodes, scènes, personnages, casting/figurants, unités, costumes, accessoires/armes de scène, équipements, navires, décors, lieux, équipes, planning/feuilles de service, budgets, recherche historique, sécurité et documents. Les liens entre fiches restent des références saisies par l’utilisateur; il n’existe pas de validation relationnelle, permissions, notification ou blocage opérationnel de tournage.

Structure visée :

- `index.html` : accueil français; `public/en/index.html` : accueil anglais.
- `histoire.html` et `public/en/history.html` : traitements narratifs développés.
- `public/production.html` et `public/en/production.html` : espaces de gestion bilingues.
- `src/content.js` et `src/content.en.js` : séries, 90 épisodes, personnages, règles, teaser, notes historiques et sources.
- `src/app.js` et `src/app.en.js` : rendu et interactions localisés des vitrines.
- `src/mobile-menu.js` : ouverture/fermeture clavier et pointeur du menu mobile bilingue.
- `src/site-nav.css` : style partagé de la barre globale sur les pages de gestion et de récits.
- `src/production-data.js` : schéma client, données de démarrage, validation de sauvegarde, migration additive de l’inventaire et opérations CRUD pures.
- `src/production-inventory.js` : fiches de référence préchargées pour unités, navires et costumes de la série 1, avec statut historique et sources.
- `src/weapon-visuals.js` : références visuelles d’armes préchargées avec crédits, licences, dates, réserves historiques et chemins d’images locaux.
- `src/production.js` : interface de gestion, filtres, dialogue d’édition, import/export JSON et persistance locale.
- `src/production.css` : système visuel responsive du centre de gestion.
- `src/styles.css` : système visuel de la vitrine narrative.
- `public/manus-routes.json` et `manus-routes.json` : six routes déclarées pour la prévisualisation.
- `public/assets/carthage-ruins.jpg` : photo de ruines avec crédit/licence.
- `public/assets/weapons/` : images d’artefacts et de reconstitutions sous licences vérifiées; `ATTRIBUTIONS.md` contient les crédits, licences, modifications et limites d’usage historique.
- Visuel de couverture existant : image de concept, pas une reconstitution historique.

`build.js` copie les pages de la racine, `src/`, `assets/` et `public/` dans `dist/`; les nouvelles pages publiques sont donc disponibles au build sans backend.

## Évolution proposée : base de production partagée

Le prototype local ne suffit pas à la synchronisation inter-appareils ni à l’intégrité relationnelle. La cible proposée est une application Web avec API serveur, authentification/permissions, base relationnelle MySQL gérée et stockage séparé pour les médias. Le code navigateur ne reçoit jamais le DSN de la base. Les migrations sont versionnées et additives; les associations plusieurs-à-plusieurs sont stockées par tables de jointure avec leur propre statut, source et notes de validation.

Le schéma fonctionnel visé couvre le graphe narratif (séries, saisons, épisodes, séquences, scènes), les personnes/personnages/casting, factions/armées/unités/rangs/commandement/mercenaires, costumes/armes/protection/artillerie/navires/équipages/animaux, lieux/décors/objets, événements/batailles, sources/images/validations historiques, et les outils d’équipe/planning/inventaire/sécurité/budget. Les liaisons de production restent distinctes des faits historiques.

La migration et le tableau de couverture sont décrits dans `docs/production-data-migration-plan.md`. **Aucune migration technique n’est encore exécutée.** La base gérée n’est pas activée : sa configuration fait partager les données de développement et de publication, sans base de test séparée. Il faudra utiliser un environnement de test isolé pour les migrations/écritures. Les exports JSON locaux restent l’entrée de migration et doivent être explicitement importés par le propriétaire; le serveur ne peut pas lire le `localStorage` d’un autre navigateur.

Les références d’images reçues sont conservées sous forme de pages sources à vérifier. Le stockage média ne reçoit pas ces images avant confirmation de la licence, de l’attribution et de la pertinence historique; l’état et la décision de validation sont attachés à chaque référence.

## Direction artistique

Trois directions envisagées (probabilités faibles, choix créatif parmi plusieurs pistes) : archive éditoriale de musée (0,07), fresque picturale épique (0,05), dossier de renseignement documentaire contemporain (0,04). Choix : **archive éditoriale de musée**, avec une image d’ouverture cinématographique pour la vitrine et une interface plus opérationnelle pour le centre de gestion.

- **Mouvement :** édition muséale contemporaine, livre d’histoire de prestige et registre de production audiovisuelle.
- **Principes :** lisibilité avant l’ornement; narration accessible sans effacer l’incertitude historique; points de vue multiples; séparation visuelle entre contenu éditorial et outils de production.
- **Couleurs :** fond ivoire et papier clair pour la lecture; encre bleu nuit pour la profondeur; terre cuite et cuivre pour les actions; or pâle pour les états et détails. Les couleurs ne codent pas Rome contre Carthage.
- **Paradigme :** la vitrine utilise rubans éditoriaux et conducteur vertical; le centre de gestion utilise une barre latérale compacte, un sélecteur d’espace et des fiches de travail lisibles.
- **Éléments signature :** ligne chronologique à trois actes; cartouches « HISTOIRE / TRADITION / FICTION »; petits repères d’index inspirés d’un registre de production.
- **Interactions :** explicites et sobres; filtres visibles, boutons nommés; dialogues accessibles, fermeture clavier et retours d’état. Respecter `prefers-reduced-motion`.
- **Typographie :** titres en Libre Baskerville/Georgia; commandes et données en DM Sans/sans-serif système.
- **Essence de marque :** une saga méditerranéenne racontée depuis les décisions, les foyers et les conséquences, accompagnée d’un atelier de production révisable. Personnalité : documentée, humaine, tendue.
- **Voix :** précise, évocatrice, jamais triomphaliste. « Trois guerres. Une mémoire qui ne se rend pas. » / « Les batailles tracent la carte. Les choix en paient le prix. »
- **Wordmark :** nom en capitales espacées, symbole de route maritime et trois nœuds représentant les séries; éviter un faux sceau archéologique.
- **Couleur de marque :** bleu encre profond `#14242D`.

## Images et crédits

- L’image d’ouverture générée par IA représente une scène conceptuelle; elle n’est ni photographie ni reconstitution certifiée.
- La photo `public/assets/carthage-ruins.jpg` porte le crédit « Neil Rickards, CC BY 2.0, via Wikimedia Commons » et la légende « vestiges actuels de Carthage ».
- La bibliothèque d’armes utilise des copies locales redimensionnées, sans recadrage ni annotation. Les fiches relient chaque image à sa source, son crédit et sa licence; elles signalent explicitement les artefacts tardifs, les datations incertaines et les reconstructions.
- Les images d’armes sont des références et non un inventaire. Quantités et scènes restent vides; une migration de seed additive versionnée ajoute les fiches visuelles sans écraser le `localStorage` existant ni les sauvegardes importées.
- Des lacunes restent visibles : aucune image libre de provenance et droits vérifiés n’a été retenue pour des armes spécifiquement puniques/libyennes, l’équipement numide, certains types de projectiles, plusieurs armes hellénistiques ou plusieurs types de bouclier.
- Les images temporaires repérées dans le document de production joint ne sont pas réutilisées; leur disponibilité, leur provenance et leurs licences ne sont pas établies.
- Les sources historiques de départ sont indiquées dans la vitrine et préchargées dans le registre local comme références à contrôler.

## Démarrage et validation

Application statique sans dépendance serveur. Le serveur de prévisualisation sert les fichiers de `dist` sur le port runtime du projet. Avant le démarrage, `public/manus-routes.json` doit être servi en JSON. Vérifier les diagnostics JS/HTML/CSS/JSON, les routes FR/EN, l’import/export, les filtres, les opérations CRUD et la persistance locale. `npm test` couvre le contenu narratif et les opérations pures du stockage; `npm run build` construit le site. Aucun déploiement public n’est effectué dans cette phase.
