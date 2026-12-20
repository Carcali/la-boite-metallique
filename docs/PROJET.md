# Cahier des charges — La boite métallique

## 1. Contexte et objectifs

**Pourquoi ce nom :** la grand-mère de Julien conserve toutes ses photos originales et ses papiers dans une boîte
en métal. L'application en est la version numérique, d'où son nom : **La boite métallique**
(slug technique : `la-boite-metallique`, pour le repo, le projet Vercel, le bucket R2 et la base Neon).

Julien a scanné les anciennes photos de sa grand-mère (environ 2 Go). L'application doit permettre de :

- **cataloguer** chaque photo (date, lieu, personnes présentes, légende, récit) ;
- **croiser** les informations : trier et filtrer par date, personne, lieu ; retrouver les photos où plusieurs personnes apparaissent ensemble ;
- **suivre l'avancement** de la documentation grâce à des KPIs et un taux de complétion ;
- **construire un arbre généalogique** à partir de fiches personnes ;
- **préparer un livre** mis en page sous InDesign, en exportant les photos triées avec leurs légendes.

Application privée, non indexée, accessible uniquement aux comptes créés par le super admin.

### Langue
- **Code, base de données, entités, champs, valeurs d'enum, routes : en anglais.**
- **Interface utilisateur (libellés, messages, e-mails) : en français.**
- Ce document est rédigé en français ; les identifiants techniques y figurent en anglais, en `code`.

### Hors périmètre
- Pas de reconnaissance faciale ni de détection automatique : **les personnes sont identifiées à la main**.
- Pas de module ou de plugin de généalogie : l'arbre est un simple affichage des entités `Person` et `Relationship`.
- Pas d'inscription publique, pas de paiement, pas de multi-tenant.

---

## 2. Utilisateurs et rôles

Moins de 30 utilisateurs, tous de la famille.

| Rôle (`role`) | Libellé UI | Droits |
|---|---|---|
| `super_admin` | Super admin (Julien) | Tout, y compris la gestion des comptes et les suppressions |
| `editor` | Éditeur | Ajouter et modifier photos, personnes, lieux, chapitres, relations |
| `viewer` | Lecteur | Consulter uniquement |

Évolution possible (V3) : un rôle `contributor` qui propose des identifications, validées ensuite par un `editor`.

---

## 3. Modèle de données

Conventions : tables au pluriel en `snake_case`, clés étrangères en `<entity>_id`, horodatages en `<action>_at`,
booléens préfixés `is_` / `has_`. Les propriétés TypeScript correspondantes sont en `camelCase`.

Schéma illustré (MCD et passage aux tables) : [mcd.md](mcd.md).

### User — table `users` (gérée par Better Auth, enrichie)
| Champ | Type | Notes |
|---|---|---|
| id | text | généré par Better Auth |
| email | text | unique |
| name | text | |
| role | enum `user_role` | `super_admin` / `editor` / `viewer` |
| is_banned | boolean | compte désactivé |
| last_login_at | timestamp | |

### Photo — table `photos`
| Champ | Type | Notes |
|---|---|---|
| id | integer (identity) | auto-incrémenté |
| title | text | facultatif : compte dans le score de complétion ; à défaut, `original_filename` est affiché |
| original_filename | text | nom du fichier scanné, obligatoire (renseigné à l'import), **unique** : un second fichier du même nom est refusé (le renommer avant s'il s'agit d'un autre scan) |
| front_key | text | clé R2 du scan recto (original), obligatoire |
| back_key | text | clé R2 du scan verso (annotations manuscrites) |
| width, height | integer | lues avec sharp à l'upload |
| date_start, date_end, date_precision | date floue | voir §4 |
| caption | text | légende courte (servira au livre) |
| story | jsonb | récit en texte riche (TipTap) |
| place_id | → `places` | 0 ou 1 |
| chapter_id | → `chapters` | 0 ou 1 |
| completion_score | integer 0–100 | calculé, voir §5 |
| created_by | → `users` | obligatoire |
| created_at, updated_at | timestamp | |

### Person — table `people`
| Champ | Type | Notes |
|---|---|---|
| id | integer (identity) | auto-incrémenté |
| first_name | text | obligatoire |
| last_name | text | nom d'usage |
| birth_name | text | nom de naissance |
| nickname | text | « Tata Jeanne », « Pépé »… |
| job | text | métier, texte libre : « institutrice », « mineur puis cafetier »… |
| sex | enum `sex` | `female` / `male` / `unknown` (placement dans l'arbre) |
| birth_date_start, birth_date_end, birth_date_precision | date floue | |
| birth_place_id | → `places` | |
| death_date_start, death_date_end, death_date_precision | date floue | vide si vivant ou inconnu |
| death_place_id | → `places` | |
| portrait_photo_id | → `photos` | vignette de la fiche, choisie parmi les photos où la personne apparaît (photo entière en carré, sans recadrage pour l'instant) |
| biography | jsonb | texte riche (TipTap) |
| notes | text | notes internes, sources, doutes |
| status | enum `person_status` | `incomplete` / `complete`, déduit de `completion_score` |
| completion_score | integer 0–100 | calculé, voir §5 |
| created_at, updated_at | timestamp | |

### Appearance — table `appearances` (association `Photo` ↔ `Person`)
| Champ | Type | Notes |
|---|---|---|
| photo_id | → `photos` | clé primaire composée, suppression en cascade |
| person_id | → `people` | clé primaire composée, suppression en cascade |
| position | text | texte libre, ex. « 2e à gauche, rang du haut » |
| certainty | enum `certainty` | `certain` / `probable` / `unconfirmed` |

### Relationship — table `relationships` (association réflexive `Person` ↔ `Person`)
| Champ | Type | Notes |
|---|---|---|
| id | integer (identity) | auto-incrémenté |
| person_a_id | → `people` | |
| person_b_id | → `people` | |
| type | enum `relationship_type` | `parent_of` / `union` |
| date_start, date_end, date_precision | date floue | pour les unions (mariage, séparation) |

- `parent_of` : `person_a` est parent de `person_b`.
- `union` : mariage ou union entre A et B (plusieurs unions possibles : remariages).
- Frères, sœurs, grands-parents, cousins **se déduisent** : ils ne sont pas stockés.
- Contrainte : `person_a_id <> person_b_id`, et unicité du triplet (`person_a_id`, `person_b_id`, `type`).
- Une `union` est symétrique : elle est toujours enregistrée avec le plus petit identifiant en A
  (`person_a_id < person_b_id`), pour qu'une même union ne puisse pas exister deux fois (A–B et B–A).
- La date floue d'une union est **la date de l'union** (mariage…). La séparation n'est pas gérée pour l'instant :
  elle demandera un second trio de colonnes (migration).
- Règles vérifiées à l'enregistrement d'un lien : pas de doublon ; pas de boucle (personne n'est son propre ancêtre) ;
  pas d'union entre un parent et son enfant ; **2 parents au plus** (l'adoption sera un type de lien à part) ;
  un parent ne peut pas être né entièrement après l'enfant (comparaison des intervalles, comme pour le décès).

### Place — table `places`
| Champ | Type | Notes |
|---|---|---|
| id | integer (identity) | auto-incrémenté |
| name | text | obligatoire |
| city | text | |
| country | text | |
| latitude | double precision | -90 à 90 |
| longitude | double precision | -180 à 180 |
| created_at | timestamp | |

### Chapter — table `chapters`
| Champ | Type | Notes |
|---|---|---|
| id | integer (identity) | auto-incrémenté |
| title | text | obligatoire, **unique** sans tenir compte des majuscules (index unique sur `lower(title)`) |
| sort_order | integer | ordre dans le livre, réordonnable par glisser-déposer (`order` est un mot réservé SQL) |
| description | text | |

Sert à préparer le chemin de fer du livre.

### Cardinalités
- `User` 0,n — creates — 1,1 `Photo`
- `Chapter` 0,n — groups — 0,1 `Photo`
- `Place` 0,n — locates — 0,1 `Photo`
- `Photo` 0,n — `Appearance` — 0,n `Person`
- `Person` 0,n — `Relationship` — 0,n `Person`
- `Place` 0,n — birth place / death place — 0,1 `Person`
- `Photo` 0,n — portrait — 0,1 `Person`

### Règles de suppression
| On supprime… | Effet | Pourquoi |
|---|---|---|
| un lieu utilisé (photo, naissance, décès) | **refusé**, le nombre d'usages est affiché | éviter d'effacer silencieusement le lieu de centaines de photos |
| un chapitre | ses photos repassent « sans chapitre » | un chapitre n'est qu'un regroupement |
| un compte qui a créé des photos | **refusé** : on désactive le compte (`is_banned`) | garder l'historique de `created_by` |
| une photo | ses apparitions sont supprimées ; une fiche dont c'était le portrait le perd ; ses fichiers (recto, verso, miniatures) sont effacés | le dialogue le dit avant de confirmer |
| une personne | ses apparitions et ses relations sont supprimées | |
| une personne d'une photo (« Retirer ») | l'apparition seule ; si la photo était son portrait, la fiche le perd | correction de saisie, permise aux éditeurs |

---

## 4. Dates floues

Les photos anciennes sont rarement datées précisément. Toute date est stockée en trio
`<prefix>_start` / `<prefix>_end` / `<prefix>_precision`, avec l'enum `date_precision` :

| Saisie | date_start | date_end | date_precision |
|---|---|---|---|
| 12 juin 1958 | 1958-06-12 | 1958-06-12 | `day` |
| juin 1958 | 1958-06-01 | 1958-06-30 | `month` |
| 1958 | 1958-01-01 | 1958-12-31 | `year` |
| années 1960 | 1960-01-01 | 1969-12-31 | `decade` |
| vers 1950 | 1948-01-01 | 1952-12-31 | `circa` |

- « vers » couvre ± 2 ans autour de l'année saisie (constante dans `lib/dates.ts`).
- Les trois champs sont tous remplis ou tous vides, et `date_start ≤ date_end` (contraintes en base).
- Le tri se fait sur `date_start`.
- Le formulaire propose une saisie guidée (choix de la précision, puis champs adaptés).
- Affichage en français via `formatFuzzyDate()` (`lib/dates.ts`) : « 12 juin 1958 », « 1er juin 1958 », « juin 1958 »,
  « 1958 », « années 1960 », « vers 1950 ».
- On choisit la précision la plus fine connue : une année exacte (« 1967 ») plutôt qu'une décennie.
- Les décennies s'affichent toujours en entier (« années 1960 »), pour éviter toute ambiguïté
  (« années 10 » : 1910 ou 2010 ?).
- Années acceptées à la saisie : de 1500 à 2100 (garde-fou contre les fautes de frappe, ex. « 195 »).

---

## 5. Score de complétion

`completion_score` est calculé à chaque écriture sur une photo ou ses apparitions (`lib/completion.ts`),
et stocké en base pour être triable et filtrable. Pondération initiale (à ajuster) :

| Critère | Poids |
|---|---|
| `title` renseigné | 10 |
| Date renseignée (`date_start`) | 25 |
| `place_id` renseigné | 20 |
| Au moins une `appearance` | 25 |
| `caption` renseignée | 20 |

Les apparitions comptent une seule fois, quel que soit leur nombre, et **quelle que soit leur certitude** :
on ne peut pas nommer à coup sûr toutes les personnes d'une photo, et une apparition `unconfirmed`
ne la rend pas moins documentée. Un texte vide ou fait d'espaces ne compte pas.

Un score similaire existe pour les fiches `Person`, stocké dans `people.completion_score` :

| Critère | Poids |
|---|---|
| `first_name` renseigné | 20 |
| `last_name` renseigné | 20 |
| Date de naissance renseignée (`birth_date_start`) | 20 |
| Au moins une `appearance` | 20 |
| `portrait_photo_id` renseigné | 20 |

`status` vaut `complete` à 100, `incomplete` en dessous. Le métier (`job`) ne compte pas : il est souvent inconnu.

---

## 6. Fonctionnalités par module

Les routes sont en anglais ; les libellés affichés sont en français.

### Authentification — `/login`, `/forgot-password`, `/reset-password`, `/invite/[token]`
- Connexion email + mot de passe, mot de passe oublié (e-mail avec lien de réinitialisation), déconnexion.
- Pas d'inscription : invitation envoyée par le super admin, avec un lien à durée limitée pour définir son mot de passe.
- Limitation des tentatives de connexion.

### Galerie — `/gallery`, `/photos/[id]`
- Grille justifiée (react-photo-album), 48 photos par page. Chaque vignette est un lien vers la fiche ;
  un clic ouvre la visionneuse (image 1600 px, flèches, clavier, glissement au doigt, zoom) sur les photos de la page,
  avec titre, date, lieu, personnes, légende et un lien « Ouvrir la fiche ».
- Filtres combinables dans l'URL, avec le nombre de photos trouvées et « Effacer les filtres » :
  - `person` : une ou plusieurs personnes (5 au plus) ; avec plusieurs, seules les photos où elles apparaissent
    **ensemble** (« Photos où X et Y apparaissent ensemble ») ;
  - `place` ; `chapter`, ou « Sans chapitre » (`none`) ;
  - `decade`, ou « Sans date » (`none`) : une photo est dans une décennie si sa période la **chevauche** :
    « vers 1950 » (1948–1952) figure dans les années 1940 et dans les années 1950 ;
  - `incomplete` : photos dont la complétion est inférieure à 100 %.
  Les listes ne proposent que les personnes et les lieux présents sur des photos, et les décennies couvertes.
- Tri (`sort`) : chronologique par défaut (sur `date_start`, photos sans date à la fin), ou « Dernières importées »
  (`recent`), où mène le lien affiché après un import.
- Bouton « Voir les photos » sur les fiches personne, lieu et chapitre : la galerie filtrée.
- Ajout par glisser-déposer, upload multiple direct vers R2, génération des miniatures.
  Formats acceptés : JPEG et PDF (une photo par PDF), 25 Mo au plus par fichier ; un faux JPEG ou un fichier abîmé
  est refusé avec un message clair, de même qu'un fichier dont le nom est déjà importé.
  Page `/photos/import`, réservée aux éditeurs ; chaque fichier importé mène à sa fiche.
- Import d'un dossier entier en ligne de commande (`pnpm photos:import`), avec simulation (`--dry-run`) ;
  un fichier dont le nom est déjà importé est sauté, ce qui permet de relancer l'import après une interruption.
- Fiche photo (`/photos/[id]`) : recto/verso (onglets), tous les champs, score et ce qu'il manque, liste des
  personnes avec position et certitude, lien vers le fichier scanné.
  - Modifier (`/photos/[id]/edit`, éditeurs) : titre, date floue, lieu (créé s'il est nouveau), chapitre, légende.
  - Verso (éditeurs) : ajouter, remplacer ou retirer, depuis la fiche (mêmes formats que l'import).
  - Personnes (éditeurs) : ajouter une fiche existante ou en créer une sur place (prénom, nom, sexe), avec sa position
    (texte libre) et sa certitude ; modifier ; retirer (la fiche reste). Une même personne n'apparaît qu'une fois.
  - Supprimer (super admin).
- **Édition par lots** : sélectionner plusieurs photos et leur appliquer un lieu, une date ou un chapitre.
- **Mode « file à compléter »** (`/photos/review`) : enchaîner les photos incomplètes une par une pour une saisie rapide.

### Personnes — `/people`, `/people/[id]`
- Fiche : identité, dates et lieux de naissance et de décès, biographie, portrait.
- Liste : recherche (prénom, nom, nom de naissance, surnom) et filtre « À compléter / Complètes » dans l'URL.
- Affichage du nom : « Prénom Nom », puis « née / né / né·e Nom de naissance » s'il diffère, et le surnom « … ».
- Un décès entièrement antérieur à la naissance est refusé. Les dates étant floues, on compare les intervalles :
  né « années 1920 » et mort en « 1925 » reste accepté.
- Lieux de naissance et de décès : le champ propose les lieux connus ; un nom inconnu crée le lieu
  à l'enregistrement (le formulaire le signale avant).
- Affichage automatique : photos où la personne apparaît, parents, unions, enfants (déduits des relations).
- Portrait : choisi par un éditeur parmi les photos où la personne apparaît (« Choisir comme portrait »).
- Gestion des relations depuis la fiche (section « Famille ») : parents, unions, enfants ; les frères et sœurs
  sont déduits des parents communs (avec un seul parent commun, la fiche nomme ce parent plutôt que d'affirmer
  « demi-frère »). Le parent, l'enfant ou le conjoint se choisit parmi les fiches existantes, ou se crée sur place
  (prénom, nom, sexe), à compléter ensuite.
- **Retirer un lien** est permis aux éditeurs (c'est une correction de saisie : les deux fiches restent) ;
  la suppression d'une fiche reste réservée au super admin.

### Lieux, Chapitres — `/places`, `/chapters`
- BREAD simple.
- **`places` est le module de référence** pour tous les BREAD (voir `CLAUDE.md`).
- Chapitres : la liste est le chemin de fer du livre, dans l'ordre, sans pagination ni recherche
  (quelques dizaines de chapitres au plus). Chaque ligne : numéro, titre, début de la description, nombre de photos.
- Deux chapitres ne portent pas le même titre (majuscules et espaces ignorés) : on réutilise le chapitre existant.
- Un nouveau chapitre se place à la fin du livre.
- Réordonner (éditeurs) : glisser-déposer par la poignée (souris, doigt ou clavier), ou boutons « Monter / Descendre ».
  L'ordre est enregistré aussitôt. Si quelqu'un d'autre a modifié les chapitres entre-temps, le déplacement est refusé
  (il annulerait l'autre) et la liste à jour s'affiche.
- Supprimer un chapitre : ses photos repassent « sans chapitre », le dialogue le précise.

### Arbre généalogique — `/tree`
- Affichage interactif (family-chart) construit à partir de `people` et `relationships`.
  Seules les personnes qui ont au moins un lien familial y figurent.
- L'arbre est centré sur une personne, nommée dans l'URL (`/tree?person=12`) pour pouvoir partager la vue.
  Par défaut : la personne qui a le plus de descendants (le haut de la famille), à égalité la plus âgée.
- Clic sur une personne → l'arbre se recentre sur elle (le bouton « Précédent » du navigateur revient en arrière).
  Le bouton « Voir la fiche » ouvre la fiche de la personne centrée.
- Champ « Centrer sur… » pour retrouver une personne par son nom.
- Depuis une fiche qui a des liens familiaux : bouton « Voir dans l'arbre ».
- Cartes colorées selon le sexe, avec le nom et les années de vie ; zoom et déplacement à la souris ou au doigt.

### Dashboard — `/dashboard`
- KPIs : nombre de photos, de personnes, de lieux, taux de complétion global.
- Complétion par champ (quel champ manque le plus).
- Listes à traiter : photos sans personne, personnes sans photo, apparitions `unconfirmed`, fiches sans date de naissance.
- Répartition des photos par décennie, personnes les plus présentes.
- Activité récente.
- Raccourcis : « Compléter 10 photos », « Ajouter des scans », « Exporter un chapitre ».

### Administration (super admin) — `/admin/users`, `/admin/activity`
- BREAD des comptes : inviter, changer le rôle, désactiver, réenvoyer une invitation, révoquer les sessions.
- Journal d'activité (table `activity_logs` : `user_id`, `action`, `entity_type`, `entity_id`, `created_at`).
- État du stockage R2 et des sauvegardes.

### Exports pour InDesign
- Export d'un chapitre ou d'une sélection en ZIP.
- Fichiers nommés de façon cohérente : `1958_lyon_mariage-jeanne-pierre.jpg`.
- Légende, date, lieu et personnes écrits dans les métadonnées XMP/IPTC (légendes dynamiques InDesign).
- CSV compatible avec la Fusion des données d'InDesign.
- Traitement hors Vercel (script local ou GitHub Action à la demande), car exiftool nécessite un binaire.

---

## 7. Sécurité

- Toutes les pages derrière connexion ; middleware de redirection vers `/login`.
- Rôles vérifiés côté serveur dans chaque action (voir `CLAUDE.md`).
- Bucket R2 privé, images servies par URL signée à durée limitée.
- Non-indexation : `X-Robots-Tag`, `robots.txt`, métadonnées.
- HTTPS (Vercel), secrets en variables d'environnement.
- Sauvegarde hebdomadaire de la base vers R2 (GitHub Action) + copie locale des scans originaux.

---

## 8. Infrastructure et coûts

| Service | Usage | Coût |
|---|---|---|
| Vercel Hobby | Hébergement de l'app (usage personnel, non commercial) | 0 € |
| Neon Free | PostgreSQL (1 Go, mise en veille automatique) | 0 € |
| Cloudflare R2 | Photos, miniatures, sauvegardes (10 Go gratuits, sortie gratuite) ; en développement, RustFS dans Docker (même API S3, hors ligne) | 0 € |
| SMTP OVH | E-mails (boîte existante) | 0 € |
| GitHub + Actions | Code, CI/CD, sauvegardes | 0 € |
| Sentry | Suivi d'erreurs (offre gratuite) | 0 € |
| Nom de domaine | Sous-domaine existant ou `.fr` dédié | 0 à ~10 €/an |

### CI/CD (GitHub Actions)
- `ci.yml` (pull requests) : install, lint, typecheck, tests, build.
- `deploy.yml` (push sur `main`) : migrations Drizzle sur Neon, puis déploiement Vercel.
- `backup.yml` (cron hebdomadaire) : `pg_dump` envoyé dans R2.

---

## 9. Roadmap

### MVP
1. Initialisation : Next.js, Tailwind, shadcn/ui, Drizzle, Neon, structure de dossiers, CI.
2. Authentification : Better Auth, connexion, mot de passe oublié, middleware, rôles, invitation.
3. BREAD **`places`** (module de référence).
4. Stockage : R2, upload direct, miniatures, URLs signées.
5. BREAD **`photos`** + galerie + filtres + visionneuse.
6. BREAD **`people`** + `appearances` sur les photos.
7. Dates floues et score de complétion.

### V2
8. `relationships` et arbre généalogique.
9. Dashboard KPIs.
10. Éditeur TipTap (`story`, `biography`).
11. Édition par lots, mode « file à compléter ».
12. `chapters` + glisser-déposer.
13. Administration des comptes + `activity_logs`.

### V3
14. Exports InDesign (XMP, ZIP, CSV).
15. Carte des lieux, frise chronologique.
16. Rôle `contributor`.
