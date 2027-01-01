# Prompts de l’intro à coller

**Statut :** onze images retenues, les neuf modèles reçus et posés dans l’intro ; trois peaux de sol reçues et posées ; têtes d’Awa et de Tor commandées à part, reçues aussi  
**Date :** 31 déc. 2026  
**Inventaire :** [assets-intro.md](assets-intro.md)  
**Passage en 3D :** [modeles-3d-neolithique.md](modeles-3d-neolithique.md#réglages)

Pour chaque modèle qui manque à l’intro : le prompt de son illustration, puis le nombre de triangles à ne pas dépasser. Chaque prompt est complet : pas de socle à ajouter. Une conversation neuve par image, avec les images à joindre indiquées.

Ranger l’image reçue dans [references-assets/](references-assets/README.md), sous le nom donné, en `.jpg`.

## Images reçues

Les onze images sont arrivées le 31 déc. 2026. Six ont été corrigées le même jour : la hutte, la falaise et quatre vêtements. Toutes sont retenues. Remarques une par une : [références, section Intro](references-assets/README.md#intro).

## Limites de triangles

Une cinématique montre les objets de près : les limites montent donc par rapport au jeu, sauf pour ce qui reste loin.

| Ordre | N° | Pièce | Image | Fichier 3D, triangles reçus | Triangles au plus | Taille réelle | Vu de |
| ----- | -- | ----- | ----- | ---------- | ----------------- | ------------- | ----- |
| 1 | `INT-01` | Panier du tison | [`ref-panier-tison`](references-assets/ref-panier-tison.jpg) | [`r8-o15`](../mocup/models/r8-o15-panier-tison.glb), 5 975 | 6 000 | 0,28 m de large | Très près, plans 2 et 9 |
| 2 | `INT-04` | Tenue usée d’Awa | [`ref-tenue-usee-femme`](references-assets/ref-tenue-usee-femme.jpg), et [son dos](references-assets/ref-tenue-usee-femme-dos.jpg) | [`tenue-usee-f-adulte`](../mocup/models/tenue-usee-f-adulte.glb), 8 766 | 10 000 | Sur le corps | Très près aux bottes, plan 6 |
| 3 | `INT-04` | Tenue usée de Tor | [`ref-tenue-usee-homme`](references-assets/ref-tenue-usee-homme.jpg), et [son dos](references-assets/ref-tenue-usee-homme-dos.jpg) | [`tenue-usee-h-adulte`](../mocup/models/tenue-usee-h-adulte.glb), 8 236 | 10 000 | Sur le corps | Très près aux bottes, plan 6 |
| 4 | `INT-05` | Tunique d’Awa au sol | [`ref-tunique-sol-femme`](references-assets/ref-tunique-sol-femme.jpg) | [`r8-o17`](../mocup/models/r8-o17-tunique-sol-femme.glb), 3 994 | 4 000 | 0,70 m | Près, plan 9 |
| 5 | `INT-05` | Tunique de Tor au sol | [`ref-tunique-sol-homme`](references-assets/ref-tunique-sol-homme.jpg) | [`r8-o18`](../mocup/models/r8-o18-tunique-sol-homme.glb), 3 994 | 4 000 | 0,80 m | Près, plan 9 |
| 6 | `INT-06` | Fagot | [`ref-fagot`](references-assets/ref-fagot.jpg) | [`r8-o16`](../mocup/models/r8-o16-fagot.glb), 3 965 | 4 000 | 0,60 m de long | Près, plan 9 |
| 7 | `INT-07` | Intérieur de hutte | [`ref-interieur-hutte`](references-assets/ref-interieur-hutte.jpg) | [`r8-h6`](../mocup/models/r8-h6-interieur-hutte.glb), 8 990 | 10 000 | 5,50 m de large, 4,80 m de haut | Fond du plan 2 |
| 8 | `INT-08` | Hutte effondrée | [`ref-hutte-effondree`](references-assets/ref-hutte-effondree.jpg) | [`r8-h5`](../mocup/models/r8-h5-hutte-effondree.glb), 2 881 | 3 000 | 4 m de large, 2,60 m de haut | Loin, posée trois ou quatre fois |
| 9 | `INT-09` | Paroi de falaise | [`ref-falaise`](references-assets/ref-falaise.jpg) | [`r8-r3`](../mocup/models/r8-r3-falaise.glb), 3 125 | 3 000 | 23 à 33 m de large, 15 à 21 m de haut | Loin, posée dix à vingt fois |
| 10 | `INT-10` | Grande peau d’aurochs | [`ref-peau-sol-aurochs`](references-assets/ref-peau-sol-aurochs.jpg) | [`r8-o19`](../mocup/models/r8-o19-peau-aurochs.glb), 4 516 | 5 000 | 2,20 m de long | Près, plan 2 |
| 11 | `INT-11` | Peau de cerf | [`ref-peau-sol-cerf`](references-assets/ref-peau-sol-cerf.jpg) | [`r8-o20`](../mocup/models/r8-o20-peau-cerf.glb), 4 320 | 4 000 | 1,70 m de long | Près, plan 2 |
| 12 | `INT-12` | Peau de mouton | [`ref-peau-sol-mouton`](references-assets/ref-peau-sol-mouton.jpg) | [`r8-o21`](../mocup/models/r8-o21-peau-mouton.glb), 4 279 | 4 000 | 1,10 m de long | Près, sous Awa, plan 2 |

Pour comparer, en jeu : le panier de cueillette fait 2 578 triangles, une tenue d’été 4 775, une hutte de 993 à 3 720, le gros bloc 508. Ces limites sont une proposition, à corriger après le panier.

**Têtes et corps, `INT-02` et `INT-03`.** Rien ici : leurs images, leurs prompts et leurs limites sont dans les [bases détaillées d’Awa et de Tor](bases-gros-plan.md).

**Modèles reçus, 31 déc. 2026.** Six respectent leur limite. La falaise livrée la respectait aussi (2 993) ; son dos, ouvert, laissait passer le soleil et trouait les ombres. `scripts/prepare-author-models.py` le ferme : 3 125 triangles pour 3 000. Autre retouche : la tunique de Tor, gonflée comme sur un corps, est aplatie par `scripts/prepare-author-models.py`. Le dos de la falaise reste uni : ne pas le montrer de près.

**Les tenues sont reçues, 31 déc. 2026.** Elles arrivent d’un seul bloc, tête et mains comprises, sans squelette. Elles sont gardées entières : Awa et Tor ressemblent ainsi à leur illustration. `scripts/rig-author-character.py` les pose sur le squelette du jeu. Leurs visages ne bougent pas : les têtes qui jouent les remplaceront.

## Objets

### Panier du tison

`INT-01` · à enregistrer sous [`ref-panier-tison`](references-assets/ref-panier-tison.jpg) · joindre [`ref-panier`](references-assets/ref-panier.jpg) · plans 2 à 5 et 7 à 10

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

`INT-06` · à enregistrer sous [`ref-fagot`](references-assets/ref-fagot.jpg) · joindre [`ref-bois-chauffage`](references-assets/ref-bois-chauffage.jpg) · plans 4, 9 et 10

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

`INT-04` · à enregistrer sous [`ref-tenue-usee-femme`](references-assets/ref-tenue-usee-femme.jpg) · joindre [`ref-tenue-peau-hiver-femme`](references-assets/ref-tenue-peau-hiver-femme.jpg) puis [l’illustration d’Awa et de Tor](illustrations/01-awa-et-tor.jpg) · plans 5 à 8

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

Puis, dans la même conversation, à enregistrer sous [`ref-tenue-usee-femme-dos`](references-assets/ref-tenue-usee-femme-dos.jpg) :

```text
Maintenant exactement le même personnage, même pose, même taille dans l’image, vu strictement de dos. Mêmes trous et mêmes coutures. Ajoute un grand accroc recousu au milieu du dos.
```

### Tenue usée de Tor

`INT-04` · à enregistrer sous [`ref-tenue-usee-homme`](references-assets/ref-tenue-usee-homme.jpg) · joindre [`ref-tenue-peau-hiver-femme`](references-assets/ref-tenue-peau-hiver-femme.jpg) puis [l’illustration d’Awa et de Tor](illustrations/01-awa-et-tor.jpg) · plans 5 à 8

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

Puis, dans la même conversation, à enregistrer sous [`ref-tenue-usee-homme-dos`](references-assets/ref-tenue-usee-homme-dos.jpg) :

```text
Maintenant exactement le même personnage, même pose, même taille dans l’image, vu strictement de dos. Mêmes trous et mêmes coutures. Ni fagot ni sac sur le dos.
```

## Tuniques au sol

À faire après les tenues : ce sont les mêmes vêtements.

### Tunique d’Awa, posée au sol

`INT-05` · à enregistrer sous [`ref-tunique-sol-femme`](references-assets/ref-tunique-sol-femme.jpg) · joindre l’image reçue pour [`ref-tenue-usee-femme`](references-assets/ref-tenue-usee-femme.jpg) · plan 9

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

`INT-05` · à enregistrer sous [`ref-tunique-sol-homme`](references-assets/ref-tunique-sol-homme.jpg) · joindre l’image reçue pour [`ref-tenue-usee-homme`](references-assets/ref-tenue-usee-homme.jpg) · plan 9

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

`INT-07` · à enregistrer sous [`ref-interieur-hutte`](references-assets/ref-interieur-hutte.jpg) · joindre [`ref-grande-hutte`](references-assets/ref-grande-hutte.jpg) · plan 2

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

`INT-08` · à enregistrer sous [`ref-hutte-effondree`](references-assets/ref-hutte-effondree.jpg) · joindre [`ref-interieur-hutte`](references-assets/ref-interieur-hutte.jpg) · plan 1

```text
Dessine un seul objet, qui servira à créer un modèle 3D. L’image jointe donne seulement les matières : grosses perches de bois brut, peaux brunes et rousses cousues, cordes. Ne reprends ni sa forme ni son point de vue.

Sujet : les ruines d’une petite hutte de peaux, écroulée sous le poids de l’hiver. Ce n’est plus un abri : personne ne pourrait y entrer.

Forme, de gauche à droite :
- à gauche, trois grosses perches encore liées ensemble en haut, très penchées, prêtes à tomber. C’est le seul point haut ;
- au milieu, une grande peau déchirée pend de ces perches et descend en pente jusqu’au sol ;
- à droite, tout est tombé : les peaux sont couchées à plat, en gros plis épais, sur deux perches cassées qui dépassent un peu.

La silhouette est un triangle bas et penché, haut à gauche, presque plat à droite. Elle est trois fois plus large que haute.
Tout se touche et forme un seul tas. Les peaux sont ternes, brun gris, avec deux ou trois grands trous.
Vue de trois quarts, légèrement de dessus.

À éviter : hutte debout, tente, dôme, toit entier, porte, entrée, intérieur visible, deuxième sommet, morceaux de bois séparés du tas, perches fines, cordes qui pendent, feu, traces de brûlé, objets, personnage, os.

Rendu : illustration peinte pour jeu vidéo, formes simples, volumes pleins, peinture lisse, couleurs naturelles. Pas de rendu photographique, pas de trait de contour noir.
Lumière douce et égale, sans reflet fort ni zone noire.
Fond blanc uni. Aucun décor, aucun sol, aucune herbe, aucune neige, aucune ombre portée. Aucun texte.
Une seule image, format 4:3, sujet entier et centré, avec une marge autour.
```

À vérifier : un seul sommet, aucune entrée, un côté à plat, aucun morceau isolé.

### Paroi de falaise

`INT-09` · à enregistrer sous [`ref-falaise`](references-assets/ref-falaise.jpg) · ne joindre aucune image · plans 1 et 4

```text
Dessine un seul objet, qui servira à créer un modèle 3D.

Sujet : un pan de haute falaise de montagne, d’un seul bloc de roche grise. C’est un mur de pierre presque vertical, haut comme six hommes, impossible à escalader.

Forme :
- la face avant est un grand mur dressé, un peu plus large que haut, qui monte d’un seul trait du bas jusqu’en haut ;
- cinq ou six grands pans verticaux côte à côte, de largeurs différentes. Certains avancent un peu, d’autres reculent un peu ;
- entre eux, de longues fissures verticales, larges et simples, qui courent presque sur toute la hauteur ;
- une seule corniche, étroite et courte, aux deux tiers de la hauteur, à droite ;
- le sommet est une ligne irrégulière, un peu plus haute à gauche ;
- le bas est droit et plat. Les deux côtés sont coupés net, pour poser plusieurs pans côte à côte.

Roche gris froid, à peine plus claire sur les arêtes. Grandes surfaces calmes, peu de détails.
Vue de trois quarts légère, prise d’en bas, à hauteur d’homme : on ne voit pas le dessus de la falaise.

À éviter : marches, gradins, terrasses, blocs empilés, blocs posés devant, colonnes de même hauteur, tas de rochers, petits cailloux, rocher isolé, montagne pointue, mousse, arbres, cascade, eau.

Rendu : illustration peinte pour jeu vidéo, formes simples, volumes pleins, peinture lisse, couleurs naturelles. Pas de rendu photographique, pas de trait de contour noir.
Lumière douce et égale, sans reflet fort ni zone noire.
Fond blanc uni. Aucun décor, aucun sol, aucune herbe, aucune neige, aucune ombre portée. Aucun texte.
Une seule image, format 4:3, sujet entier et centré, avec une marge autour.
```

À vérifier : l’œil monte du bas au sommet sans s’arrêter sur une marche, et on ne voit pas le dessus.

## Peaux du sol de la hutte

Trois bêtes différentes, posées plusieurs fois chacune, tournées et réduites : elles couvrent le sol du plan 2. Huit sont posées. Elles se déplacent dans le studio, comme tout modèle.

**Images reçues le 31 déc. 2026, toutes les trois retenues.** Elles sont plates, entières et sans tête. À surveiller sur la forme 3D, avant de payer la texture :

- **Aurochs et mouton :** le départ du cou est bombé. Il doit rester bas, sinon on croira voir une tête.
- **Les trois :** le bout des pattes est rond, comme chez un ours. Au sol et en noir et blanc, cela passe.
- **Aurochs :** la bande claire du dos est courte et discrète. Elle doit rester dans la texture.

**Modèles reçus le 31 déc. 2026.** Le cerf et le mouton dépassent un peu leur limite, sans conséquence. Trop épaisses à leur taille réelle, les trois sont aplaties par `scripts/prepare-author-models.py` : 9 à 14 cm au plus haut. Le cou du mouton ressemble à une petite tête : le tourner vers l’ombre.

### Grande peau d’aurochs

`INT-10` · à enregistrer sous [`ref-peau-sol-aurochs`](references-assets/ref-peau-sol-aurochs.jpg) · joindre [`ref-peau-brute`](references-assets/ref-peau-brute.jpg) · plan 2

```text
Dessine un seul objet, qui servira à créer un modèle 3D. L’image jointe donne seulement le style : change la bête, la forme et la pose.

Sujet : une très grande peau d’aurochs, la plus grande de la hutte, où deux personnes peuvent dormir.
Elle est étendue à plat sur le sol, poil vers le haut, comme un tapis. On reconnaît la forme de la bête : le dos au milieu, quatre pattes courtes et larges qui s’écartent, le départ du cou. Pas de tête.
Poil brun très sombre, court et serré sur les flancs, plus long et laineux sur le cou et le haut du dos. Une bande plus claire court le long de l’échine.
Le poil est peint en grosses mèches couchées vers les bords. Le contour est fait de touffes larges et simples.
La peau est épaisse et souple : deux ou trois ondulations basses, un bord un peu relevé, jamais plus haut qu’une main.
Vue de trois quarts, nettement de dessus, pour voir toute la surface.

À éviter : tête, yeux, gueule, griffes, sabots, queue longue, animal vivant, peau pliée, roulée ou suspendue, cadre de bois, poils fins isolés, franges, sang, tissu, tapis tissé, métal.

Rendu : illustration peinte pour jeu vidéo, formes rondes et simples, volumes pleins, peinture lisse, couleurs chaudes et naturelles. Pas de rendu photographique, pas de trait de contour noir.
Lumière douce et égale, sans reflet fort ni zone noire.
Fond blanc uni. Aucun décor, aucun sol, aucune herbe, aucune neige, aucune ombre portée. Aucun texte.
Une seule image, format 4:3, sujet entier et centré, avec une marge autour.
```

À vérifier : elle est plate, entière, et sans tête. La bande claire du dos se voit : le plan est en noir et blanc, seuls les contrastes comptent.

### Peau de cerf

`INT-11` · à enregistrer sous [`ref-peau-sol-cerf`](references-assets/ref-peau-sol-cerf.jpg) · joindre [`ref-peau-brute`](references-assets/ref-peau-brute.jpg) · plan 2

```text
Dessine un seul objet, qui servira à créer un modèle 3D. L’image jointe donne seulement le style : change la bête, la forme et la pose.

Sujet : une peau de cerf élaphe, usée par des années de nuits dessus.
Elle est étendue à plat sur le sol, poil vers le haut, comme un tapis. On reconnaît la forme de la bête : le dos au milieu, quatre pattes courtes et larges qui s’écartent, le départ du cou. Pas de tête.
Poil ras, brun roux au milieu, crème sur les bords et les pattes. Deux zones râpées, où le cuir clair se voit, et une grosse couture de réparation.
Le poil est peint en grosses mèches couchées vers les bords. Le contour est fait de touffes larges et simples.
La peau est épaisse et souple : deux ou trois ondulations basses, un bord un peu relevé, jamais plus haut qu’une main.
Vue de trois quarts, nettement de dessus, pour voir toute la surface.

À éviter : tête, yeux, gueule, griffes, sabots, queue longue, animal vivant, peau pliée, roulée ou suspendue, cadre de bois, poils fins isolés, franges, sang, tissu, tapis tissé, métal, taches blanches, bois de cerf.

Rendu : illustration peinte pour jeu vidéo, formes rondes et simples, volumes pleins, peinture lisse, couleurs chaudes et naturelles. Pas de rendu photographique, pas de trait de contour noir.
Lumière douce et égale, sans reflet fort ni zone noire.
Fond blanc uni. Aucun décor, aucun sol, aucune herbe, aucune neige, aucune ombre portée. Aucun texte.
Une seule image, format 4:3, sujet entier et centré, avec une marge autour.
```

À vérifier : le poil est ras, les bords clairs, et la couture se lit de loin.

### Peau de mouton

`INT-12` · à enregistrer sous [`ref-peau-sol-mouton`](references-assets/ref-peau-sol-mouton.jpg) · joindre [`ref-peau-brute`](references-assets/ref-peau-brute.jpg) · plan 2

```text
Dessine un seul objet, qui servira à créer un modèle 3D. L’image jointe donne seulement le style : change la bête, la forme et la pose.

Sujet : une peau de mouton sauvage, petite et très épaisse, pour s’asseoir près du feu.
Elle est étendue à plat sur le sol, poil vers le haut, comme un tapis. On reconnaît la forme de la bête : le dos au milieu, quatre pattes courtes et larges qui s’écartent, le départ du cou. Pas de tête.
Laine crème et grise, dense, en grosses boucles rondes. C’est la peau la plus claire et la plus épaisse des trois.
Le poil est peint en grosses mèches couchées vers les bords. Le contour est fait de touffes larges et simples.
La peau est épaisse et souple : deux ou trois ondulations basses, un bord un peu relevé, jamais plus haut qu’une main.
Vue de trois quarts, nettement de dessus, pour voir toute la surface.

À éviter : tête, yeux, gueule, griffes, sabots, queue longue, animal vivant, peau pliée, roulée ou suspendue, cadre de bois, poils fins isolés, franges, sang, tissu, tapis tissé, métal.

Rendu : illustration peinte pour jeu vidéo, formes rondes et simples, volumes pleins, peinture lisse, couleurs chaudes et naturelles. Pas de rendu photographique, pas de trait de contour noir.
Lumière douce et égale, sans reflet fort ni zone noire.
Fond blanc uni. Aucun décor, aucun sol, aucune herbe, aucune neige, aucune ombre portée. Aucun texte.
Une seule image, format 4:3, sujet entier et centré, avec une marge autour.
```

À vérifier : les boucles sont grosses et pleines. Trop fines, elles se perdent en 3D.

## Passer ces images en 3D

- **Réglages :** ceux du [passage en 3D](modeles-3d-neolithique.md#réglages), avec le nombre de triangles du tableau. Texture 4096 pour le panier et les tenues, 2048 pour le reste.
- **Symétrie :** désactivée partout.
- **Objets et décors :** un GLB par pièce, sans squelette ni animation.
- **Tenues :** vêtements détachés du corps, sur le squelette du jeu, comme la tenue d’hiver de la femme.
- **Avant de payer la texture :** regarder la forme seule. Les peaux doivent être plates, à dessous fermé, le panier creux, l’intérieur de hutte ouvert devant, les tuniques basses, les perches entières.

## Rien à demander

- **Bâton et brindilles :** faits par script.
- **Braise, fumée, neige, torrent :** faits par le moteur, voir les [effets](assets-intro.md#effets-du-moteur).
- **Jarres, os, fagots, hotte et tas de peaux du plan 2 :** ce sont ceux du jeu, déjà posés.
