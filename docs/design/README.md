# Design V1 — passation à Claude Code

Ce dossier contient la référence visuelle de la V1 de « La boite métallique » : une interface SaaS en gris hiver
(gris bleu et glace), avec une serif pour les titres. C'est une V1 provisoire, en attendant le design définitif.

- `charte-graphique.md` : **la source de vérité** (tokens, typographie, composants, règles de contraste).
- `mockups/*.dc.html` : le code source des maquettes. Il donne les valeurs exactes : couleurs, tailles, espacements, textes.
- `mockups/png/` (facultatif) : les captures des écrans, pour se faire une idée d'ensemble.

En cas de désaccord entre une maquette et la charte, **la charte l'emporte**.

## Écrans

| Fichier | Écran |
|---|---|
| `V1Login.dc.html` | Connexion (prop `showError` : état d'erreur) |
| `V1DashboardAdmin.dc.html` | Tableau de bord du rôle `super_admin` |
| `V1DashboardEditor.dc.html` | Tableau de bord du rôle `editor` |
| `V1Gallery.dc.html` | Galerie : filtres, sélection multiple, édition par lots, dépôt de scans |
| `V1PhotoForm.dc.html` | Fiche photo : date floue, lieu, chapitre, personnes avec certitude, légende |
| `V1PersonForm.dc.html` | Fiche personne : identité, naissance et décès, relations, complétion |
| `V1ShortForms.dc.html` | Fenêtres : nouveau lieu, nouveau chapitre, invitation, activation, mot de passe oublié, suppression impossible |
| `V1Sidebar.dc.html` | Composant partagé : navigation latérale (props `active`, `role`) |

## Comment lire un fichier `.dc.html`

Ce sont des maquettes, pas du code de production. Les fichiers utilisent un petit format de gabarit :

- `<helmet>` : l'équivalent du `<head>`, avec les polices et le CSS de la page.
- `.r { --bg:…; --pri:… }` : les tokens du mode clair. `.r.dark { … }` donne les mêmes tokens en mode sombre.
- `{{name}}` : une valeur calculée par le script en bas du fichier (`class Component`, méthode `renderVals`).
- `<sc-for list="{{items}}" as="it">` : une boucle. `<sc-if>` : un affichage conditionnel.
- `<dc-import name="V1Sidebar" …>` : l'inclusion d'un composant (la barre latérale).
- `data-props` : les réglages de la maquette, **pas des fonctionnalités** de l'application.
  - `dark` correspond au mode sombre : à faire avec `light-dark()` dans `styles/_tokens.scss`, pas avec une classe.
  - `serif` sert seulement à comparer des polices pour les titres. La police retenue pour l'instant est Cormorant Garamond.
- Les styles écrits directement dans le HTML (`style="…"`) sont un raccourci de maquette. **Ne pas les recopier** :
  les traduire en CSS Modules Sass, avec les tokens.
- Les blocs gris marqués « Photo » sont des emplacements d'images.

## Correspondance des noms de tokens

| Maquette | Charte / `_tokens.scss` |
|---|---|
| `--bg` | `--color-bg` |
| `--side` | `--color-sidebar` |
| `--card` | `--color-surface` |
| `--ink` | `--color-text` |
| `--mu` | `--color-text-muted` |
| `--line` | `--color-border` |
| `--field` | `--color-field-border` |
| `--pri` / `--onpri` / `--pribg` | `--color-primary` / `--color-on-primary` / `--color-primary-soft` |
| `--ice` / `--icetx` / `--iceline` | `--color-accent` / `--color-on-accent` / `--color-accent-border` |
| `--warn` / `--warnbg` | `--color-warning` / `--color-warning-soft` |
| `--sage` / `--sagebg` | `--color-success` / `--color-success-soft` |
| `--lav` / `--lavbg` | `--color-info` / `--color-info-soft` |
| `--ber` / `--berbg` | `--color-danger` / `--color-danger-soft` |
| `--chart` | `--color-chart` |
| `--slot` | `--color-photo-placeholder` |
| `--serif` | `--font-display` |

## Ordre de travail conseillé

1. Les tokens : couleurs en `light-dark()` dans `styles/_tokens.scss` et polices avec `next/font`
   (Cormorant Garamond 500 et son italique, Inter 400/500/600).
2. Le gabarit commun : la barre latérale, la barre du haut et la zone de contenu.
3. Les composants de base : boutons, champs, pastilles d'état, cartes, sélecteur segmenté, fenêtre. Partir des
   primitives Radix quand elles existent (Dialog, Select, Tabs, ToggleGroup, Checkbox…).
4. Les écrans, un par un, dans cet ordre : connexion, galerie, fiche photo, fiche personne, tableaux de bord,
   fenêtres.
5. À chaque écran, comparer avec la maquette en clair **et** en sombre, et vérifier le contraste AA.

## Règles à respecter

- Couleurs d'état : ocre = à compléter ; airelle = erreur ou suppression ; sauge = fait ; violet = `probable`.
  Ne jamais utiliser l'airelle pour un simple manque d'information.
- Un bloc avec l'accent glace a toujours son contour `--color-accent-border`.
- Focus clavier : contour 2 px `--color-primary`, décalé de 1 px. Ne jamais le supprimer.
- La serif est réservée au logo, aux titres, aux grands chiffres et aux dates en italique. Tout le reste est en Inter,
  y compris les pastilles placées dans un titre.
- Les textes de l'interface sont en français, tels qu'écrits dans les maquettes. Le code et les identifiants
  restent en anglais.
