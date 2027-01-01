# Bases détaillées d’Awa et de Tor

**Statut :** Awa, Tor, les autres adultes et les deux anciens ont leur gros plan et leur version du jeu ; restent les adolescents, les enfants et les [pièces neuves](todo-coiffures-barbes.md)  
**Date :** 31 déc. 2026  
**Suite :** Awa est retenue, Tor est refait : [références des personnages](references-personnages.md)  
**Liste à cocher :** [todo-awa-tor-gros-plan.md](todo-awa-tor-gros-plan.md)  
**Contrat du visage :** [avatar.md](../avatar.md#le-contrat-du-visage)

Décision de l’auteur : deux résolutions par personnage, très détaillée pour les cut scenes, simple pour le jeu. Les visages et les corps se regénèrent si besoin.

## Pourquoi regénérer

Les corps actuels ont 4 000 triangles en tout. De près, trois choses manquent :

- la bouche est peinte et ne s’ouvre pas ;
- la mèche d’Awa cache un sourcil, donc une partie de l’émotion ;
- les cheveux sont soudés au crâne : on ne peut pas en changer ;
- Awa et Tor ne ressemblent pas à leur [illustration](illustrations/01-awa-et-tor.jpg) : queue de cheval pour elle, barbe courte pour lui.

## Une seule base, deux sorties

On ne génère pas deux modèles : ils ne se ressembleraient pas. On génère une base très détaillée, et les deux versions en sortent ici, dans Blender.

| | Gros plan | Jeu |
| --- | --- | --- |
| Sert à | Cut scenes, studio d’avatar | La partie |
| Triangles | 30 000 environ, 34 000 au plus, dont la moitié pour la tête, cheveux compris | 4 000, cheveux compris |
| Texture | 4096 × 4096 : la tête a trois fois plus de détail que le corps | 1024 au plus |
| Visage | Huit formes, deux os d’yeux, bouche découpée avec dents et langue | Peint, immobile |
| Squelette | Celui du jeu, puis les deux os d’yeux | Celui du jeu |
| Fichier | `public/models/gros-plan/<corps>.glb` | `public/models/<corps>.glb` |

Le premier essai, Awa, tient dans le budget : 11 000 pour la tête, 10 500 pour le corps, 7 000 pour les cheveux, le reste pour les yeux et la bouche. Le jeu ne télécharge jamais le gros plan.

## Qui fait quoi

1. **L’auteur** génère les images, puis les passe en 3D, sans squelette ni animation.
2. **Ici, dans Blender :** découper paupières et lèvres, poser de vrais yeux ronds, les dents et la langue, détacher cheveux et barbes de leur mannequin, coudre la tête au corps, dessiner les huit formes, poser le squelette du jeu, sortir les deux versions.
3. **L’auteur** juge dans `pnpm avatar`, qui passe du gros plan à la version du jeu.

L’outil 3D ne sait pas faire les paupières ni la bouche : ne pas le lui demander.

## Des pièces à combiner

**Figé, 31 déc. 2026.** L’auteur veut composer autant d’avatars qu’il le souhaite : coupes de cheveux, formes de visage, barbes, cicatrices. Une tête d’un seul bloc ne le permet pas. On part donc d’un **crâne nu**, et le reste se pose dessus.

| Pièce | Comment elle est faite | Premier lot proposé |
| --- | --- | --- |
| Crâne nu | Généré : un pour les femmes, un pour les hommes | 2 |
| Coupe de cheveux | Générée à part, posée sur le crâne, suit l’os de la tête | 4 femmes, 4 hommes |
| Barbe | Générée à part, suit la mâchoire et les expressions en gros plan | 3, plus « sans barbe » |
| Forme de visage | Sculptée ici, en déformant le crâne : rond, long, carré, fin, nez, mâchoire | 5 |
| Cicatrice | Peinte sur la peau dans le shader, avec sa place et sa force | 4 |
| Peau, cheveux, taille | Déjà en jeu | — |

- **Un emplacement par sorte de pièce**, comme dans l’éditeur d’avatar w3dts : une coupe, une barbe, une tenue à la fois. Le nom dit la sorte, le corps, puis la pièce : `cheveux-f-tresse`.
- **Même dépliage pour tous les corps, dans la même résolution.** Une cicatrice, une forme de visage ou un masque dessinés une fois servent alors partout.
- **La peau cachée par un vêtement** sera un masque noir et blanc peint sur ce dépliage, à la place du calcul actuel.
- **Chaque pièce a ses deux versions**, gros plan et jeu, comme le corps.
- **Formes de visage :** appliquées au chargement. Elles ne prennent aucune des huit places du visage, gardées pour les expressions.
- **Lignée :** la forme du visage s’hérite des parents. Une cicatrice ne s’hérite pas. La barbe est réservée aux hommes adultes et aux anciens.
- **À mesurer en jeu :** cheveux et barbe ajoutent chacun un dessin par personne. À vérifier avec 100 habitants avant d’en faire beaucoup.
- **Enfants et adolescents :** plus tard, avec leurs propres crânes.

Même avec ce premier lot, un homme a 4 coupes, 4 choix de barbe et 5 visages, soit 80 têtes, avant la peau, la couleur des cheveux et les cicatrices.

## La bouche en gros plan

**Figé, 31 déc. 2026.** La bouche est découpée, avec dents et langue. Tout se fait ici, dans Blender.

- Lèvres séparées et fond de bouche sombre.
- Dents du haut fixes. Dents du bas et langue descendent avec l’os `Jaw`.
- Des dents simples et arrondies, modelées une par une dans leur gencive, dans le style du jeu. Environ 1 500 triangles, compris dans le budget de la tête.
- La version du jeu n’a rien de tout cela.

**Lipsync.** Livré, sans voix : [lipsync.md](../lipsync.md). Ce qui suit est l’idée de départ. Une seule forme ouvre la bouche : cela suffit pour un cri, un souffle ou une parole simple, pas pour suivre des syllabes. Le moteur plafonne à huit formes. Proposition, à essayer sur le crâne d’Awa : un os `Jaw` ouvre la mâchoire et entraîne dents du bas, langue et barbe. La place de `mouthOpen` se libère alors pour une bouche ronde.

## Commencer par une seule tête

**Le crâne d’Awa d’abord, seul.** C’est là qu’est le risque. S’il joue bien, on commande ses cheveux et son corps, puis Tor. Sinon, on n’a payé qu’une pièce.

| Ordre | Pièce | Images | Fichier 3D |
| --- | --- | --- | --- |
| 1 | Crâne nu d’Awa, base des femmes | `ref-awa-tete-face`, `ref-awa-tete-profil` | `Awa-tete.glb` |
| 2 | Cheveux d’Awa | `ref-awa-cheveux-face`, `ref-awa-cheveux-dos` | `Cheveux-f-queue.glb` |
| 3 | Corps d’Awa | `ref-awa-corps-face`, `ref-awa-corps-dos` | `Awa-corps.glb` |
| 4 | Crâne nu de Tor, base des hommes | `ref-tor-tete-face`, `ref-tor-tete-profil` | `Tor-tete.glb` |
| 5 | Cheveux et barbe de Tor | `ref-tor-cheveux`, `ref-tor-barbe` | `Cheveux-h-bataille.glb`, `Barbe-courte.glb` |
| 6 | Corps de Tor | `ref-tor-corps-face`, `ref-tor-corps-dos` | `Tor-corps.glb` |
| 7 | Les autres coupes et barbes | Une image par pièce | Un fichier par pièce |

### Images reçues

**31 déc. 2026.** Douze images, toutes retenues : [références](references-assets/README.md#têtes-détaillées).

- **Passer en 3D maintenant :** le crâne d’Awa, avec sa face et son profil. Rien d’autre avant l’essai.
- **Attendre pour le reste.** Si le crâne d’Awa oblige à changer la méthode, les autres pièces n’auront pas été payées pour rien.
- **Le mannequin gris n’a pas la forme exacte des crânes.** Cheveux et barbe seront ajustés ici, dans Blender.
- **Les mains à part.** Sur les corps, elles sont vues par la tranche : l’outil 3D collerait les doigts. Une seule main se génère donc à part, avec le [prompt de la main](#main). Elle est retournée pour l’autre côté et sert à tous les adultes.
- **Corrigé ici, sans refaire d’image :** cou et épaules coupés, yeux remplacés par de vrais globes, reflets des yeux retirés, ligne claire en haut du front de Tor effacée.

## Prompts des images

Joindre l’[illustration d’Awa et de Tor](illustrations/01-awa-et-tor.jpg) et la [face du corps actuel](../mocup/illustrations/corps-types/corps-f-adulte-face.png), pour la matière. Coller le socle, puis une pièce.

### Socle des crânes

```text
L’illustration jointe montre Awa et Tor. Je veux la tête de l’un d’eux, sans aucun cheveu, pour en faire un modèle 3D de film d’animation. Une image à la fois.
Même visage, mêmes couleurs et même style que l’illustration : volumes doux, surfaces lisses, stylisé, jamais réaliste. Ce sont deux jeunes adultes du même âge.
Tête et cou seulement, entiers, centrés, avec une marge autour. Cou nu, coupé net à sa base par une ligne horizontale. Aucune épaule, aucun vêtement, aucun bijou.
Crâne entièrement chauve et lisse, de la même couleur que la peau. Aucune barbe, aucune moustache. Les sourcils restent.
Visage au repos, sans émotion. Yeux grands ouverts, iris entier visible, regard droit. Bouche fermée, lèvres détendues, avec une ligne nette entre les deux.
Paupières et bord des lèvres bien dessinés, en volume. Pas de cils détachés. Les deux oreilles entières.
Fond blanc uni, aucune ombre portée. Lumière douce et égale. Aucun trait de contour, aucun texte. Format carré.
```

```text
Fais ref-awa-tete-face : Awa, vue strictement de face. Joues rondes, un visage de jeune femme, pas d’enfant.
```

```text
Fais ref-tor-tete-face : Tor, vue strictement de face. Mâchoire douce, un jeune homme, du même âge qu’Awa.
```

Après chaque face, dans la même conversation :

```text
Maintenant la même tête exactement, vue strictement de profil, tournée vers la gauche. Même taille, même hauteur dans l’image.
```

### Socle des cheveux et des barbes

La tête grise sert à donner la bonne forme à la pièce. Elle est retirée ici.

```text
Une coupe de cheveux ou une barbe pour un personnage 3D de film d’animation, montrée sur une tête de mannequin. Une image à la fois.
La tête de mannequin est gris clair, mate, lisse, sans yeux, sans bouche, avec deux oreilles simples et un cou court.
Style des images jointes : volumes doux, surfaces lisses, stylisé, jamais réaliste. Grosses masses pleines. Aucune mèche fine, aucun cheveu isolé.
Le front et la place des deux sourcils restent dégagés. Couleur brun moyen, sans reflet : le jeu change la teinte.
Aucun bijou, aucun bandeau, aucun os.
Fond blanc uni, aucune ombre portée. Lumière douce et égale. Aucun trait de contour, aucun texte. Format carré.
```

```text
Fais ref-awa-cheveux-face, de face : cheveux tirés en arrière, raie au milieu, queue de cheval basse et épaisse derrière la nuque.
```

```text
Fais ref-awa-cheveux-dos : la même coupe exactement, vue strictement de dos.
```

```text
Fais ref-tor-cheveux, de face : cheveux courts en bataille, front dégagé. Aucune barbe.
```

```text
Fais ref-tor-barbe, de face : aucun cheveu sur le crâne, seulement une barbe courte avec sa moustache, en une seule masse. Elle laisse la place des deux lèvres entièrement libre.
```

Les autres coupes et barbes ont leur propre commande, avec leurs prompts : [todo-coiffures-barbes.md](todo-coiffures-barbes.md).

### Socle des corps

```text
Corps de modelage d’un personnage de film d’animation, pour en faire un modèle 3D. Un seul personnage adulte, en pied, centré.
Même style que l’image jointe : volumes doux, surfaces lisses, stylisé, jamais réaliste.
Bras à l’horizontale, paumes vers le bas, doigts bien séparés, pieds un peu écartés.
Tenue de modelage unie, beige clair, près du corps : brassière et short pour la femme, short pour l’homme. Pieds nus. Aucun vêtement de camp, aucun outil.
Mains soignées : cinq doigts, ongles simples.
Fond blanc uni, aucune ombre portée. Lumière douce et égale. Aucun trait de contour, aucun texte.
```

```text
Fais ref-awa-corps-face : Awa, avec la tête chauve de l’image jointe, vue strictement de face.
```

```text
Fais ref-awa-corps-dos : exactement le même personnage, même taille, vue strictement de dos.
```

Pour Tor, joindre sa tête et remplacer Awa par Tor.

### Main

```text
Une seule main d’adulte, la main gauche, pour en faire un modèle 3D de film d’animation. Même style et même peau que l’image jointe : volumes doux, surfaces lisses, stylisé, jamais réaliste.
Main ouverte et détendue, vue du dessus, dos de la main vers nous, doigts pointés vers le haut. Les cinq doigts sont bien écartés : on voit le fond blanc entre chacun. Ongles simples.
Poignet compris, coupé net par une ligne horizontale. Aucun bijou, aucune manche.
Fond blanc uni, aucune ombre portée. Lumière douce et égale. Aucun trait de contour, aucun texte. Format carré.
```

Nom de l’image : `ref-main`. Fichier 3D reçu : `Main-droite-ouverte-v2`, en quads, une main droite.

## Réglages 3D

- Image vers 3D, avec les deux vues si l’outil en accepte plusieurs. Sinon, la face seule.
- Symétrie activée pour les crânes et les corps, désactivée pour les cheveux : un visage symétrique se découpe et s’anime mieux.
- Triangles : 40 000 pour un crâne ou un corps, 20 000 pour une coupe ou une barbe. C’est ici qu’on réduit.
- Texture 4096, couleur seule, lumière retirée. Export GLB, sans squelette ni animation.
- **Avant de payer la texture**, regarder la forme seule : les yeux doivent être bombés, les lèvres en relief avec un sillon net entre elles, les oreilles détachées du crâne.

## Ce qui reste à trancher

- **Les tenues.** Dans l’intro, Awa et Tor sont habillés. De près, les tenues du jeu paraîtront simples. À juger une fois les têtes en place.
- **Le visage d’Awa et de Tor.** Leurs crânes servent de base à tous les adultes. Proposition : leur forme de visage exacte leur est réservée, les autres en reçoivent une différente.
- **Le lot `N-14`.** Ces huit têtes d’un seul bloc ne se combinent pas. Proposition : ne plus les passer en 3D, et garder leurs images comme modèles de coupes et de barbes.
