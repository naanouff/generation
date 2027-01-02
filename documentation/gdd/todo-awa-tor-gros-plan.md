# À faire — Awa et Tor en gros plan

**Statut :** livré. Awa est retenue, Tor a été refait le 1er janv. 2027. Gros plan et version du jeu sont en place, dans l’intro aussi ; les cases vides sont à cocher par l’auteur  
**Date :** 31 déc. 2026  
**Ticket :** `AVA-1`, dans [avatar.md](../avatar.md#la-suite)  
**Détail des prompts et des budgets :** [bases-gros-plan.md](bases-gros-plan.md)

**But :** voir Awa et Tor, très détaillés, jouer les dix expressions dans `pnpm avatar`.

**Règle :** on avance étape par étape. Une étape ne commence que si la précédente est validée, pour ne pas payer de modèles inutiles.

| Étape | Résultat | Modèles à produire | Triangles livrés par l’auteur | Triangles après réduction ici |
| ----- | -------- | ------------------ | ----------------------------- | ----------------------------- |
| [1](#étape-1--le-crâne-dawa-pour-essai) | Le visage d’Awa joue ses émotions | 1 | 40 000 | 10 000, bouche et yeux compris |
| [2](#étape-2--awa-en-entier) | Awa est complète | 3 | 75 000 | Gros plan 30 000, jeu 4 000 |
| [3](#étape-3--tor-en-entier) | Tor est complet | 4 | 120 000 | Gros plan 33 400, jeu 4 000 |
| [4](#étape-4--retour-dans-les-cut-scenes) | L’intro emploie les deux | 0 | 0 | Environ 24 000 par personnage habillé |

**Auteur** : ce que vous produisez. **Ici** : ce que Claude fait dans Blender et dans le code.

## Réglages 3D, pour tous les modèles

- [ ] Image vers 3D, avec les deux vues si l’outil les accepte. Sinon, la face seule.
- [ ] Texture 4096, couleur seule, lumière retirée.
- [ ] Export GLB, sans squelette ni animation.
- [ ] Regarder la forme seule **avant de payer la texture**.

| Pièce | Triangles | Symétrie |
| ----- | --------- | -------- |
| Crâne, corps | 40 000 | Oui |
| Cheveux, barbe | 20 000 | Non |
| Main | 15 000 | Non |

Ces nombres sont ceux à demander à l’outil 3D. Un peu plus ne gêne pas. Beaucoup moins fait perdre le relief des lèvres et des paupières.

## Triangles après réduction

La réduction se fait ici. Les totaux sont des plafonds. Le partage par pièce est une proposition, à corriger après l’essai.

| Pièce | Awa, gros plan | Tor, gros plan | Awa, jeu | Tor, jeu |
| ----- | -------------- | -------------- | -------- | -------- |
| Crâne, paupières et yeux | 8 500 | 8 500 | 800 | 800 |
| Dents, langue et fond de bouche | 1 500 | 1 500 | — | — |
| Cheveux | 5 000 | 3 500 | 600 | 400 |
| Barbe | — | 1 500 | — | 200 |
| Corps sans les mains | 10 000 | 10 000 | 2 200 | 2 200 |
| Les deux mains | 5 000 | 5 000 | 400 | 400 |
| **Total** | **30 000** | **30 000** | **4 000** | **4 000** |

**Livré en jeu, 31 déc. 2026.** Awa : 2 950 pour la peau, 120 pour les yeux, 930 pour les cheveux et leur lanière. Tor : 2 377, 100, 1 100, et 420 pour la barbe. Les mèches de Tor en demandent plus que prévu, sinon elles se cassent.

Les tenues s’ajoutent à ces totaux. Pour mesure, les corps du jeu actuels ont 3 980 et 3 996 triangles.

Les images sont dans [references-assets/](references-assets/README.md#têtes-détaillées). Déposer les GLB dans le dossier Téléchargements, sous le nom exact, puis le dire dans la conversation.

## Étape 1 — Le crâne d’Awa, pour essai

**Triangles :** 40 000 livrés, 10 000 gardés pour la tête nue.

### Auteur

- [x] `Awa-tete.glb`, **40 000 triangles**, avec [`ref-awa-tete-face`](references-assets/ref-awa-tete-face.jpg) et [`ref-awa-tete-profil`](references-assets/ref-awa-tete-profil.jpg)
  - [x] Yeux bombés
  - [x] Sillon net entre les deux lèvres
  - [x] Oreilles détachées du crâne
  - [x] Crâne lisse, sans cheveux

### Ici

- [x] Couper le cou et les épaules, réduire le crâne et les yeux à 8 500 triangles
- [x] Découper les paupières, poser deux vrais yeux ronds avec leurs os
- [x] Découper la bouche, poser les dents et la langue, 1 500 triangles
- [x] Dessiner les huit formes du [contrat du visage](../avatar.md#le-contrat-du-visage)
- [x] Essayer un os de mâchoire, pour préparer la parole
- [x] Montrer Awa dans le studio d’avatar, sur son nouveau corps, reçu en même temps

### Validation, par l’auteur

Dans `pnpm avatar`, sur Awa, avec « Gros plan » :

- [ ] C’est bien Awa, une jeune adulte
- [ ] Les dix expressions se lisent sans étiquette
- [ ] Les yeux se ferment sans trou, la bouche s’ouvre proprement
- [ ] Le regard tourne sans sortir de l’œil

**Si l’essai rate :** on change la méthode avant de produire autre chose.

## Étape 2 — Awa en entier

**Triangles :** 75 000 livrés, 30 000 gardés en gros plan et 4 000 en jeu, tête de l’étape 1 comprise.

### Auteur

- [x] `Cheveux-f-queue.glb`, **20 000 triangles**, avec [`ref-awa-cheveux-face`](references-assets/ref-awa-cheveux-face.jpg) et [`ref-awa-cheveux-dos`](references-assets/ref-awa-cheveux-dos.jpg)
- [x] `Awa-corps.glb`, **40 000 triangles**, avec [`ref-awa-corps-face`](references-assets/ref-awa-corps-face.jpg) et [`ref-awa-corps-dos`](references-assets/ref-awa-corps-dos.jpg)
- [x] Image `ref-main`, avec le [prompt de la main](bases-gros-plan.md#main) : doigts bien écartés
- [x] `Main-droite-ouverte-v2`, reçue en quads, avec cette image. Elle servira à tous les adultes

### Ici

- [x] Ajuster les cheveux au crâne, reçus sans tête de mannequin
- [x] Coudre la tête au corps
- [x] Remplacer les mains du corps
- [x] Poser le squelette du jeu, avec les os des yeux à la fin
- [x] Animer la queue de cheval et la nouer d’une lanière de cuir
- [x] Sortir le gros plan, 30 451 triangles : `public/models/gros-plan/corps-awa.glb`
- [x] Sortir la version du jeu, 4 000 triangles, de la même base : `public/models/corps-awa.glb`
- [x] Vérifier l’attente et les tenues d’hiver, d’été et de voyage sur le gros plan
- [x] Vérifier la version du jeu au studio, puis dans la vallée : marche, cueillette, panier porté
- [ ] Vérifier les autres gestes

### Validation, par l’auteur

- [ ] Awa ressemble à son [illustration](illustrations/01-awa-et-tor.jpg)
- [ ] Les deux versions se ressemblent
- [ ] Les tenues tiennent de près. Sinon, décider s’il faut les refaire

## Étape 3 — Tor en entier

**Triangles :** 120 000 livrés, 33 400 gardés en gros plan et 4 000 en jeu.

### Auteur

- [x] `Tor-tete-quad.glb`, reçue sans son FBX, **40 000 triangles**, avec [`ref-tor-tete-face`](references-assets/ref-tor-tete-face.jpg) et [`ref-tor-tete-profil`](references-assets/ref-tor-tete-profil.jpg)
- [x] `Tor-cheveux-quad`, **20 000 triangles**, avec [`ref-tor-cheveux`](references-assets/ref-tor-cheveux.jpg). L’arrière était ouvert : fermé ici
- [x] `Tor-barbe-quad`, **20 000 triangles**, avec [`ref-tor-barbe`](references-assets/ref-tor-barbe.jpg). Les lèvres restent libres
- [x] `Tor-corps-quad`, remplacé par `Tor-corps-rigge`, qui porte ses os, **40 000 triangles**, avec [`ref-tor-corps-face`](references-assets/ref-tor-corps-face.jpg) et [`ref-tor-corps-dos`](references-assets/ref-tor-corps-dos.jpg)

### Ici

- [x] Refaire les étapes d’Awa, avec la même méthode
- [x] Fermer l’arrière des cheveux jusqu’à la nuque
- [x] Faire suivre la barbe quand la bouche bouge
- [x] Caler son corps sur les tenues d’hiver, d’été et de voyage
- [x] Sortir le gros plan, 30 409 triangles : `public/models/gros-plan/corps-tor.glb`
- [x] Sortir la version du jeu, 3 997 triangles, de la même base : `public/models/corps-tor.glb`
- [x] Aplatir la poitrine de son manteau d’hiver, et de celui de l’adolescent

### Validation, par l’auteur

- [x] Sa carrure, relevée par l’auteur le 31 déc. 2026 : épaules et torse plus larges, taille plus fine, bras et cou plus forts, en gros plan et en jeu
- [ ] Tor ressemble à son illustration, et paraît du même âge qu’Awa
- [ ] La barbe ne cache aucune expression

## Deux versions trop différentes

**Relevé par l’auteur, 31 déc. 2026.** En jeu, Tor n’avait pas de barbe et ses cheveux étaient bruns ; Awa avait les cheveux courts. C’étaient les anciens corps, partagés par tous les adultes de la vallée.

**Corrigé le même jour, avec l’accord de l’auteur.** Awa et Tor ont leurs propres corps de jeu, tirés du gros plan. Les autres adultes gardent les corps actuels jusqu’à `AVA-3`, sinon tous les hommes auraient la barbe de Tor. Devenus anciens, Awa et Tor prennent encore le corps commun des anciens : leur version âgée est arrivée le 1er janv. 2027 : [références des personnages](references-personnages.md).

## Étape 4 — Retour dans les cut scenes

**Triangles :** rien à produire. Les tenues usées ont 8 766 triangles pour Awa et 8 236 pour Tor, avec leur tête peinte. Une tête détaillée de 15 000 la remplace : un peu moins de 24 000 par personnage.

### Ici

- [x] Mettre les têtes détaillées dans l’intro, à la place des visages peints. Awa et Tor y jouent en gros plan entier, avec la tenue de leur fiche ou du plan
- [x] Faire lire aux cut scenes la fiche d’Awa et de Tor : morphologie et tenue
- [x] Retirer « Têtes d’essai » du studio de cut scenes
- [x] Revoir le premier jeu de l’intro : plans 2, 3 et 8 repris le 1er janv. 2027

### Validation, par l’auteur

- [ ] Rejouer l’intro et corriger le jeu, plan par plan
- [ ] Trancher la caméra du plan 08 : Awa est hors cadre quand Tor lui parle

## Ensuite, pas avant

- `AVA-3`, [commande prête](todo-coiffures-barbes.md) : les autres coupes, les barbes, les formes de visage et les cicatrices, sur ces mêmes crânes.
- `AVA-5` : livré le 31 déc. 2026. Silhouettes, visages, yeux et tenues varient chez les habitants du jeu.
