# MCD — La boite métallique

Modèle conceptuel de données (notation Merise) du catalogue, puis son passage aux tables (MLD).
Le détail des champs est dans [PROJET.md §3](PROJET.md#3-modèle-de-données) ;
la source de vérité technique reste le schéma Drizzle (`src/db/schema/`).

## Le schéma

Rectangles : entités (identifiant souligné). Ronds : associations (et leurs attributs).
Chaque cardinalité est écrite sur le lien, **du côté de l'entité qu'elle concerne**.

```mermaid
flowchart LR
  User["<b>User</b><br/><u>id</u><br/>name<br/>email<br/>role<br/>is_banned<br/>last_login_at"]
  Photo["<b>Photo</b><br/><u>id</u><br/>title (facultatif)<br/>original_filename<br/>front_key, back_key<br/>width, height<br/>date (start, end, precision)<br/>caption<br/>story<br/>completion_score<br/>created_at, updated_at"]
  Chapter["<b>Chapter</b><br/><u>id</u><br/>title<br/>sort_order<br/>description"]
  Place["<b>Place</b><br/><u>id</u><br/>name<br/>city<br/>country<br/>latitude, longitude"]
  Person["<b>Person</b><br/><u>id</u><br/>first_name, last_name<br/>birth_name, nickname<br/>job<br/>sex<br/>birth_date (start, end, precision)<br/>death_date (start, end, precision)<br/>biography, notes<br/>status<br/>completion_score<br/>created_at, updated_at"]

  creates(["creates"])
  groups(["groups"])
  locates(["locates"])
  appearance(["appearance<br/>position, certainty"])
  portrait(["portrait"])
  bornIn(["born in"])
  diedIn(["died in"])
  relationship(["relationship<br/>type, date (start, end, precision)"])

  User ---|"0,n"| creates ---|"1,1"| Photo
  Chapter ---|"0,n"| groups ---|"0,1"| Photo
  Place ---|"0,n"| locates ---|"0,1"| Photo
  Photo ---|"0,n"| appearance ---|"0,n"| Person
  Photo ---|"0,n"| portrait ---|"0,1"| Person
  Place ---|"0,n"| bornIn ---|"0,1"| Person
  Place ---|"0,n"| diedIn ---|"0,1"| Person
  Person ---|"0,n (A)"| relationship ---|"0,n (B)"| Person
```

Lecture : « un utilisateur crée 0 à n photos ; une photo est créée par exactement 1 utilisateur ».
`relationship` relie deux personnes : `parent_of` (A est parent de B) ou `union` (mariage, remariages).

## Du MCD aux tables (MLD)

Une association avec un côté **0,1 ou 1,1** devient une **clé étrangère** dans la table de ce côté.
Une association **0,n – 0,n** devient une **table**.

| Association | Cardinalités | Devient | Si on supprime le côté « 0,n » |
|---|---|---|---|
| creates | User 0,n – Photo 1,1 | `photos.created_by` (obligatoire) | refusé (on désactive le compte) |
| groups | Chapter 0,n – Photo 0,1 | `photos.chapter_id` | la photo repasse sans chapitre |
| locates | Place 0,n – Photo 0,1 | `photos.place_id` | refusé |
| portrait | Photo 0,n – Person 0,1 | `people.portrait_photo_id` | la fiche perd son portrait |
| born in | Place 0,n – Person 0,1 | `people.birth_place_id` | refusé |
| died in | Place 0,n – Person 0,1 | `people.death_place_id` | refusé |
| appearance | Photo 0,n – Person 0,n | table `appearances` (`photo_id` + `person_id` en clé composée) | apparitions supprimées |
| relationship | Person 0,n – Person 0,n | table `relationships` (`person_a_id`, `person_b_id`, `type`) | relations supprimées |

## Authentification (Better Auth)

Tables techniques imposées par Better Auth, séparées du catalogue :

- `User` 0,n — opens — 1,1 `Session` (une ligne par navigateur connecté) ;
- `User` 0,n — signs in with — 1,1 `Account` (le mot de passe haché est ici, jamais dans `users`) ;
- `Verification` n'est reliée à rien : jetons temporaires (mot de passe oublié, invitations).
