# Références 2D — un nouveau Tor, puis les autres âges

**Statut :** prompts prêts, images à produire par l’auteur  
**Date :** 1er janv. 2027  
**Tickets :** `AVA-1` et `AVA-4`, dans [avatar.md](../avatar.md#la-suite)  
**Méthode :** [bases-gros-plan.md](bases-gros-plan.md)

**But :** des personnages au niveau d’Awa. Elle est retenue par l’auteur et ne change pas. Sa tête, [`ref-awa-tete-face`](references-assets/ref-awa-tete-face.jpg), sert de modèle de style à toutes les autres.

## La liste

| Ordre | Personnage | Images | Ce qui est gardé |
| ----- | ---------- | ------ | ---------------- |
| **1** | Nouveau Tor | 1 planche de choix, puis 8 | La main |
| 2 | Ancien et ancienne | 6 et 4 | Les corps d’adultes |
| 3 | Adolescent et adolescente | 4 et 4 | Leurs corps |
| 4 | Garçon et fille | 4 et 4 | Leurs corps |

- **Ne passer en 3D qu’un personnage à la fois.** Tor d’abord : s’il déçoit encore, rien d’autre n’a été payé.
- **Les têtes d’un seul bloc ne servent plus.** Il faut un crâne nu et des cheveux à part, comme pour Awa. C’est ce qui permet un visage qui joue et des coiffures au choix.

## Ce qui manque à Tor

Comparé à Awa et à l’[illustration de départ](illustrations/01-awa-et-tor.jpg) :

| Aujourd’hui | À viser |
| ----------- | ------- |
| Petits yeux et traits presque réalistes, à côté d’une Awa très stylisée | Le même style qu’elle : grands yeux, formes simples |
| Visage long et lisse, sans signe particulier | Une forme forte, qu’on reconnaît à son ombre : visage large, mâchoire franche, nez marqué |
| Barbe fine, en dentelle | Une barbe courte mais pleine, en une seule masse |
| Cheveux en bataille, sans dessin clair | Une grosse masse avec un mouvement net |
| Corps mince et droit | Épaules et cou solides, silhouette en V. L’illustration le montre trapu |

**Son caractère, proposé.** Il a tout perdu et il avance. Il parle peu, veille sur Awa, et décide quand il le faut. Il doit paraître solide et doux à la fois : ni guerrier, ni mannequin.

**Le Tor actuel n’est pas perdu.** Son crâne reste la base des autres hommes de la vallée. Le nouveau visage n’appartient qu’à Tor.

## Comment faire

1. Ouvrir une conversation neuve par personnage.
2. Joindre les images demandées, coller le **socle**, puis un prompt à la fois.
3. Faire la face d’abord. Ne demander le profil ou le dos que quand la face est bonne.
4. Ranger les images dans `references-assets/`, sous le nom exact.

## 1. Tor

### Planche de choix

Joindre [`ref-awa-tete-face`](references-assets/ref-awa-tete-face.jpg) et l’[illustration](illustrations/01-awa-et-tor.jpg). Nom : `ref-tor-v2-choix`.

```text
Je cherche le visage de Tor, le héros masculin d’un film d’animation 3D. La première image jointe montre Awa, l’héroïne : Tor doit sembler sorti du même film, dessiné par la même personne. La seconde image montre Tor de loin : garde sa carrure, sa chevelure brune épaisse et sa barbe.

Qui il est : un jeune homme de vingt-cinq ans, du néolithique. Il a survécu à un hiver qui a tué tous les siens. Il parle peu, il protège, il décide. Solide et doux à la fois. Ni guerrier, ni mannequin, ni prince.

Style : le même qu’Awa. Volumes doux, surfaces lisses, grands yeux bruns expressifs presque aussi grands que les siens, peu de détails, des formes simples et exagérées. Jamais réaliste : aucun pore, aucune ride, aucun poil isolé.

Ce qui le rend unique : une silhouette qu’on reconnaît à son ombre. Visage large, mâchoire franche, cou solide, nez fort avec une petite bosse, sourcils épais et mobiles, barbe courte et pleine en une seule masse, cheveux épais en grosses mèches.

Fais une planche de quatre versions de Tor, en buste, de trois quarts, même taille, même lumière, sur fond blanc uni :
1. Le roc : visage carré, cou large, cheveux courts rejetés en arrière, regard calme.
2. Le marcheur : visage taillé, pommettes hautes, grosse mèche poussée d’un côté par le vent, regard au loin.
3. L’ours : visage rond et large, grosse chevelure, barbe plus fournie, regard bon.
4. Le renard : visage en triangle, sourcil plus haut que l’autre, cheveux attachés en petit chignon bas, demi-sourire.

Les quatre ont une expression légère, bouche fermée, et les épaules nues. Aucun texte, aucun chiffre, aucun bijou. Format paysage.
```

**Pour choisir :**

- À côté d’Awa, on croit au même film.
- Réduit à la taille d’un timbre, on le reconnaît encore.
- On a envie de le suivre.

On peut en mélanger deux : « la mâchoire du 1, les cheveux du 2 ». Préférence d’ici : le **2**, pour un homme en route, avec la carrure du **1**.

Une fois le choix fait, demander le portrait seul. Il sert de modèle à toute la suite. Nom : `ref-tor-v2-portrait`.

```text
Garde seulement la version [numéro]. Refais-la seule, en grand, en buste, de trois quarts. Exactement le même visage, les mêmes cheveux, la même barbe. Fond blanc uni, format carré, aucun texte.
```

### Socle

Joindre `ref-tor-v2-portrait`, puis [`ref-awa-tete-face`](references-assets/ref-awa-tete-face.jpg).

```text
Je prépare le modèle 3D de Tor, personnage de film d’animation. La première image jointe est Tor : garde exactement son visage, ses proportions et ses couleurs. La seconde montre Awa : elle donne le style, le cadrage et la lumière. Ne reprends pas son visage.
Une image à la fois : celle que je nomme, puis attends la suivante.
Volumes doux, surfaces lisses, stylisé, jamais réaliste. Aucun pore, aucune ride, aucun poil isolé.
Fond blanc uni, aucune ombre portée. Lumière douce et égale, sans reflet. Aucun trait de contour, aucun texte, aucun bijou.
```

### Tête

Format carré.

```text
Fais ref-tor-v2-tete-face : la tête et le cou de Tor, vus strictement de face, entiers, centrés, avec une marge autour.
Crâne entièrement chauve et lisse, de la couleur de la peau. Aucune barbe, aucune moustache. Les sourcils restent.
Garde ce qui le rend reconnaissable : la largeur du visage, la mâchoire, le nez fort, les sourcils épais, les grands yeux.
Visage au repos et symétrique, sans émotion. Yeux grands ouverts, iris entier visible, regard droit. Bouche fermée, une ligne nette entre les deux lèvres. Paupières et bord des lèvres bien dessinés, en volume. Aucun cil détaché. Les deux oreilles entières, dégagées.
Cou nu et solide, coupé net à sa base par une ligne horizontale. Aucune épaule.
```

```text
Fais ref-tor-v2-tete-profil : la même tête exactement, vue strictement de profil, tournée vers la gauche. Même taille, même hauteur dans l’image. On voit la petite bosse du nez et l’avancée du menton.
```

### Cheveux

Format carré. Remplacer la phrase entre crochets par la coupe retenue.

```text
Fais ref-tor-v2-cheveux-face : seulement les cheveux de Tor, posés sur une tête de mannequin, vus strictement de face.
Le mannequin a la forme de la tête de Tor. Il est gris clair, mat, lisse, sans yeux, sans bouche, avec deux oreilles simples et un cou court. Aucune barbe.
[Cheveux bruns épais, en cinq ou six grosses mèches pleines, poussées vers un côté.]
Les mèches sont collées à la tête, sans trou entre elles. Le front et les deux sourcils restent dégagés. Rien ne descend plus bas que la base du cou.
Brun moyen uni, sans reflet.
```

```text
Fais ref-tor-v2-cheveux-dos : la même coupe exactement, vue strictement de dos. Même taille, même hauteur. L’arrière du crâne est entièrement couvert jusqu’à la nuque.
```

### Barbe

Format carré.

```text
Fais ref-tor-v2-barbe-face : seulement la barbe de Tor, sur la même tête de mannequin grise, sans aucun cheveu, vue strictement de face.
Barbe courte, pleine et épaisse, avec sa moustache, en une seule masse au contour net. Quelques larges sillons, aucun poil isolé. La place des deux lèvres reste entièrement libre et creuse. Elle s’arrête au-dessus du milieu du cou.
Brun moyen uni, sans reflet.
```

```text
Fais ref-tor-v2-barbe-profil : la même barbe exactement, vue strictement de profil, tournée vers la gauche. Même taille, même hauteur. Elle monte rejoindre les cheveux devant l’oreille.
```

### Corps

Format portrait. Joindre en plus `ref-tor-v2-tete-face` et [`ref-awa-corps-face`](references-assets/ref-awa-corps-face.jpg).

```text
Fais ref-tor-v2-corps-face : Tor en pied, chauve et sans barbe, vu strictement de face, centré, entier.
Mêmes proportions stylisées et même cadrage que le corps d’Awa joint. Il est un peu plus grand qu’elle.
Silhouette en V : épaules larges, cou solide, torse épais, taille plus étroite, jambes fortes. Un homme qui marche et porte du bois, pas un culturiste. Torse lisse et simple : aucun muscle dessiné trait par trait, pectoraux plats, aucun poil.
Bras à l’horizontale, paumes vers le bas, doigts bien séparés. Pieds nus, un peu écartés. Short uni beige clair, près du corps. Aucun autre vêtement, aucun outil.
```

```text
Fais ref-tor-v2-corps-dos : exactement le même personnage, même taille, même pose, vu strictement de dos.
```

Les pectoraux plats sont voulus : sous la tenue d’hiver, des pectoraux gonflés ressemblaient à des seins.

## 2. Ancien et ancienne

**Proposé :** l’ancienne est Awa âgée, l’ancien est Tor âgé. Les mêmes modèles servent aux autres anciens, avec leur morphologie. Commencer par l’ancienne : Awa est déjà prête. L’ancien attend le nouveau Tor.

Les corps actuels sont presque réalistes, avec poils et plis. Ceux des adultes les remplacent. Rien à dessiner pour le corps.

### Socle

Ancienne : joindre [`ref-awa-tete-face`](references-assets/ref-awa-tete-face.jpg). Ancien : joindre `ref-tor-v2-tete-face`.

```text
L’image jointe montre un jeune personnage de film d’animation 3D. Je veux la même personne à soixante-dix ans, dans le même film : même regard, même forme de tête, mêmes oreilles, même style.
Une image à la fois : celle que je nomme, puis attends la suivante.
L’âge se lit dans les volumes, pas dans la texture : paupières un peu tombantes, joues un peu plus creuses, trois ou quatre rides larges et douces, au coin des yeux et autour de la bouche. Le reste de la peau est lisse et uni. Jamais réaliste : aucun pore, aucune tache, aucune fine ride.
Une personne en bonne santé, au regard vif et bon.
Fond blanc uni, aucune ombre portée. Lumière douce et égale, sans reflet. Aucun trait de contour, aucun texte, aucun bijou. Format carré.
```

### Têtes

```text
Fais ref-ancienne-tete-face : la tête et le cou d’Awa âgée, vus strictement de face. Crâne entièrement chauve et lisse. Sourcils gris, plus fins. Visage au repos et symétrique, yeux ouverts, iris entier visible, bouche fermée avec une ligne nette entre les lèvres. Oreilles entières. Cou coupé net à sa base par une ligne horizontale, aucune épaule.
```

```text
Fais ref-ancien-tete-face : la tête et le cou de Tor âgé, vus strictement de face. Crâne entièrement chauve et lisse, aucune barbe. Gros sourcils gris. Visage au repos et symétrique, yeux ouverts, iris entier visible, bouche fermée avec une ligne nette entre les lèvres. Oreilles entières. Cou coupé net à sa base par une ligne horizontale, aucune épaule.
```

Après chaque face, en changeant le nom :

```text
Fais ref-ancienne-tete-profil : la même tête exactement, vue strictement de profil, tournée vers la gauche. Même taille, même hauteur dans l’image.
```

### Cheveux et barbe

Utiliser le [socle des cheveux](#socle-des-cheveux). Le brun est voulu : le jeu les grise.

```text
Fais ref-ancienne-cheveux-face, de face : cheveux de femme âgée tirés en arrière, raie au milieu, une seule tresse épaisse et courte derrière la nuque.
```

```text
Fais ref-ancien-cheveux-face, de face : cheveux d’homme âgé, front haut et dégagé, tirés en arrière en masse lisse, qui s’arrêtent à la nuque. Aucune barbe.
```

```text
Fais ref-ancien-barbe-face, de face : aucun cheveu sur le crâne, seulement une barbe longue et pleine avec sa moustache, en une seule masse arrondie en bas. Elle descend au milieu du cou, pas plus. La place des deux lèvres reste entièrement libre.
```

## 3. Adolescent et adolescente

Quinze ans. Leurs corps sont bons : seule la tête change. L’adolescent actuel a un œil laiteux.

### Socle des jeunes têtes

Il sert aussi aux enfants. Joindre [`ref-awa-tete-face`](references-assets/ref-awa-tete-face.jpg) et l’image du personnage : [adolescent](references-assets/ref-tete-adolescent.jpg), [adolescente](references-assets/ref-tete-adolescente.jpg), [garçon](references-assets/ref-tete-garcon.jpg) ou [fille](references-assets/ref-tete-fille.jpg).

```text
Je prépare le modèle 3D de la tête d’un jeune personnage de film d’animation. La première image jointe montre Awa : elle donne le style, la matière, le cadrage et la lumière. La seconde montre le jeune personnage : garde son visage, mais refais-le dans le style d’Awa, sans trait de contour.
Une image à la fois : celle que je nomme, puis attends la suivante.
Tête et cou seulement, entiers, centrés, avec une marge autour. Crâne entièrement chauve et lisse, de la couleur de la peau. Les sourcils restent.
Visage au repos et symétrique, sans émotion. Yeux grands ouverts, les deux exactement pareils, iris brun entier visible, regard droit. Bouche fermée, une ligne nette entre les deux lèvres. Les deux oreilles entières, dégagées.
Cou nu, coupé net à sa base par une ligne horizontale. Aucune épaule, aucun vêtement.
Volumes doux, surfaces lisses, stylisé, jamais réaliste. Fond blanc uni, aucune ombre portée. Lumière douce et égale, sans reflet. Aucun trait de contour, aucun texte, aucun bijou. Format carré.
```

```text
Fais ref-adolescent-tete-face : un garçon de quinze ans, vu strictement de face. Visage qui s’allonge, mâchoire encore douce, nez un peu trop grand pour lui, sourcils nets. Aucune barbe. Ni un enfant, ni un adulte.
```

```text
Fais ref-adolescente-tete-face : une fille de quinze ans, vue strictement de face. Joues encore rondes, menton fin, sourcils nets. Ni une enfant, ni une adulte. Aucun maquillage.
```

Après chaque face, en changeant le nom :

```text
Fais ref-adolescent-tete-profil : la même tête exactement, vue strictement de profil, tournée vers la gauche. Même taille, même hauteur dans l’image.
```

### Socle des cheveux

Il sert à tous, sauf à Tor. Joindre [`ref-awa-cheveux-face`](references-assets/ref-awa-cheveux-face.jpg), puis la tête chauve du personnage.

```text
Une coupe de cheveux ou une barbe pour un personnage 3D de film d’animation, montrée sur une tête de mannequin. Une image à la fois : celle que je nomme, puis attends la suivante.
La première image jointe donne le style et le cadrage : ne reprends pas sa coupe. La seconde donne la forme de la tête.
Le mannequin est gris clair, mat, lisse, sans yeux, sans bouche, avec deux oreilles simples et un cou court.
Volumes doux, stylisé, jamais réaliste. Grosses masses pleines, collées à la tête. Aucune mèche fine, aucun cheveu isolé.
Le front et la place des deux sourcils restent dégagés. Rien ne descend plus bas que la base du cou.
Brun moyen uni, sans reflet, sans cheveux gris. Aucun bijou, aucun bandeau.
Fond blanc uni, aucune ombre portée. Lumière douce et égale. Aucun trait de contour, aucun texte. Format carré.
```

```text
Fais ref-adolescent-cheveux-face, de face : cheveux de garçon courts et souples, en quelques grosses mèches qui partent vers le haut et le côté.
```

```text
Fais ref-adolescente-cheveux-face, de face : cheveux de fille relevés en queue de cheval haute et épaisse, tirés depuis le front, nuque dégagée.
```

Après chaque face, en changeant le nom :

```text
Fais ref-adolescent-cheveux-dos : la même coupe exactement, vue strictement de dos. Même taille, même hauteur dans l’image. L’arrière du crâne est entièrement couvert.
```

Pour la barbe de l’ancien, demander le profil et non le dos.

## 4. Garçon et fille

Sept ans. Leurs corps sont bons aussi. Reprendre le [socle des jeunes têtes](#socle-des-jeunes-têtes), puis le [socle des cheveux](#socle-des-cheveux), avec les mêmes prompts de profil et de dos.

```text
Fais ref-garcon-tete-face : un garçon de sept ans, vu strictement de face. Tête ronde, grosses joues, petit nez, grands yeux, menton très court, cou fin.
```

```text
Fais ref-fille-tete-face : une fille de sept ans, vue strictement de face. Tête ronde, grosses joues, petit nez, grands yeux, menton très court, cou fin. Aucun maquillage.
```

```text
Fais ref-garcon-cheveux-face, de face : cheveux de petit garçon, courts et bouclés, grosses boucles soudées en une seule masse ronde.
```

```text
Fais ref-fille-cheveux-face, de face : cheveux de petite fille au carré, en une masse lisse qui s’arrête sous les oreilles, raie sur le côté, derrière les oreilles.
```

## Avant de passer en 3D

Refaire l’image si un seul point manque :

- [ ] À côté d’Awa, le style est le même
- [ ] La vue est vraiment de face, de profil ou de dos
- [ ] Les deux vues ont la même taille : le haut du crâne et le menton tombent à la même hauteur
- [ ] Les deux yeux sont pareils, et l’iris est entier
- [ ] Le crâne nu n’a ni cheveux peints, ni ligne claire sur le front
- [ ] Les oreilles et les lèvres sont libres
- [ ] Le fond est blanc, sans ombre

Me montrer les images avant de payer la 3D. Les [réglages 3D](bases-gros-plan.md#réglages-3d) ne changent pas : 40 000 triangles pour une tête ou un corps, 20 000 pour une coupe ou une barbe, texture 4096, quads, sans squelette.

| Personnage | Fichiers attendus |
| ---------- | ----------------- |
| Tor | `Tor-v2-tete-quad`, `Tor-v2-cheveux-quad`, `Tor-v2-barbe-quad`, `Tor-v2-corps-quad` |
| Ancienne | `Ancienne-tete-quad`, `Ancienne-cheveux-quad` |
| Ancien | `Ancien-tete-quad`, `Ancien-cheveux-quad`, `Ancien-barbe-quad` |
| Jeunes | `Adolescent-`, `Adolescente-`, `Garcon-`, `Fille-`, suivis de `tete-quad` et `cheveux-quad` |
