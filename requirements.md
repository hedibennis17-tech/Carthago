# Exigences produit — Carthago One

**État général : brouillon évolutif.** Le site est un dossier de développement et un prototype local de gestion, pas une proposition finale ni un scénario dialogué. L’auteur pourra ajouter des sources, modifier les choix dramatiques et réviser le conducteur. Aucun scénario dialogué ne commence avant son accord explicite. Aucune publication du site public n’est autorisée sans demande explicite.

## Objectif éditorial

Présenter de façon professionnelle à un producteur (Netflix, Paramount, Amazon ou autre) une trilogie historique télévisée sur les guerres puniques. Le site comprend une vitrine de pitch claire et responsive et, dans un espace séparé, un prototype de gestion de production.

- Les accueils français et anglais proposent un accès direct à la gestion de production. Sur mobile, les rubriques principales sont rassemblées dans un menu hamburger accessible, qui conserve les liens vers les sections narratives, les récits développés, la gestion et le changement de langue.
- Toutes les pages en français et en anglais (accueil, récits développés et gestion) gardent une barre de navigation cohérente avec un accès visible à l’accueil, aux rubriques principales et au changement de langue; le menu hamburger est utilisable sur mobile.

## Format du projet

- Trois séries de 30 épisodes chacune, 90 épisodes au total.
- Durée de travail proposée : environ 60 minutes par épisode; choix modifiable.
- Série 1 : Première Guerre punique, lutte pour la Sicile, échec carthaginois, indemnité et restrictions, guerre des Mercenaires et orientation de la maison Barca vers l’Ibérie.
- Série 2 : Hannibal Barca, sa prise de commandement, l’Ibérie, Saguntum, la traversée des Alpes, l’implantation en Italie, les victoires, l’usure romaine, le rappel en Afrique, Zama et le traité.
- Série 3 : conséquences de la deuxième guerre, exil et mort de Hannibal avant la dernière guerre, reconstruction de Carthage, pression de Rome et de Massinissa, siège de 149–146 av. J.-C., chute de la cité et extension de la domination romaine en Méditerranée occidentale.

## Contenu narratif requis

- Page d’accueil avec logline, format, statut de brouillon et promesse de la trilogie.
- Présentation des trois séries avec logline, arc et synopsis développé; faits historiques et inventions de fiction distingués.
- Conducteur navigable et filtrable des 90 épisodes. Chaque épisode a titre, cycle, synopsis, objectif dramatique, rôles et fin qui prépare la suite.
- Fiches de personnages, maisons, institutions et factions avec fonction narrative et marqueurs historiques.
- Repères visibles distinguant **fait historique**, **tradition/élément incertain**, **reconstitution** et **fiction de série**.
- Alternance des points de vue romain, punique et des populations locales; narrateur intermittent; missions d’information suivies sur plusieurs épisodes; scènes ayant un objectif, un obstacle et une conséquence.
- Temples, sanctuaires, croyances, marchés, esclavage, commerce et troupes alliées/mercenaires sont des enjeux narratifs, pas de simples décors.
- Storyboard et texte de présentation pour un teaser de 60 secondes; il s’agit d’un document de conception, pas d’une vidéo produite.

## Centre de gestion de production — prototype local

- Routes séparées : `/production.html` en français et `/en/production.html` en anglais; l’espace est relié à la vitrine sans remplacer les pages narratives.
- Trois espaces de production filtrables — un par série — avec une bibliothèque historique partagée. Le stockage utilisé par les deux langues est le même sur le même navigateur et la même origine.
- Modules CRUD avec recherche et filtres : séries, épisodes, scènes, personnages, casting/figurants, armées/unités, costumes/continuité, accessoires et armes de scène, matériel technique, flotte/navires, décors/constructions, lieux/logistique, équipes/métiers, planning/feuilles de service, budgets/dépenses, bibliothèque historique, sécurité/inspections et documents/autorisations.
- Les fiches de production peuvent noter le rattachement à une série, un épisode, une scène, un département, un responsable et un état. Les champs texte de référence ne constituent pas une intégrité relationnelle automatisée.
- Une scène peut lister départements, costumes, accessoires, casting et validations obligatoires. Le prototype permet de suivre les validations mais ne bloque pas techniquement un tournage.
- Les objets de plateau, y compris les armes de scène, comportent des champs de responsable, stockage, transport et inspection. Aucune instruction de fabrication ou de manipulation réelle d’armes n’est fournie.
- Le registre historique partagé distingue « attesté », « débattu/incertain », « reconstitution », « fiction » et « à vérifier », avec sources bibliographiques, références archéologiques, musées, images/crédits, période, zone, relecteur et corrections.
- Préchargement depuis le dossier : les 3 séries, 90 épisodes, fiches narratives de personnages et sources existantes. Aucune donnée de budget, d’effectif réel, de casting ou d’avancement de tournage n’est inventée.
- Inventaire de départ des unités, navires et costumes renseigné pour la série 1 à partir des documents fournis; distinguer fait attesté, point débattu et reconstitution, et ne pas transformer les quantités suggérées par les documents en stocks ou effectifs réels.
- Les catégories d’unités, costumes et navires ne présument pas d’une présence dans chaque bataille; affecter les fiches à un épisode/scène seulement après vérification. Les vêtements antiques ne sont pas traités comme des uniformes standardisés.
- La bibliothèque d’armes dans « Accessoires & armes de scène » peut précharger des références visuelles à licence réutilisable, avec texte alternatif, auteur/crédit, page source, licence, transformations et limites historiques. Une photo de collection ou une reconstitution ne prouve pas la présence exacte d’une arme dans la Première guerre punique.
- Les fiches de référence visuelle n’inventent ni quantité/stock, ni accessoire physique disponible, ni affectation à une scène précise. Les catégories sans image libre de provenance/droits vérifiés restent explicitement signalées plutôt que remplacées par une image sans rapport.
- Les documents fournis couvrent surtout la Première guerre punique; ne pas extrapoler cet inventaire aux séries 2 et 3 sans recherche propre à leur période.
- Sauvegarde locale via `localStorage`, versionnée, avec export et import JSON. Les nouveaux préchargements utilisent des migrations additives qui conservent les fiches locales, y compris lors de l’import d’une ancienne sauvegarde. Pas de synchronisation, comptes, rôles/permissions, notifications, téléversement de contrats, intégration de calendrier ou base de données.
- **Limite de confidentialité :** le prototype ne possède ni authentification ni chiffrement; ne pas y enregistrer coordonnées personnelles, pièces contractuelles, données bancaires ou informations financières confidentielles. Le navigateur peut effacer les données; l’utilisateur doit exporter ses sauvegardes.
- Les champs d’échéances, d’autorisations, d’horaires et de budget sont des outils de saisie, pas un calendrier, système comptable ou contrôle juridique automatisé.

## Migration relationnelle partagée — conception en brouillon

- Le propriétaire demande de préparer une architecture de production centralisée à partir du cahier des charges fourni. Le présent site demeure toutefois un prototype local tant qu’une migration authentifiée et relationnelle n’a pas été implémentée et vérifiée.
- Le schéma cible relie séries, épisodes, séquences, scènes, personnages, interprètes, factions, armées, unités, grades/commandements, mercenaires, costumes, équipements, navires/équipages, animaux, lieux/décors, batailles/événements, sources, images, départements et affectations par relations explicites. Les références en texte libre de l’actuel prototype ne valent pas relations validées.
- Le cahier des charges fourni est la source du périmètre fonctionnel. Les faits, licences, effectifs, stocks, affectations, budgets et disponibilités doivent toutefois être vérifiés avant de devenir données confirmées. Les champs inconnus restent « à vérifier » ou vides.
- Les liens visuels transmis sont conservés comme références utilisateur à vérifier : pages de référence, pas nécessairement fichiers directs. N’embarquer ni télécharger une image ni afficher une licence vérifiée sans confirmation de sa provenance, de ses droits et de sa pertinence.
- La migration est documentée dans `docs/production-data-migration-plan.md`. Elle doit préserver l’export d’origine, importer les anciennes sauvegardes sans écrasement, distinguer les correspondances candidates des relations approuvées et isoler les tests de schéma/écritures.
- La configuration observée a le serveur et la base gérée désactivés. Les activer nécessite une décision opérationnelle distincte : la base gérée est partagée entre développement et publication, sans copie de développement indépendante ni restauration ponctuelle documentée. Rien n’est activé par la présente étape de conception.
- Les nouvelles fiches restent en brouillon et en français/anglais. Aucun changement de base, push vers `main` ou publication publique n’est autorisé sans demande explicite.

## Versions linguistiques

- Version française conservée; miroir anglais statique sous `/en/` et `/en/history.html`, plus espace de production sous `/en/production.html`.
- Les deux langues conservent les trois séries, le conducteur complet et les limites histoire/fiction.
- Aucun widget ou API Google Traduction n’est chargé.

## Exactitude historique et traitement du document joint

- Les batailles et l’issue des guerres suivent les repères établis, sauf annonce claire d’une uchronie.
- Les faits connus, traditions antiques et ajouts de fiction sont étiquetés séparément.
- Les réseaux d’information, messages codés, pigeons et personnages civils fictifs sont des dispositifs dramatiques ou des éléments à documenter; aucune agence moderne centralisée n’est présentée comme historique.
- Hannibal est rappelé d’Italie en 203 av. J.-C., perd à Zama en 202 et Carthage accepte la paix en 201. Sa lettre à son épouse, son bébé et un retour motivé par la famille sont des choix fictifs.
- Hannibal meurt vers 183 av. J.-C., avant la troisième guerre punique (149–146); il ne peut être acteur vivant du siège final.
- La chute finale concerne la cité et l’État carthaginois; éviter le raccourci « disparition de tout un empire mondial ».
- Le document joint décrit le système de production souhaité. Ses propositions fonctionnelles sont reprises comme exigences; ses faits historiques, dates, lieux, chiffres et images sont à vérifier. Les références visuelles récemment fournies (Wikimedia Commons, Metropolitan Museum et Google Arts & Culture) restent des liens de source à examiner : elles ne prouvent ni la licence d’utilisation ni la justesse chronologique d’un objet.

## Livraison

- Le travail reste en brouillon. Aucun déploiement ni push vers `main` n’est autorisé sans demande explicite.
- Les changements demandés peuvent être poussés sur une branche de travail distincte; cela ne constitue pas un checkpoint `main` ni une publication publique.
- Le projet statique reste modifiable dans les fichiers source; tests ciblés et build doivent passer avant livraison.
