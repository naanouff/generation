# Prompts de l’intro à coller

**Statut :** onze images reçues, quatre à retoucher et deux à refaire ; têtes d’Awa et de Tor commandées à part  
**Date :** 31 déc. 2026  
**Inventaire :** [assets-intro.md](assets-intro.md)  
**Passage en 3D :** [modeles-3d-neolithique.md](modeles-3d-neolithique.md#réglages)

Pour chaque modèle qui manque à l’intro : le prompt de son illustration, puis le nombre de triangles à ne pas dépasser. Chaque prompt est complet : pas de socle à ajouter. Une conversation neuve par image, avec les images à joindre indiquées.

Ranger l’image reçue dans [references-assets/](references-assets/README.md), sous le nom donné, en `.jpg`.

## Images reçues

Les onze images sont arrivées le 31 déc. 2026. Remarques une par une : [références, section Intro](references-assets/README.md#intro).

- **Prêts pour la 3D :** panier du tison, fagot, intérieur de hutte, tunique d’Awa au sol.
- **À retoucher :** tenue de Tor, de face et de dos ; dos de la tenue d’Awa ; tunique de Tor au sol.
- **À refaire :** hutte effondrée, falaise.

Pour chaque correction, joindre l’image reçue et coller le texte. Garder le même nom de fichier.

`ref-tenue-usee-homme`, puis `ref-tenue-usee-homme-dos` :

```text
Garde exactement cette image : même personnage, même pose, même cadrage, mêmes couleurs. Change une seule chose : dans la déchirure de l’épaule, on voit la sous-tunique de peau claire, et non la peau nue. Aucune blessure.
```

`ref-tenue-usee-femme-dos` :

```text
Garde exactement cette image : même personnage, même pose, même cadrage, mêmes couleurs. Change une seule chose : l’accroc au milieu du dos laisse voir la sous-tunique de peau claire, lisse et unie. Aucune chair, aucune strie, aucune blessure.
```

`ref-tunique-sol-homme` :

```text
Garde exactement cette image : même tunique, même position, même cadrage, mêmes couleurs. Change trois choses. La tunique est vide : dans la déchirure de l’épaule, on voit l’intérieur sombre du cuir, sans peau rose. La corde de la ceinture est dénouée et simplement posée dessus. Aucune ombre au sol.
```

`ref-hutte-effondree` :

```text
Garde le style, les couleurs et les matières de cette image, mais la hutte s’est vraiment écroulée. Un seul tas bas et large, trois fois plus large que haut. Un seul croisement de perches, penché sur le côté. Tout un côté est couché au sol, les peaux affaissées dessus en gros plis. Une seule entrée, à moitié écrasée. Les perches cassées touchent le tas : aucun morceau séparé. Aucun sol, aucune ombre au sol. Même vue, fond blanc uni, format 4:3.
```

`ref-falaise` :

```text
Garde le style, les couleurs et la matière de cette image, mais dessine une haute paroi de montagne et non des gradins. De grands pans verticaux montent d’un seul trait du bas jusqu’en haut. Seulement deux corniches étroites, courtes, à des hauteurs différentes. Aucune marche, aucun bloc posé devant. Bas droit et plat. Elle doit paraître haute comme six hommes. Même vue, fond blanc uni, format 4:3.
```

## Limites de triangles

Une cinématique montre les objets de près : les limites montent donc par rapport au jeu, sauf pour ce qui reste loin.

| Ordre | N° | Pièce | Image | Fichier 3D | Triangles au plus | Taille réelle | Vu de |
| ----- | -- | ----- | ----- | ---------- | ----------------- | ------------- | ----- |
| 1 | `INT-01` | Panier du tison | `ref-panier-tison` | `Panier-tison.glb` | 6 000 | 0,28 m de large | Très près, plans 2 et 9 |
| 2 | `INT-04` | Tenue usée d’Awa | `ref-tenue-usee-femme`, et son dos | `Tenue-usee-femme.glb` | 10 000 | Sur le corps | Très près aux bottes, plan 6 |
| 3 | `INT-04` | Tenue usée de Tor | `ref-tenue-usee-homme`, et son dos | `Tenue-usee-homme.glb` | 10 000 | Sur le corps | Très près aux bottes, plan 6 |
| 4 | `INT-05` | Tunique d’Awa au sol | `ref-tunique-sol-femme` | `Tunique-sol-femme.glb` | 4 000 | 0,70 m | Près, plan 9 |
| 5 | `INT-05` | Tunique de Tor au sol | `ref-tunique-sol-homme` | `Tunique-sol-homme.glb` | 4 000 | 0,80 m | Près, plan 9 |
| 6 | `INT-06` | Fagot | `ref-fagot` | `Fagot.glb` | 4 000 | 0,60 m de long | Près, plan 9 |
| 7 | `INT-07` | Intérieur de hutte | `ref-interieur-hutte` | `Interieur-hutte.glb` | 10 000 | 6 m de large, 3 m de haut | Fond du plan 2 |
| 8 | `INT-08` | Hutte effondrée | `ref-hutte-effondree` | `Hutte-effondree.glb` | 3 000 | 4 m de large, 1,50 m de haut | Loin, posée trois ou quatre fois |
| 9 | `INT-09` | Paroi de falaise | `ref-falaise` | `Falaise.glb` | 3 000 | 15 m de large, 12 m de haut | Loin, posée dix à vingt fois |

Pour comparer, en jeu : le panier de cueillette fait 2 578 triangles, une tenue d’été 4 775, une hutte de 993 à 3 720, le gros bloc 508. Ces limites sont une proposition, à corriger après le panier.

**Têtes et corps, `INT-02` et `INT-03`.** Rien ici : leurs images, leurs prompts et leurs limites sont dans les [bases détaillées d’Awa et de Tor](bases-gros-plan.md).

**Commencer par le panier seul.** Il est dans huit plans, et il dira si 6 000 triangles suffisent en gros plan.

**Les tenues : l’image maintenant, la 3D plus tard.** Attendre le corps détaillé, pour les ajuster dessus une seule fois.

## Objets

### Panier du tison

`INT-01` · à enregistrer sous `ref-panier-tison` · joindre [`ref-panier`](references-assets/ref-panier.jpg) · plans 2 à 5 et 7 à 10

```text
Dessine un seul objet, qui servira à créer un modèle 3D. L’image jointe donne seulement le style et la vannerie : change la forme, la taille et l’usage.

Sujet : un petit panier rond pour transporter une braise, au néolithique. Il se tient à deux mains contre la poitrine.
Vannerie serrée d’osier brun doré, en gros brins. Bord épais, tressé comme une corde. Un peu plus large que haut. Aucune anse.
L’intérieur est entièrement garni d’une couche épaisse d’argile cuite, lisse, brun orangé, qui dépasse un peu sous le bord. On voit bien le creux.
Au fond du creux : un lit de cendre grise et de quelques gros charbons noirs, éteints.
Un rabat de peau souple, brun clair, cousu à l’arrière du bord et replié vers l’extérieur. Le panier est ouvert.
Vue de trois quarts, nettement de dessus, pour voir l’intérieur.

À éviter : anse, couvercle rigide, flamme, braise rouge, lueur, fumée, jours dans la vannerie, brins fins qui dépassent, métal.

Rendu : illustration peinte pour jeu vidéo, formes rondes et simples, volumes pleins, peinture lisse, couleurs chaudes et naturelles. Pas de rendu photographique, pas de trait de contour noir.
Lumière douce et égale, sans reflet fort ni zone noire.
Fond blanc uni. Aucun décor, aucun sol, aucune herbe, aucune neige, aucune ombre portée. Aucun texte.
Une seule image, format 4:3, sujet entier et centré, avec une marge autour.
```

À vérifier : aucune anse, aucun rouge. La braise et sa lueur sont faites par le jeu, qui les fait varier.

### Fagot

`INT-06` · à enregistrer sous `ref-fagot` · joindre [`ref-bois-chauffage`](references-assets/ref-bois-chauffage.jpg) · plans 4, 9 et 10

```text
Dessine un seul objet, qui servira à créer un modèle 3D. L’image jointe donne seulement le style et la matière du bois : change le sujet.

Sujet : un petit fagot de branches sèches, qu’un homme porte sur le dos.
Une quinzaine de branches droites, de la grosseur d’un pouce, presque de même longueur, bien serrées. Écorce brune, bouts cassés plus clairs.
Deux tours de grosse corde de fibres, au milieu, avec un seul nœud simple.
Le fagot est couché à l’horizontale. Vue de trois quarts, légèrement de dessus.

À éviter : feuilles, brindilles fines, branches écartées, bûches fendues, coupes nettes à la scie, bretelles, métal.

Rendu : illustration peinte pour jeu vidéo, formes rondes et simples, volumes pleins, peinture lisse, couleurs chaudes et naturelles. Pas de rendu photographique, pas de trait de contour noir.
Lumière douce et égale, sans reflet fort ni zone noire.
Fond blanc uni. Aucun décor, aucun sol, aucune herbe, aucune neige, aucune ombre portée. Aucun texte.
Une seule image, format 4:3, sujet entier et centré, avec une marge autour.
```

À vérifier : les branches se touchent. Les vides entre elles passent mal en 3D.

## Tenues usées

Elles servent à partir de la halte en forêt. Avant, dans la neige, les tenues d’hiver du jeu suffisent.

### Tenue usée d’Awa

`INT-04` · à enregistrer sous `ref-tenue-usee-femme` · joindre [`ref-tenue-peau-hiver-femme`](references-assets/ref-tenue-peau-hiver-femme.jpg) puis [l’illustration d’Awa et de Tor](illustrations/01-awa-et-tor.jpg) · plans 5 à 8

```text
Dessine un seul personnage, qui servira à créer un modèle 3D animé. La première image donne la pose, à respecter exactement. La seconde donne le personnage d’Awa, à gauche : garde son visage, ses cheveux et sa tenue, mais usés par des mois de marche.

Pose, comme sur la première image :
- vue strictement de face, à hauteur de poitrine, visage tourné droit vers nous ;
- debout, dos droit, pieds à plat, jambes un peu écartées ;
- les deux bras tendus et écartés du corps à quarante-cinq degrés, de façon symétrique, avec du blanc visible entre les bras et le corps ;
- mains ouvertes et vides, doigts visibles.

Personnage : Awa, la jeune femme de la seconde image. C’est une adulte de vingt ans, du même âge que Tor. Cheveux bruns attachés en queue basse.
Tenue : tunique de peau brune lacée au col, déchirée à une épaule, au bas en lambeaux au-dessus du genou. Sous-tunique de peau claire à manches longues, un coude percé. Pantalon de peau troué à un genou. Bottes de peau souples, trouées, tenues par des bandes de cuir, fourrure du haut presque disparue.
Usure franche, lisible de loin : grands trous et bords déchirés, taillés en grosses formes simples. Cuir pâli, taché de terre, une ou deux grosses coutures de réparation.
La tenue reste couvrante.
Proportions : adulte d’environ cinq têtes de haut, comme sur la première image.
Époque : néolithique, Europe tempérée. Vêtements de peau cousus avec du tendon, attaches de cuir ou de corde.

À éviter : vue de trois quarts, bras le long du corps, objet dans les mains, sac, métal, tissu tissé, franges fines, fils qui pendent, blessure, sang, allure d’enfant.

Rendu : illustration peinte pour jeu vidéo, formes rondes et simples, volumes pleins, peinture lisse, couleurs chaudes et naturelles. Pas de rendu photographique, pas de trait de contour noir.
Lumière douce et égale, sans reflet fort ni zone noire.
Fond blanc uni. Aucun décor, aucun sol, aucune herbe, aucune neige, aucune ombre portée. Aucun texte.
Une seule image, format 4:3, sujet entier et centré, avec une marge autour.
```

À vérifier : les bras sont écartés, et Awa paraît adulte.

Puis, dans la même conversation, à enregistrer sous `ref-tenue-usee-femme-dos` :

```text
Maintenant exactement le même personnage, même pose, même taille dans l’image, vu strictement de dos. Mêmes trous et mêmes coutures. Ajoute un grand accroc recousu au milieu du dos.
```

### Tenue usée de Tor

`INT-04` · à enregistrer sous `ref-tenue-usee-homme` · joindre [`ref-tenue-peau-hiver-femme`](references-assets/ref-tenue-peau-hiver-femme.jpg) puis [l’illustration d’Awa et de Tor](illustrations/01-awa-et-tor.jpg) · plans 5 à 8

```text
Dessine un seul personnage, qui servira à créer un modèle 3D animé. La première image donne la pose, à respecter exactement. La seconde donne le personnage de Tor, à droite : garde son visage, ses cheveux et sa tenue, mais usés par des mois de marche.

Pose, comme sur la première image :
- vue strictement de face, à hauteur de poitrine, visage tourné droit vers nous ;
- debout, dos droit, pieds à plat, jambes un peu écartées ;
- les deux bras tendus et écartés du corps à quarante-cinq degrés, de façon symétrique, avec du blanc visible entre les bras et le corps ;
- mains ouvertes et vides, doigts visibles.

Personnage : Tor, le jeune homme de la seconde image, vu de dos sur l’illustration : dessine-le de face. C’est un adulte d’une vingtaine d’années. Cheveux bruns en bataille, courte barbe.
Tenue : tunique de peau brune à col fendu, une épaule arrachée, ceinture de corde, bas en lambeaux à mi-cuisse. Sous-tunique de peau claire à manches longues, bandes de cuir aux avant-bras. Pantalon de peau troué aux genoux. Bottes de peau trouées, tenues par des bandes de cuir. La semelle de la botte droite est décollée à l’avant et bâille nettement.
Usure franche, lisible de loin : grands trous et bords déchirés, taillés en grosses formes simples. Cuir pâli, taché de terre, une ou deux grosses coutures de réparation.
La tenue reste couvrante.
Proportions : adulte d’environ cinq têtes de haut, comme sur la première image.
Époque : néolithique, Europe tempérée. Vêtements de peau cousus avec du tendon, attaches de cuir ou de corde.

À éviter : vue de trois quarts, bras le long du corps, objet dans les mains, sac, métal, tissu tissé, franges fines, fils qui pendent, blessure, sang, allure d’enfant.

Rendu : illustration peinte pour jeu vidéo, formes rondes et simples, volumes pleins, peinture lisse, couleurs chaudes et naturelles. Pas de rendu photographique, pas de trait de contour noir.
Lumière douce et égale, sans reflet fort ni zone noire.
Fond blanc uni. Aucun décor, aucun sol, aucune herbe, aucune neige, aucune ombre portée. Aucun texte.
Une seule image, format 4:3, sujet entier et centré, avec une marge autour.
```

À vérifier : les bras sont écartés, et la semelle décollée se voit.

Puis, dans la même conversation, à enregistrer sous `ref-tenue-usee-homme-dos` :

```text
Maintenant exactement le même personnage, même pose, même taille dans l’image, vu strictement de dos. Mêmes trous et mêmes coutures. Ni fagot ni sac sur le dos.
```

## Tuniques au sol

À faire après les tenues : ce sont les mêmes vêtements.

### Tunique d’Awa, posée au sol

`INT-05` · à enregistrer sous `ref-tunique-sol-femme` · joindre l’image reçue pour `ref-tenue-usee-femme` · plan 9

```text
Dessine un seul objet, qui servira à créer un modèle 3D. L’image jointe montre la tenue portée : dessine seulement la tunique de dessus, enlevée et jetée au sol. Garde sa peau, ses couleurs et son usure.

Sujet : une tunique de peau brune de femme, usée jusqu’à la corde, vide, posée au sol.
Elle est posée à plat, un peu tassée, avec trois ou quatre gros plis épais. Hauteur faible, comme un vêtement lourd qui vient de tomber.
Une longue déchirure part du col et ouvre tout un côté. Le lacet du col est défait. Bas en lambeaux larges.
Vue de trois quarts, nettement de dessus.

À éviter : personnage, mannequin, tunique debout ou suspendue, vêtement neuf ou bien plié, pantalon, bottes, tissu fin, franges, métal.

Rendu : illustration peinte pour jeu vidéo, formes rondes et simples, volumes pleins, peinture lisse, couleurs chaudes et naturelles. Pas de rendu photographique, pas de trait de contour noir.
Lumière douce et égale, sans reflet fort ni zone noire.
Fond blanc uni. Aucun décor, aucun sol, aucune herbe, aucune neige, aucune ombre portée. Aucun texte.
Une seule image, format 4:3, sujet entier et centré, avec une marge autour.
```

À vérifier : elle est vide et basse, et trop abîmée pour être remise.

### Tunique de Tor, posée au sol

`INT-05` · à enregistrer sous `ref-tunique-sol-homme` · joindre l’image reçue pour `ref-tenue-usee-homme` · plan 9

```text
Dessine un seul objet, qui servira à créer un modèle 3D. L’image jointe montre la tenue portée : dessine seulement la tunique de dessus, enlevée et jetée au sol. Garde sa peau, ses couleurs et son usure.

Sujet : une tunique de peau brune d’homme, plus large, usée jusqu’à la corde, vide, posée au sol.
Elle est posée à plat, un peu tassée, avec trois ou quatre gros plis épais. Hauteur faible, comme un vêtement lourd qui vient de tomber.
Une épaule est arrachée et le dos percé d’un grand trou. Une grosse couture de réparation a lâché. Bas en lambeaux larges.
Vue de trois quarts, nettement de dessus.

À éviter : personnage, mannequin, tunique debout ou suspendue, vêtement neuf ou bien plié, pantalon, bottes, tissu fin, franges, métal.

Rendu : illustration peinte pour jeu vidéo, formes rondes et simples, volumes pleins, peinture lisse, couleurs chaudes et naturelles. Pas de rendu photographique, pas de trait de contour noir.
Lumière douce et égale, sans reflet fort ni zone noire.
Fond blanc uni. Aucun décor, aucun sol, aucune herbe, aucune neige, aucune ombre portée. Aucun texte.
Une seule image, format 4:3, sujet entier et centré, avec une marge autour.
```

À vérifier : elle est vide et basse, et trop abîmée pour être remise.

## Décors

### Intérieur de hutte

`INT-07` · à enregistrer sous `ref-interieur-hutte` · joindre [`ref-grande-hutte`](references-assets/ref-grande-hutte.jpg) · plan 2

```text
Dessine un seul objet, qui servira à créer un modèle 3D. L’image jointe donne seulement le style, les perches et les peaux : change le sujet et le point de vue.

Sujet : la moitié arrière d’une hutte conique, coupée en deux de haut en bas comme une maquette, vue du côté ouvert. On regarde sa paroi intérieure, creuse, en demi-cercle.
Six grosses perches de bois brut montent du sol et se rejoignent en haut. Une seule perche horizontale, à hauteur d’épaule, les relie avec de grosses cordes.
Derrière les perches, de grandes peaux sombres et rousses, tendues, cousues à gros points, se recouvrent et ferment toute la paroi. Un peu de suie vers le haut.
Aucune ouverture dans la paroi. Aucun plancher. Rien à l’intérieur.
Vue de face, à hauteur d’homme, la hutte entière dans l’image.

À éviter : extérieur de la hutte, dôme arrondi, porte, foyer, fourrures au sol, objets, personnage, paille, pierres, perches fines, intérieur noir.

Rendu : illustration peinte pour jeu vidéo, formes rondes et simples, volumes pleins, peinture lisse, couleurs chaudes et naturelles. Pas de rendu photographique, pas de trait de contour noir.
Lumière douce et égale, sans reflet fort ni zone noire.
Fond blanc uni. Aucun décor, aucun sol, aucune herbe, aucune neige, aucune ombre portée. Aucun texte.
Une seule image, format 4:3, sujet entier et centré, avec une marge autour.
```

À vérifier : on voit le creux et non la bosse. La lumière est claire : l’ombre du plan 2 vient du jeu.

### Hutte effondrée

`INT-08` · à enregistrer sous `ref-hutte-effondree` · joindre [`ref-grande-hutte`](references-assets/ref-grande-hutte.jpg) · plan 1

```text
Dessine un seul objet, qui servira à créer un modèle 3D. L’image jointe donne seulement le style, les perches et les peaux : change la forme et l’état.

Sujet : une petite hutte conique abandonnée, effondrée pendant l’hiver.
Cinq ou six grosses perches de bois brut : trois tiennent encore, penchées et croisées, deux sont cassées et couchées.
De grandes peaux brunes déchirées pendent entre les perches et retombent au sol en gros plis. On devine l’ancienne entrée.
L’ensemble est bas et large, environ trois fois plus large que haut. Silhouette nette, lisible de très loin.
Vue de trois quarts, légèrement de dessus.

À éviter : hutte debout, neige, feu, traces de brûlé, objets, personnage, os, perches fines, petits débris.

Rendu : illustration peinte pour jeu vidéo, formes rondes et simples, volumes pleins, peinture lisse, couleurs chaudes et naturelles. Pas de rendu photographique, pas de trait de contour noir.
Lumière douce et égale, sans reflet fort ni zone noire.
Fond blanc uni. Aucun décor, aucun sol, aucune herbe, aucune neige, aucune ombre portée. Aucun texte.
Une seule image, format 4:3, sujet entier et centré, avec une marge autour.
```

À vérifier : aucune neige : le jeu la pose selon la saison. Les perches sont épaisses.

### Paroi de falaise

`INT-09` · à enregistrer sous `ref-falaise` · joindre [l’illustration d’Awa et de Tor](illustrations/01-awa-et-tor.jpg) · plans 1 et 4

```text
Dessine un seul objet, qui servira à créer un modèle 3D. L’image jointe donne seulement le style et la matière des rochers gris, en haut à droite : change la forme et l’échelle.

Sujet : un pan de falaise de haute montagne, d’un seul bloc, plus large que haut.
Roche grise, taillée en quatre ou cinq grands pans verticaux, avec des arêtes nettes et de larges fissures simples. Deux corniches plates et étroites, où la neige pourra se poser.
Le haut est irrégulier. Les deux côtés sont abrupts, pour poser plusieurs pans côte à côte. Le bas est droit et plat.
Vue de trois quarts, à hauteur du milieu de la falaise.

À éviter : neige, herbe, arbres, mousse, cascade, eau, montagne pointue entière, tas de rochers séparés, petits cailloux.

Rendu : illustration peinte pour jeu vidéo, formes rondes et simples, volumes pleins, peinture lisse, couleurs chaudes et naturelles. Pas de rendu photographique, pas de trait de contour noir.
Lumière douce et égale, sans reflet fort ni zone noire.
Fond blanc uni. Aucun décor, aucun sol, aucune herbe, aucune neige, aucune ombre portée. Aucun texte.
Une seule image, format 4:3, sujet entier et centré, avec une marge autour.
```

À vérifier : un seul bloc, sans neige ni plante. Tourné et changé de taille, le même pan doit pouvoir servir plusieurs fois.

## Passer ces images en 3D

- **Réglages :** ceux du [passage en 3D](modeles-3d-neolithique.md#réglages), avec le nombre de triangles du tableau. Texture 4096 pour le panier et les tenues, 2048 pour le reste.
- **Symétrie :** désactivée partout.
- **Objets et décors :** un GLB par pièce, sans squelette ni animation.
- **Tenues :** vêtements détachés du corps, sur le squelette du jeu, comme la tenue d’hiver de la femme.
- **Avant de payer la texture :** regarder la forme seule. Le panier doit être creux, l’intérieur de hutte ouvert devant, les tuniques basses, les perches entières.

## Rien à demander

- **Bâton et brindilles :** faits par script.
- **Braise, fumée, neige, torrent :** faits par le moteur, voir les [effets](assets-intro.md#effets-du-moteur).
- **Fourrures du plan 2 :** à essayer d’abord avec la peau brute du jeu, dans le studio.
