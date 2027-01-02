# Sprint — La fin du néolithique (`NEO`)

**Statut :** ouvert, `NEO-1` à `NEO-8` livrés, les quatre derniers à juger par l’auteur en jouant  
**Date :** 2026-12-30  
**Branche :** `feature/etape-4-blocking`  
**Étape :** 4, lot 3

Spécification : [../etape-4.md](../etape-4.md).  
Systèmes : [../gdd/systemes-par-ere.md](../gdd/systemes-par-ere.md) — `SN-13`, `SN-14`, `SN-15`, `SN-16`, `SN-17`, `SN-18`, `SN-23`.  
Règles : [GDD, néolithique](../gdd/gdd.md#6-néolithique-jouable) et [arbre](../gdd/gdd.md#néolithique).

**Figé** = décidé dans le GDD ou la spécification. **Proposition** = à trancher en jouant.

## Pourquoi maintenant

L’objectif de 4 habitants se tient, puis le jeu n’a plus rien à demander. Ce lot donne une fin à l’ère : le premier grenier.

**Fini quand** (figé) : quatre habitants vêtus tiennent une année et bâtissent le premier grenier.

« Vêtus » sert à juger le lot. Ce n’est pas une condition de plus pour le joueur : le GDD demande 4 habitants, une année, et l’ouvrage.

## Paliers

| Palier | Contenu | Systèmes | Taille | État |
| ------ | ------- | -------- | ------ | ---- |
| `NEO-1` Pêche | Un savoir, un poste sur la berge, un poisson | `SN-18` | Moyen | **Livré** |
| `NEO-2` Graines et terre défrichée | Les gens de passage laissent des graines. On ouvre une terre | `SN-13`, `SN-17` | Moyen | **Livré** |
| `NEO-3` Champ et grenier | L’ouvrage qui ferme l’ère, sa carte et son récit | `SN-23` | Petit | **Livré** |
| `NEO-4` Tenues qui se voient et s’usent | Le corps vêtu, l’usure, la chaleur par matière | `SN-16` | Petit | **Livré** |
| `NEO-5` Santé complète | Fatigue, repas variés, trois maladies, soin | `SN-15` | Gros | Livré en trois temps, à juger en jouant |
| `NEO-6` Départs | On quitte une vie trop dure, après un avertissement | `SN-14` | Petit | Livré, à juger en jouant |
| `NEO-7` Le feu qui baisse | La crise de l’ère, ses deux options et leur trace | `SO-17`, `SO-18`, `SN-24` | Moyen | Livré, à juger en jouant |
| `NEO-8` Finitions | Ce qui manque encore à l’écran, et les lignes de récit | `SN-13`, `SN-17`, `SN-23` | Moyen | Livré, à juger en jouant |

```mermaid
flowchart LR
  N1["NEO-1<br/>Pêche"] --> N5["NEO-5<br/>Santé complète"]
  N2["NEO-2<br/>Graines, terre défrichée"] --> N3["NEO-3<br/>Champ et grenier"]
  N4["NEO-4<br/>Tenues"]
  N5 --> N6["NEO-6<br/>Départs"]
```

**L’ordre, retenu par l’auteur.** Ce qui récompense d’abord, ce qui pèse ensuite. L’auteur a demandé de la récompense, et le grenier donne un but dès le troisième palier. La santé vient après la pêche : on ne peut pas demander des repas variés avant d’offrir un aliment de plus.

Une partie peut se jouer après `NEO-3`, avant que la santé ne durcisse la vie.

**La suite**, `NEO-5` à `NEO-8`, avance avec l’accueil et l’intro dans un seul chantier. L’ordre est dans [sprint-ouverture.md](sprint-ouverture.md#lordre).

## `NEO-1` Pêche

**Figé.** Le savoir demande la Chasse à l’arc. Il s’ouvre avec des os gardés et des journées passées à la berge. Le poisson se sèche comme la viande. La prise varie avec la saison.

**Propositions.**

| Règle | Chiffre |
| ----- | ------- |
| S’ouvre après | 8 bêtes à os abattues (lièvre, biche, sanglier) et 6 journées à la berge |
| Prise par journée | 3 poissons au printemps et en été, 2 en automne, 1 en hiver, sous la glace |
| Un poisson | 1,2 ration. Se gâte de 10 % par jour, plus vite que la viande |
| Poste | Sur la rive du camp, sans rien bâtir. Il se dresse seul quand le savoir s’ouvre |

- **Les os** se comptent, comme les peaux au début. Pas de stock ni de tas : rien d’autre ne s’en sert dans cette ère.
- **Les journées à la berge** sont celles du métier Eau à la rivière, et celles passées à chasser le canard. Sans le canard, un camp qui a bâti son puits n’irait plus à la berge et ne pourrait jamais ouvrir ce savoir.
- **Pas d’épuisement.** « L’état de l’eau » ne joue pas : rien ne la souille avant les mines.

### Ce qui est livré

- **Savoir** dans le panneau Objectif, avec ses deux jauges. Le métier Pêche apparaît quand il s’ouvre.
- **Poste** au coude de la rivière, côté camp. On y pêche à la canne, face à l’eau.
- **Poisson** : compté en haut, posé dans son panier au camp, mangé et séché avant tout le reste, car il se gâte le plus vite.
- **Barre du haut** : elle passait sur deux lignes à 1280 pixels. Elle ne montre plus que les aliments et les peaux présents, en nombres entiers. Les six aliments, les peaux et un entrepôt plein tiennent sur une ligne.
- `SAVE_FORMAT` passe à 8. Une partie en cours garde le mérite de sa chasse : chaque peau vaut un os, chaque canard une part de journée à la berge. Un camp qui a déjà beaucoup chassé ouvre donc la Pêche presque tout de suite.
- **Pas encore** : pas de nasse. Rien ne pend à la ligne quand on ferre.
- Règles : [`harvesting.ts`](../../src/game/systems/harvesting.ts) pour la prise, [`knowledge.ts`](../../src/game/model/knowledge.ts) pour les seuils.

**Simulation, 24 graines, huit années, un joueur ordinaire :**

| | Sans pêcher | En pêchant |
| --- | --- | --- |
| Parties perdues | 1 | 0 |
| Objectif tenu, en moyenne | An 4 | An 4 |
| Rations au premier jour du printemps | 16,7 | 19,8 |
| Santé la plus basse de l’hiver, en moyenne | 81 | 72 |
| Habitants à la fin | 7,7 | 8,5 |

Un tiers des rations environ vient de la rivière. La santé plus basse de l’hiver reste à surveiller : le camp est plus peuplé, et ce joueur envoie pêcher pendant les coups de froid.

**À juger en jouant.** La Pêche s’ouvre en l’an 1 dans 11 parties sur 24, donc parfois avant le premier hiver. En hiver, elle ne donne qu’un poisson par journée.

Contrôlé dans le jeu avec une sauvegarde au format 7.

## Corrections après la partie de l’auteur

L’auteur a joué jusqu’au jour 155, en l’an 7, à 12 habitants. Son journal montre trois défauts, et il fait quatre remarques. Tout est corrigé.

**Ses remarques.**

- **Entrepôt** : trois panneaux flottaient et le mur du fond était ouvert. Le modèle est refermé.
- **Atelier de couture** : la Couture a son ouvrage. Il se bâtit pour 10 bois et 3 journées, une fois le savoir Peaux acquis. Ce savoir offre le cadre à peaux, pas l’atelier.
- **Pêche** : une canne avec sa ligne et son bouchon, et un geste. On attend, on ferre, on repose. Les pêcheurs se rangent le long de la rive.
- **Tenues** : qui a une tenue de peau la porte à l’écran, enfants compris.

**Les défauts.**

| Défaut | Correction |
| ------ | ---------- |
| L’eau et les ateliers se comptaient à minuit, selon le métier tenu à cette heure. Changer de poste le soir donnait deux journées, ou en perdait une | Ils se comptent au fil des heures de travail, comme la cueillette et le bois |
| Aucune alerte avant la soif | Quand la réserve ne suffit plus pour le soir, l’eau passe au rouge en haut de l’écran et le journal l’écrit |
| Deux causes fausses : « aucune peau grattée » avec 15 peaux en réserve, et « surtout faim » pour qui sortait de la soif | La première disparaît avec le compte par heures. Pour la seconde, la blessure la plus légère guérit d’abord : la cause affichée reste ce qui a vraiment blessé |

**Partie en cours.** `SAVE_FORMAT` passe à 9. Qui cousait redevient libre : il faut bâtir l’atelier. Les tenues déjà portées restent.

**Simulation, 24 graines, huit années, le même joueur ordinaire en pêchant :** l’équilibre ne bouge pas. Aucune partie perdue, objectif tenu en l’an 4, 19,8 rations au printemps, santé la plus basse de l’hiver à 72, 8,6 habitants à la fin. Ce joueur ne change de métier qu’au matin : la mesure ne dit rien de qui en change le soir.

Contrôlé dans le jeu : pêcheurs, tenues, atelier, entrepôt, eau en rouge.

### Seconde passe

**Ses remarques.**

- **Entrepôt** : le stock se voit contre ses murs. Bois à gauche, pierre à droite, un panier par aliment. Sa fiche en donne le détail. Les peaux et l’eau restent dans leurs réserves au camp.
- **Poissons** : huit nagent dans la rivière, loin du gué. Ils sautent de temps en temps et disparaissent sous la glace. Ils sont là pour l’œil : la prise ne dépend pas d’eux.
- **Caméra** : elle ne passe plus sous le sol, s’approche jusqu’à 5 m et ne quitte plus la vallée. On se déplace avec `ZQSD` ou les flèches, on tourne avec `A` et `E`, `Début` ramène au camp.
- **Hutte la nuit** : qui s’arrêtait contre la hutte, à côté de la porte, passait pour déjà couché et restait dehors. Il entre maintenant. Une hutte garde 3 places : au-delà, on dort près du feu.
- **Visages** : le trou au front de l’adolescente est refermé, un plus petit à la tempe de l’homme adulte aussi. Outil : [`repair-heads.py`](../../scripts/repair-heads.py).

**Pluie.** Chaque feuille tombée faisait recalculer toute la vallée, et les flaques se découpaient en une seule image. Le sol ne se calcule plus qu’une fois, et les flaques se posent sur plusieurs images.

**Foule.** Chaque porteur d’outil faisait recalculer toute la vallée deux fois par image. Il ne recalcule plus que son bras.

**Mesures**, en 3840 × 2160, en millisecondes par image. Ancienne et nouvelle version mesurées l’une après l’autre, 12 secondes chacune.

| Camp | Image médiane, avant → après | 95 % des images sous | Pire image |
| ---- | ---------------------------- | -------------------- | ---------- |
| 12 habitants, pluie d’automne | 13 → 12 | 17 → 15 | 40 → 21 |
| 6 habitants, 100 foyers posés | 12 → 11 | 16 → 14 | 32 → 22 |
| 50 habitants, 50 ouvrages, pluie | 41 → 25 | 114 → 37 | 169 → 172 |
| 100 habitants | 50 → 39 | 187 → 50 | 226 → 206 |

À 50 habitants et plus, une image isolée de 170 à 200 ms reste, sans cause unique trouvée. Les ouvrages posés coûtent peu, les habitants coûtent cher.

### Troisième passe

**Flou du lointain.** Plein à 6 m de recul et moins, nul à partir de 13 m. Le point visé et ses alentours restent nets, à 20 % de la distance près. Un personnage net ne bave pas sur le fond.

**Flou de mouvement.** Il suit la caméra seule : les habitants et les bêtes n’en laissent pas. La traînée vaut un soixantième de seconde, 3 % de la hauteur de l’image au plus. Un saut de caméra n’en fait pas.

**Réglages.** Une case pour chacun, dans Graphismes, cochée au départ.

**Pastilles.** Elles étaient posées au-dessus des panneaux. Elles passent dessous, comme la fiche d’un habitant.

**Coût.** En 4K, le panneau d’essai tient ses 30 images par seconde avec ou sans les flous. Il est plafonné à 30 : le coût exact reste à lire sur la machine de l’auteur.

**Propositions**, à juger en jouant : la force des deux flous et les distances 6 et 13 m.

### Quatrième passe

**Nuit dans la hutte.** À minuit, qui a une place dans une hutte y dort, où qu’il soit resté. Avant minuit, il rentre à pied comme avant. La règle du jeu le tenait déjà au chaud ; l’image la rejoint. Une partie rouverte après minuit suit la même règle : elle posait tout le monde dehors.

Le blocage vu par l’auteur, deux bûcherons immobiles près de leur arbre à 01:10, n’a pas été reproduit en 41 soirées de jeu à la vitesse la plus rapide. Sa cause reste inconnue. S’il revient, il se verra entre 19 h et minuit.

**Nuit de brume.** La lueur du feu ne faiblissait pas avec la distance : toute la vallée virait à l’orange. Elle s’arrête maintenant à 14 m du foyer.

**Écran d’accueil.** Ses styles arrivaient avec le code du jeu. Ils se chargent maintenant avant tout affichage. Leur préparation lisait tout le dépôt, modèles 3D compris : environ 30 secondes au premier lancement de `pnpm dev`, 3 désormais.

**Partie neuve.** Commencée après une autre, elle pouvait garder à l’écran l’année de la précédente.

**Portée du feu.** Un feu éteint ne montrait rien une fois choisi. Il montre maintenant où il chaufferait, en bleu gris. Allumé, il garde son dégradé. Un test suit toute la chaîne : le feu bâti, le clic, la couleur du sol et de l’herbe, chaque saison, la partie rouverte.

**Poste de pêche.** Il se dresse les pieds dans l’eau, au bord de la rive du camp, en aval du gué. Les pêcheurs restent sur la berge, à côté. Dans une partie déjà commencée, le poste quitte l’herbe pour la rivière à la reprise.

**Contour de la terre défrichée.** La terre se teinte au survol et prend un contour une fois choisie, chantier ou terre finie. Le contour est tendu à hauteur de piquet, au-dessus de l’herbe.

## `NEO-2` Graines et terre défrichée

**Figé.** Les céréales n’ont pas d’ancêtre sauvage dans la vallée. Des gens de passage apportent les premières graines. Leur venue est certaine ; les accueillir reste un choix. Défricher demande la Pierre polie.

### Graines

**Retenu par l’auteur : une troisième réponse à la question de l’été.** « Partager un repas » coûte 5 rations. Les gens repartent et laissent un sac de graines. Ceux qu’on accueille en apportent aussi.

Sans elle, un camp aux huttes pleines ne pourrait pas finir l’ère. L’auteur a déjà connu ce blocage avec l’objectif de 4 habitants.

- Un seul sac suffit. Il ne se mange pas et ne se gâte pas.
- Une partie en cours reçoit ses graines à la prochaine venue.
- Les bêtes qu’ils peuvent amener attendent l’Élevage, au village.

### Terre défrichée

| Règle | Proposition |
| ----- | ----------- |
| Où | Le joueur choisit, sur la rive du camp, un rond de 4 m de rayon, à plat |
| Travail | 6 journées du métier Construction, sans matière |
| Arbres et buissons dessous | Abattus d’abord. Leur bois va à la réserve, et la vallée les compte |
| Rochers | Interdits : le rond n’en couvre aucun |
| Ensuite | Plus rien n’y repousse |

Un arbre interdit toujours de bâtir à sa place. La terre à défricher est le premier chantier qui fait l’inverse.

**Ajouté en codant (propositions).**

- Une seule terre par camp, à 26 m du foyer au plus.
- Une plante tombe à chaque demi-journée de travail, la plus proche du centre d’abord. Le reste tombe à la fin.
- Le bois qui ne tient pas dans la réserve est perdu.
- On marche sur la terre. Elle peut couvrir un lieu de travail du camp, mais aucune construction.

### Ce qui est livré

- **Question de l’été** : elle dit que le sac de graines est à prendre. « Partager un repas » est grisé sous 5 rations, et ne se propose plus une fois les graines reçues.
- **Graines** : une carte, une ligne au journal, un signe en haut de l’écran. La barre du haut tient toujours sur une ligne à 1280 pixels.
- **Terre** : une rubrique « Terres » dans la barre de construction. Des piquets bornent le rond, dorés si l’endroit convient, rouges sinon.
- **Avant de valider**, le jeu dit ce qui disparaîtra : arbres, buissons à baies, carottes, champignons, nids.
- **Pendant le travail**, la terre nue gagne du centre vers les piquets.
- **Refus expliqué** : pour tous les ouvrages, le jeu dit maintenant pourquoi un endroit ne convient pas.
- **Suite** : le panneau Objectif et la fiche de la terre disent ce qu’il manque au premier champ. Le champ lui-même vient avec `NEO-3`.
- `SAVE_FORMAT` passe à 10. Une partie en cours reprend sans graines.
- **Pas encore** : pas de sac posé au camp, pas de souches, et les gens de passage ne se voient pas arriver.
- Règles : [`clearing.ts`](../../src/game/systems/clearing.ts) et [`visitors.ts`](../../src/game/systems/visitors.ts).

**Simulation, 24 graines, huit années, le même joueur ordinaire en pêchant :**

| | Sans défricher | Au plus près du foyer | Loin des plantes à manger |
| --- | --- | --- | --- |
| Parties perdues | 0 | 0 | 0 |
| Terre ouverte | — | An 3 ou 4 | An 3 ou 4 |
| Morts, sur les 24 parties | 20 | 55 | 18 |
| Rations au premier jour du printemps | 19,8 | 16,1 | 18,9 |
| Habitants à la fin | 8,6 | 7,7 | 8,7 |

Mesuré juste avant que la terre puisse couvrir un lieu de travail du camp. Les graines arrivent en l’an 2 dans toutes les parties. Ce joueur garde toujours une place libre en été : il accueille, et n’a jamais eu à partager de repas.

**L’endroit compte plus que le travail.** Les six journées ne coûtent presque rien. Un buisson, un nid et cinq carottes perdus coûtent cher. C’est pourquoi le jeu le dit avant de valider.

**À juger en jouant.** Les rayons de 4 m et de 26 m, les 5 rations, et le prix d’un mauvais endroit.

Contrôlé dans le jeu avec une sauvegarde au format 9 : question, repas partagé, choix de la terre, travail, fiche.

## `NEO-3` Champ et grenier

**Figé.** Dernier nœud de l’ère. Il demande Pierre polie, Cueillette et Hutte, une terre défrichée et des graines. Il coûte du bois, de la pierre et de la nourriture.

**Propositions.**

| Ouvrage | Coût | Travail | Effet |
| ------- | ---- | ------- | ----- |
| Semer le champ | Le sac de graines | 2 journées, au printemps ou en automne | Un champ semé. Le grenier peut commencer |
| Grenier sur poteaux | 30 bois, 12 pierres, 20 rations | 8 journées | 80 places de nourriture, avarie réduite comme à l’entrepôt |

- Les 20 rations nourrissent le chantier : elles sont mangées, pas rangées.
- **Ordre libre avec l’objectif.** Le grenier peut se bâtir avant ou après l’année à 4 habitants. L’ère est finie quand les deux sont faits.
- **À la fin** : une carte dit les années passées, qui a vécu là, ce qui a été bâti. Le panneau Objectif dit que le village n’est pas encore dans cette version. La partie continue.
- **Le champ ne donne rien** dans ce lot. Moissonner est l’Agriculture (`SV-01`), hors étape. Le jeu doit le dire, pour que personne n’attende une récolte.

### Ce qui est livré

- **Semer** : un bouton Champ sous Terres. Rien à placer, le champ prend la place de la terre défrichée. S’il ne peut pas commencer, le bouton dit pourquoi : terre, graines, saison.
- **Le sac de graines** : le champ le prend, l’annuler le rend. Les gens de passage n’en proposent pas un second.
- **Grenier** : le bouton est visible dès la Pierre polie, et s’ouvre une fois le champ semé.
- **Les 20 rations** : prises à l’ouverture, l’aliment qui se gâte le plus vite d’abord. Annuler le chantier rend la part qui n’a pas encore été mangée.
- **À l’écran** : les sillons gagnent un huitième du champ à la fois, sur l’image de terre labourée de l’auteur. On marche dans le champ. Le grenier est le modèle de l’auteur.
- **Objectif** montre les deux conditions, chacune avec son conseil. Une nouvelle dit le champ semé, une autre le grenier bâti, puis la carte de fin d’ère. Le journal la garde.
- `SAVE_FORMAT` reste à 10 : rien ne change de forme. Une partie en cours sème dès qu’elle a sa terre et ses graines.
- **Depuis [`NEO-8`](#neo-8-finitions-de-lère)** : le champ porte ses tiges, et le sac de graines se voit au camp.
- Règles : [`buildings.ts`](../../src/game/systems/buildings.ts), [`seeds.ts`](../../src/game/systems/seeds.ts) et [`era.ts`](../../src/game/systems/era.ts).

**Simulation, 24 graines, huit années, un joueur ordinaire qui pêche et défriche loin des plantes à manger :**

| | Sans défricher | Terre et champ | Avec le grenier |
| --- | --- | --- | --- |
| Parties perdues | 0 | 0 | 0 |
| Champ semé | — | An 3 (3 parties) ou 4 (21) | An 3 (3 parties) ou 4 (21) |
| Grenier bâti | — | — | An 4, dans les 24 parties |
| Ère finie | — | — | An 4 (21 parties), 5 (2) ou 6 (1) |
| Morts, sur les 24 parties | 16 | 18 | 5 |
| Rations au premier jour du printemps | 19,7 | 19,2 | 26,9 |
| Habitants à la fin | 8,7 | 8,6 | 9,0 |

**Plus tôt que le repère.** Le repère proposé était entre l’an 5 et l’an 8. Le grenier est bâti l’année où l’objectif se tient : il ne retarde presque jamais la fin de l’ère. Il aide en revanche beaucoup le camp, par ses 80 places et sa conservation.

**À juger en jouant.** Le prix du grenier (30 bois, 12 pierres, 20 rations, 8 journées) et la date de la fin de l’ère.

Contrôlé dans le jeu : semis, pose du grenier, chantier, objectif, carte de fin et reprise.

## `NEO-4` Tenues qui se voient et s’usent

Les tenues existent depuis `ARB-3`. Elles se voient depuis la partie de l’auteur. Il manque l’usure et la matière.

| Règle | Proposition |
| ----- | ----------- |
| Se voir | **Livré** : une tenue de peau par corps, en forme provisoire |
| S’user | Une tenue dure 3 années, puis il faut la recoudre |
| Matière | La chaleur se lit sur la matière. Une seule existe ici : la peau, 8 °C |

- Une partie en cours : chaque tenue déjà portée repart neuve.
- La tenue d’un mort revient au tas, avec son usure.
- Le lin et la laine viendront aux ères suivantes sans toucher à la règle.

### Ce qui est livré

- **Usure** : une tenue se porte 72 jours, soit 3 années de 24 jours. Un jour compte même en été. Au tas, elle ne s’use pas.
- **Fin** : la tenue usée est perdue. Il en faut une neuve, au même prix : 3 peaux. S’il en attend une au tas, elle est mise le soir même.
- **Alerte** : 6 jours avant, soit une saison, la chemise passe au rouge dans la liste des habitants et le journal l’écrit.
- **Fiche** : la chaleur de la tenue, et les jours qu’elle tient encore.
- **Tenue d’un mort** : elle revient au tas le soir suivant, avec son usure. Elle sert avant une neuve. Si le tas est plein, elle prend la place d’une peau brute.
- **Matière** : la chaleur et la durée se lisent dans [`clothing.ts`](../../src/game/model/clothing.ts), une ligne par matière. Règles : [`systems/clothing.ts`](../../src/game/systems/clothing.ts).
- `SAVE_FORMAT` passe à 11. Chaque tenue portée par un vivant repart neuve.

**Simulation, 24 graines, huit années, un joueur ordinaire qui pêche :**

| | Sans tenue | Tenues sans usure | Tenues de 3 ans | Tenues de 2 ans |
| --- | --- | --- | --- | --- |
| Parties perdues | 0 | 0 | 0 | 0 |
| Santé la plus basse de l’hiver, en moyenne | 72 | 84 | 84 | 84 |
| Rations au premier jour du printemps | 19,7 | 18,0 | 17,9 | 18,2 |
| Habitants à la fin | 8,7 | 8,7 | 8,7 | 8,7 |
| Tenues usées, par partie | — | 0 | 11 | 20 |
| Journées de grattage et de couture, par partie | 0 | 30 | 69 | 99 |

L’usure coûte environ 5 journées de travail par an, et rien d’autre : ce joueur remplace à temps, tout le monde reste vêtu en hiver. Les peaux ne manquent pas, il en reste 27 à la fin. Mesuré avant la règle du tas plein.

**À juger en jouant** : la durée de 3 ans, et si l’alerte vient assez tôt.

Contrôlé dans le jeu : reprise d’une partie au format 10, alerte, fiche, tenue perdue.

## `NEO-5` Santé complète

**Figé.** Travail excessif, aliment avarié, diversité, environnement, maladies. Les chiffres se tranchent en jouant.

C’est le plus gros palier. Il touche l’équilibre de toute la partie. Il se livre donc en trois temps, chacun jouable :

**1. Fatigue.** Elle monte en travaillant et descend au repos.

| Règle | Proposition |
| ----- | ----------- |
| Une journée de travail | + 5 (+ 6 au départ) |
| Une journée sans métier | − 30 |
| Une nuit sans faim, ni soif, ni froid | − 4 |
| Au-dessus de 60 | Le travail rend un tiers de moins (moitié au départ) |
| Première année | Aucune fatigue |

Le joueur donne un nombre de gens par métier, jamais un nom. Il ne peut donc pas envoyer quelqu’un se reposer. **Retenu par l’auteur :** quand quelqu’un est sans métier, le jeu fait tourner, et c’est le plus fatigué qui se repose. Garder une personne libre devient un vrai choix.

**Livré, chiffres en proposition.**

- **Règle** : la fatigue suit les heures travaillées. Un enfant ne se fatigue pas. Avec la faim ou la soif, les pertes ne s’ajoutent pas : seule la moitié compte.
- **Relève** : elle se fait à minuit, pendant que le camp dort. Les plus fatigués restent sans métier, les autres gardent leur poste.
- **En journée** : changer un poste ne déplace plus que les gens qu’il faut. Un poste ouvert va au plus reposé, un poste fermé libère le plus fatigué.
- **Écran** : un lit et un chiffre dans la liste, rouge au-dessus de 60. La fiche dit ce que la fatigue coûte. Le journal l’écrit. À partir de 45, si tout le monde a un métier, le panneau Métiers conseille de libérer quelqu’un.
- `SAVE_FORMAT` passe à 12. Une partie en cours repart avec des gens reposés.
- Code : [`fatigue.ts`](../../src/game/systems/fatigue.ts), et `syncJobs`, `rotateJobs` dans [`colony.ts`](../../src/game/colony.ts).

**Simulation, 24 graines, huit années.** « Attentif » laisse une personne libre dès que quelqu’un passe 45. « Ignore » ne laisse jamais personne libre exprès.

| Joueur | Fatigue | Parties perdues | Morts en tout | Rations au printemps |
| --- | --- | --- | --- | --- |
| Ordinaire | Aucune | 0 | 18 | 17,9 |
| Ordinaire, attentif | + 5, un tiers | 1 | 79 | 17,4 |
| Ordinaire, ignore | + 5, un tiers | 2 | 72 | 13,0 |
| Ordinaire, ignore | + 6, moitié | 24 | 67 | 5,9 |
| Prévoyant | Aucune | 0 | 5 | 45,8 |
| Prévoyant, attentif | + 5, un tiers | 0 | 5 | 43,7 |
| Prévoyant, ignore | + 5, un tiers | 0 | 15 | 34,5 |

- **Les chiffres de départ étaient trop durs.** Le joueur qui ignore la fatigue perdait ses 24 parties. D’où + 5 et un tiers.
- **Le critère est tenu** : au plus 2 parties perdues sur 24, pour un maximum de une sur dix.
- **Mais le joueur ordinaire compte quatre fois plus de morts**, presque toutes de faim, même sans personne d’épuisé. Il n’envoie jamais plus de deux personnes à la nourriture, quelle que soit la taille du camp, et n’a plus de marge. Le joueur « prévoyant », ajouté pour vérifier, en envoie selon le nombre de bouches : chez lui, la fatigue ne coûte presque rien.

**À juger en jouant** : la relève se comprend-elle ? Le conseil arrive-t-il assez tôt ? La fatigue fait-elle mourir de faim un camp bien tenu ?

**2. Repas variés.** Le jeu compte les aliments différents mangés sur 6 jours. À partir de 3, la santé remonte plus vite. Avec un seul, elle ne remonte plus. Le séché compte pour un aliment ; il faut donc que l’hiver reste tenable avec lui.

**Livré, chiffres en proposition.**

| Aliments sur 6 jours | Santé rendue chaque nuit |
| --- | --- |
| 3 ou plus | 7,5 |
| 2 | 5, comme avant |
| 1 | 2,5 : ce qu’enlève la faim ordinaire d’une journée. La santé ne remonte pas, et ne baisse pas |

- **Le camp mange ensemble.** Le compte est le même pour tous. Un aliment compte s’il fait au moins un dixième du repas.
- **Première année** : aucun effet. Il faut aussi 6 soirs notés avant qu’un seul aliment pénalise.
- **Inchangé** : on mange toujours d’abord ce qui se gâte le plus vite. Une réserve variée ne fait donc pas un repas varié le soir même.
- **Écran** : l’infobulle du garde-manger donne les aliments mangés et leur effet. Il passe au rouge avec un seul aliment, et le journal l’écrit. La fiche d’un habitant dit l’effet.
- `SAVE_FORMAT` passe à 13. Une partie en cours commence son compte à la reprise.
- Code : [`diet.ts`](../../src/game/systems/diet.ts), [`dietLabels.ts`](../../src/gameView/dietLabels.ts).

**Simulation, 24 graines, huit années**, avec la fatigue et des gens qui se reposent. « Un seul travail » ne rapporte qu’un aliment à la fois : la cueillette, puis la pêche.

| Joueur | Règle | Parties perdues | Morts en tout | Santé la plus basse de l’hiver |
| --- | --- | --- | --- | --- |
| Prévoyant | Sans | 0 | 5 | 85 |
| Prévoyant | Avec | 0 | 4 | 88 |
| Peu de gens à la nourriture | Sans | 0 | 11 | 83 |
| Peu de gens à la nourriture | Avec | 0 | 10 | 87 |
| Un seul travail | Sans | 1 | 7 | 78 |
| Un seul travail | Avec | 1 | 10 | 68 |
| Un seul travail | Aucune santé rendue | 5 | 252 | 45 |

- **L’hiver reste tenable** : le séché s’ajoute aux autres aliments, et le joueur prévoyant en mange trois ou plus 9 jours d’hiver sur 10.
- **« Ne remonte plus » ne veut pas dire « rien ».** La faim de chaque journée use un peu la santé. Ne rien rendre tuait à petit feu : 252 morts.
- « Peu de gens à la nourriture » n’est pas le joueur ordinaire mesuré pour la fatigue : sa dernière personne libre pêche ou cueille, au lieu de tailler la pierre. Les morts des deux tableaux ne se comparent pas.

**À juger en jouant** : voit-on pourquoi la santé stagne ? Varier les métiers de nourriture devient-il un vrai choix ?

**3. Maladies et soin.** Un malade ne travaille pas et perd de la santé.

| Maladie | Vient de | On l’évite en |
| ------- | -------- | ------------- |
| Fièvre | Froid et fatigue | Vêtant, chauffant, laissant du repos |
| Mal de ventre | Réserve qui se gâte beaucoup | Séchant, bâtissant l’entrepôt ou le grenier |
| Langueur | Longtemps le même aliment | Pêchant, cueillant, chassant |

- **Proposition :** 4 jours, 4 points de santé par jour. Un nouveau métier, **Soin**, réduit de moitié la durée et la perte. Une personne soigne jusqu’à 3 malades.
- Pas de contagion : elle vient à la cité (`SC-10`).
- La fiche nomme la maladie et sa cause. Le journal aussi. Une mort garde sa cause.
- Aucune maladie la première année : la première saison ne change pas (figé, maquette).

**Livré, chiffres en proposition.** Le tirage se fait chaque nuit, pour chacun.

| Maladie | Quand on risque | Chance par nuit |
| --- | --- | --- |
| Fièvre | Froid à 50 ou plus | 10 % |
| Fièvre | Fatigue au-dessus de 60 | 10 %, en plus du froid |
| Mal de ventre | Au moins 0,25 ration gâtée par habitant dans la nuit | 8 % |
| Langueur | Un seul aliment depuis 6 jours | 4 % |

- **Malade** : il ne travaille pas et reste couché près du feu. La nuit ne lui rend que ce que la faim ordinaire enlève.
- **Après** : il n’attrape rien pendant 6 jours.
- **Poste** : quelqu’un de libre le remplace. Sinon le poste se ferme, et le malade le retrouve guéri.
- **Soin** : le métier s’ouvre au premier malade, et reste. Il se compte à l’heure. Les plus faibles passent d’abord. Un ancien soigne aussi bien qu’un adulte.
- **Écran** : un visage triste et rouge dans la liste et au-dessus du malade. La fiche dit le mal, sa cause et qui soigne. Le panneau Métiers dit combien sont soignés. Le journal écrit chaque maladie et chaque guérison.
- `SAVE_FORMAT` passe à 14. Une partie en cours repart sans malade.
- Code : [`illness.ts`](../../src/game/systems/illness.ts), [`illnessLabels.ts`](../../src/gameView/illnessLabels.ts).

**Simulation, 24 graines, huit années**, mêmes joueurs que pour les repas.

| Joueur | Maladies | Parties perdues | Morts en tout | Santé la plus basse de l’hiver |
| --- | --- | --- | --- | --- |
| Prévoyant | Sans | 0 | 4 | 88 |
| Prévoyant | Avec | 0 | 4 | 87 |
| Peu de gens à la nourriture | Sans | 0 | 10 | 87 |
| Peu de gens à la nourriture | Avec | 1 | 14 | 87 |
| Peu de gens à la nourriture | Avec, sans jamais soigner | 2 | 17 | 86 |
| Un seul travail | Sans | 1 | 10 | 68 |
| Un seul travail | Avec | 5 | 22 | 63 |
| Un seul travail | Avec, sans jamais soigner | 4 | 52 | 54 |

- **Le critère est tenu** pour un joueur ordinaire : 1 partie perdue sur 24, pour un maximum de une sur dix.
- **Un seul aliment se paie** : ce joueur perd 5 parties sur 24. C’est voulu, mais à surveiller.
- **Le soin compte surtout dans un camp fragile.** Un camp bien tenu a moins d’un jour de maladie par an.
- **Chiffres baissés** : la langueur était à 8 %, elle revenait sans cesse. Le mal de ventre demandait 0,4 ration gâtée, il ne venait presque jamais.

**À juger en jouant** : les maladies sont-elles assez rares ? Le Soin vaut-il une personne ? Le geste de qui soigne est provisoire : il se penche, comme pour ramasser.

**Réglé avant de coder**, relu le 1er janv. 2027 :

- **La fatigue casserait la première saison.** À + 6 par journée, un habitant passe 60 au onzième jour de travail. Awa et Tor travaillent tous les jours et personne ne les relaie : leur travail tomberait de moitié dès l’automne. **Proposition :** la fatigue commence à l’an 2, et une nuit au chaud, le ventre plein, en rend 4. Un camp bien tenu se fatigue alors trois fois moins vite.
- **« Environnement »** est figé dans le GDD, mais aucun des trois temps ne le traite. **Proposition :** dans cette ère, c’est le froid et la chaleur, qui existent déjà. Rien à ajouter.
- **Qui se repose.** Aujourd’hui, `syncJobs` donne les postes aux meilleurs travailleurs d’abord, dans un ordre fixe. Le plus fatigué doit passer en dernier, et le tour ne change qu’au matin : sinon les gens changeraient de poste en pleine journée.
- Chaque temps augmente `SAVE_FORMAT` s’il ajoute une donnée, avec son test de reprise.

## `NEO-6` Départs

**Figé.** On quitte une vie trop dure.

Retenu par l’auteur : jamais Awa ni Tor, et jamais une fin de partie. Le reste est en **proposition**.
- Un adulte dont la santé reste sous 40 pendant 6 jours pense à partir. Une carte le dit, avec la cause. Le joueur a 3 jours pour y répondre.
- S’il part, le journal le note. Sa fiche et sa famille restent connues. Le compte des 4 habitants le retire.
- Awa et Tor ne partent jamais. Un parent d’enfant non plus.
- **Un départ ne termine jamais la partie.** Elle se perd aujourd’hui sous 2 habitants : personne ne part si le camp tomberait à 1.

**Livré, chiffres en proposition.** Le compte se fait chaque nuit, pour chaque adulte.

- **Ajouté au plan : un jour où la santé remonte ne compte pas.** Sans cela, le joueur n’avait aucune chance. Les gens prévenus mangeaient déjà à leur faim, mais on regagne 2,5 à 5 points par jour : impossible de repasser 40 en 3 jours.
- Le compte s’arrête alors sans s’effacer. Il repart de zéro à 40 de santé.
- Avec un seul aliment, la santé ne remonte pas : le compte continue.
- Un malade ne part pas. Le compte reprend à sa guérison.
- Il emporte sa tenue. Son poste va à quelqu’un de libre, sinon il se ferme.
- **Écran** : une carte dit qui, pourquoi, dans combien de jours et quoi faire. Des traces de pas rouges le signalent dans la liste. Sa fiche donne le décompte. Le journal note l’avertissement, le départ, ou le fait qu’il reste.
- Ensuite, la liste et la famille le disent « parti », pas « mort ». Le récit de fin aussi.
- `SAVE_FORMAT` passe à 15.
- Code : [`departures.ts`](../../src/game/systems/departures.ts), [`departureLabels.ts`](../../src/gameView/departureLabels.ts).

**Simulation, 24 graines, huit années.**

| Joueur | Prévenus | Partis | Parties perdues, sans puis avec les départs |
| --- | --- | --- | --- |
| Prévoyant | 1 | 0 | 0, puis 0 |
| Peu de gens à la nourriture | 0 | 0 | 1, puis 1 |
| Un seul aliment | 11 | 7 | 5, puis 5 |
| Un seul aliment et peu de gens à la nourriture | 24 | 23 | 13, puis 10 |

Ces joueurs simulés ne répondent pas à l’avertissement. Un vrai joueur devrait en garder davantage.

**À juger en jouant** : les 3 jours suffisent-ils ? Depuis `NEO-8`, celui qui part s’éloigne à pied au matin.

## `NEO-7` Le feu qui baisse

**Livré, à juger par l’auteur en jouant.** Avancé du lot 4. La crise majeure de l’ère. [GDD](../gdd/gdd.md#néolithique--le-feu-qui-baisse), [récit](../gdd/scenario.md#crise).

**Figé.** En plein coup de froid, le bois manque. Deux options, toutes deux coûteuses. Le coût est annoncé avant le choix. La trace se voit, et reste.

| | Abattre les arbres de la berge | Se serrer dans une seule hutte |
| - | - | - |
| Tout de suite (figé) | Le feu tient, le travail continue. Des heures dehors, dans le grand froid | Le bois dure. Plus personne ne travaille, les vivres baissent |
| Trace (figé) | Une berge nue | Une grande hutte commune, une berge boisée |
| À l’écran (proposition) | Les arbres de la berge tombent, des souches restent, rien n’y repousse | La grande hutte se dresse au camp. Son modèle existe, `N-32` |

**Propositions.**

- **Quand.** Au premier coup de froid, dès l’an 2, où la réserve de bois ne couvre pas les nuits qui restent. Au plus tard à l’an 3, le froid dure assez pour la vider : un joueur prévoyant vit aussi sa crise. En simulation, l’ère finit en l’an 4.
- **Une seule fois par partie.** Cet hiver-là, elle remplace la question « Rationner ou tenir ».
- **Dans les deux cas, le feu passe la nuit** (récit). Personne ne meurt du choix le jour même.
- **Mémoire.** La partie garde la crise, l’option et le jour. Le saut et l’âge du fer liront cette donnée plus tard : rien de plus ne se code ici.
- Sur la berge, les arbres abattus se comptent dans la vallée, comme les autres coupes.

**Fini quand** (figé, lot 4) : la berge nue se voit encore l’année suivante.

**Livré.**

- La veille du froid, une nouvelle dit le bois qui reste et celui qu’il faut. À l’an 3, personne ne sait quand ce froid finira.
- La question met la partie en pause. Sous chaque choix, son prix et sa trace, avec les vrais nombres de la partie.
- **La berge.** 17 arbres en face du camp deviennent des souches. Le bois rentre, dans la limite du stock. Chaque personne en âge de travailler prend froid +15 et fatigue +20.
- **La hutte.** Chacun reste dans la grande hutte, jour et nuit, tant que dure le froid. Le feu brûle au quart. Le soin continue, le reste s’arrête : les vivres baissent, **l’eau aussi**. Chacun retrouve ensuite son métier.
- Si la berge n’a plus assez de bois, ou si personne n’a la force d’y aller, ce choix est grisé et le dit.
- La grande hutte ne loge personne le reste du temps et ne se bâtit pas. Une souche se clique, mais ne se coupe pas.
- Le journal, les moments forts et la sauvegarde gardent la crise. Une partie d’avant se reprend telle quelle.

**Mesuré**, 40 parties simulées par ligne, état 6 jours après la question :

| Choix | Habitants perdus | Santé moyenne | Vivres |
| - | - | - | - |
| Berge, froid +25 (premier réglage) | 7, et deux parties finies | 52 | 20 → 18 |
| **Berge, froid +15 (retenu)** | 1 | 65 | 20 → 18 |
| **Hutte** | 0 | 86 | 20 → 10 |

La question s’est posée dans 32 parties sur 40. Les autres s’étaient arrêtées avant. Elle est venue presque toujours à l’an 2.

**À juger en jouant** : la hutte paraît le choix le plus sûr pour un petit camp. Un camp nombreux y perd plus de vivres et d’eau : avec six personnes, l’eau a manqué avant la fin du froid.

## `NEO-8` Finitions de l’ère

**Livré, à juger par l’auteur en jouant.** Relevé des « pas encore » de ce sprint.

| Manque | Ce qu’on fait |
| ------ | ------------- |
| Le champ semé reste nu | Des pousses, puis des tiges qui sèchent, selon la saison. Toujours pas de récolte, et le jeu le dit |
| Le sac de graines ne se voit pas | Posé près des réserves, jusqu’au semis |
| Une coupe ne laisse rien | Une souche, sur la terre défrichée puis sur la berge |
| Les gens de passage paraissent d’un coup | Ils arrivent à pied du bord de la vallée, et repartent de même |
| Les cartes disent la règle, pas l’histoire | Les lignes de récit du [scénario](../gdd/scenario.md#savoirs-et-objectifs), au-dessus du texte de règle |

Le poisson au bout de la ligne peut attendre.

**Livré.**

- **Le champ.** Des pousses au printemps, des épis en été, des tiges blondes en automne, des chaumes sous la neige. Semé en automne, il passe son premier hiver en herbe. Sans moisson, les grains tombés relèvent au printemps. Sa fiche dit où il en est, et qu’il ne donne pas de récolte. Aucun modèle de céréale n’était reçu : les brins sont une forme provisoire, tracée par le jeu, en attendant `V-01`.
- **Le sac.** Contre les vivres, jusqu’au premier jour de semis. « Aller voir » y mène.
- **Les souches.** Chaque arbre abattu par le défrichage en laisse une. Elles s’arrachent au premier sillon. Celles de la berge restent. Une coupe ordinaire n’en laisse pas.
- **Les gens de passage.** Ils entrent à 7 h par le bord amont de la vallée et marchent jusqu’au feu. **La question se pose à midi**, plus à minuit. Refusés, ils repartent par le même chemin. Accueillis, ils restent sur place, avec le même corps.
- **Les départs.** Un habitant qui quitte le camp s’éloigne de la même façon, le lendemain matin.
- **Les lignes de récit.** Onze, reprises mot pour mot du scénario, en italique au-dessus de la règle. Un test compare les deux textes. Elles ne sont qu’en français : la langue du camp n’est pas affichée.

**Choix fait ici.** La ligne du champ et du grenier se dit quand la terre et les graines sont réunies, dans l’ordre où elles viennent. Dite plus tôt, elle parlerait de ce que le joueur n’a pas.

**À juger en jouant** : la couleur et la hauteur des tiges, et la pause de midi le jour des visiteurs.

## Ce que le code permet déjà

Lu le 30 déc. 2026.

**Prêt.**
- Un savoir s’ajoute avec son travail compté et ses seuils ([`knowledge.ts`](../../src/game/model/knowledge.ts)).
- Un ouvrage s’ajoute avec son coût, sa place, son stockage et le savoir qu’il demande ([`structures.ts`](../../src/game/model/structures.ts)).
- La question de l’été accepte une réponse de plus ([`events.ts`](../../src/game/systems/events.ts)).
- Le séchoir prend une liste d’aliments : le poisson s’y ajoute.

**De la place.** Mesuré sur le vrai relief, au premier jour : 23 ronds de 4 m tiennent sur la rive du camp sans se toucher. Le plus proche est à moins de 9 m du foyer, sans un arbre.

**À changer.**
- Le coût d’un chantier nomme chaque matière. Le grenier demande des rations, quel que soit l’aliment.
- Les métiers se donnent par nombre, dans un ordre fixe. La fatigue demande de faire tourner les gens.
- Les causes de santé sont quatre : faim, soif, froid, chaleur. Les maladies en ajoutent.
- La nourriture perd un peu de volume chaque jour, sans être « avariée ». Le mal de ventre se lira sur cette perte.
- Une personne est vivante ou morte. « Partie » est un troisième cas, que le compte des habitants et la fin de partie doivent connaître.

## À l’écran

| Palier | Ce qui s’ajoute |
| ------ | --------------- |
| `NEO-1` | Le savoir Pêche et ses jauges, un métier, le poisson dans la réserve |
| `NEO-2` | Une troisième réponse, le sac de graines, la terre à choisir |
| `NEO-3` | Le champ, le grenier, la carte de fin d’ère, l’Objectif en deux conditions |
| `NEO-4` | Le corps vêtu, l’état de la tenue sur la fiche et dans la liste |
| `NEO-5` | Fatigue et maladie sur la fiche et dans la liste, le métier Soin |
| `NEO-6` | Une carte d’avertissement, le départ au journal |
| `NEO-7` | La crise en pause, deux options, leur coût, puis leur trace dans la vallée |
| `NEO-8` | Champ, souches, sac, arrivées à pied, lignes de récit |

Tout est en formes provisoires, déjà listées dans les [assets du néolithique](../gdd/assets-par-ere.md#1-néolithique) : `N-19`, `N-20`, `N-22`, `N-26`, `N-27`, `N-28`.

## TDD

Chaque palier commence par un test qui échoue, en anglais.

- fishing opens after enough bones and days at the river bank ;
- a camp that built its well can still open fishing ;
- fish yields less in winter, and dries like meat ;
- sharing a meal leaves seeds even when every hut is full ;
- clearing fells the trees inside, counts them, and nothing sprouts there again ;
- the granary asks for polished stone, cleared land and a sown field ;
- the era ends once the milestone and the granary are both done, in either order ;
- a worn outfit is lost after its years, and a dead person’s outfit returns to the pile ;
- the most tired person rests first when a job is left free ;
- no illness strikes in the first year ;
- a carer shortens an illness, and an ill person does not work ;
- a departure is announced first, is not a death, and never ends the game ;
- fatigue leaves the first year unchanged, and rest turns only at dawn ;
- the crisis strikes once, no later than the third year, even with a full wood pile ;
- both crisis options keep the fire through the night, and both cost something ;
- the felled bank stays bare the following year, and after a save ;
- a plot says beforehand which plants would be lost ;
- a save from format 7 resumes, and each new state survives a save.

Hors TDD : formes au camp et corps vêtus, contrôlés dans `pnpm dev`.

## Mesurer avant de retenir un chiffre

Chaque palier se simule avec le joueur ordinaire des lots 1 et 2, avant et après.

- **`NEO-3`** : en quelle année le grenier est bâti. Repère proposé : entre l’an 5 et l’an 8.
- **`NEO-5`** : parties perdues, et santé la plus basse de l’hiver. Si un joueur ordinaire perd plus d’une partie sur dix à cause de la santé, les chiffres baissent.

## Risques

- **La santé punit la gestion fine.** L’auteur aime régler chaque poste. Faire tourner les gens ne doit pas lui ôter la main. À juger dès le premier temps de `NEO-5`.
- **Trop de lignes à l’écran.** Réglé pour le poisson. Les graines ajouteront un compte : vérifier de nouveau à 1280 pixels.
- **Champ qui déçoit.** Il est semé, et rien n’en sort dans ce lot.

## Hors sprint

- Moissonner, moudre, élever, passer au village : ère suivante.
- Chien, équilibre du gibier, tombes : après les cinq lots.
- Saut de générations : lot 5.
- Contagion, maladies de métier, bien-être : ères suivantes.

## Tranché par l’auteur

Le 30 déc. 2026.

1. **Ordre :** le grenier avant la santé.
2. **Graines :** partager un repas suffit, même sans loger personne.
3. **Fatigue :** le jeu fait tourner les gens, le plus fatigué se repose d’abord.
4. **Départs :** jamais Awa ni Tor, et jamais une fin de partie.
