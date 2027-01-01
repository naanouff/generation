# Étape 4 — Spécification

**Statut :** ouverte le 29 déc. 2026, périmètre, année et âges retenus par l’auteur  
**Cadrage :** [cadrage.md](cadrage.md)  
**Roadmap :** [roadmap.md](roadmap.md)  
**GDD :** [gdd/gdd.md](gdd/gdd.md)  
**Systèmes :** [gdd/systemes-par-ere.md](gdd/systemes-par-ere.md)  
**Assets :** [gdd/assets-par-ere.md](gdd/assets-par-ere.md)  
**Dossier :** [blocking/](blocking/README.md)  
**Premier sprint :** [blocking/sprint-partie-qui-dure.md](blocking/sprint-partie-qui-dure.md)

Le GDD est validé. Cette spécification dit ce que l’étape 4 doit rendre jouable, dans quel ordre, et ce qui prouve que cela tient. **Figé** = décidé dans le GDD. **Proposition** = à trancher en jouant.

## Objectif

Jouer avant d’habiller. La maquette s’arrête au premier printemps. À la fin de l’étape 4, la partie continue : le camp grandit, termine le néolithique, saute des générations, et rouvre sur le village.

Tout ce qui est nouveau se joue en volumes gris. La vallée, les habitants et les bâtiments déjà là restent.

## Périmètre

**Figé.** Le néolithique complet, puis le premier saut. Les huit autres ères ne se codent pas dans cette étape.

Cette tranche éprouve les moteurs dont le reste dépend : années, sauvegarde, arbre, passage, crise, mémoire, saut. Si elle ne donne pas envie de continuer, les ères suivantes ne la sauveront pas.

L’étape finie, l’auteur choisit : coder le village en blocking, ou habiller d’abord le néolithique à l’étape 5.

## Les cinq lots

Un lot se joue avant d’ouvrir le suivant. Le détail des systèmes est dans la [liste par ère](gdd/systemes-par-ere.md).

| Lot | Systèmes | Le joueur peut | C’est fini quand |
| --- | -------- | -------------- | ---------------- |
| 1. La partie qui dure | `SO-10`, `SO-11`, `SO-12`, `SO-22`, `SN-10`, `SN-11`, `SN-12` | Passer le printemps, voir naître et grandir, fermer et reprendre | On joue plusieurs années, on ferme le navigateur, on reprend, un enfant est devenu adulte |
| 2. L’arbre et le passage | `SO-13`, `SO-14`, `SO-15`, `SN-09`, `SN-20` | Ouvrir un nœud par le travail, voir ce que l’ère attend | Un nœud s’ouvre par le travail, le palier se tient ou retombe |
| 3. La fin du néolithique | `SN-13`, `SN-14`, `SN-15`, `SN-16`, `SN-17`, `SN-18`, `SN-23` | Accueillir, vêtir, pêcher, soigner, défricher | Quatre habitants vêtus tiennent une année et bâtissent le premier grenier |
| 4. Le premier choix qui reste | `SO-17`, `SO-18`, `SN-24` | Trancher « Le feu qui baisse » | La berge nue se voit encore l’année suivante |
| 5. Le premier saut | `SO-20`, `SO-16` | Retrouver le lieu, des générations plus tard | Les descendants arrivent, une ruine et un récit rappellent la première ère |

```mermaid
flowchart LR
  L1["1. La partie qui dure"] --> L2["2. L’arbre et le passage"] --> L3["3. La fin du néolithique"] --> L4["4. Le premier choix"] --> L5["5. Le premier saut"]
  Foule["Essai de foule<br/>40 puis 300"]:::essai -.-> L1
  L5 --> Choix["Village en blocking,<br/>ou étape 5"]
  classDef essai fill:#e6e6e6,stroke:#777,color:#222,stroke-dasharray:5 3
```

**Essai de foule, à part.** Afficher 40, puis 300 habitants, et mesurer. Il se fait pendant le lot 1, sans attendre. Il ne livre aucune règle, seulement un nombre de silhouettes tenable (`SC-03`).

**Où on en est, 1er janv. 2027.** Lot 1 joué. Lot 2 livré. Lot 3 ouvert : pêche, graines, champ, grenier et tenues livrés ; restent la santé complète et les départs. Lots 4 et 5 à venir. Suivi : [blocking/](blocking/README.md).

## Le temps

**Figé.** Une partie complète vise une dizaine d’heures. Les quatre saisons reviennent, courtes. Le premier chapitre va de la fin de l’été au premier printemps, sans changement.

**Figé.** Après le premier printemps, une année dure 24 jours, 6 par saison.

Le compte tombe juste. Les paliers du GDD demandent 24 années de tenue. À 24 jours d’une minute, cela fait 9 h 36 à vitesse x1. Les années passées à préparer un palier s’y ajoutent ; x2 et x4 les absorbent.

**Figé.** Une année jouée vaut plusieurs années de vie. Une naissance donne un enfant pendant 2 années jouées, un adolescent pendant 1, un adulte pendant 7, puis un ancien, qui meurt de vieillesse entre 2 et 4 années plus tard. L’écran montre la classe d’âge, jamais un chiffre d’années.

## La lignée

**Figé.** Awa et Tor sont la première lignée. Un descendant se reconnaît.

**Ce que la spécification fait apparaître.** À deux, le camp ne peut pas durer seul : les enfants d’Awa et Tor sont frères et sœurs. La deuxième génération demande des gens de passage. Donc :

- **Lot 1 :** seuls des adultes sans parent commun ont un enfant. Au début, c’est le couple de départ.
- **Lot 3 :** l’accueil (`SN-13`) ouvre la génération suivante. Il n’est pas un confort : sans lui, la lignée s’arrête. Sa venue et son choix sont avancés au lot 2, à la demande de l’auteur ; les graines et les bêtes restent au lot 3.
- Le palier de 4 habitants reste atteignable par les naissances seules.

## Ce que le code permet déjà

Lu et essayé le 29 déc. 2026, sur la version 0.2.0, avant le premier palier. Ce qui est fait depuis est dans le [sprint](blocking/sprint-partie-qui-dure.md).

**Prêt.**
- L’état de la partie est une donnée simple. Enregistrée puis relue, elle pèse environ 20 Ko au départ, et la suite se joue à l’identique.
- Les âges, leurs rations et leur travail existent : enfant, adolescent, adulte.
- Les règles de naissance existent, mais elles ne font entrer personne au camp.

**À changer.**
- Le premier jour du printemps termine la partie. Tous les jours suivants sont du printemps.
- Le printemps n’a ni cueillette ni baies : une deuxième année affamerait le camp.
- Le coup de froid n’arrive qu’une fois. Son tirage n’avance pas le hasard : sans correction, il reviendrait le même jour chaque année.
- Les vieux arbres meurent au plus tard le jour 22. Ensuite, plus aucun ne meurt.
- L’image des saisons se lit sur le numéro du jour, comme les règles.
- Seuls deux corps sont créés au chargement, ceux d’Awa et Tor. Une naissance n’a donc ni corps ni croissance à l’écran.
- Le journal vit hors de l’état de la partie. Il faut le sauvegarder avec elle.

## Règles de travail

- La simulation reste dans `src/game/`, sans import `@naanouff/w3dts-*`. Tout rendu 3D passe par w3dts.
- Un comportement commence par un test qui échoue. Une règle vit à un seul endroit. Les chiffres vont dans `src/game/balance.ts`.
- Un système ajouté entre dans la sauvegarde le jour même, avec son test de reprise.
- La vallée intacte se compte dès le lot 1. Ce qui n’est pas compté ne se rattrape pas.
- Aucun anachronisme, même en volume gris : un cube s’appelle « grenier », pas « usine ».
- Chaque lot finit par une partie jouée par l’auteur, et une ligne au journal.

## Interface

Fonctionnelle, sans habillage. Chaque lot ajoute seulement ce qu’il faut pour jouer :

| Lot | À l’écran |
| --- | --------- |
| 1 | Année et saison, reprise de partie, naissance, parents sur la fiche |
| 2 | Arbre, travail compté, palier et durée tenue |
| 3 | Venue de gens de passage, santé et sa cause, tenue portée |
| 4 | Crise en pause, deux options, coût annoncé |
| 5 | Récit du saut, descendance sur la fiche |

## Critères de validation

L’étape 4 est bonne si :

- une partie se tient du premier matin au premier saut, sans outil de test ;
- fermer et reprendre ne change rien à la suite ;
- le joueur sait ce que l’ère attend, et l’atteint par le travail ;
- un choix ancien se voit encore dans la vallée ;
- l’auteur a envie de voir le village.

Le premier critère de la [roadmap](roadmap.md#étape-4--développement-en-blocking) reste le minimum : du camp jusqu’à une première tension de saison.

## Hors étape

- Assets finaux, UI habillée, son du jeu : étape 5. L’intro et son son se préparent à part, dans le [studio](studio.md).
- Équilibrage fin, difficulté, durée réelle des ères : étape 6. Ici, un chiffre doit seulement permettre de jouer.
- Agriculture, troupeau, carte qui grandit et tout le village.
- Générateur de vallées (`SO-23`). La vallée actuelle suffit.
- Bonus du chien (`SO-19`, `SN-21`), équilibre du gibier (`SN-19`), tombes (`SN-22`) : après les cinq lots, si l’ère manque de profondeur.
- Mode à deux.

## Tranché par l’auteur

Le 29 déc. 2026. L’étape 6 peut encore régler les chiffres.

1. **Périmètre :** néolithique complet et premier saut, sans coder le village.
2. **Année :** 24 jours, 6 par saison.
3. **Vie :** 2 années d’enfance, 1 d’adolescence, 7 d’âge adulte.
