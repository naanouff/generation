# Inventaire de l’intro — La descente

**Statut :** l’intro est montée en entier. Il reste quelques finitions, listées ci-dessous  
**Mis à jour :** 1er janv. 2027  
**Date :** 31 déc. 2026  
**Découpage :** [storyboard.md](storyboard.md#intro--la-descente)  
**Montage :** [studio.md](../studio.md)  
**Prompts et triangles :** [prompts-intro.md](prompts-intro.md)

Ce qui manque pour tourner les dix plans de l’intro. L’inventaire compare les croquis et les notes du storyboard avec les modèles, les gestes et les décors déjà dans le jeu.

**En bref :** les douze modèles sont là, sept effets sur huit, tous les gestes et tout le son. Il reste :

- la buée du souffle au plan 3 (`EFF-06`) ;
- de vraies prises de souffle et de cigales, aujourd’hui calculées, et du cuir et de l’osier au plan 9, remplacés par de l’étoffe ;
- les éclats de pierre au plan 8, et les autres [particules d’impact](../gameplay/particules-impacts.md) ;
- au plan 2, le rabat du panier, qui ne bouge pas : il fait partie du modèle.

**P0** = le plan ne se comprend pas sans. **P1** = nécessaire pour l’image finale. **P2** = finition.

## Modèles à créer

Tous les modèles sont reçus. Les deux têtes qui jouent, `INT-02` et `INT-03`, sont celles des [gros plans](../avatar.md#deux-résolutions). Awa porte le panier du tison à deux mains. Prompts et limites de triangles : [prompts-intro.md](prompts-intro.md), et la [commande des deux têtes](bases-gros-plan.md). « Pièces » compte les modèles.

| N° | Modèle | Pièces | Plans | Ce qui existe | Priorité |
| -- | ------ | ------ | ----- | ------------- | -------- |
| `INT-01` | Panier du tison : petit, garni d’argile, rabat de peau, sans anse | 1 | 2, 3, 4, 5, 7, 8, 9, 10 | Le panier de cueillette : trop grand, anse haute, ni argile ni rabat | Reçu |
| `INT-02` | Tête d’Awa qui joue | 1 | 2, 3, 5, 8 | Tête du jeu, bouche peinte. [Commande](bases-gros-plan.md), ticket `AVA-1` | Reçu |
| `INT-03` | Tête de Tor qui joue, barbe courte | 1 | 3, 5, 8 | Tête du jeu, sans barbe. [Commande](bases-gros-plan.md), refaite le 1er janv. 2027 | Reçu |
| `INT-04` | Tenues usées : tunique en lambeaux, bottes trouées, une semelle décollée | 2 | 5, 6, 7, 8 | Tenues d’hiver, d’été et de voyage, toutes en bon état | Reçu |
| `INT-05` | Tuniques déchirées, posées au sol | 2 | 9 | La tenue pliée des réserves : neuve | Reçu |
| `INT-06` | Fagot lié par une corde de fibres | 1 | 4, 9, 10 | Bûche et bois de chauffage, à l’unité | Reçu |
| `INT-07` | Intérieur de hutte : perches liées et peaux tendues | 1 | 2 | Un cône uni | Reçu |
| `INT-08` | Hutte effondrée | 1 | 1 | Trois huttes debout | Reçu |
| `INT-09` | Paroi de falaise, à répéter | 1 | 1, 4 | Gros bloc et rocher de rive | Reçu |
| `INT-10` à `INT-12` | Peaux étendues au sol : aurochs, cerf, mouton | 3 | 2 | La peau brute des réserves : petite, pliée | Reçu |

La neige des modèles ne se peint pas : le jeu la pose selon la saison.

Les deux têtes suivent le [contrat du visage](../avatar.md#le-contrat-du-visage) : une tête aux yeux et à la bouche peints ne peut pas servir en gros plan.

## Avec l’existant

Ce qui s’est fait dans le studio sans payer de modèle.

| Besoin | Plans | Solution |
| ------ | ----- | --------- |
| Fourrures étendues dans l’ombre | 2 | Fait : huit peaux, `INT-10` à `INT-12` |
| Sapins enneigés | 1, 3 | Fait : le sapin du jeu en hiver |
| Foyer du plan 2 | 2 | Fait : le foyer du jeu, avec des flammes basses, de la fumée et la braise `EFF-01` |
| Bâton pour pousser la braise, brindilles | 2, 5 | Faits par script, comme les autres petites pièces de bois |
| Deux pierres dans les mains de Tor | 8 | Fait : deux galets en main, dans le geste `Shaping_Stone` |
| Hache | 3 à 10 | La hache de pierre : elle convient |
| Tenue de peau, première partie du voyage | 3, 4 | Les tenues d’hiver des adultes : elles conviennent |
| Bois mort sur la berge | 8 | La souche, ou rien |
| Mains en gros plan | 9 | Fait : les mains des gros plans |

## Effets du moteur

Rien à commander : ils se codent ici.

| N° | Effet | Plans | Ce qui existe | Priorité |
| -- | ----- | ----- | ------------- | -------- |
| `EFF-01` | Braise : lueur orange, plus ou moins vive, qui éclaire le visage | 2 à 5, 7 à 10 | Fait : panier posé au sol, panier porté en main et foyer. Seule couleur de l’image jusqu’au plan 10. Elle scintille partout, faiblit au plan 4 et se ranime au plan 5 | P0 |
| `EFF-02` | Torrent et cascades | 4 | Fait : bassins, chutes et embruns | P0 |
| `EFF-03` | Mince filet de fumée | 1, 2 | Fait au plan 1. Au plan 2, le foyer a aussi des flammes basses et quelques étincelles | P1 |
| `EFF-04` | Neige qui tombe sur les décors de montagne | 1 | Fait : tempête de neige, avec des voiles au ras du sol. Le plan 3 est dans la brume, sans neige qui tombe | P1 |
| `EFF-05` | Sols des décors : neige, empreintes, plaques qui fondent, terre battue, graviers, herbe | 1 à 6 | Fait | P1 |
| `EFF-06` | Buée du souffle | 3 | — | P2 |
| `EFF-07` | Poussière soulevée par les pas | 6 | Fait : elle retombe dans le cadre vide | P2 |
| `EFF-08` | Air froid de la hutte : brume au sol, rayon de jour, et chaleur qui tremble au-dessus du feu | 2 | Fait | P1 |

## Gestes

| N° | Geste | Qui | Plans | Le plus proche | Priorité |
| -- | ----- | --- | ----- | -------------- | -------- |
| `GES-01` | Tenir le panier à deux mains contre soi, debout, en marche et à genoux | Awa | 2 à 5, 7, 8 | Fait debout, en marche, et à genoux au plan 5. Au plan 2, le panier est posé | P0 |
| `GES-02` | À genoux, faire glisser la braise avec un bâton, puis rabattre la peau | Awa | 2 | Fait : `Gathering_Ember`. Le rabat ne bouge pas | P0 |
| `GES-03` | Souffler sur la braise, trois fois | Awa | 5 | Fait : trois souffles, le dernier ranime la braise. Les joues ne se gonflent pas : la forme manque | P0 |
| `GES-04` | Accroupi, tendre une brindille | Tor | 5 | Fait : un genou à terre, il donne les brindilles une à une | P0 |
| `GES-05` | Se retourner et tendre la main | Tor | 4 | Fait | P0 |
| `GES-06` | Accroupi, boire dans sa main, puis frapper deux pierres | Tor | 8 | Fait, sans boire : il taille un galet et le regarde, `Shaping_Stone` | P0 |
| `GES-07` | Descendre prudemment, en testant les pierres | Awa et Tor | 4 | Fait en partie : marche normale, puis Awa glisse et se rattrape | P1 |
| `GES-08` | Assis, genoux relevés, puis se lever | Tor | 3 | Fait : il se frotte les mains, frissonne, puis se lève, `Standing_Up` | P1 |
| `GES-09` | Montrer au loin | Tor | 7 | Fait : `Pointing_Ahead`. Il n’arrête plus Awa du bras | P1 |
| `GES-10` | Poser un objet au sol, mains seules à l’image | Awa et Tor | 9 | Fait : `Laying_Load` et `Laying_Basket` | P1 |

Les regards et les expressions sont des clés de visage, posées dans le [studio](../studio.md).

## Son et parole

L’intro a 112 sons, mixés et joués par le studio. Le jeu, lui, est encore muet. Détail : [son.md](../son.md#lintro-plan-par-plan).

- **Voix :** deux répliques de Tor, plans 3 et 8, dans [la langue de la montagne](langue.md), avec les lèvres et les sous-titres.
- **Ambiances :** vent fort puis faible, torrent, insectes du soir, cigales, rivière calme. Les cigales sont calculées.
- **Bruits :** crépitement de braise, respiration et souffles d’Awa, pas dans la neige et sur la terre, choc de deux pierres, objets posés dans l’herbe. Les souffles sont calculés.
- **Musique :** elle illustre chaque plan, avec les seuls instruments du néolithique. Validée par l’auteur : [son.md](../son.md#lintro-plan-par-plan).

## Plan par plan

| Plan | Modèles | Effets | Gestes | Le décor suffit ? |
| ---- | ------- | ------ | ------ | ----------------- |
| 1 | `INT-08`, `INT-09` | `EFF-03`, `EFF-04`, `EFF-05` | — | Oui |
| 2 | `INT-01`, `INT-02`, `INT-07` | `EFF-01`, `EFF-03`, `EFF-08` | `GES-01`, `GES-02` | Oui |
| 3 | `INT-01`, `INT-02`, `INT-03` | `EFF-01`, `EFF-05`, `EFF-06` | `GES-01`, `GES-08` | Oui, la buée à part |
| 4 | `INT-01`, `INT-06`, `INT-09` | `EFF-01`, `EFF-02`, `EFF-05` | `GES-01`, `GES-05`, `GES-07` | Oui |
| 5 | `INT-01` à `INT-04` | `EFF-01`, `EFF-05` | `GES-01`, `GES-03`, `GES-04` | Oui |
| 6 | `INT-04` | `EFF-05`, `EFF-07` | — | Oui |
| 7 | `INT-01`, `INT-04` | `EFF-01` | `GES-01`, `GES-09` | Oui, la crête `overlook` |
| 8 | `INT-01` à `INT-04` | `EFF-01` | `GES-01`, `GES-06` | Oui, la grève `riverbank` |
| 9 | `INT-01`, `INT-05`, `INT-06` | `EFF-01` | `GES-10` | Oui, la Combe |
| 10 | `INT-01`, `INT-06` | `EFF-01` | — | Oui, la Combe |

## À trancher

- **La tenue au plan 10.** Au plan 9, les deux tuniques sont posées au sol. Au plan 10, les croquis les montrent habillés, de loin. **Avis :** en sous-vêtements au plan 10, comme au début de la partie, car on passe au jeu sans coupe. Il faut alors assouplir la consigne « restent vêtus à l’image ».
