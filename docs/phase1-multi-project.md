# Phase 1 — Fondation multi-projets

## Ce que la branche ajoute

- **Projets :** table `carthago.projects`, colonne `project_id` sur les fiches et le journal d’audit. CARTHAGO ONE devient le projet `carthago-one`; toutes les fiches existantes y sont rattachées.
- **Ouverture de projet façon Celtx :** page *Projets* de l’admin. On choisit le type (long métrage, court métrage, série, mini-série, websérie, documentaire, série documentaire), puis la page titre, le format (scénario Film et TV ou A/V multicolonne, format d’image, cadence, durée) et la fiche du projet. Le studio crée les saisons et épisodes (ou le film), une page titre, une bible du projet, et les espaces maîtres partagés (catalogue, distribution, équipe, planning, budget).
- **Rôles :** `carthago.project_members` avec les rôles owner, admin, editor, department, viewer. La connexion reste celle de l’administrateur défini dans Vercel, qui est owner de chaque projet; la connexion des autres membres viendra ensuite.
- **Provenance des médias :** `carthago.media_assets` enregistre origine, modèle, prompt, seed, licence et source. Une image générée par IA est obligatoirement marquée comme prévisualisation.
- **Registre des capacités :** `src/capabilities.js`, affiché sur la page *Projets*, avec l’état réel de chaque fonction et ses dépendances.

## Compatibilité

Tant que la migration 003 n’est pas appliquée, l’API se comporte exactement comme avant : un seul projet, CARTHAGO ONE, et la création de projet est désactivée. Après la migration, l’API le détecte d’elle-même, sans nouveau déploiement. Le site public n’affiche que CARTHAGO ONE.

Dans le navigateur, CARTHAGO ONE garde ses clés locales actuelles; chaque autre projet a ses propres copies.

## Appliquer la migration (décision du propriétaire)

1. Créer une branche Neon isolée de la base de production.
2. Y appliquer `db/migrations/003_projects_roles_media.sql` (rejouable sans effet en double).
3. Pointer un déploiement Preview sur cette branche et tester : liste des projets, création d’un projet, bascule de projet, lecture et écriture de fiches, import.
4. Sauvegarder la base de production, puis appliquer la même migration en production.

La migration a été rejouée deux fois sur un PostgreSQL 16 local après 001 et 002, avec une fiche et une ligne d’audit existantes : les deux reçoivent `carthago-one`, les contraintes refusent un projet inconnu et une image IA non marquée.
