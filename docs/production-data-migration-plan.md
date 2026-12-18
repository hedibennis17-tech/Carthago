# Plan de migration des données — Carthago One

**Statut : brouillon de conception — aucun service ni déploiement modifié.** Ce plan s’appuie sur le cahier des charges fourni avec le projet. Il préserve le contenu éditorial et le prototype local actuels; la base relationnelle ne sera activée qu’après revue de l’architecture et des conséquences opérationnelles.

## État observé

Le centre de production est actuellement une application statique bilingue. Son modèle est dans `src/production-data.js`; `src/production.js` gère le CRUD dans `localStorage` sur l’appareil courant. Les liens entre personnes, unités, accessoires, scènes et épisodes sont pour l’instant des champs texte, pas des relations contrôlées. Les données et les sauvegardes JSON ne sont ni synchronisées ni protégées par des comptes.

La configuration Webdev relevée pendant cette tâche indique `server: false`, `database: false` et `publishing.auto_publish: false`. Activer la base gérée implique d’activer le serveur; développement et publication utiliseraient ensuite le même MySQL géré. Il n’y a pas de copie de base séparée pour le développement ni de restauration ponctuelle prévue par la plateforme. Ce plan ne change pas ces paramètres.

## Modules : existants et à ajouter/étendre

| Catégories demandées | État du prototype | Évolution proposée |
|---|---|---|
| Séries, épisodes, scènes | Présents; rattachements surtout textuels | Clés étrangères et relations série→épisode→séquence→scène |
| Personnages, personnalités historiques, casting | Présents | Séparer personne historique, personnage dramatique et interprète; relations d’apparition et de casting |
| Armées, unités, rangs, hiérarchie, mercenaires | Armées/unités présentes | Ajouter rangs, relation de commandement, groupes mercenaires et affectations datées |
| Costumes, armes, accessoires, boucliers, armures, artillerie | Costumes/props présents; catégories à structurer | Enregistrements distincts par objet/référence; relier aux personnages, unités, scènes et périodes |
| Flottes, navires et équipages | Navires présents | Ajouter équipages, équipement naval et participation aux opérations |
| Animaux | À créer | Fiches d’espèce/rôle, référent, bien-être, représentation et scènes |
| Batailles, événements, lieux, cartes | Lieux présents; événements/batailles à structurer | Référentiels historiques sourcés, zones et liens de présence, sans effectifs inventés |
| Décors, construction, décoration et accessoires civils/religieux | Décors présents, accessoires génériques | Sous-catégories et relations vers lieux historiques, scènes et pièces de décor |
| Équipe, départements, planning, budgets, sécurité, documents | Présents comme fiches locales | Garder ces modules séparés des faits historiques; ajouter des permissions avant données privées |
| Sources historiques, images et validations | Recherche historique présente | Tables de sources, médias et validations, crédits/licences, état « manquant/à vérifier » |
| Comptes, rôles, permissions, journal d’audit | Absents | Définir avant toute donnée nominative ou fonctionnement multi-utilisateur |

## Modèle relationnel cible (proposition)

Toutes les fiches ont un identifiant stable, `created_at`, `updated_at`, un statut et une provenance. Les relations plusieurs-à-plusieurs sont explicites, plutôt que concaténées dans un champ texte.

- **Narration :** `series`, `seasons`, `episodes`, `sequences`, `scenes`, `scene_characters`, `scene_units`, `scene_assets`, `scene_locations`.
- **Personnes et commandement :** `historical_persons`, `characters`, `cast_assignments`, `factions`, `armies`, `military_units`, `ranks`, `command_relationships`, `mercenary_groups`, `unit_memberships`.
- **Ressources de plateau :** `costumes`, `costume_components`, `weapons`, `shields`, `armour`, `siege_machines`, `ships`, `ship_equipment`, `naval_crews`, `animals`, `locations`, `sets`, `props`, `inventory_assignments`, `maintenance_records`, `safety_inspections`.
- **Références :** `battles`, `historical_events`, `historical_sources`, `image_references`, `historical_validations`, plus tables d’association vers les fiches concernées.
- **Production :** `departments`, `crew_members`, `shooting_days`, `call_sheets`, `budgets`, `documents`, `users`, `roles`, `permissions`, `audit_logs`.

Une relation garde un statut/provenance et peut rester en brouillon. Les chronologies historiques et les dates de production demeurent distinctes. Les valeurs « estimées » ne deviennent pas des quantités confirmées.

## Migration en étapes

1. **Inventaire et sauvegarde :** exporter les données JSON locales dans chaque navigateur concerné. Les données d’un appareil ne peuvent pas être récupérées depuis le code du site; l’utilisateur devra importer les fichiers de sauvegarde. Ne jamais remplacer ces sauvegardes par des valeurs seed.
2. **Conception :** faire valider le schéma, les droits d’accès et le modèle de confidentialité; identifier les champs personnels/confidentiels à exclure ou protéger.
3. **Préparation technique :** si la migration est autorisée, configurer serveur et base, migrations SQL additives versionnées, API authentifiée et stockage des images. Ne pas exposer le DSN dans le navigateur.
4. **Import d’essai isolé :** convertir une copie des exports en fiches avec IDs stables; mettre les anciens champs texte en relations candidates non validées; signaler ambiguïtés/doublons sans fusion automatique.
5. **Réconciliation :** conserver l’export d’origine, rapporter chaque ligne importée/écartée, faire confirmer les correspondances et permissions; tester FR/EN, CRUD, recherche, relations, sauvegardes et liens d’images.
6. **Mise en service :** uniquement après validation du propriétaire, basculer les formulaires vers l’API et garder l’export local comme outil de secours. La publication demeure distincte et requiert une demande explicite.

## Références visuelles reçues

Les pages fournies ont été consultées et cinq notices sont préchargées dans la bibliothèque historique en brouillon. Deux pages Commons exposent des fichiers directement téléchargeables et une licence réutilisable; leurs images peuvent s’afficher avec attribution. Les trois autres restent liens de source seulement. Dans tous les cas, la pertinence historique pour une scène demeure à valider.

- Wikimedia Commons, [Carthaginian naval ram](https://commons.wikimedia.org/wiki/File:Carthaginian_naval_ram.jpg) — fichier direct (image originale : `https://upload.wikimedia.org/wikipedia/commons/9/97/Carthaginian_naval_ram.jpg`), auteur/crédit Sb2s3, CC BY-SA 4.0. Notice consultée : éperon de bronze trouvé en 2010 à 80 m de profondeur; la date et l’association à la bataille des Égates sont à traiter comme claims de notice, à contrôler avant validation historique.
- Wikimedia Commons, [First Punic War category](https://commons.wikimedia.org/wiki/Category:First_Punic_War) — catégorie communautaire, pas une image d’actif; chaque fichier candidat doit avoir sa propre fiche, son attribution et sa licence.
- Metropolitan Museum of Art, [Bronze helmet of Corinthian type](https://www.metmuseum.org/art/collection/search/250921) — objet no 20.51.1, bronze, VIe–Ve s. av. J.-C.; la page annonce « No image available ». Elle n’est donc pas intégrée comme vignette et ne prouve pas l’usage du casque au IIIe s. av. J.-C.
- Wikimedia Commons, [Quinquereme and corvus](https://commons.wikimedia.org/wiki/File:Quinquereme-and-corvus.jpg) — fichier direct (image originale : `https://upload.wikimedia.org/wikipedia/commons/0/0e/Quinquereme-and-corvus.jpg`), auteur Lutatius, 1991, CC BY 3.0 ou GFDL 1.2+. La description dit « trireme and corvus » : on l’a étiquetée comme reconstitution de trirème, pas comme quinquérème attestée.
- Google Arts & Culture, [limestone stela with a dedication to Baal](https://artsandculture.google.com/asset/limestone-stela-with-a-dedication-to-baal/IAGUVHuLpoz3tQ) — British Museum, no 1857,1218.44, notice datée 199–1 av. J.-C.; crédit d’image © Trustees of the British Museum. L’image n’est pas réutilisée : la notice ne fournit pas de licence ouverte. La période est postérieure à la Première guerre punique.

La page de catégorie et les deux pages muséales/agrégateur restent des liens externes sans vignette embarquée. Les deux images Commons sont affichées à partir de leurs URL directes avec attribution et licence visibles; aucune image de musée protégée n’est téléchargée. Toute adaptation des deux fichiers réutilisables doit respecter leurs conditions d’attribution et de partage.

## Hors périmètre de cette étape

- Aucun backend, compte, permission ou base en production n’est activé.
- Aucune donnée de stock, d’effectif, d’affectation de scène, de budget ou de casting réel n’est créée.
- Aucune validation historique ou licence d’image n’est revendiquée sans source vérifiée.
- La demande « toutes les catégories remplies » se traitera par vagues de fiches documentées. Les catégories non encore documentées resteront explicitement en attente, plutôt que d’être maquillées avec des fiches fictives.
