# Sprint — La fin du néolithique (`NEO`)

**Statut :** ouvert, `NEO-1` livré  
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
| `NEO-2` Graines et terre défrichée | Les gens de passage laissent des graines. On ouvre une terre | `SN-13`, `SN-17` | Moyen | À faire |
| `NEO-3` Champ et grenier | L’ouvrage qui ferme l’ère, sa carte et son récit | `SN-23` | Petit | À faire |
| `NEO-4` Tenues qui se voient et s’usent | Le corps vêtu, l’usure, la chaleur par matière | `SN-16` | Petit | À faire |
| `NEO-5` Santé complète | Fatigue, repas variés, trois maladies, soin | `SN-15` | Gros | À faire |
| `NEO-6` Départs | On quitte une vie trop dure, après un avertissement | `SN-14` | Petit | À faire |

```mermaid
flowchart LR
  N1["NEO-1<br/>Pêche"] --> N5["NEO-5<br/>Santé complète"]
  N2["NEO-2<br/>Graines, terre défrichée"] --> N3["NEO-3<br/>Champ et grenier"]
  N4["NEO-4<br/>Tenues"]
  N5 --> N6["NEO-6<br/>Départs"]
```

**L’ordre, retenu par l’auteur.** Ce qui récompense d’abord, ce qui pèse ensuite. L’auteur a demandé de la récompense, et le grenier donne un but dès le troisième palier. La santé vient après la pêche : on ne peut pas demander des repas variés avant d’offrir un aliment de plus.

Une partie peut se jouer après `NEO-3`, avant que la santé ne durcisse la vie.

## `NEO-1` Pêche

**Figé.** Le savoir demande la Chasse à l’arc. Il s’ouvre avec des os gardés et des journées passées à la berge. Le poisson se sèche comme la viande. La prise varie avec la saison.

**Propositions.**

| Règle | Chiffre |
| ----- | ------- |
| S’ouvre après | 8 bêtes à os abattues (lièvre, biche, sanglier) et 6 journées à la berge |
| Prise par journée | 3 poissons au printemps et en été, 2 en automne, 1 en hiver, sous la glace |
| Un poisson | 1,2 ration. Se gâte de 10 % par jour, plus vite que la viande |
| Poste | Sur la rive du camp, sans rien bâtir |

- **Les os** se comptent, comme les peaux au début. Pas de stock ni de tas : rien d’autre ne s’en sert dans cette ère.
- **Les journées à la berge** sont celles du métier Eau à la rivière, et celles passées à chasser le canard. Sans le canard, un camp qui a bâti son puits n’irait plus à la berge et ne pourrait jamais ouvrir ce savoir.
- **Pas d’épuisement.** « L’état de l’eau » ne joue pas : rien ne la souille avant les mines.

### Ce qui est livré

- **Savoir** dans le panneau Objectif, avec ses deux jauges. Le métier Pêche apparaît quand il s’ouvre.
- **Poste** au coude de la rivière, côté camp. On y va avec un panier.
- **Poisson** : compté en haut, posé dans son panier au camp, mangé et séché avant tout le reste, car il se gâte le plus vite.
- **Barre du haut** : elle passait sur deux lignes à 1280 pixels. Elle ne montre plus que les aliments et les peaux présents, en nombres entiers. Les six aliments, les peaux et un entrepôt plein tiennent sur une ligne.
- `SAVE_FORMAT` passe à 8. Une partie en cours garde le mérite de sa chasse : chaque peau vaut un os, chaque canard une part de journée à la berge. Un camp qui a déjà beaucoup chassé ouvre donc la Pêche presque tout de suite.
- **Pas encore** : le geste est celui de ramasser. Ni ligne, ni nasse, ni poisson vivant dans la rivière.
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

Aujourd’hui, un arbre interdit de bâtir à sa place. La terre à défricher est le premier chantier qui fait l’inverse.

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

## `NEO-4` Tenues qui se voient et s’usent

Les tenues existent depuis `ARB-3`. Il manque trois choses.

| Règle | Proposition |
| ----- | ----------- |
| Se voir | Un corps vêtu change de couleur, en forme provisoire |
| S’user | Une tenue dure 3 années, puis il faut la recoudre |
| Matière | La chaleur se lit sur la matière. Une seule existe ici : la peau, 8 °C |

- Une partie en cours : chaque tenue déjà portée repart neuve.
- La tenue d’un mort revient au tas, avec son usure.
- Le lin et la laine viendront aux ères suivantes sans toucher à la règle.

## `NEO-5` Santé complète

**Figé.** Travail excessif, aliment avarié, diversité, environnement, maladies. Les chiffres se tranchent en jouant.

C’est le plus gros palier. Il touche l’équilibre de toute la partie. Il se livre donc en trois temps, chacun jouable :

**1. Fatigue.** Elle monte en travaillant et descend au repos.

| Règle | Proposition |
| ----- | ----------- |
| Une journée de travail | + 6 |
| Une journée sans métier | − 30 |
| Au-dessus de 60 | Le travail rend moitié moins, comme avec la faim |

Le joueur donne un nombre de gens par métier, jamais un nom. Il ne peut donc pas envoyer quelqu’un se reposer. **Retenu par l’auteur :** quand quelqu’un est sans métier, le jeu fait tourner, et c’est le plus fatigué qui se repose. Garder une personne libre devient un vrai choix.

**2. Repas variés.** Le jeu compte les aliments différents mangés sur 6 jours. À partir de 3, la santé remonte plus vite. Avec un seul, elle ne remonte plus. Le séché compte pour un aliment ; il faut donc que l’hiver reste tenable avec lui.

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

## `NEO-6` Départs

**Figé.** On quitte une vie trop dure.

Retenu par l’auteur : jamais Awa ni Tor, et jamais une fin de partie. Le reste est en **proposition**.
- Un adulte dont la santé reste sous 40 pendant 6 jours pense à partir. Une carte le dit, avec la cause. Le joueur a 3 jours pour y répondre.
- S’il part, le journal le note. Sa fiche et sa famille restent connues. Le compte des 4 habitants le retire.
- Awa et Tor ne partent jamais. Un parent d’enfant non plus.
- **Un départ ne termine jamais la partie.** Elle se perd aujourd’hui sous 2 habitants : personne ne part si le camp tomberait à 1.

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
| `NEO-4` | Le corps vêtu, l’état de la tenue sur la fiche |
| `NEO-5` | Fatigue et maladie sur la fiche et dans la liste, le métier Soin |
| `NEO-6` | Une carte d’avertissement, le départ au journal |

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
- Crise « Le feu qui baisse » : lot 4. Saut de générations : lot 5.
- Contagion, maladies de métier, bien-être : ères suivantes.

## Tranché par l’auteur

Le 30 déc. 2026.

1. **Ordre :** le grenier avant la santé.
2. **Graines :** partager un repas suffit, même sans loger personne.
3. **Fatigue :** le jeu fait tourner les gens, le plus fatigué se repose d’abord.
4. **Départs :** jamais Awa ni Tor, et jamais une fin de partie.
