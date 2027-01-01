# À faire — Coiffures et barbes

**Statut :** essai retenu par l’auteur le 1er janv. 2027 ; les pièces neuves restent à commander  
**Date :** 31 déc. 2026  
**Ticket :** `AVA-3`, dans [avatar.md](../avatar.md#la-suite)  
**Principe des pièces :** [bases-gros-plan.md](bases-gros-plan.md#des-pièces-à-combiner)

**But :** que deux adultes du même sexe n’aient plus la même tête dans la vallée. Les mêmes pièces servent au studio d’avatar.

**À produire par l’auteur :** 8 modèles, 16 images. Une seule pièce d’abord, pour essai.

**Auteur** : ce que vous produisez. **Ici** : ce que Claude fait dans Blender et dans le code.

## La liste

Trois pièces existent déjà : la queue basse d’Awa, les cheveux en bataille et la barbe courte de Tor.

| Ordre | Pièce | À quoi elle ressemble | Modèle à joindre | Fichier 3D |
| ----- | ----- | --------------------- | ---------------- | ---------- |
| — | `cheveux-f-queue` | Queue basse d’Awa | — | Reçu |
| — | `cheveux-h-bataille` | Cheveux courts de Tor | — | Reçu |
| — | `barbe-courte` | Barbe de Tor | — | Reçu |
| **1** | `cheveux-f-courts` | Mi-longs, derrière les oreilles | [femme 1](references-assets/ref-tete-femme-1.jpg) | `Cheveux-f-courts-quad` |
| 2 | `barbe-pleine` | Longue et épaisse, d’un homme mûr | [homme 2](references-assets/ref-tete-homme-2.jpg) | `Barbe-pleine-quad` |
| 3 | `cheveux-h-queue` | Tirés en arrière, courte queue basse | [homme 2](references-assets/ref-tete-homme-2.jpg) | `Cheveux-h-queue-quad` |
| 4 | `cheveux-f-chignon` | Chignon sur le haut du crâne | [femme 2](references-assets/ref-tete-femme-2.jpg) | `Cheveux-f-chignon-quad` |
| 5 | `cheveux-h-boucles` | Courts et bouclés, en masse ronde | [garçon](references-assets/ref-tete-garcon.jpg) | `Cheveux-h-boucles-quad` |
| 6 | `cheveux-f-couronne` | Tresses croisées en couronne | [adolescente](references-assets/ref-tete-adolescente.jpg) | `Cheveux-f-couronne-quad` |
| 7 | `cheveux-h-longs` | Mi-longs, raie sur le côté | Aucun | `Cheveux-h-longs-quad` |
| 8 | `barbe-collier` | Le long de la mâchoire, sans moustache | Aucun | `Barbe-collier-quad` |

L’ordre met d’abord ce qui change le plus une silhouette vue de loin. On peut s’arrêter après chaque ligne.

**Sans modèle, faits ici :** le crâne rasé et la barbe de trois jours. Ils se peignent sur la peau.

**Ce que cela donne :** 5 coupes et 5 barbes pour les hommes, soit 25 têtes. 4 coupes pour les femmes. Avant les dix carrures, la peau, les yeux et la couleur des cheveux.

## Triangles

| Pièce | Livrés par l’auteur | Gros plan, après réduction | Jeu, après réduction |
| ----- | ------------------- | -------------------------- | -------------------- |
| Coupe de femme | 20 000 | 6 000 | 900 |
| Coupe d’homme | 20 000 | 6 000 | 1 700 |
| Barbe | 20 000 | 2 000 | 800 |

Ce sont les nombres des trois pièces reçues. Le corps nu du jeu compte 3 100 à 3 200 triangles, et la coiffure s’y ajoute.

## Étape 1 — Essai sans rien payer

**Fait le 31 déc. 2026.** L’essai se sert des trois pièces reçues. L’essai tient : à 100 habitants, il coûte environ 1 ms par image.

### Ici

- [x] Sortir les corps d’Awa et de Tor chauves, en version du jeu
- [x] Poser la coupe et la barbe comme des pièces à part, sur l’os de la tête
- [x] Mesurer à 100 habitants. Cheveux et barbe tiennent en un seul dessin par personne : 65 images par seconde au lieu de 68, et 18 Mo de plus
- [x] Peindre le crâne rasé et la barbe de trois jours
- [x] Faire suivre la pièce quand la carrure change les joues ou la mâchoire
- [x] Sortir les deux crânes nus et les coiffures en gros plan, avec un visage qui joue
- [x] Vérifier le bonnet : en hiver, le haut des cheveux est retiré sous le bord

**Appris :** une coupe s’ajuste au crâne de l’autre sexe. Chaque pièce sert donc aux hommes et aux femmes. La queue d’Awa va déjà aux hommes : `cheveux-h-queue` n’est plus utile, sauf pour une queue plus courte.

### Validation, par l’auteur

- [ ] Des hommes rasés, barbus ou non se distinguent dans la vallée
- [x] Les autres adultes prennent la tête d’Awa et de Tor, avec un visage un peu différent. Fait en jeu et au studio, pour de bon

## Étape 2 — Une pièce neuve

### Auteur

- [ ] `ref-cheveux-f-courts-face` et `ref-cheveux-f-courts-dos`
- [ ] `Cheveux-f-courts-quad`, **20 000 triangles**

### Ici

- [ ] L’ajuster au crâne, sortir les deux versions, la montrer au studio puis dans la vallée

## Étape 3 — Les sept autres

### Auteur

- [ ] `Barbe-pleine-quad`, avec ses vues de face et de profil
- [ ] `Cheveux-h-queue-quad`, face et dos
- [ ] `Cheveux-f-chignon-quad`, face et dos
- [ ] `Cheveux-h-boucles-quad`, face et dos
- [ ] `Cheveux-f-couronne-quad`, face et dos
- [ ] `Cheveux-h-longs-quad`, face et dos
- [ ] `Barbe-collier-quad`, face et profil

### Ici

- [x] Ouvrir au studio les listes « Coupe » et « Barbe », avec les pièces déjà reçues
- [ ] Ajuster chaque pièce et l’ajouter à ces listes
- [ ] Les ajouter au tirage de la graine, qui existe. La barbe est réservée aux hommes adultes

## Ce qu’une pièce doit respecter

- **Rien plus bas que la base du cou.** Le col de fourrure commence là : une mèche plus longue le traverserait en marche.
- **Front, sourcils et lèvres libres.** Sinon l’émotion ne se lit plus.
- **Des masses pleines.** Une mèche fine casse à 1 000 triangles.
- **L’arrière compte.** En jeu, on voit surtout le dos et le dessus. Les cheveux de Tor sont arrivés ouverts derrière, faute de vue de dos.
- **Brun moyen, sans reflet.** Le jeu change la teinte, du noir au blond, au roux et au gris.
- **Ni bijou, ni bandeau, ni épingle.** Ils prendraient la couleur des cheveux. Ils viendront à part.

## Prompts des images

Joindre deux images : [`ref-awa-cheveux-face`](references-assets/ref-awa-cheveux-face.jpg) pour le mannequin et le style, puis le modèle du tableau quand il y en a un. Coller le socle une fois.

### Socle

```text
Une coupe de cheveux ou une barbe pour un personnage 3D de film d’animation, montrée sur une tête de mannequin. Une image à la fois : celle que je nomme, puis attends la suivante.
La première image jointe donne le mannequin et le style : garde exactement la même tête, la même taille et la même place dans l’image. Si une deuxième image est jointe, elle ne donne que la coupe ou la barbe : ne reprends ni son visage, ni ses vêtements.
La tête de mannequin est gris clair, mate, lisse, sans yeux, sans bouche, avec deux oreilles simples et un cou court.
Volumes doux, surfaces lisses, stylisé, jamais réaliste. Grosses masses pleines, collées à la tête. Aucune mèche fine, aucun cheveu isolé.
Le front et la place des deux sourcils restent dégagés. Rien ne descend plus bas que la base du cou.
Couleur brun moyen unie, sans reflet, sans cheveux gris. Aucun bijou, aucun bandeau, aucune épingle.
Fond blanc uni, aucune ombre portée. Lumière douce et égale. Aucun trait de contour, aucun texte. Format carré.
```

### Cheveux

```text
Fais ref-cheveux-f-courts-face, de face : cheveux mi-longs de femme, ramenés derrière les deux oreilles, en une masse lisse qui s’arrête au milieu du cou. Raie sur le côté.
```

```text
Fais ref-cheveux-h-queue-face, de face : cheveux d’homme tirés en arrière depuis le front, serrés sur le crâne, courte queue basse au milieu de la nuque, pas sur l’épaule.
```

```text
Fais ref-cheveux-f-chignon-face, de face : cheveux de femme relevés, un seul chignon rond et épais sur le haut du crâne, nuque dégagée.
```

```text
Fais ref-cheveux-h-boucles-face, de face : cheveux d’homme très courts et bouclés, grosses boucles soudées en une seule masse ronde.
```

```text
Fais ref-cheveux-f-couronne-face, de face : deux tresses épaisses de femme, remontées et croisées en couronne sur la tête, plaquées contre le crâne. Nuque dégagée.
```

```text
Fais ref-cheveux-h-longs-face, de face : cheveux d’homme mi-longs, raie sur le côté, ramenés derrière les oreilles, qui s’arrêtent au milieu du cou. Aucune barbe.
```

Après chaque face, dans la même conversation, en changeant le nom :

```text
Fais ref-cheveux-f-courts-dos : la même coupe exactement, vue strictement de dos. Même taille, même hauteur dans l’image. L’arrière du crâne est entièrement couvert.
```

### Barbes

Joindre [`ref-tor-barbe`](references-assets/ref-tor-barbe.jpg) à la place des cheveux d’Awa.

```text
Fais ref-barbe-pleine-face, de face : aucun cheveu sur le crâne, seulement une barbe pleine et épaisse avec sa moustache, en une seule masse, arrondie en bas. Elle descend au milieu du cou, pas plus. La place des deux lèvres reste entièrement libre.
```

```text
Fais ref-barbe-collier-face, de face : aucun cheveu sur le crâne, seulement une barbe en collier, d’une oreille à l’autre le long de la mâchoire et sous le menton. Aucune moustache. La place des deux lèvres et le dessus du menton restent entièrement libres.
```

Après chaque face, en changeant le nom :

```text
Fais ref-barbe-pleine-profil : la même barbe exactement, vue strictement de profil, tournée vers la gauche. Même taille, même hauteur dans l’image.
```

## Réglages 3D

- [ ] Image vers 3D, avec les deux vues
- [ ] 20 000 triangles, symétrie désactivée
- [ ] Texture 4096, couleur seule, lumière retirée
- [ ] Export GLB, et FBX en quads si l’outil le propose. Ni squelette ni animation
- [ ] **Avant de payer la texture**, regarder la forme seule :
  - [ ] L’arrière est fermé jusqu’à la nuque
  - [ ] Les oreilles et le front sont libres
  - [ ] Pour une barbe, la bouche est un vrai creux, pas un voile

Le mannequin gris peut rester ou non dans le modèle : il est retiré ici. Déposer les fichiers dans Téléchargements, sous le nom exact, puis le dire dans la conversation.

## Plus tard

- **Enfants et adolescents.** Ils gardent leur tête d’un seul bloc. Il leur faut d’abord un crâne nu à eux, un par corps, donc quatre modèles de plus. Les anciens ont le leur depuis le 1er janv. 2027, mais une seule coiffure chacun. Prompts prêts : [références des personnages](references-personnages.md).
- **Bandeau, épingle d’os, cicatrices.** Après les coupes.
