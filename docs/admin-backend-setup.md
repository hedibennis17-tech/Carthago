# Backend admin Carthago — configuration

## État

Le backend est livré en code sous forme d’API Vercel et d’une migration PostgreSQL additive. La migration n’est pas exécutée automatiquement. Le stockage existant du navigateur demeure intact tant que les données n’ont pas été exportées puis importées explicitement.

## Variables Vercel requises

Définir ces variables dans les environnements **Preview** et **Production** du projet Vercel, sans les ajouter au dépôt :

- `DATABASE_URL` : chaîne de connexion PostgreSQL Neon, côté serveur uniquement.
- `ADMIN_EMAIL` : adresse du compte administrateur initial.
- `ADMIN_PASSWORD_SALT` : sel aléatoire propre au déploiement.
- `ADMIN_PASSWORD_HASH` : sortie hexadécimale d’un `scrypt` 64 octets du mot de passe avec ce sel.
- `SESSION_SECRET` : secret aléatoire d’au moins 32 caractères.

Exemple local pour calculer le hash sans afficher le mot de passe : `node -e 'const {scryptSync}=require("node:crypto"); process.stdout.write(scryptSync(process.env.ADMIN_PASSWORD, process.env.ADMIN_PASSWORD_SALT, 64).toString("hex"))'`. Ne jamais enregistrer les valeurs dans le dépôt ni dans les journaux. Utiliser des variables distinctes pour Preview et Production; la base de Preview doit être une branche Neon isolée.

## Étapes avant mise en service

1. Exporter le JSON depuis chaque navigateur qui contient des données utiles.
2. Vérifier le schéma de `db/migrations/001_admin_backend.sql` avec le propriétaire de la base.
3. Appliquer la migration uniquement sur une branche/base Neon isolée.
4. Configurer les secrets Vercel en Preview; ne pas réutiliser la base de production pour les essais.
5. Tester connexion, session, droits, CRUD, export/import et sauvegarde/restauration.
6. Mettre en service uniquement après validation explicite et contrôle de la sauvegarde.

L’interface existante ne transfère pas silencieusement `localStorage` au serveur. Chaque export doit être importé par un utilisateur authentifié après comparaison et approbation.
