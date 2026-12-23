# Charte graphique — La boite métallique (v1)

Version 1, décidée le 23 décembre 2026 : interface de type SaaS en gris hiver (gris bleu et glace), dans l'esprit
« hiver russe ». Le rose a été retiré : sa nuance se confondait avec le rouge des erreurs. Elle sert à développer l'application en attendant le design définitif ; les autres pistes
(Préfecture, Hiver russe, Hiver × Préfecture) restent sur le canevas « La boite métallique — maquettes ».
Maquettes de référence : page « V1 — SaaS gris hiver » de ce canevas.

## Principes

- Facilité d'usage d'abord : barre latérale fixe, barre du haut, cartes, formulaires classiques.
- Le gris bleu structure et porte l'action ; la glace (gris bleu très clair, bordé) signale ce qui est actif ou mis en avant.
- Trois niveaux d'alerte distincts : ocre = à compléter, airelle = erreur, sauge = fait.
- Les photos restent la vedette : peu de couleurs vives, aucun dégradé ni texture.

## Couleurs

Toutes les couleurs sont déclarées dans `styles/_tokens.scss` avec `light-dark(<clair>, <sombre>)`.

| Token | Clair | Sombre | Usage |
|---|---|---|---|
| `--color-bg` | `#F3F5F8` | `#15191F` | fond de page |
| `--color-sidebar` | `#E7ECF1` | `#1A2028` | barre latérale, panneau de la page de connexion |
| `--color-surface` | `#FFFFFF` | `#1F262F` | cartes, fenêtres, barre du haut, champs |
| `--color-text` | `#243447` | `#E7EBF0` | texte principal (bleu nuit plutôt que presque noir) |
| `--color-text-muted` | `#5B6776` | `#9AA6B3` | texte secondaire, aides, libellés de colonnes |
| `--color-border` | `#DCE2E9` | `#2D3641` | bord des cartes, séparateurs |
| `--color-field-border` | `#7F8A96` | `#6B7784` | contour des champs (≥ 3:1) |
| `--color-primary` | `#4A5D73` | `#AFC1D5` | bouton principal, liens, barres de progression, sélection (gris bleu) |
| `--color-on-primary` | `#FFFFFF` | `#142030` | texte sur `--color-primary` |
| `--color-primary-soft` | `#E3E9F0` | `#26313D` | piste des barres, compteur de la navigation |
| `--color-accent` | `#E4EAF0` | `#263240` | glace : élément actif de la navigation, filtres actifs, carte mise en avant, zone de dépôt, option choisie |
| `--color-on-accent` | `#2E4A66` | `#CFE0EE` | texte sur `--color-accent` |
| `--color-accent-border` | `#8FA1B4` | `#5F7285` | contour des blocs `--color-accent` (sans lui, ils ne se distinguent pas du fond) |
| `--color-warning` / `-soft` | `#7A4E0B` / `#FBEFD9` | `#E2B45E` / `#3A3020` | ocre : « Incomplète », champ manquant, certitude `unconfirmed` |
| `--color-chart` | `#B7C5D4` | `#4A5A6B` | barres de graphique ; la valeur mise en avant prend `--color-primary` |
| `--color-success` / `-soft` | `#3D6858` / `#E2EEE8` | `#A2C9B8` / `#1E2B26` | certitude `certain`, compte actif, sauvegarde réussie |
| `--color-info` / `-soft` | `#5A5487` / `#ECEAF5` | `#C4BEE8` / `#28263A` | certitude `probable`, compte invité |
| `--color-danger` / `-soft` | `#9A3B52` / `#F7E3E8` | `#F0A9B7` / `#3A2228` | erreurs de saisie, compte désactivé, suppression |
| `--color-photo-placeholder` | `#D5DCE4` | `#2B333D` | emplacement d'une photo en cours de chargement |

- Contrastes vérifiés (AA) dans les deux modes : texte ≥ 10:1, texte secondaire ≥ 4,8:1, couleur principale ≥ 5,7:1,
  texte des pastilles sur leur fond ≥ 5,3:1, contour des champs ≥ 3:1.
- La glace sert de surbrillance, jamais de couleur d'action : un seul bouton principal par écran, en gris bleu.
- Un bloc en `--color-accent` a toujours son contour `--color-accent-border` (contraste du contour ≥ 2,4:1 avec le fond).
- Une erreur a toujours une icône et un texte, jamais la couleur seule.

## Typographie

Deux polices, chargées avec `next/font/google` (auto-hébergées au build, licence OFL) :

| Token | Police | Usage |
|---|---|---|
| `--font-display` | Cormorant Garamond 500, italique 500 | logo, titres de page et de carte, grands chiffres, dates des photos en italique, accroche de la connexion |
| `--font-ui` | Inter 400 / 500 / 600 | tout le reste : navigation, libellés, champs, boutons, pastilles, tableaux |

| Usage | Police | Taille | Graisse |
|---|---|---|---|
| Titre de page | display | 40 px (44 px à la connexion) | 500 |
| Titre de carte, de fenêtre | display | 22–24 px | 500 |
| Titre de section (« Administration ») | display | 30 px | 500 |
| Grand chiffre (KPI) | display | 36–40 px | 500 |
| Compteur de liste (« À traiter ») | display | 24 px | 500 |
| Date sous une photo | display italique | 16 px | 500 |
| Logo de la barre latérale | display | 22 px | 500 |
| Texte courant | ui | 15 px | 400 |
| Libellé de champ, bouton | ui | 13–14 px | 500–600 |
| Aide, métadonnée, pastille | ui | 12–13 px | 400–600 |

- La police d'affichage ne descend jamais sous 16 px : elle est trop fine pour les petits textes et les interfaces denses.
- Une pastille ou un texte d'interface placé dans un titre garde `--font-ui` (à préciser sur le composant).

## Composants et mise en page

- **Barre latérale** (`components/app-sidebar`) : 256 px, logo, groupes « Archives », « Le livre » et, pour le super
  admin seulement, « Administration ». Élément actif : fond `--color-accent`, contour `--color-accent-border`, texte `--color-on-accent`, graisse 600.
  « File à compléter » affiche le nombre de photos en attente. Sur mobile, elle passe au-dessus du contenu.
- **Barre du haut** : recherche globale (420 px max) à gauche, menu du compte (avatar glace, nom, rôle) à droite.
- **Contenu** : largeur max 1160 px, marges 40 px ; en-tête de page = titre + sous-titre à gauche, actions à droite.
- **Cartes** : fond `--color-surface`, bord 1 px `--color-border`, rayon 12 px, sans ombre.
- **Fenêtres** (formulaires courts, confirmations) : rayon 14 px, ombre légère, pied gris (`--color-bg`) avec les actions
  à droite ; fermeture par une croix accessible (`aria-label="Fermer"`).
- **Contrôles** : hauteur 40 px (44 px sur la page de connexion), rayon 8 px ; focus = contour 2 px `--color-primary`
  décalé de 1 px (contraste ≥ 5,4:1).
- **Boutons** : principal plein `--color-primary` ; secondaire blanc bordé ; tertiaire sans fond ni bord, texte `--color-text-muted`.
- **Pastilles** : rayon complet, 12 px 600, fond `-soft` et texte de la couleur d'état.
- **Sélecteurs segmentés** (précision de date, certitude, sexe, recto/verso) : piste `--color-bg`, option active en
  `--color-surface` avec une ombre très légère et texte `--color-primary`.
- **Photos** : coins arrondis à 8 px ; sélection = contour 3 px `--color-primary` décalé de 3 px et case cochée.
- **Barre d'édition par lots** : aplat `--color-primary`, texte `--color-on-primary`, boutons bordés de la même couleur.
- **Tableaux** : en-tête sur `--color-bg`, lignes séparées par `--color-border`, pas de filets verticaux.
