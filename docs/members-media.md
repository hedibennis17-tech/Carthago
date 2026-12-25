# Membres et médiathèque

## Migration 004 (additive)
`db/migrations/004_member_access.sql` ajoute `member_credentials` (mot de passe scrypt salé) et `member_invites` (seul le hachage SHA-256 du lien est stocké, 7 jours, usage unique). Rien n'est modifié dans les tables existantes.

## Sécurité
- `requireSession` refuse par défaut les sessions membres (403). Seuls `records`, `projects`, `members`, `media` et `gemini` les acceptent, et vérifient le rôle du membre sur le projet demandé (`api/_lib/access.js`).
- Une session admin n'est valable que si son courriel est `ADMIN_EMAIL`.
- Import, relations, diagnostics et téléversement d'images restent réservés à l'administrateur.
- Rôles : admin du projet (gère les membres), éditeur (modifie tout, ne supprime pas), département (modifie seulement les rubriques cochées), lecture seule.
- Seul l'administrateur du studio crée des projets.
- Le journal d'audit garde les actions autorisées (create/update/delete) avec `summary.event` = invite, accept-invite ou revoke.

## Flux
1. Projets → Membres du projet → courriel + rôle → « Inviter et créer le lien ».
2. L'admin envoie le lien lui-même (aucun courriel automatique).
3. La personne ouvre le lien, choisit son mot de passe et arrive sur le projet.
4. Elle se connecte ensuite avec son courriel et ce mot de passe.

## Médiathèque
Rubrique « Médiathèque » : adresse https du média, type, origine, licence, fiche liée, et pour l'IA le modèle (obligatoire), le prompt et la graine. Un média IA est toujours marqué « Prévisualisation IA ». Supprimer retire l'entrée, pas le fichier.
