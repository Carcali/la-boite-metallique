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
| [Docker Desktop](https://www.docker.com/products/docker-desktop/) | récent | fait tourner PostgreSQL en développement |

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

# 3. Démarrer la base de données (Docker Desktop doit être lancé)
pnpm db:up

# 4. Créer les tables
pnpm db:migrate

# 5. Créer son compte super admin (nom, e-mail, mot de passe demandés)
pnpm auth:create-admin

# 6. Installer le navigateur des tests de bout en bout
pnpm exec playwright install chromium
```

L'inscription publique n'existe pas : `pnpm auth:create-admin` est le seul moyen de créer le premier compte.
Les tests de bout en bout créent aussi, s'ils n'existent pas, deux comptes de test dans la base de développement :
`e2e@example.test` (lecteur) et `e2e-admin@example.test` (super admin). Leurs mots de passe sont dans
`e2e/test-account.ts` : ne jamais lancer ces tests sur une base de production.

Quand une nouvelle variable apparaît dans `.env.example`, l'ajouter à la main dans `.env.local`.

## Au quotidien

```bash
# 1. Lancer Docker Desktop, puis démarrer la base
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

## Avant de commiter

```bash
pnpm format       # met le code en forme
pnpm typecheck    # vérifie les types
pnpm lint         # vérifie les règles ESLint
pnpm test         # tests unitaires
pnpm test:e2e     # tests de bout en bout (avant une pull request)
```

La CI (GitHub Actions) relance ces vérifications et le build sur chaque pull request.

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
| `pnpm db:up` | démarre PostgreSQL dans Docker (port 5434) |
| `pnpm db:down` | arrête le conteneur PostgreSQL (données conservées) |
| `pnpm db:generate` | crée une migration SQL à partir du schéma Drizzle |
| `pnpm db:migrate` | applique les migrations à la base |
| `pnpm db:studio` | interface web pour explorer la base |
| `pnpm auth:create-admin` | crée un compte super admin (questions dans le terminal) |
| `pnpm auth:create-user` | crée un compte, rôle `viewer` par défaut (`--role editor` pour un éditeur) |
