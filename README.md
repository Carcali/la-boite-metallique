# La boite métallique

Application web privée pour cataloguer les photos et les papiers de famille conservés
dans la boîte en métal de la grand-mère de Julien.

- Cahier des charges : [docs/PROJET.md](docs/PROJET.md)
- Conventions de code et règles du projet : [CLAUDE.md](CLAUDE.md)

## Prérequis

| Outil | Version | Rôle |
|---|---|---|
| [Node.js](https://nodejs.org/) | 24 LTS conseillée (22.22 minimum) | exécute Next.js et les outils |
| [pnpm](https://pnpm.io/) | 12 (`npm install -g pnpm`) | gestionnaire de paquets |
| [Docker Desktop](https://www.docker.com/products/docker-desktop/) | récent | fait tourner PostgreSQL et le stockage des fichiers (RustFS) en développement |

## Première installation

À faire une seule fois, dans l'ordre, à la racine du dépôt :

```bash
# 1. Installer les dépendances
pnpm install

# 2. Créer sa configuration locale à partir du modèle (copier, ne pas renommer)
cp .env.example .env.local
#    puis remplir au minimum :
#    - POSTGRES_USER, POSTGRES_PASSWORD, POSTGRES_DB et DATABASE_URL
#    - BETTER_AUTH_SECRET (openssl rand -base64 32)
#    - BETTER_AUTH_URL=http://localhost:3000
#    - R2_ENDPOINT=http://127.0.0.1:9010, R2_REGION=us-east-1, R2_BUCKET=la-boite-metallique-dev
#    - R2_ACCESS_KEY_ID et R2_SECRET_ACCESS_KEY : deux valeurs au choix (ex. openssl rand -hex 16),
#      le stockage local est créé avec elles

# 3. Démarrer la base de données et le stockage (Docker Desktop doit être lancé)
pnpm db:up

# 4. Créer les tables
pnpm db:migrate

# 5. Créer le bucket et autoriser les envois depuis l'application
pnpm storage:setup

# 6. Créer son compte super admin (nom, e-mail, mot de passe demandés)
pnpm auth:create-admin

# 7. Installer le navigateur des tests de bout en bout
pnpm exec playwright install chromium
```

En développement, les fichiers sont stockés par [RustFS](https://rustfs.com/), un émulateur de l'API S3 qui tourne
dans Docker (port 9010) : tout fonctionne hors ligne, sans compte Cloudflare. Le code est le même qu'avec R2,
seules les variables `R2_*` changent.

L'inscription publique n'existe pas : `pnpm auth:create-admin` est le seul moyen de créer le premier compte.
Les tests de bout en bout créent aussi, s'ils n'existent pas, deux comptes de test dans la base de développement :
`e2e@example.test` (lecteur) et `e2e-admin@example.test` (super admin). Leurs mots de passe sont dans
`e2e/test-account.ts` : ne jamais lancer ces tests sur une base de production.

Quand une nouvelle variable apparaît dans `.env.example`, l'ajouter à la main dans `.env.local`.

**Ne jamais mettre de vraies photos de famille dans le dépôt** : les tests fabriquent leurs propres images,
et les scans se rangent hors du dossier du projet.

## Au quotidien

```bash
# 1. Lancer Docker Desktop, puis démarrer la base et le stockage
pnpm db:up

# 2. Lancer l'application → http://localhost:3000
pnpm dev

# 3. En fin de session (facultatif : les données sont conservées)
pnpm db:down
```

Après un `git pull` qui modifie `package.json` ou ajoute des migrations :

```bash
pnpm install
pnpm db:migrate
```

### Importer des scans

- **Quelques fichiers** : page « Galerie » → « Importer des scans » (éditeurs et super admin), par glisser-déposer.
- **Tout un dossier** : en ligne de commande, les sous-dossiers compris.

```bash
# Simulation : liste ce qui serait importé ou refusé, sans rien envoyer
pnpm photos:import "D:/Scans/Mamie" --email julien@exemple.fr --dry-run

# Import réel, au nom du compte indiqué (« ajoutée par »)
pnpm photos:import "D:/Scans/Mamie" --email julien@exemple.fr
```

Formats acceptés : JPEG et PDF (une photo par PDF, seule la première page est lue), 25 Mo au plus par fichier.
Le nom de fichier sert à reconnaître un scan : la page d'import refuse un nom déjà importé (renommer le fichier
s'il s'agit d'un autre scan), et le script saute ces fichiers, ce qui permet de le relancer après une interruption.
Deux fichiers de même nom dans deux sous-dossiers sont refusés (à renommer), puisque le nom sert à les reconnaître.
Il écrit dans la base et le stockage désignés par `.env.local`. Pour importer en production, définir dans
le terminal `DATABASE_URL` et les variables `R2_*` de production : elles priment sur celles de `.env.local`.

## Avant de commiter

```bash
pnpm format       # met le code en forme
pnpm typecheck    # vérifie les types
pnpm lint         # vérifie les règles ESLint
pnpm test         # tests unitaires
pnpm test:e2e     # tests de bout en bout (avant une pull request)
```

La CI (GitHub Actions) relance ces vérifications et le build sur chaque pull request.

## Mise en production du stockage (Cloudflare R2)

À faire une fois, avant le premier déploiement :

1. Créer un compte [Cloudflare](https://dash.cloudflare.com/) et activer R2 (offre gratuite : 10 Go, sortie gratuite ;
   un moyen de paiement est demandé à l'activation).
2. Créer un bucket `la-boite-metallique`, **sans accès public** (ni domaine public, ni URL `r2.dev`) :
   les images ne sont servies que par des URLs signées.
3. Dans « Manage R2 API Tokens », créer un jeton **Object Read & Write limité à ce bucket**.
   Noter l'Access Key ID et le Secret Access Key (affichés une seule fois).
4. Renseigner les variables de production (Vercel) :
   - `R2_ENDPOINT=https://<account_id>.r2.cloudflarestorage.com` (l'Account ID est sur la page R2) ;
   - `R2_REGION=auto` ;
   - `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` : le jeton de l'étape 3 ;
   - `R2_BUCKET=la-boite-metallique`.
5. Autoriser les envois depuis le site (règle CORS) : bucket → Settings → CORS Policy, puis coller
   (en remplaçant l'adresse par celle du site) :

   ```json
   [
     {
       "AllowedOrigins": ["https://boite.exemple.fr"],
       "AllowedMethods": ["PUT", "GET"],
       "AllowedHeaders": ["content-type"],
       "MaxAgeSeconds": 3600
     }
   ]
   ```

   C'est la règle que `pnpm storage:setup` applique en développement. Le jeton de l'étape 3 est limité aux
   objets du bucket (c'est tout ce dont l'application a besoin) : la règle se pose donc dans le tableau de bord.

## Toutes les commandes

| Commande | Rôle |
|---|---|
| `pnpm dev` | serveur de développement, rechargé à chaque modification |
| `pnpm build` | build de production |
| `pnpm start` | sert le build de production (après `pnpm build`) |
| `pnpm format` | met en forme le code avec Prettier |
| `pnpm format:check` | vérifie la mise en forme sans rien modifier |
| `pnpm lint` | ESLint |
| `pnpm typecheck` | génère les types des routes puis vérifie TypeScript |
| `pnpm test` | tests unitaires (Vitest) |
| `pnpm test:e2e` | tests de bout en bout (Playwright, démarre `pnpm dev` si besoin) |
| `pnpm db:up` | démarre PostgreSQL (port 5434) et RustFS, le stockage des fichiers (port 9010), dans Docker |
| `pnpm db:down` | arrête les conteneurs (données conservées) |
| `pnpm db:generate` | crée une migration SQL à partir du schéma Drizzle |
| `pnpm db:migrate` | applique les migrations à la base |
| `pnpm db:studio` | interface web pour explorer la base |
| `pnpm auth:create-admin` | crée un compte super admin (questions dans le terminal) |
| `pnpm auth:create-user` | crée un compte, rôle `viewer` par défaut (`--role editor` pour un éditeur) |
| `pnpm storage:setup` | crée le bucket s'il manque et applique la règle CORS (envois depuis `BETTER_AUTH_URL`) |
| `pnpm photos:import` | importe un dossier de scans (`"<dossier>" --email <compte> [--dry-run]`) |
