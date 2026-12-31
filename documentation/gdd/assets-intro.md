# Inventaire de l’intro — La descente

**Statut :** premier inventaire, à valider par l’auteur  
**Date :** 31 déc. 2026  
**Découpage :** [storyboard.md](storyboard.md#intro--la-descente)  
**Montage :** [studio.md](../studio.md)  
**Prompts et triangles :** [prompts-intro.md](prompts-intro.md)

Ce qui manque pour tourner les dix plans de l’intro. L’inventaire compare les croquis et les notes du storyboard avec les modèles, les gestes et les décors déjà dans le jeu.

**En bref :** onze modèles à créer, sept effets du moteur, dix gestes, et tout le son. L’objet le plus urgent est le **panier du tison** : il est dans huit plans sur dix.

**P0** = le plan ne se comprend pas sans. **P1** = nécessaire pour l’image finale. **P2** = finition.

## Modèles à créer

Sept modèles sont reçus et posés : `INT-01` et `INT-05` à `INT-09`. Restent les têtes, `INT-02` et `INT-03`, et les tenues usées, `INT-04`. En main, Awa porte encore le panier de cueillette : le panier du tison attend le geste `GES-01`. Prompts et limites de triangles : [prompts-intro.md](prompts-intro.md), et la [commande des deux têtes](bases-gros-plan.md). « Pièces » compte les modèles.

| N° | Modèle | Pièces | Plans | Ce qui existe | Priorité |
| -- | ------ | ------ | ----- | ------------- | -------- |
| `INT-01` | Panier du tison : petit, garni d’argile, rabat de peau, sans anse | 1 | 2, 3, 4, 5, 7, 8, 9, 10 | Le panier de cueillette : trop grand, anse haute, ni argile ni rabat | Reçu |
| `INT-02` | Tête d’Awa qui joue | 1 | 2, 3, 5, 8 | Tête du jeu, bouche peinte. Image [`ref-tete-femme-1`](references-assets/ref-tete-femme-1.jpg), coiffure à trancher. Ticket `AVA-1` | P0 |
| `INT-03` | Tête de Tor qui joue, barbe courte | 1 | 3, 5, 8 | Tête du jeu, sans barbe. Image [`ref-tete-homme-1`](references-assets/ref-tete-homme-1.jpg), sans le découpage des yeux et de la bouche | P0 |
| `INT-04` | Tenues usées : tunique en lambeaux, bottes trouées, une semelle décollée | 2 | 5, 6, 7, 8 | Tenues d’hiver, d’été et de voyage, toutes en bon état | P0 |
| `INT-05` | Tuniques déchirées, posées au sol | 2 | 9 | La tenue pliée des réserves : neuve | Reçu |
| `INT-06` | Fagot lié par une corde de fibres | 1 | 4, 9, 10 | Bûche et bois de chauffage, à l’unité | Reçu |
| `INT-07` | Intérieur de hutte : perches liées et peaux tendues | 1 | 2 | Un cône uni | Reçu |
| `INT-08` | Hutte effondrée | 1 | 1 | Trois huttes debout | Reçu |
| `INT-09` | Paroi de falaise, à répéter | 1 | 1, 4 | Gros bloc et rocher de rive | Reçu |

La neige des modèles ne se peint pas : le jeu la pose selon la saison.

Les deux têtes suivent le [contrat du visage](../avatar.md#le-contrat-du-visage) : une tête aux yeux et à la bouche peints ne peut pas servir en gros plan.

## À essayer avec l’existant

À tenter dans le studio avant de payer un modèle.

| Besoin | Plans | À essayer |
| ------ | ----- | --------- |
| Fourrures étendues dans l’ombre | 2 | La peau brute des réserves, agrandie. Le plan la montre floue |
| Sapins enneigés | 1, 3 | Le sapin du jeu en hiver, à la place des arbres d’hiver posés aujourd’hui |
| Foyer presque éteint | 2 | Le foyer du jeu, sans flamme, avec la braise `EFF-01` |
| Bâton pour pousser la braise, brindilles | 2, 5 | Faits par script, comme les autres petites pièces de bois |
| Deux pierres dans les mains de Tor | 8 | La pierre taillée des réserves, réduite |
| Hache | 3 à 10 | La hache de pierre : elle convient |
| Tenue de peau, première partie du voyage | 3, 4 | Les tenues d’hiver des adultes : elles conviennent |
| Bois mort sur la berge | 8 | La souche, ou rien |
| Mains en gros plan | 9 | Les mains du jeu. Si elles sont trop simples de près, des mains détaillées s’ajoutent à la liste |

## Effets du moteur

Rien à commander : ils se codent ici.

| N° | Effet | Plans | Ce qui existe | Priorité |
| -- | ----- | ----- | ------------- | -------- |
| `EFF-01` | Braise : lueur orange, plus ou moins vive, qui éclaire le visage | 2 à 5, 7 à 10 | Flamme et étincelles du feu de camp, trop grandes | P0 |
| `EFF-02` | Torrent et cascades | 4 | L’eau de la rivière, dans la vallée seulement | P0 |
| `EFF-03` | Mince filet de fumée | 1, 2 | La fumée du feu de camp, à affiner | P1 |
| `EFF-04` | Neige qui tombe sur les décors de montagne | 1 | La neige du jeu, dans la vallée seulement | P1 |
| `EFF-05` | Sols des décors : neige, plaques qui fondent, terre sèche, herbe | 1, 3 à 6 | Une couleur unie | P1 |
| `EFF-06` | Buée du souffle | 3 | — | P2 |
| `EFF-07` | Poussière soulevée par les pas | 6 | — | P2 |

## Gestes

| N° | Geste | Qui | Plans | Le plus proche | Priorité |
| -- | ----- | --- | ----- | -------------- | -------- |
| `GES-01` | Tenir le panier à deux mains contre soi, debout, en marche et à genoux | Awa | 2 à 5, 7, 8 | Le panier pend à une main | P0 |
| `GES-02` | À genoux, faire glisser la braise avec un bâton, puis rabattre la peau | Awa | 2 | À genoux, immobile | P0 |
| `GES-03` | Souffler sur la braise, trois fois | Awa | 5 | À genoux, immobile | P0 |
| `GES-04` | Accroupi, tendre une brindille | Tor | 5 | Accroupi, regarde autour | P0 |
| `GES-05` | Se retourner et tendre la main | Tor | 4 | — | P0 |
| `GES-06` | Accroupi, boire dans sa main, puis frapper deux pierres | Tor | 8 | Accroupi, regarde autour | P0 |
| `GES-07` | Descendre prudemment, en testant les pierres | Awa et Tor | 4 | Marche normale | P1 |
| `GES-08` | Assis, genoux relevés, puis se lever | Tor | 3 | Assis en tailleur ou au sol | P1 |
| `GES-09` | Arrêter Awa du bras, montrer au loin | Tor | 7, 10 | — | P1 |
| `GES-10` | Poser un objet au sol, mains seules à l’image | Awa et Tor | 9 | Ramasser un objet, joué à l’envers | P1 |

La marche lourde du plan 6 peut partir de la marche blessée, déjà là. Les hochements de tête, les regards et les expressions relèvent de `AVA-2`.

## Son et parole

Le projet n’a aucun son. Rien n’est lu par le jeu ni par le studio.

- **Voix :** deux répliques de Tor, plans 3 et 8. Elles attendent le [lexique de la langue](scenario.md), pas encore écrit.
- **Ambiances :** vent fort puis faible, torrent, insectes du soir, cigales, rivière calme.
- **Bruits :** crépitement de braise, respiration et souffles d’Awa, pas dans la neige et sur la terre, choc de deux pierres, herbe et cuir sec.
- **Musique :** une première note au plan 7, qui monte jusqu’au jeu au plan 10. Silence avant.

## Plan par plan

| Plan | Modèles | Effets | Gestes | Le décor suffit ? |
| ---- | ------- | ------ | ------ | ----------------- |
| 1 | `INT-08`, `INT-09` | `EFF-03`, `EFF-04`, `EFF-05` | — | Non : ni falaises, ni ruines, ni sapins |
| 2 | `INT-01`, `INT-02`, `INT-07` | `EFF-01`, `EFF-03` | `GES-01`, `GES-02` | Non : un cône uni |
| 3 | `INT-01`, `INT-02`, `INT-03` | `EFF-01`, `EFF-05`, `EFF-06` | `GES-01`, `GES-08` | Presque : mettre des sapins |
| 4 | `INT-01`, `INT-06`, `INT-09` | `EFF-01`, `EFF-02`, `EFF-05` | `GES-01`, `GES-05`, `GES-07` | Non : pas d’eau |
| 5 | `INT-01` à `INT-04` | `EFF-01`, `EFF-05` | `GES-01`, `GES-03`, `GES-04` | Oui, le sol à part |
| 6 | `INT-04` | `EFF-05`, `EFF-07` | — | Presque : herbes sèches au premier plan |
| 7 | `INT-01`, `INT-04` | `EFF-01` | `GES-01`, `GES-09` | Oui, la Combe |
| 8 | `INT-01` à `INT-04` | `EFF-01` | `GES-01`, `GES-06` | Oui, la Combe |
| 9 | `INT-01`, `INT-05`, `INT-06` | `EFF-01` | `GES-10` | Oui, la Combe |
| 10 | `INT-01`, `INT-06` | `EFF-01` | `GES-09` | Oui, la Combe |

## Ce que le studio doit savoir faire

Même avec tous les modèles, il manque dans l’outil :

- choisir la tenue d’un acteur par plan. Aujourd’hui, Awa et Tor traversent la neige en sous-vêtements ;
- mettre d’autres objets en main ou sur le dos que le panier et la hache ;
- poser une braise ou une fumée dans un décor ;
- les transitions, les sous-titres et le son.

## Ordre proposé

1. **Sans rien commander :** les tenues au choix dans le studio, `EFF-01`, les sapins, les gestes déjà là. L’intro devient lisible.
2. **`INT-01`**, avec `GES-01`. C’est le fil de l’histoire.
3. **`INT-02`** seule, pour essai, avant de payer `INT-03`.
4. **`INT-04` et `INT-05`** ensemble : ce sont les mêmes tuniques.
5. Le torrent, puis les décors `INT-06` à `INT-09`.
6. Le son, une fois les durées fixées.

## À trancher

- **La tenue au plan 10.** Au plan 9, les deux tuniques sont posées au sol. Au plan 10, les croquis les montrent habillés, de loin. **Avis :** en sous-vêtements au plan 10, comme au début de la partie, car on passe au jeu sans coupe. Il faut alors assouplir la consigne « restent vêtus à l’image ».
