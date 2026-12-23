# CLAUDE.md — La boite métallique

**La boite métallique** (slug technique : `la-boite-metallique`) tire son nom de la boîte en métal dans laquelle
la grand-mère de Julien conserve toutes ses photos originales et ses papiers. L'application en est la version numérique.

Application web **privée** pour cataloguer les photos scannées de la grand-mère de Julien :
galerie, fiches personnes, arbre généalogique, dashboard KPIs, exports pour un livre InDesign.
Moins de 30 utilisateurs (famille). Un seul développeur : Julien.

Le cahier des charges complet (fonctionnalités, modèle de données, rôles, roadmap) est ici :
@docs/PROJET.md

---

## Langue

- **Tout le code est en anglais** : tables, colonnes, enums, variables, fonctions, fichiers, routes, commentaires, commits.
- **Seuls les textes visibles par l'utilisateur sont en français** : libellés, messages d'erreur zod, e-mails, métadonnées de page.
- Les explications que tu me donnes dans la conversation sont en français.

---

## Stack

| Domaine | Outils |
|---|---|
| Framework | Next.js (App Router) + React + TypeScript strict |
| UI | Sass (CSS Modules), Radix (`radix-ui`, composants accessibles non stylés), lucide-react, sonner |
| État d'URL (filtres) | nuqs |
| Formulaires | `useActionState` + Server Actions (simples) ; react-hook-form + zod (complexes) |
| Validation | zod (+ drizzle-zod pour dériver les schémas des tables) |
| Base de données | PostgreSQL 18 (Docker en développement), Drizzle ORM + drizzle-kit, driver `postgres` (postgres.js) |
| Authentification | Better Auth (email + mot de passe, plugin `admin` pour les rôles) |
| Fichiers | Cloudflare R2 via `@aws-sdk/client-s3` + `@aws-sdk/s3-request-presigner`, sharp, exifr |
| Galerie | react-photo-album + yet-another-react-lightbox, react-dropzone |
| Tableaux | TanStack Table |
| Texte riche | TipTap (stocké en JSON) + isomorphic-dompurify à l'affichage |
| Graphiques | Recharts |
| Arbre | family-chart |
| Glisser-déposer | dnd-kit |
| Dates | date-fns (locale `fr`) |
| E-mails | Nodemailer (SMTP OVH) + React Email |
| Tests | Vitest + Testing Library, Playwright |
| Formatage | Prettier (TS, SCSS, JSON, YAML ; les fichiers `.md` sont exclus) |
| Suivi d'erreurs | Sentry |
| Hébergement / CI | Vercel (Hobby), GitHub Actions |

Gestionnaire de paquets : **pnpm**. Ne pas ajouter de dépendance sans me le demander d'abord.

---

## Commandes

```bash
pnpm dev            # serveur de développement
pnpm build          # build de production
pnpm lint           # ESLint
pnpm format         # Prettier (format:check pour vérifier sans modifier)
pnpm typecheck      # next typegen + tsc --noEmit
pnpm test           # Vitest
pnpm test:e2e       # Playwright
pnpm db:up          # démarre PostgreSQL (port 5434) et RustFS (stockage S3, port 9010) dans Docker, avant pnpm dev
pnpm db:down        # arrête les conteneurs (les données sont conservées)
pnpm db:generate    # drizzle-kit generate (crée une migration SQL à partir du schéma)
pnpm db:migrate     # drizzle-kit migrate (applique les migrations)
pnpm db:studio      # drizzle-kit studio (explorer la base)
pnpm auth:create-admin  # crée un compte super admin (pas d'inscription publique)
pnpm auth:create-user   # crée un compte (--role, --email, --name, --password, --if-missing)
pnpm storage:setup      # crée le bucket s'il manque + règle CORS (envois depuis BETTER_AUTH_URL)
pnpm photos:import      # importe un dossier de scans : "<dossier>" --email <compte> [--dry-run]
```

Avant de considérer une tâche terminée : `pnpm typecheck && pnpm lint && pnpm test` doivent passer.

---

## Arborescence

```
src/
├── proxy.ts                      en-têtes globaux (noindex) et redirection vers /login (ex-middleware, Next.js 16)
├── app/
│   ├── (auth)/                   login, forgot-password, reset-password, invite/[token]
│   ├── (app)/                    tout ce qui exige une session
│   │   ├── layout.tsx            vérifie la session, navigation
│   │   ├── dashboard/
│   │   ├── gallery/
│   │   ├── photos/[id]/
│   │   ├── people/
│   │   ├── places/               ← MODULE DE RÉFÉRENCE pour tout BREAD
│   │   ├── chapters/
│   │   ├── tree/
│   │   └── admin/                super admin uniquement (users, activity)
│   └── api/auth/[...all]/route.ts
├── db/
│   ├── index.ts                  connexion PostgreSQL (postgres.js) + Drizzle, type Transaction
│   ├── collation.ts              inFrenchOrder() : tri alphabétique français (accents)
│   ├── errors.ts                 isForeignKeyViolation() : suppression refusée par la base
│   ├── search.ts                 containsPattern() : motif ILIKE « contient », caractères spéciaux échappés
│   └── schema/                   une entité par fichier + index.ts qui réexporte
│       ├── auth.ts  photos.ts  people.ts  appearances.ts
│       ├── relationships.ts  places.ts  chapters.ts  activity-logs.ts  enums.ts
│       └── fuzzy-date.ts         contraintes CHECK communes aux dates floues
├── lib/
│   ├── auth.ts                   configuration Better Auth
│   ├── guards.ts                 getCurrentUser(), requireUser(), requireRole()
│   ├── roles.ts                  rôles, libellés, EDITOR_ROLES / DELETER_ROLES, canEdit(), canDelete()
│   ├── validation.ts             zod commun : idSchema, parseId() (segment d'URL), readText() (FormData),
│   │                             optionalText() (texte facultatif : vide → null)
│   ├── use-action-form.ts        useActionForm() : useActionState sans réinitialisation du formulaire
│   ├── action-state.ts           DeleteState : retour commun des actions de suppression
│   ├── labels.ts                 libellés proposés dans un champ (lieu, personne) : uniques, retrouvés à la saisie
│   ├── rate-limit.ts             limiteur d'échecs en mémoire (connexion)
│   ├── session/                  connexion / déconnexion : validation.ts, actions.ts
│   ├── storage.ts                stockage S3 (R2 / RustFS) : URLs signées d'envoi et de lecture, lecture, écriture
│   ├── images.ts                 miniatures et taille web (sharp), PDF rendu avec pdfjs-dist + @napi-rs/canvas
│   ├── dates.ts                  dates floues (formatFuzzyDate, schémas zod, lecture du formulaire guidé)
│   ├── completion.ts             calcul de completion_score
│   ├── mail.ts                   envoi d'e-mails
│   └── <entity>/                 ex. places/, photos/, people/
│       ├── validation.ts         schémas zod + types de formulaire
│       ├── search-params.ts      paramètres d'URL (nuqs) : recherche, pagination, filtres
│       ├── queries.ts            lectures (import 'server-only')
│       ├── actions.ts            écritures ('use server')
│       └── …                     logique pure du module si besoin (ex. places/usage.ts, people/format.ts,
│                                 relationships/rules.ts et family.ts) ; places/options.ts + places/resolve.ts
│                                 (lieu saisi → id, créé s'il est nouveau) servent à tout champ « lieu »,
│                                 people/options.ts à tout champ « personne », people/resolve.ts
│                                 (fiche choisie ou créée sur place → id) ; people/score.ts et photos/score.ts :
│                                 recalcul des scores dans une transaction ;
│                                 tree/chart-data.ts : données de family-chart, personne par défaut, cartes ;
│                                 chapters/order.ts : contrôle et numérotation d'un nouvel ordre ;
│                                 photos/upload.ts : formats, taille max, clés R2 ; photos/import.ts : contrôle
│                                 d'un original déposé (recto ou verso), dérivés, ligne photos (partagé par
│                                 l'action et le script), effacement des fichiers ; photos/format.ts : libellé,
│                                 texte du dialogue de suppression ; photos/send-file.ts : envoi côté navigateur ;
│                                 photos/search-params.ts : filtres de la galerie (personnes, lieu, décennie,
│                                 chapitre, à compléter), tri, page, bornes d'une décennie ;
│                                 appearances/ : qui est sur quelle photo (position, certitude)
├── components/
│   ├── ui/                       composants de base : button, button-link, form-field, field, input, select,
│   │                             textarea, radio-group, table, pagination, alert-dialog (Radix)…
│   │                             chacun avec son .module.scss
│   └── ...                       composants partagés : app-sidebar + sidebar-nav (barre latérale, entrées
│                                 et groupes), top-bar (recherche, theme-toggle, user-menu + account-menu),
│                                 page-header, page-loading, empty-state, delete-dialog, fuzzy-date-field
│                                 (date floue guidée), suggestion-input (texte + suggestions), place-input (lieu),
│                                 person-choice-fields
│                                 (fiche existante ou nouvelle)…
├── testing/                      aides de test : images JPEG / PDF fabriquées (Vitest et global-setup e2e)
├── styles/                       Sass partagé, chargé par son nom (`@use "mixins" as *;`)
│   ├── _tokens.scss              variables CSS du thème, noms de la charte (docs/design/charte-graphique.md) :
│   │                             couleurs clair/sombre, espacements, typo, rayons, gabarit
│   ├── _mixins.scss              points de rupture, anneau de focus, display-font (serif), visually-hidden
│   └── _reset.scss               reset CSS
└── emails/                       modèles React Email
compose.yaml                      services de développement (Docker) : PostgreSQL, RustFS
scripts/                          scripts en ligne de commande (tsx --conditions=react-server), ex. create-user.mts,
                                  setup-storage.mts, import-photos.mts
e2e/                              tests Playwright (+ comptes de test lecteur et super admin, créés par global-setup.ts ;
                                  locators.ts : visibleText() ; fichiers de test dans e2e/.fixtures, photos « e2e-… »
                                  supprimées avant (global-setup.ts) et après (global-teardown.ts) les tests ;
                                  gallery-data.mts : 49 photos préparées en base pour gallery.spec.ts)
drizzle/                          migrations SQL générées (ne jamais modifier une migration déjà appliquée)
docs/                             cahier des charges, décisions
```

---

## Règles absolues (sécurité)

1. **Toute Server Action commence par `requireUser()` ou `requireRole(...)`.**
   Masquer un bouton dans l'UI n'est pas une protection.
   **Seule exception : `login`** (`lib/session/actions.ts`), puisque la personne n'est pas encore connectée ;
   elle est protégée par la validation zod et par sa limite de tentatives. Aucune autre action publique.
2. **Toute page de `(app)` appelle `requireUser()`** (ou `requireRole` pour l'admin).
3. **Les composants n'accèdent jamais à la base.** Toujours via `lib/<entity>/queries.ts` ou `actions.ts`.
4. Les fichiers `db/index.ts`, `queries.ts`, `storage.ts`, `guards.ts`, `auth.ts`, `mail.ts` commencent par `import 'server-only'`.
5. **Toute donnée entrante est validée par zod** dans l'action, même si le formulaire valide déjà côté client.
6. **Les identifiants passés aux actions** se fixent avec `.bind(null, id)`, jamais via un champ caché.
7. **Le bucket R2 est privé.** Les images ne sont servies que par URL signée (`lib/storage.ts`), jamais par URL publique.
8. **Pas d'inscription publique** (`disableSignUp: true`). Les comptes sont créés par le super admin, via invitation.
9. **Le site n'est pas indexé** : `X-Robots-Tag: noindex, nofollow` dans `src/proxy.ts`, `robots.txt` en `Disallow: /`,
   `robots: { index: false }` dans les métadonnées.
10. **Aucun secret dans le code ni dans le repo.** Tout passe par les variables d'environnement.
11. Le HTML issu de TipTap est **toujours nettoyé** (DOMPurify) avant affichage.

---

## Conventions de code

### Nommage
- **SQL** : tables au pluriel en `snake_case` (`photos`, `people`, `places`, `chapters`, `appearances`, `relationships`),
  colonnes en `snake_case` (`date_start`, `place_id`), clés étrangères en `<entity>_id`,
  horodatages en `<action>_at` (`created_at`, `last_login_at`), booléens en `is_` / `has_`.
  Éviter les mots réservés SQL (`order` → `sort_order`).
- **Enums** : nom en `snake_case` (`date_precision`), valeurs en minuscules anglaises (`day`, `circa`, `parent_of`).
- **TypeScript** : propriétés et variables en `camelCase` (`dateStart`), types et composants en `PascalCase`
  (`Photo`, `NewPhoto`, `PlaceForm`), constantes globales en `UPPER_SNAKE_CASE` (`PAGE_SIZE`).
- **Fichiers** en `kebab-case` (`gallery-grid.tsx`, `delete-button.tsx`).
- **Routes** en anglais, au pluriel pour les collections (`/places`, `/places/[id]/edit`, `/places/new`).
- **Verbes des fonctions** : `list…`, `get…`, `create…`, `update…`, `delete…`
  (`listPlaces`, `getPlace`, `createPlace`, `updatePlace`, `deletePlace`).
- Booléens en `is…` / `has…` / `can…` (`isPending`, `canEdit`).

### Server / Client Components
- **Server Component par défaut.** `'use client'` uniquement pour l'interaction (état, événements, hooks).
- Découpage type d'un module :
  - `page.tsx` (serveur) : vérifie la session, lit `params` / `searchParams`, appelle les queries, prépare les données ;
  - composant client nommé (`gallery-grid.tsx`, `place-form.tsx`) : uniquement l'interactivité ;
  - la logique et les requêtes vivent dans `lib/`, jamais dans les composants.
- `params` et `searchParams` sont des `Promise` : toujours les `await`.

### BREAD
- **Le module `places` est le modèle de référence.** Tout nouveau BREAD reproduit sa structure :
  `db/schema/<entity>.ts` → `lib/<entity>/validation.ts` → `queries.ts` → `actions.ts` →
  `app/(app)/<entity>/page.tsx` (Browse) → `<entity>-form.tsx` → `new/page.tsx` (Add) → `[id]/page.tsx` (Read) →
  `[id]/edit/page.tsx` (Edit) → `[id]/delete-button.tsx` (Delete).
  Chaque page a son `loading.tsx` (`<PageLoading />`), et `[id]/` a son `not-found.tsx`.
- Une action d'écriture suit toujours : **droits → validation zod → requête → `revalidatePath` → `redirect`**.
- En cas d'erreur de validation, l'action renvoie `{ errors, values }` pour réafficher la saisie.
- **Droits** : lecture pour tous (`requireUser()`), ajout et modification avec `requireRole(...EDITOR_ROLES)`,
  suppression avec `requireRole(...DELETER_ROLES)`, dans la page **et** dans l'action.
  Les boutons sont masqués avec `canEdit(user.role)` / `canDelete(user.role)`.
  Exception décidée : **retirer un lien familial** demande `EDITOR_ROLES` (correction de saisie, les fiches restent).
- **Identifiants** : dans une page, `parseId((await params).id)` puis `notFound()` si invalide ou absent ;
  dans une action, l'id lié par `.bind()` passe par le navigateur : le revérifier avec `idSchema.parse(id)`.
- `generateMetadata` qui lit la base appelle aussi `requireUser()`.
- **Formulaires** : `useActionForm()` (`lib/use-action-form.ts`) et `<form action={formAction} onSubmit={onSubmit}>`.
  Constaté sur le formulaire des lieux : avec `useActionState` seul, après deux erreurs de validation, React a
  réinitialisé le formulaire juste avant l'envoi suivant et effacé la correction. Non reproduit sur le formulaire
  de connexion (test e2e « the right password works after wrong ones »), qui reste en `useActionState`.
- **Liste** : recherche et pagination dans l'URL (`search-params.ts` + nuqs), lues côté serveur par le loader,
  mises à jour côté client par `useQueryStates(…, { shallow: false })`. Textes triés avec `inFrenchOrder()`.
- **Suppression** : `<DeleteDialog>` (`components/delete-dialog.tsx`), l'action renvoie un `DeleteState`.
  Une entité encore utilisée est refusée avec le détail des usages (vérifié avant la requête, et
  `isForeignKeyViolation()` si la base refuse quand même). Si la suppression entraîne des données liées
  (cascade), le dialogue le dit avant de confirmer.
- **Champs** : `Field` pour un texte simple ; sinon `FormField` (libellé, aide, erreur, ARIA) autour d'un
  `Input`, `Select` (natif), `Textarea`. Date floue : `FuzzyDateField` + `readFuzzyDateForm()` +
  `optionalFuzzyDateSchema`. Lieu : `PlaceInput` + `listPlaceOptions()` + `resolvePlaceIds()` dans la transaction.
  Personne : `SuggestionInput` + `listPersonOptions()` + `findPersonOption()` ; « fiche existante ou nouvelle
  fiche » (lien familial, personne sur une photo) : `PersonChoiceFields` + `resolvePersonChoice()` dans la transaction.
- **Identifiants HTML** : jamais dérivés du `name` d'un champ, mais générés par `useId()` (déjà fait dans
  `FormField`, `FuzzyDateField`, `SuggestionInput`, `RadioGroup`). Avec `cacheComponents`, Next.js garde les pages
  récemment visitées dans le DOM (masquées) : deux formulaires « firstName » peuvent coexister, et un `id` en double
  rattache un libellé au champ de l'autre page (nom accessible « Prénom Prénom », constaté).
- **Tests e2e** : même raison, `getByText()` / `getByLabel()` voient aussi les pages masquées. Champs :
  `getByRole("textbox", { name })` ; textes : `visibleText(page, …)` (`e2e/locators.ts`).
  Les tests tournent en parallèle sur la base de développement : noms uniques (suffixe `Date.now()`), et jamais
  de chapitre créé hors de `chapters.spec.ts` (il réordonne tout le livre et vérifie des positions).
  Des données nombreuses (pagination) se préparent par un script (`e2e/gallery-data.mts`), pas par les pages.
- **Règle refusée dans une transaction** : lever une erreur (ex. `RuleViolation` dans `lib/relationships/actions.ts`)
  plutôt que `return`, pour annuler aussi ce qui a déjà été écrit (une fiche créée avec le lien).
- **Réordonner** (modèle : `chapters`, avec dnd-kit) : poignée de glissement (souris, doigt, clavier) **et** boutons
  « Monter / Descendre » ; annonces des lecteurs d'écran en français. Le nouvel ordre s'affiche aussitôt et
  l'action reçoit l'ordre affiché avant le déplacement **et** le nouveau : elle verrouille les lignes (`FOR UPDATE`)
  et refuse si l'ordre en base a changé (sinon elle effacerait sans le dire le déplacement d'un autre).
  En test e2e, attendre l'annonce « saisi » avant les flèches (dnd-kit écoute le clavier juste après).
- **Unicité sans tenir compte des majuscules** : `uniqueIndex(…).on(sql\`lower(${table.title})\`)`, vérifiée
  aussi avant l'écriture pour un message clair, et `isUniqueViolation()` si la base refuse quand même.
- Toute écriture qui touche une photo, une personne ou des `appearances` **recalcule `completionScore`**
  (et `status` pour une personne) via `lib/completion.ts`, dans la même transaction : `refreshPhotoScore()` et
  `refreshPersonScores()` relisent la base. Y compris par cascade : supprimer une fiche recalcule ses photos,
  supprimer une photo recalcule les fiches qui y figuraient ou dont c'était le portrait.
- Une photo apparaît dans presque toutes les pages (galerie, fiches, lieux, chapitres) : ses écritures font
  `revalidatePath("/", "layout")`.

### Base de données
- Le schéma Drizzle est la source unique de vérité. Types via `$inferSelect` / `$inferInsert`.
  Vue d'ensemble des entités (MCD et passage aux tables) : `docs/mcd.md`.
- Identifiants des entités métier : `integer().primaryKey().generatedAlwaysAsIdentity()` (pas de `serial`).
  Les tables de Better Auth gardent leurs identifiants `text`.
- Dates sans heure en `date({ mode: "string" })` (`"1958-06-12"`), pour éviter tout décalage de fuseau horaire.
- Les contraintes `unique` et `check` sont nommées explicitement en `snake_case` (`photos_front_key_unique`).
- Une règle métier vérifiable en base l'est par une contrainte (`check`, `references` avec `onDelete`),
  en plus de la validation zod.
- Toute modification de schéma → `pnpm db:generate`, relire le SQL généré, puis `pnpm db:migrate`.
- Ne jamais modifier une migration déjà appliquée : en créer une nouvelle.
- Indexer les colonnes filtrées ou triées (dates, clés étrangères, `completion_score`).
- Les enums partagés sont déclarés dans `db/schema/enums.ts`.

### Dates floues
- Toujours le trio `<prefix>_start` / `<prefix>_end` / `<prefix>_precision`
  (enum `date_precision` : `day`, `month`, `year`, `decade`, `circa`).
- En base, chaque trio reçoit les contraintes de `fuzzyDateChecks()` (`db/schema/fuzzy-date.ts`) :
  tout rempli ou tout vide, et `start ≤ end`.
- Affichage via `formatFuzzyDate()` dans `lib/dates.ts`, en français
  (« 12 juin 1958 », « juin 1958 », « 1967 », « années 1960 », « vers 1950 »).

### Images
- Clés R2 : original dans `originals/<uuid>.<ext>`, dérivés dans `thumbs/<uuid>.webp` (400 px)
  et `web/<uuid>.webp` (1600 px).
- Upload direct navigateur → R2 par URL signée (contourne la limite de taille de Vercel).
- `width` et `height` sont lues avec sharp à l'upload et stockées en base (nécessaires à la grille).
- Formats acceptés : **JPEG et PDF** (une photo par PDF : seule la page 1 est rendue), **25 Mo** au plus
  (`lib/photos/upload.ts`). sharp ne lit pas les PDF : `lib/images.ts` rend la page avec pdfjs-dist + @napi-rs/canvas
  (déclarés dans `serverExternalPackages` de `next.config.ts`).
- Parcours d'un envoi : `requestPhotoUpload` (droits, zod, clé `originals/<uuid>`, URL signée) → `PUT` du navigateur
  → `completePhotoUpload` → `saveImportedPhoto()` : vérifie taille et signature du fichier (JPEG / PDF réel),
  crée les dérivés, insère la ligne. Tout refus efface l'original. Le verso suit le même parcours
  (`requestBackUpload` → `completeBackUpload` → `saveBackScan()`) ; sa taille n'est pas stockée.
- **Nom de fichier unique** (`photos_original_filename_unique`) : un second fichier du même nom est refusé, dès la
  demande d'envoi (message clair) et par la base. Le script `photos:import` saute les noms déjà importés.
- Fichiers d'une photo supprimée ou d'un verso remplacé : effacés **après** la transaction (`deleteScanFiles()`).
  Un échec ne laisse que des fichiers inutilisés : il est journalisé, pas affiché.
- L'URL signée d'envoi fixe **la taille et le type** (`signableHeaders: content-type`) : un autre fichier est refusé (403).
- Les URLs de lecture sont signées pour 2 h avec une date de signature arrondie à l'heure : la même URL revient
  pendant une heure, et le navigateur garde l'image en cache.
- Client S3 (`lib/storage.ts`) : `forcePathStyle`, sommes de contrôle `WHEN_REQUIRED` (sinon RustFS répond
  `BadDigest`), région `R2_REGION` (`us-east-1` pour RustFS, `auto` pour R2). La configuration est lue au premier
  usage : le build n'a pas besoin des variables `R2_*`.
- En développement, **RustFS** (Docker) remplace R2 : même API S3, seules les variables changent.
  MinIO n'est plus distribué en images Docker (dépôt archivé en 2026).
- **Jamais de vraies photos dans le dépôt** : les tests fabriquent leurs images (`src/testing/images.ts`).

### UI
- Textes de l'interface **en français**.
- **Styles en Sass via CSS Modules** : chaque composant a son `<component>.module.scss` à côté de son `.tsx`.
  Styles globaux uniquement dans `app/globals.scss` et `styles/`.
- **Toujours les tokens du thème** (`var(--color-…)`, `var(--space-…)`, `var(--radius-…)`…) : jamais de couleur
  ni d'espacement en dur. Un token manquant s'ajoute dans `styles/_tokens.scss`.
- **Mode sombre** : toute couleur se déclare avec `light-dark(<clair>, <sombre>)` dans `_tokens.scss`.
  Le thème suit le système ; le bouton de la barre du haut (`ThemeToggle`) force l'un ou l'autre : choix gardé
  dans `localStorage` et posé en `data-theme="light" | "dark"` sur `<html>` par un script en `<head>` avant
  l'affichage (`lib/theme.ts`), pour éviter un flash de l'autre thème.
- Composants interactifs (dialogue, menu, liste déroulante, onglets…) : primitives Radix, stylées en Sass
  (états via les attributs `data-state`, `data-disabled`…), plutôt que de recoder le comportement.
- CSS fourni par une bibliothèque (react-photo-album, yet-another-react-lightbox) : importé dans le composant
  client qui l'utilise (`import "yet-another-react-lightbox/styles.css"`), pas dans `globals.scss`.
- Classes d'une bibliothèque (ex. family-chart) dans un CSS Module : `:global(.classe)` sur chaque sélecteur.
  Turbopack refuse la forme bloc `:global { … }` (« Ambiguous CSS module class »).
- Une bibliothèque qui écrit du HTML (`innerHTML`, ex. les cartes de family-chart) ne reçoit que du texte
  échappé (`escapeHtml()` dans `lib/tree/chart-data.ts`).
- Accessibilité : labels sur tous les champs, `alt` sur toutes les images, navigation au clavier, contrastes AA.
- Filtres et pagination stockés dans l'URL (nuqs), pour des vues partageables.
- États vides, états de chargement (`loading.tsx`) et erreurs (`error.tsx`) prévus pour chaque page.

---

## Variables d'environnement

Liste tenue à jour dans `.env.example` (jamais de valeurs réelles) :

```
POSTGRES_USER=          # base Docker de développement
POSTGRES_PASSWORD=
POSTGRES_DB=
DATABASE_URL=           # postgres://<user>:<password>@localhost:5434/<db> en développement
BETTER_AUTH_SECRET=
BETTER_AUTH_URL=
R2_ENDPOINT=            # http://127.0.0.1:9010 (RustFS) en développement, https://<account_id>.r2.cloudflarestorage.com en production
R2_REGION=              # us-east-1 (RustFS) en développement, auto en production
R2_ACCESS_KEY_ID=
R2_SECRET_ACCESS_KEY=
R2_BUCKET=
SMTP_HOST=
SMTP_PORT=
SMTP_USER=
SMTP_PASSWORD=
MAIL_FROM=
SENTRY_DSN=
```

---

## Façon de travailler

- **Avancer par petites étapes** : un module ou une fonctionnalité à la fois, avec un commit par étape.
- Pour toute tâche touchant plusieurs fichiers ou le schéma : **proposer un plan d'abord**, attendre mon accord.
- Expliquer brièvement les choix techniques : je viens du PHP et j'apprends cette stack.
- Ne pas modifier de fichiers hors du périmètre demandé.
- Signaler tout doute plutôt que deviner (champ manquant, règle métier floue).
- Écrire des tests Vitest pour la logique pure (`dates.ts`, `completion.ts`, schémas zod)
  et un test Playwright par parcours critique (connexion, ajout de photo, édition).
- Commits en anglais au format Conventional Commits : `type(scope): description`
  (`feat(places): add BREAD`, `fix(gallery): pagination offset`).
- Branche `main` protégée : travailler sur des branches `feat/…`, `fix/…`.
- **`README.md` est tenu à jour** : toute nouvelle commande, variable d'environnement ou étape d'installation
  y est ajoutée, à sa place dans l'ordre (prérequis → première installation → quotidien).
