# Prompts du néolithique à coller

**Statut :** huit têtes à générer ; trois charges prêtes pour la 3D ; sept gestes à trouver ou à décrire  
**Date :** 30 déc. 2026  
**Prompts des autres ères :** [prompts-references-assets.md](prompts-references-assets.md)  
**Passage en 3D :** [modeles-3d-neolithique.md](modeles-3d-neolithique.md)

Les autres images de l’ère sont dans les [références](references-assets/README.md#néolithique). Il manque huit têtes : l’outil 3D veut **un sujet par image**, et les visages sont dessinés à quatre par planche, de trois quarts.

## Limites de triangles

| Pièce | N° | Image | Fichier 3D | Triangles au plus | Taille en jeu | Priorité |
| --- | --- | --- | --- | --- | --- | --- |
| Hotte du voyageur | `N-29` | [`ref-hotte`](references-assets/ref-hotte.jpg), reçue | `Hotte.glb` | 2 500 | 0,65 m de haut | 1 |
| Bâton de marche | `N-29` | [`ref-baton-marche`](references-assets/ref-baton-marche.jpg), reçue | `Baton.glb` | 500 | 1,50 m | 1 |
| Sac de la voyageuse | `N-29` | [`ref-sac-voyage`](references-assets/ref-sac-voyage.jpg), reçue | `Sac-voyage.glb` | 1 000 | 0,35 m de large | 1 |
| Huit têtes | `N-14` | `ref-tete-…`, une par tête, à générer | `Tete-….glb` | 2 500 chacune | Ajustée au cou du jeu | 2 |

Les têtes actuelles du jeu comptent de 1 600 à 3 100 triangles : 2 500 reste dans la même famille. Texture 2048 à l’export, réduite ensuite pour le jeu.

## Charges des voyageurs

Les trois images sont reçues : [`ref-hotte`](references-assets/ref-hotte.jpg), [`ref-baton-marche`](references-assets/ref-baton-marche.jpg) et [`ref-sac-voyage`](references-assets/ref-sac-voyage.jpg). Elles passent en 3D avec les limites du tableau.

**Sans bretelles, exprès.** Une lanière générée avec l’objet flotte ou traverse les épaules. Elles se font ici par script, sur le corps du jeu.

## Têtes

Huit têtes, pour reconnaître une lignée. Joindre la planche citée dans chaque prompt : [`ref-tetes-adultes`](references-assets/ref-tetes-adultes.jpg) ou [`ref-tetes-enfants`](references-assets/ref-tetes-enfants.jpg). Coller ce socle, une fois par planche :

```text
L’image jointe est une planche de quatre têtes. Fais une seule tête à la fois, celle que je nomme, et attends la suivante.
Chaque image servira à créer un modèle 3D.
Vue strictement de face, visage tourné droit vers nous, regard droit. Tête et cou seulement, entiers, centrés, avec une marge autour.
Le cou est nu, et coupé net à sa base par une ligne horizontale. Aucune épaule, aucun vêtement, aucune fourrure, aucun bijou.
Garde le visage, l’âge, la peau et les couleurs de la tête choisie. Visage neutre et doux, bouche fermée, yeux ouverts, les deux oreilles visibles.
Cheveux en grosses masses pleines, collées à la tête. Aucune mèche fine, aucun cheveu isolé. Rien ne descend plus bas que la base du cou.
Fond blanc uni, aucune ombre portée. Lumière douce et égale. Peinture lisse, aucun trait de contour.
Aucun texte. Format carré.
```

Avec la planche des adultes :

```text
Fais ref-tete-femme-1 : la jeune femme en haut à gauche, mais avec une autre coiffure : cheveux bruns mi-longs ramenés derrière les oreilles, tenus par un bandeau de cuir. Pas de tresse.
```

```text
Fais ref-tete-homme-1 : l’homme en haut à droite. Cheveux châtains en bataille, barbe courte.
```

```text
Fais ref-tete-femme-2 : la femme mûre en bas à gauche. Cheveux bruns mêlés de gris, relevés en chignon épais sur le haut du crâne, une seule épingle d’os courte et solide.
```

```text
Fais ref-tete-homme-2 : l’homme mûr en bas à droite. Cheveux bruns et gris tirés en arrière, courte queue basse, barbe pleine en une seule masse.
```

Avec la planche des enfants :

```text
Fais ref-tete-fille : la fille en haut à gauche. Une seule tresse épaisse, remontée et enroulée derrière la tête.
```

```text
Fais ref-tete-garcon : le garçon en haut à droite, mais avec une autre coiffure : cheveux bruns très courts et bouclés, en une masse ronde.
```

```text
Fais ref-tete-adolescente : la jeune fille en bas à gauche. Deux tresses épaisses, remontées et croisées en couronne sur la tête.
```

```text
Fais ref-tete-adolescent : le jeune homme en bas à droite. Cheveux bruns en bataille, bandeau de cuir sur le front, nœud court et plat derrière la tête.
```

Trois écarts voulus avec les planches :

- **Femme 1 :** elle ressemble trop à la fille.
- **Garçon :** il ressemble trop à celui du jeu.
- **Tresses remontées :** longues, elles traverseraient les épaules et les cols de fourrure en marche.

## Passer ces images en 3D

- **Réglages :** ceux du [passage en 3D](modeles-3d-neolithique.md#réglages), avec le nombre de triangles du tableau.
- **Têtes :** ni squelette ni animation. Bouche et yeux peints dans la texture, pas creusés. Symétrie désactivée.
- **À vérifier avant la texture :** le cou est fermé et coupé droit, les oreilles sont détachées des cheveux, le crâne n’a pas de trou à l’arrière.
- **À livrer :** un GLB par pièce. La pose sur le cou, l’échelle et le raccord de peau se font ici.

Commencer par **une seule tête**, `ref-tete-homme-1` : le raccord au cou et le bonnet d’hiver restent à essayer.

## Gestes

Ni image ni triangles : seul le mouvement compte. Chercher d’abord un clip proche dans la bibliothèque d’animations de l’outil. Sinon, coller la description si l’outil accepte du texte.

**À livrer :** un GLB par geste, sur le corps de l’homme adulte, mêmes noms d’os. Le personnage reste sur place. Aucun objet en main.

| Geste | N° | Fichier | Durée | En boucle | Priorité |
| --- | --- | --- | --- | --- | --- |
| Gratter une peau | `N-33` | `Geste-gratter.glb` | 2 s | Oui | 1 |
| Coudre | `N-33` | `Geste-coudre.glb` | 3 s | Oui | 1 |
| Marche chargée | `N-29` | `Marche-chargee.glb` | 1 à 2 s | Oui | 1 |
| Marche lente | `N-13` | `Marche-ancien.glb` | 1 à 2 s | Oui | 1 |
| Approcher une bête | `N-34` | `Geste-approcher.glb` | 3 s | Oui | 2 |
| Nourrir une bête | `N-34` | `Geste-nourrir.glb` | 3 s | Non | 2 |
| Dresser une bête | `N-34` | `Geste-dresser.glb` | 3 s | Non | 2 |

```text
Gratter : debout face à un cadre vertical, un pied en avant. Les deux mains jointes à hauteur de poitrine poussent un outil vers le bas en appuyant, jusqu’à la taille, puis remontent. Le dos accompagne à peine. La fin rejoint le début.
```

```text
Coudre : assis au bord d’un rondin, dos un peu penché. La main gauche tient une peau sur les genoux. La main droite pique, puis tire le fil sur le côté jusqu’à l’épaule, et revient. La fin rejoint le début.
```

```text
Marche chargée : marche régulière, buste penché en avant sous une hotte lourde. Pas courts, pieds bien à plat. La main gauche tient une bretelle sur la poitrine, la main droite avance un bâton un pas sur deux. Sur place, la fin rejoint le début.
```

```text
Marche lente : marche d’une personne âgée mais solide. Pas courts, dos légèrement voûté, bras qui balancent peu. Elle ne boite pas. Sur place, la fin rejoint le début.
```

```text
Approcher : genoux pliés, corps bas, avance lente et prudente. Une main ouverte tendue en avant, paume vers le haut, l’autre près du corps. Sur place, la fin rejoint le début.
```

```text
Nourrir : la personne s’accroupit, tend une main ouverte près du sol, attend une seconde sans bouger, puis se relève.
```

```text
Dresser : debout, la personne lève un bras devant elle, paume ouverte pour dire « reste », tient une seconde, puis abaisse la main vers le sol.
```

## Rien à demander

- **Terre labourée (`N-26`) :** [`ref-sol-laboure`](references-assets/ref-sol-laboure.jpg) suffit. Elle devient une texture de sol, donc sans triangles.
- **Bretelles et bandoulière :** faites par script.

## Pour les personnages des autres ères

Joindre une seule image, [`ref-tenue-peau-hiver-femme`](references-assets/ref-tenue-peau-hiver-femme.jpg), pour la pose, le style et l’échelle. Le prompt décrit la pose en premier, puis le personnage et sa tenue. Les huit derniers personnages sont sortis justes du premier coup de cette façon.

Si la pose rate :

```text
Garde le personnage, sa tenue et ses couleurs. Corrige seulement la pose : strictement de face, les deux bras tendus et écartés du corps à quarante-cinq degrés, mains ouvertes et vides. On doit voir du blanc entre chaque bras et le corps.
```
