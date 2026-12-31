# Prompts du néolithique à coller

**Statut :** huit têtes prêtes pour la 3D ; sept gestes à trouver ou à décrire  
**Date :** 31 déc. 2026  
**Prompts des autres ères :** [prompts-references-assets.md](prompts-references-assets.md)  
**Passage en 3D :** [modeles-3d-neolithique.md](modeles-3d-neolithique.md)

> **Têtes en pause, 31 déc. 2026.** Ne pas passer ces huit têtes en 3D pour l’instant : l’auteur veut des cheveux, des barbes et des visages à combiner. Voir [bases détaillées](bases-gros-plan.md#des-pièces-à-combiner).

Les autres images de l’ère sont dans les [références](references-assets/README.md#néolithique). Les huit têtes sont reçues, de face, une par image : l’outil 3D veut **un sujet par image**.

## Limites de triangles

| Pièce | N° | Image | Fichier 3D | Triangles au plus | Taille en jeu | Priorité |
| --- | --- | --- | --- | --- | --- | --- |
| Quatre têtes d’adultes | `N-14` | [`ref-tete-femme-1`](references-assets/ref-tete-femme-1.jpg), [`ref-tete-homme-1`](references-assets/ref-tete-homme-1.jpg), [`ref-tete-femme-2`](references-assets/ref-tete-femme-2.jpg), [`ref-tete-homme-2`](references-assets/ref-tete-homme-2.jpg), reçues | `Tete-….glb` | 3 000 chacune, épaules comprises | Ajustée au cou du jeu | 2 |
| Quatre têtes d’enfants et d’adolescents | `N-14` | [`ref-tete-fille`](references-assets/ref-tete-fille.jpg), [`ref-tete-garcon`](references-assets/ref-tete-garcon.jpg), [`ref-tete-adolescente`](references-assets/ref-tete-adolescente.jpg), [`ref-tete-adolescent`](references-assets/ref-tete-adolescent.jpg), reçues | `Tete-….glb` | 3 000 chacune, épaules comprises | Ajustée au cou du jeu | 2 |

Les têtes actuelles du jeu comptent de 1 600 à 3 100 triangles : 3 000 reste dans la même famille, une fois les épaules coupées ici. Texture 2048 à l’export, réduite ensuite pour le jeu.

## Têtes

Huit têtes, pour reconnaître une lignée. Toutes sont reçues. Pour en refaire une, joindre sa planche et coller ce socle une fois :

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

Avec la planche [`ref-tetes-adultes`](references-assets/ref-tetes-adultes.jpg) :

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

Avec la planche [`ref-tetes-enfants`](references-assets/ref-tetes-enfants.jpg) :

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
- **Têtes :** ni squelette ni animation. Bouche et yeux peints dans la texture, pas creusés. Symétrie désactivée. Cela vaut pour les têtes du jeu seulement.
- **Têtes d’Awa et de Tor pour les cut scenes :** elles doivent jouer. Yeux séparés du visage, paupières et bouche découpées, huit formes et deux os nommés. Leur commande est à part : [bases détaillées](bases-gros-plan.md). Une tête aux yeux peints ne pourra pas servir : ne pas la payer pour cet usage.
- **À vérifier avant la texture :** le cou est fermé et coupé droit, les oreilles sont détachées des cheveux, le crâne n’a pas de trou à l’arrière.
- **À livrer :** un GLB par pièce. La pose sur le cou, l’échelle et le raccord de peau se font ici.

Commencer par **une seule tête**, [`ref-tete-femme-1`](references-assets/ref-tete-femme-1.jpg). Ses cheveux forment une masse nette. Trois points restent à essayer : le raccord au cou, les cols de fourrure, et l’accord avec les visages du jeu, aux yeux plus grands.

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
- **Charges des voyageurs (`N-29`) :** en jeu, bretelles et bandoulière faites par script.

## Pour les personnages des autres ères

Joindre une seule image, [`ref-tenue-peau-hiver-femme`](references-assets/ref-tenue-peau-hiver-femme.jpg), pour la pose, le style et l’échelle. Le prompt décrit la pose en premier, puis le personnage et sa tenue. Les huit derniers personnages sont sortis justes du premier coup de cette façon.

Si la pose rate :

```text
Garde le personnage, sa tenue et ses couleurs. Corrige seulement la pose : strictement de face, les deux bras tendus et écartés du corps à quarante-cinq degrés, mains ouvertes et vides. On doit voir du blanc entre chaque bras et le corps.
```
