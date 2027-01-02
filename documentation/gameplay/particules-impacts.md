# Particules et impacts

**Statut :** réflexion consignée le 1er janv. 2027, plan remis à jour le même jour. Le 2 janv. 2027, les gestes du jeu ont leurs particules et leurs bruits, à juger par l’auteur. L’arbre tombe et le rocher s’effrite. La pierre taillée et la braise de l’intro ont aussi leurs particules, à juger par l’auteur. Restent les priorités 2 et 3.  
**Dossier :** [README.md](README.md)  
**Liens :** [catalogue des animations](catalogue-animations.md), [storyboard de l’intro](../gdd/storyboard.md), [studio](../studio.md), [chantier en cours](../blocking/sprint-ouverture.md)

Quand un habitant coupe un arbre, on ne sent pas l’impact de la hache. Même manque dans l’intro quand Tor taille une pierre. Des particules doivent rendre ces contacts avec le décor plus organiques.

Ce recensement vient de la lecture du code, de la séquence et du storyboard. Il n’a pas été vérifié à l’écran.

## Livré dans le jeu

| Geste | Effet | Instant dans le clip |
| ----- | ----- | -------------------- |
| Hache | Copeaux ; feuilles, aiguilles ou neige de la cime ; l’arbre tremble | 0,75 s, 1,95 s et 2,85 s |
| Pic | Éclats, poussière, étincelles | 1,6 s |
| Maillet | Éclats de bois, poussière au sol | 1,12 s |
| Cueillette | Quelques feuilles | 1,2 s et 2,75 s |
| Arrachage | Mottes et poussière de terre | 2,4 s |
| Jarre remplie à la rivière | Gouttes, sauf si elle est gelée | 1,2 s |
| Canne qui ferre | Gouttes, sauf si la rivière est gelée | Quand le poisson sort |
| Arbre abattu, défriché ou mort | Il tombe, soulève poussière et feuilles, puis s’enfonce dans l’herbe | 4 s en tout |
| Rocher épuisé | Un nuage de poussière et d’éclats le cache | 0,35 s |

- **Un seul signal.** [`gestures.ts`](../../src/impacts/gestures.ts) repère le contact ; les grains et le bruit en partent.
- **Rien n’est retenu.** [`grains.ts`](../../src/impacts/grains.ts) calcule chaque grain depuis son âge. Le jeu et l’intro s’en servent.
- **Un seul dessin.** [`grainPool.ts`](../../src/mocup/scene/grainPool.ts) montre les grains, dans le jeu comme dans l’intro. [`impactScene.ts`](../../src/mocup/scene/impactScene.ts) garde 20 impacts au plus, et rien pendant une cut scene.
- **Attention au moteur.** Il borne la couleur d’une instance entre 0 et 1 : la sorte du grain et son opacité y sont rangées en tiers. Les couleurs sont linéaires, donc plus claires à l’écran que leurs nombres.

- **La chute ne change pas les règles.** La partie retire l’arbre tout de suite ; [`departingNodes.ts`](../../src/mocup/scene/departingNodes.ts) le garde à l’écran le temps qu’il tombe, du côté opposé au bûcheron. Il compare deux états de la partie : toutes les causes sont donc servies. Rien ne tombe en ouvrant ou en reprenant une partie.

Vus à l’écran : chute d’un feuillu, rocher, hache, pic, maillet, jarre, arrachage. Pas encore vus : les feuilles de la cueillette, la canne, l’hiver, et la terre depuis qu’elle est assombrie. La vitesse d’affichage n’a pas été mesurée.

## Livré dans l’intro

| Plan | Effet |
| ---- | ----- |
| `intro-08`, Tor taille la pierre | Éclats et un peu de poussière à chacun des deux chocs, le second plus fort |
| `intro-05`, la braise | Cendres et étincelles tant que dure chaque souffle, davantage au dernier ; une gerbe à chaque brindille lâchée |

- **Lu dans le temps du plan.** [`shotBursts.ts`](../../src/cinematic/stage/shotBursts.ts) part de `STRIKES`, `BLOWS` et `DROPPED`. En pause ou en reculant, l’image reste la même.
- **Les étincelles restent claires, pas orange.** L’étalonnage met tout en gris hors de la lueur de la braise. Leur laisser leur couleur a été essayé : les cheveux, les sourcils et les yeux d’Awa devenaient orange aussi.

Vu dans le studio : le plan 8 en images arrêtées, le plan 5 aussi en lecture. Ni la vitesse d’affichage en 4K, ni la mémoire graphique une fois l’intro démontée n’ont été mesurées.

## Ce qui existait avant

| Où | Effets |
| -- | ------ |
| Jeu | Étincelles et fumée du feu de camp, pluie, neige, impacts de pluie, embruns de la source |
| Intro | Fumées, foyer, embruns des chutes, tempête de neige, pluie et gouttes qui éclatent, gerbes des truites, poussière des pas au plan 6 |

À part cette poussière, aucun geste de personnage ne produisait de particules.

## Dans le jeu

| Priorité | Moment | Effet proposé |
| -------- | ------ | ------------- |
| 1 | Hache sur l’arbre | Copeaux clairs ; feuilles, aiguilles ou neige qui tombent de la cime, selon l’arbre et la saison |
| 1 | Pic sur la pierre | Éclats, poussière grise, rares étincelles |
| 1 | Maillet sur le chantier | Poussière au sol, éclats de bois |
| 1 | Arbre épuisé, défriché ou mort de vieillesse : il disparaît d’un coup | L’arbre tombe ; feuilles et poussière quand il touche le sol |
| 1 | Rocher épuisé : il disparaît d’un coup | Nuage de poussière qui masque la disparition |
| 2 | Ouvrage terminé, atelier offert qui surgit | Anneau de poussière au sol |
| 2 | Pas et course | Poussière sur sol sec, neige en hiver, éclaboussures au gué |
| 2 | Défrichage, hors arbres | Terre et feuilles |
| 2 | Carotte arrachée, buisson cueilli | Mottes de terre, quelques feuilles |
| 2 | Canne qui ferre, jarre remplie | Gouttes et ronds dans l’eau |
| 3 | Gibier qui fuit ou qui tombe | Poussière, herbe |
| 3 | Hiver, automne | Buée des habitants, feuilles mortes au vent |

## Dans l’intro

| Priorité | Plan | Effet proposé | Instant |
| -------- | ---- | ------------- | ------- |
| Fait | `intro-08`, Tor taille la pierre | Éclats et poussière aux deux chocs | 1,15 s et 1,95 s : `STRIKES`, dans `stonePlay.ts` |
| Fait | `intro-06`, les pas | Poussière qui se soulève puis retombe, prévue au storyboard : `src/cinematic/dust.ts` | À chaque pas |
| Fait | `intro-05`, la braise | Cendres et étincelles aux trois souffles et à chaque brindille lâchée | `BLOWS` et `DROPPED`, dans `emberPlay.ts` |
| 2 | `intro-03`, Tor dans la neige | Buée, prévue au storyboard ; neige sous les pas d’Awa | Au fil du plan |
| 2 | `intro-04`, le gué | Éclaboussures, surtout quand Awa glisse ; vapeur quand la pluie touche le tison | Glissade vers 7 s |
| 3 | `intro-09`, les affaires posées | Brins d’herbe et poussière au contact du sol | Hache 0,75 s, fagot 2,3 s, panier 4,35 s : `touch` de `LAYS`, dans `layPlay.ts` |
| 3 | `intro-07` et `intro-10` | Pollen dans la lumière | Au fil du plan |

- Les plans 1 et 2 ont déjà ce qu’il faut.
- L’intro est en noir et blanc, sauf le tison et sa lumière. Les éclats se lisent donc par leur clarté, pas par leur couleur.
- Ces instants suivent les constantes du code. Si un geste est recalé, l’effet doit suivre la constante, pas une copie du nombre.

## Comment le faire

Propositions, à confirmer à l’ouverture du chantier.

### Un système commun au jeu et à l’intro

- **La rafale de w3dts ne suffit pas.** `EmitBurst` ne part qu’une fois par émetteur : ses grains ne repartent plus ensuite. Des coups répétés demandent autre chose.
- **Une réserve d’éclats instanciés.** La position de chaque éclat se calcule à partir de son âge. C’est déjà le principe des gouttes des truites, `dropsAt` dans `src/cinematic/fish.ts`.
- **Exact dans le studio.** Mettre en pause ou reculer dans le film redonne la même image, ce qu’un émetteur à état ne permet pas.
- **Deux façons de le nourrir.** Le jeu signale un impact quand le clip passe l’instant du coup. L’intro déduit les impacts du temps du plan.

### Dans l’intro montée par le jeu

L’essai `OUV-0` a réussi : l’intro se monte dans la vallée du jeu, puis s’en va. Cela fixe trois points.

- **Un seul endroit pour l’intro.** Ses effets se branchent dans [`CinematicStage`](../../src/cinematic/stage/CinematicStage.ts), que le studio et le jeu partagent.
- **Deux réserves, le même calcul.** La vallée est cachée pendant les plans tournés dans un décor à part. L’intro a donc sa propre réserve d’éclats, créée par [`StageLedger`](../../src/cinematic/stage/stageLedger.ts), qui la reprend à la fin. Celle du jeu reste dans la vallée.
- **Aucune forme créée à chaque coup.** w3dts garde une trace de toute forme déjà dessinée. Les formes se créent une fois, au chargement.

La poussière du plan 6 sort encore d’un émetteur à état : seuls l’instant et le lieu du pas se calculent depuis le temps du plan. Elle peut rester ainsi ; la passer dans le système commun est facultatif.

### Des effets calés sur le geste

Premières estimations, remplacées par les instants mesurés plus haut :

| Geste | Clip | Impact depuis le début du clip |
| ----- | ---- | ------------------------------ |
| Hache | `coupe_arbre_hache` | Vers 0,75 s, et sans doute deux autres coups, vers 1,7 s et 2,8 s |
| Pic | `Heavy_Hammer_Swing` | Entre 1,55 et 1,7 s |
| Maillet | `Attack` | Vers 1,1 s |

L’effet part du tranchant ou de la tête de l’outil, pas du centre de l’arbre.

La fatigue, livrée depuis, ne change pas ces instants : un habitant épuisé rend un tiers de moins, mais son geste garde la même vitesse.

### Contraintes

- Les éclats suivent l’horloge du jeu : figés en pause, accélérés en vitesse ×4.
- Leur nombre est plafonné. L’intro doit garder ses 60 images par seconde en 4K. Le plan 4 est le plus juste : 15,5 ms par image pour 16,7 permises. Ses éclaboussures et sa vapeur se mesurent avant d’être gardées.
- L’intro démontée, la mémoire graphique revient à 5 % près à celle du jeu seul, comme l’exige `OUV-0`.
- Les éclats restent lisibles depuis la vue de gestion, sans gêner de près.

### Au-delà des particules

L’arbre tremble légèrement à chaque coup de hache, et tombe quand il est épuisé. Trois règles le retirent, et une seule chute les sert toutes :

| Cause | Où |
| ----- | -- |
| Son bois est pris | `harvestNode`, dans [`harvesting.ts`](../../src/game/systems/harvesting.ts) |
| On défriche | `fell`, dans [`clearing.ts`](../../src/game/systems/clearing.ts) |
| Mort depuis longtemps, il tombe seul | [`vegetation.ts`](../../src/game/systems/vegetation.ts) |

À la fin d’un défrichage, plusieurs arbres peuvent partir ensemble : leurs chutes se décalent un peu.

Un son de choc renforcera encore l’impact. L’intro a déjà les siens ; ceux du jeu sont le lot `SON-5` du [son](../son.md#ordre-proposé). Le son et les éclats partent du même signal d’impact, repéré une seule fois.

## Ordre proposé

Ce chantier ne dépend d’aucun palier de [l’ouverture](../blocking/sprint-ouverture.md#lordre) : il peut passer avant, pendant une pause, ou après.

1. Le système commun, avec la hache et la secousse de l’arbre, le pic et ses étincelles, le maillet, le plan 8 : livré. L’auteur juge le rendu avant la suite.
2. Les autres priorités 1 : chute de l’arbre dans ses trois cas et disparition du rocher, plan 5 : livrées.
3. Les priorités 2 qui restent (cueillette, carotte, canne et jarre sont livrées), puis les priorités 3 si elles apportent encore quelque chose.

## Décidé par l’auteur

Le 1er janv. 2027 :

- La secousse de l’arbre entre dans le premier lot.
- Un arbre épuisé tombe vraiment : un nuage de feuilles seul ne suffit pas.
- Les étincelles du pic sont gardées.
