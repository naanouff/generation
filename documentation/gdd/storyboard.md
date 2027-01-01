# Storyboard — Tison

**Statut :** intro écrite le 30 déc. 2026, avec caméra, déplacements et didascalies ; 10 croquis sur 10 retenus ; les dix plans sont montés dans le studio, avec le son, les voix et le titre ; autres séquences à venir  
**Scénario :** [scenario.md](scenario.md)  
**Images :** [storyboard/](storyboard/)  
**L’intro en film :** [sur YouTube](https://www.youtube.com/watch?v=HPQYHcGASlA)  
**Ce qui manque pour l’intro :** [assets-intro.md](assets-intro.md)

Le découpage plan par plan des séquences du [scénario](scenario.md#scènes-à-montrer). Les séquences seront jouées avec le moteur du jeu. On les monte dans le [studio](../studio.md), avec `pnpm studio`. Les croquis servent à les préparer : ce ne sont pas des assets.

On commence par l’intro. Les autres séquences suivront le même modèle, une fois l’intro validée.

## Deux formats

**Figé, 30 déc. 2026.**

| Format | Séquences | Ce qu’il demande |
| ------ | --------- | ---------------- |
| Plein écran | L’intro seule | Elle doit impressionner : grands plans larges, montagne, descente, découverte de la Combe. La partie n’a pas encore commencé |
| Petite fenêtre incrustée sur le jeu | Toutes les autres : cinématiques du chapitre et scènes de découverte | Elle ne casse pas le gameplay : le jeu reste visible autour. Peu de plans, cadrages serrés, une action lisible même en petit |

Proposition pour la fenêtre incrustée : trois à cinq plans, quinze secondes au plus, surtout des plans rapprochés et moyens. Le sous-titre reste lisible à côté de la fenêtre. Le moment où le jeu se met en pause, ou pas, se tranchera avec chaque scène.

## Lire un plan

Chaque plan donne, dans cet ordre :

- **Cadrage** — la valeur du plan (ensemble, moyen, rapproché, gros plan, insert), l’angle (plongée, contre-plongée, hauteur d’œil) et la focale (large ou longue).
- **Caméra** — fixe, panoramique, travelling, grue, ou changement de mise au point. Où elle part, où elle s’arrête.
- **Déplacements** — où sont les personnages dans le cadre, par où ils entrent et sortent, dans quel sens ils vont.
- **Jeu** — les didascalies : gestes, regards, temps, ton de la voix.
- **Son et parole** — ambiance, bruits, musique, réplique traduite.
- **Transition** — comment on passe au plan suivant.
- **Intention** — ce que le plan doit faire comprendre.

**Sens du voyage.** Pendant toute la descente, Awa et Tor vont de la droite vers la gauche du cadre, et du haut vers le bas. On ne casse pas ce sens : le spectateur sent qu’ils avancent toujours dans la même direction.

## Mode d’emploi

1. Joindre les images indiquées sous le prompt.
2. Coller le **socle croquis**, puis le bloc **personnages** si le prompt le demande, puis le prompt.
3. Générer une image à la fois, dans l’ordre des plans.
4. Vérifier le point noté sous chaque prompt.
5. Ranger l’image retenue dans [storyboard/](storyboard/), sous le nom du plan, en `.jpg`.

Si du texte ou un cadre de case apparaissent, relancer avec : « Même image, sans aucun texte ni cadre. » Si les flèches manquent ou sont trop nombreuses : « Même image, avec seulement la flèche décrite. »

## Socle croquis

À coller en tête de chaque prompt :

```text
Case de storyboard d’un film d’animation, dessinée au crayon gris sur papier blanc. Traits rapides et lisibles, hachures simples pour les ombres. Pas de couleur.
Seule exception : la braise du tison, quand on la voit, est orange vif.
Personnages stylisés comme dans un jeu vidéo 3D familial : tête un peu grande, visage simple, expressions lisibles.
Néolithique d’Europe tempérée. Aucun métal, aucun tissu tissé : seulement peaux, bois, pierre, os, argile et fibres végétales.
Quand le prompt le demande, une ou deux flèches simples au crayon, larges et creuses, montrent le mouvement de la caméra ou d’un personnage. Aucune autre flèche.
Format paysage 16:9.
Aucun texte, aucune lettre, aucun chiffre, aucun cadre de case, aucune interface, aucun filigrane.
```

## Personnages

À ajouter après le socle quand le prompt porte la mention **avec les personnages**. Joindre alors [01-awa-et-tor.jpg](illustrations/01-awa-et-tor.jpg).

```text
Garde les deux personnages de l’image jointe :
Awa, jeune femme adulte, cheveux bruns attachés en queue basse, tunique et bottes de peau. Elle porte un petit panier garni d’argile, fermé par un rabat de peau, où l’on garde une braise.
Tor, jeune homme adulte, cheveux bruns en bataille, courte barbe, tunique et bottes de peau. Il porte une hache de pierre taillée à manche de bois.
```

## Intro — La descente

**Format :** plein écran.

**Durée visée :** environ 91 secondes, en dix plans.

**Ce que l’intro doit faire comprendre :** pourquoi Awa et Tor arrivent seuls dans la Combe, pourquoi le tison compte, et pourquoi ils s’arrêtent ici. Le joueur prend la main au premier matin, sans hutte ni feu.

**Ton de jeu :** retenu. Personne ne pleure, personne ne crie. Le deuil se lit dans les gestes lents et les silences. Les deux ne se parlent que deux fois.

**Parole :** dans la langue inventée, sous-titrée. Les phrases ci-dessous sont la traduction. Leur texte d’origine est dans `cinematics/lines.json`, avec les mots de [la langue](langue.md).

**Couleur :** l’intro est en noir et blanc. Seuls le tison et la lumière qu’il donne sont en couleur. Au plan 10, sa lumière se propage depuis le panier et rend ses couleurs au monde, juste avant que le joueur prenne la main.

**Contrainte :** les personnages restent vêtus à l’image. Le slip du départ n’est pas montré : au plan 9, on ne voit que les mains et les tuniques posées au sol.

| Plan | Durée | Cadrage et caméra | En une phrase |
| ---- | ----- | ----------------- | ------------- |
| `intro-01` | 6 s | Plan d’ensemble, plongée, grue descendante | Le camp de la montagne sous la neige, une seule fumée |
| `intro-02` | 8 s | Plan rapproché, travelling avant lent | Awa prend la dernière braise du groupe |
| `intro-03` | 7 s | Plan moyen, caméra basse, panoramique | Tor : « Un autre hiver ici, et on meurt aussi. » |
| `intro-04` | 12 s | Plan d’ensemble, travelling latéral | La descente le long du torrent |
| `intro-05` | 8 s | Plan moyen puis rapproché, contre-jour | La braise manque de mourir à une halte |
| `intro-06` | 5 s | Gros plan au ras du sol, fixe | Les bottes et les tuniques usées par l’été |
| `intro-07` | 10 s | Plan d’ensemble, grue montante | La Combe apparaît, trouvée par hasard |
| `intro-08` | 11 s | Plan moyen, panoramique qui suit le regard | Tor : « Il y a de l’eau, du bois et de la pierre. On s’arrête ici. » |
| `intro-09` | 8 s | Plongée 3/4 haute, près du sol, fixe | Ce qu’il leur reste, posé dans l’herbe |
| `intro-10` | 16 s | Grue arrière jusqu’à la vue de gestion | La cinématique devient le jeu, sans coupe |

### `intro-01` — Le camp de la montagne · 6 s

![intro-01](storyboard/intro-01.jpg)

- **Cadrage :** plan d’ensemble, forte plongée, focale longue. La montagne écrase le camp, les huttes paraissent minuscules.
- **Caméra :** grue descendante lente, des crêtes vers le fond de la vallée. Elle s’arrête quand la seule hutte qui fume est au centre du cadre.
- **Déplacements :** personne. La neige tombe en biais, de droite à gauche.
- **Jeu :** —
- **Son et parole :** vent fort, corne lointaine. La musique de chaque plan est dans [son.md](../son.md#lintro-plan-par-plan).
- **Transition :** coupe franche vers l’intérieur sombre.
- **Lumière :** la lueur orange du dernier feu sort par la porte de cette hutte. C’est la seule couleur du plan.
- **Intention :** le spectateur compte les fumées. Il n’y en a qu’une.

Socle seul.

```text
Plan d’ensemble en forte plongée sur une étroite vallée de haute montagne en plein hiver. Pentes raides, sapins couverts de neige, rochers. La montagne occupe presque tout le cadre.
Au fond de la vallée, tout petit, un camp de six huttes coniques en perches et en peaux, à moitié enfouies sous la neige.
Une seule hutte, au centre de l’image, laisse sortir un mince filet de fumée. Les autres n’en ont pas. Personne dehors, aucune trace de pas.
Neige qui tombe en biais. Une flèche en haut de l’image montre que la caméra descend vers le camp.
```

À vérifier : une seule fumée, au centre ; personne dehors.

### `intro-02` — Le dernier foyer · 8 s

![intro-02](storyboard/intro-02.jpg)

- **Cadrage :** plan rapproché taille, caméra à hauteur d’Awa à genoux, légère plongée. Il finit en insert sur ses mains et la braise.
- **Caméra :** travelling avant très lent, du plan rapproché jusqu’aux mains. La mise au point passe des fourrures floues, à gauche, au visage d’Awa.
- **Déplacements :** Awa, de profil, à droite du cadre, ne bouge pas de place. Les fourrures sont à gauche, dans l’ombre.
- **Jeu :** Awa agit avec soin, avec des gestes appris depuis l’enfance. Elle s’arrête une seconde pour regarder les fourrures, puis baisse les yeux et sort une braise du feu avec un bâton et la fait tomber dans le panier : il était froid, il s’allume. Elle lâche le bâton et pose la main sur son genou.
- **Son et parole :** crépitement faible, la respiration d’Awa.
- **Transition :** la braise est la dernière lumière, puis noir bref.
- **Intention :** les morts restent hors du regard. On montre le geste, pas la douleur.

Avec les personnages.

```text
Plan rapproché à l’intérieur d’une hutte de peaux, très sombre.
Awa est à genoux à droite de l’image, de profil. Devant elle, un petit foyer de pierres presque éteint. Avec un bâton, elle fait glisser une braise dans le petit panier garni d’argile posé sur ses genoux. Son visage est fermé, fatigué, sans larmes.
À gauche, dans l’ombre et un peu floues, des fourrures sont étendues sur le sol, immobiles. On ne voit aucun visage ni aucun corps.
La braise orange est la seule lumière de l’image. Une flèche montre que la caméra avance doucement vers les mains d’Awa.
```

À vérifier : aucun corps visible ; la braise est la seule couleur.

### `intro-03` — Partir · 7 s

![intro-03](storyboard/intro-03.jpg)

- **Cadrage :** plan moyen, caméra basse, à hauteur d’homme assis. Tor au premier plan à gauche, de trois quarts dos. Les huttes sans fumée dans la profondeur. Par la porte d’Awa, on voit le gravier, les peaux et un feu qui meurt : la neige s’arrête au seuil.
- **Caméra :** panoramique lent de droite à gauche sur les huttes éteintes, qui revient sur Tor quand Awa sort.
- **Déplacements :** Awa sort de la hutte, à l’arrière-plan à droite. Elle avance jusqu’à Tor et s’arrête à un pas derrière lui.
- **Jeu :** Tor est immobile, son souffle fait de la buée. Il parle sans se retourner, à voix basse, sans colère : c’est un constat. Awa ne répond pas. Elle serre le panier contre elle, et c’est son accord. Tor se lève.
- **Son et parole :** vent plus faible, pas dans la neige. Tor : « Un autre hiver ici, et on meurt aussi. »
- **Transition :** fondu enchaîné vers la fonte des neiges. Des semaines passent.
- **Intention :** ils partent sur un constat, pas sur un élan.

Avec les personnages.

```text
Plan moyen à l’extérieur, caméra basse, devant une hutte de peaux enneigée.
Au premier plan à gauche, Tor est assis dans la neige, vu de trois quarts dos, les bras sur les genoux. Son souffle fait de la buée. Il regarde les autres huttes du camp, qui ne fument plus.
À l’arrière-plan à droite, Awa sort de la hutte, le panier du tison serré contre elle, et marche vers lui.
Lumière grise d’hiver. Le camp est vide. Une flèche montre qu’Awa avance vers Tor.
```

À vérifier : Tor regarde le camp, pas le spectateur ; Awa est derrière lui.

### `intro-04` — La descente · 12 s

![intro-04](storyboard/intro-04.jpg)

- **Cadrage :** plan d’ensemble, légère plongée, focale large. Il pleut : les gouttes éclatent sur le sentier, les pierres et l’eau.
- **Caméra :** travelling latéral qui suit leur descente, puis s’approche d’Awa et finit en plan moyen sur le panier.
- **Déplacements :** ils entrent en haut à droite et descendent en diagonale vers le bas à gauche. Tor ouvre le chemin, Awa suit.
- **Jeu :** Tor teste chaque pierre avant d’y mettre le pied. Un ruisseau coupe le sentier : on le passe de pierre en pierre. Tor traverse, se retourne et tend la main à Awa. Sur la dernière pierre, elle glisse. Elle ne lâche pas le panier : Tor la soutient par l’avant-bras et l’amène sur la rive. Ils se regardent, soulagés. Puis, sous la pluie, le tison perd sa lumière. Awa le regarde, inquiète.
- **Son et parole :** le torrent, très fort, et la pluie.
- **Transition :** fondu enchaîné vers la halte du soir.
- **Intention :** Awa et Tor se rapprochent. Le panier passe avant tout, même avant la sécurité d’Awa : c’est Tor qui veille sur elle. Et la pluie étouffe le tison : c’est la raison de la halte du plan 5.

Avec les personnages.

```text
Plan d’ensemble en légère plongée sur une pente de montagne à la fonte des neiges. Il pleut. Plaques de neige, herbe qui réapparaît, torrent gonflé qui descend en cascades.
Un sentier étroit descend le long du torrent, du haut à droite vers le bas à gauche.
Un ruisseau coupe le sentier. Tor est déjà passé et soutient l’avant-bras d’Awa, qui traverse de pierre en pierre. Awa garde les deux mains sur le panier contre sa poitrine. Tor porte la hache et un petit fagot sur le dos.
Une flèche montre qu’ils descendent vers le bas à gauche.
```

À vérifier : on comprend qu’ils descendent ; Awa ne prend pas la main tendue.

### `intro-05` — Nourrir la braise · 8 s

![intro-05](storyboard/intro-05.jpg)

- **Cadrage :** plan moyen à deux, au ras du sol, en contre-jour du couchant. Il finit en plan rapproché sur le panier.
- **Caméra :** travelling avant lent pendant toute la scène.
- **Déplacements :** ils sont à genoux au pied d’un rocher. Awa au centre, le panier sur les cuisses. Tor à droite, un genou à terre.
- **Jeu :** la braise est presque grise. Awa souffle une fois, deux fois, sans résultat. Tor lui tend des brindilles une à une, vite. Au troisième souffle, la braise rougit. Ils relâchent tous les deux leur respiration. Pas de sourire.
- **Son et parole :** souffle, petit crépitement, insectes du soir.
- **Transition :** coupe sur le plan des pieds, raccordée sur le moment où ils se relèvent pour repartir.
- **Intention :** chaque soir, la braise peut mourir. C’est la tension de tout le voyage.

Avec les personnages.

```text
Plan moyen au ras du sol, le soir, à une halte dans une forêt d’été, au pied d’un rocher. Contre-jour du soleil couchant derrière eux.
Awa, au centre, est penchée sur le panier ouvert posé sur ses genoux. Elle souffle sur une braise presque éteinte, les joues gonflées.
Tor, accroupi à droite, lui tend une brindille sèche. Il en tient d’autres dans l’autre main. Il regarde la braise, très inquiet.
Pas de feu de camp : seulement une petite braise orange dans le panier. Une flèche montre que la caméra avance vers le panier.
```

À vérifier : il n’y a pas de vrai feu ; on sent l’inquiétude.

### `intro-06` — Les tuniques usées · 5 s

![intro-06](storyboard/intro-06.jpg)

- **Cadrage :** gros plan au ras du sol, en légère contre-plongée, caméra posée au bord du chemin.
- **Caméra :** fixe.
- **Déplacements :** deux paires de pieds traversent le cadre de droite à gauche. Le cadre reste ensuite vide, avec la poussière qui retombe.
- **Jeu :** démarche lourde. La semelle d’une botte est décollée et traîne.
- **Son et parole :** pas lents, cigales.
- **Transition :** fondu au blanc lumineux vers la crête.
- **Intention :** le temps passe et tout s’use, sans un mot.

Socle seul.

```text
Gros plan au ras du sol sur un chemin de terre sèche, en été. Caméra posée au bord du chemin.
Deux paires de jambes marchent de la droite vers la gauche : des bottes de peau trouées, dont une semelle décollée qui traîne, et le bas de deux tuniques de peau effilochées et déchirées.
Herbes sèches au bord du chemin, poussière soulevée par les pas. Une flèche montre qu’ils marchent vers la gauche.
```

À vérifier : on ne voit que le bas des corps ; l’usure se lit tout de suite.

### `intro-07` — La Combe · 10 s

![intro-07](storyboard/intro-07.jpg)

- **Cadrage :** plan d’ensemble très large, depuis une crête. Awa et Tor sont de dos au premier plan, au bord du vide. En contrebas, une grande plaine habitable remplit le cadre : la rivière, le gué, la source, la forêt. Un troupeau d’aurochs, des chevaux sauvages et des biches y paissent.
- **Caméra :** grue montante. Elle part derrière eux, au ras de l’herbe : la crête cache la plaine, on ne voit qu’eux et le ciel. Quand ils s’arrêtent, elle s’élève au-dessus d’eux et révèle toute la vallée. C’est le plan le plus ample de l’intro.
- **Déplacements :** ils sortent de la forêt et s’arrêtent net au bord de la crête.
- **Jeu :** Tor s’arrête le premier. Ils regardent longtemps. Awa fait un pas de plus que lui, puis Tor lui montre la plaine du bras.
- **Son et parole :** la forêt se tait, vent doux. Une note seule, puis le thème s’ouvre.
- **Transition :** fondu enchaîné vers la berge.
- **Intention :** après la montagne, la vallée doit sembler accueillante. Ils la trouvent par hasard.

Avec les personnages. Joindre aussi [reference-vallee.jpg](illustrations/reference-vallee.jpg).

```text
Plan d’ensemble très large depuis une crête boisée, en fin d’été.
En contrebas, la vallée de la seconde image jointe : une rivière qui descend d’une source de rochers à droite vers la gauche, un gué, une forêt mixte sur l’autre rive, une colline au fond. Aucune hutte, aucun feu, personne.
Au premier plan, de dos et petits dans l’image, Awa et Tor sont arrêtés au bord de la crête. Tor tend le bras devant Awa. Awa tient le panier.
Une flèche montre que la caméra monte au-dessus d’eux.
Garde le dessin au crayon : seule la vallée vient de l’image jointe, pas ses couleurs.
```

À vérifier : la vallée se reconnaît ; l’image reste un croquis en noir et blanc.

### `intro-08` — On s’arrête ici · 11 s

![intro-08](storyboard/intro-08.jpg)

- **Cadrage :** plan moyen. Tor de profil, accroupi au bord de l’eau. Awa debout en haut de la berge, à l’arrière-plan. Deux canards passent sur l’eau, au fond ; un lièvre broute au bord gauche du cadre.
- **Caméra :** fixe, puis panoramique qui suit le regard de Tor vers l’eau et les poissons. Elle revient au cadre du début pour sa phrase.
- **Déplacements :** Tor a déjà un genou à terre sur les galets. Awa est derrière lui, le tison dans les mains. Quand la première truite saute, elle s’approche de lui.
- **Jeu :** Tor découvre ce que donne la rivière. Il frappe un galet contre un autre : il se taille. Il le lève pour le regarder. Une truite saute, et il oublie sa pierre : en montagne, il n’a jamais vu de poisson. Une deuxième saute. Puis il dit sa phrase, simplement, les yeux sur la rivière. Awa serre le panier contre elle et sourit.
- **Son et parole :** rivière calme, choc de deux pierres. Tor : « Il y a de l’eau, du bois et de la pierre. On s’arrête ici. »
- **Transition :** coupe.
- **Intention :** la rivière est une richesse : des galets à tailler, et des poissons. C’est Tor qui décide.

Avec les personnages.

```text
Plan moyen sur la berge d’une rivière calme, avec des galets.
Tor est accroupi de profil au bord de l’eau. Il tient une pierre dans chaque main et frappe l’une contre l’autre. Il regarde la forêt de l’autre côté.
Awa est debout en haut de la berge, derrière lui, avec le panier.
Arbres et rochers proches, qui montrent l’eau, le bois et la pierre. Une flèche montre que la caméra tourne vers la forêt.
```

À vérifier : l’eau, le bois et la pierre sont tous les trois dans l’image.

### `intro-09` — Ce qu’il leur reste · 8 s

![intro-09](storyboard/intro-09.jpg)

- **Cadrage :** plongée 3/4 haute sur l’herbe d’une clairière, près du sol, centrée sur le tison. On ne voit que les mains et les avant-bras. Les têtes et les corps restent hors cadre.
- **Caméra :** fixe.
- **Déplacements :** les deux tuniques sont déjà au sol, dans les coins du bas. Les mains de Tor entrent par le haut : la hache, puis le fagot. Awa pose le tison en dernier, au centre, puis retire les mains.
- **Jeu :** gestes lents et fatigués. Les doigts s’ouvrent l’un après l’autre.
- **Son et parole :** herbe, cuir sec qui craque.
- **Transition :** le plan suivant part du panier, sans coupe.
- **Intention :** ils n’ont plus rien d’autre. Les tuniques des anciens sont finies.

Socle seul.

```text
Plongée verticale sur l’herbe d’une clairière, vue de dessus.
Posés au sol : une hache de pierre taillée à manche de bois ; un fagot de branches attaché par une corde de fibres ; deux tuniques de peau usées jusqu’à la corde, déchirées, posées en tas.
Au centre, deux mains posent le petit panier garni d’argile, d’où rougeoie une braise. On ne voit que les mains et les avant-bras, qui entrent par le bord de l’image.
```

À vérifier : seules les mains sont visibles ; les tuniques sont trop abîmées pour être portées.

### `intro-10` — La vue de gestion · 16 s

![intro-10](storyboard/intro-10.jpg)

- **Cadrage :** plan d’ensemble. Il finit exactement sur le cadrage de la vue de gestion en 3/4.
- **Caméra :** grue arrière et montante, sans coupe, du panier jusqu’à la caméra du jeu, en 10 s. Puis elle tient, le temps du titre. L’interface apparaît en fondu à la fin du mouvement.
- **Déplacements :** Awa et Tor, debout près de leurs affaires, deviennent deux petites silhouettes au centre droit.
- **Jeu :** ils regardent autour d’eux. Tor montre la rivière, Awa le bord du bois.
- **Son et parole :** la musique du jeu monte et prend le relais.
- **Couleur :** la lumière du tison part du panier, passe sur Awa et Tor, puis gagne la rivière, les bois et toute l’image.
- **Titre :** les couleurs revenues, le logo s’allume en haut de l’image. Il s’efface avant la fin.
- **Transition :** aucune. Le joueur prend la main.
- **Intention :** on passe de la cinématique au jeu au même endroit, sans rupture.

Joindre [reference-vallee.jpg](illustrations/reference-vallee.jpg). Socle seul.

```text
Même cadrage que l’image jointe : vue de gestion en 3/4, la rivière, la forêt, la source de rochers en haut à droite.
Au centre droit, dans une clairière près du chemin, deux petites silhouettes debout, vues de loin, sans détail. À leurs pieds, quelques objets posés dans l’herbe et une petite braise orange.
Aucune hutte, aucun feu, aucun autre habitant.
Une flèche montre que la caméra recule et monte.
Garde le dessin au crayon : seule la vallée vient de l’image jointe, pas ses couleurs. La braise orange est la seule couleur.
```

À vérifier : la composition reprend la vue de gestion ; les silhouettes restent sans détail.

## Images reçues

Onze croquis de l’auteur, reçus le 30 déc. 2026. Les dix plans de l’intro sont retenus.

| Plan | État | Remarque |
| ---- | ---- | -------- |
| `intro-01` | Retenue | Refait sans personne. Une seule hutte fume, à droite plutôt qu’au centre. Plusieurs huttes effondrées : l’abandon se lit mieux |
| `intro-02` | Retenue | Une seule fourrure vide, sans corps : la mort se lit moins. Acceptable en croquis |
| `intro-03` | Retenue | Un mince filet de fumée sort encore du foyer central du camp |
| `intro-04` | Retenue | — |
| `intro-05` | Retenue | — |
| `intro-06` | Retenue | La flèche va vers la gauche, les pieds avancent plutôt vers le spectateur |
| `intro-07` | Retenue | Pas de crête : ils sont déjà sur la pente, et Tor montre la vallée au lieu d’arrêter Awa. La découverte se lit quand même |
| `intro-08` | Retenue | — |
| `intro-09` | Retenue | — |
| `intro-10` | Retenue | — |

**Sur toutes les images, Awa paraît beaucoup plus jeune que Tor**, presque une enfant. Elle est pourtant une jeune adulte, comme lui. C’est déjà le cas sur [01-awa-et-tor.jpg](illustrations/01-awa-et-tor.jpg). Ce n’est pas grave pour un croquis, mais la cinématique devra montrer deux adultes du même âge.

La première image reçue pour `intro-01` montrait Awa et Tor qui regardent le camp. Elle pourrait devenir un plan à part : ils se retournent une dernière fois avant de partir. Ce plan n’est pas dans le découpage. À décider.
