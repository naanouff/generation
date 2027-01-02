# Cadrage — Tison

**Titre :** Tison  
**Statut :** définition macro validée, maquette DA d’étape 1 validée, étape 2 validée, étape 3 close, étape 4 ouverte  
**Moteur :** [w3dts](https://github.com/naanouff/w3dts)

Ce document fige le jeu à l’échelle macro : identité, cap personnel, piliers, boucle, progression, inspirations, direction artistique et contrainte moteur.

La suite du projet est dans la [roadmap](roadmap.md). L’étape en cours est spécifiée dans [etape-3.md](etape-3.md). Le GDD du jeu entier est dans [gdd/gdd.md](gdd/gdd.md). La maquette DA reste dans [mocup/](mocup/README.md). La maquette gameplay reste dans [gameplay/](gameplay/README.md). Le titre et le logo sont dans [identite.md](identite.md). Les échanges sont dans le [journal](journal.md). Les idées priorisées sont dans [idees.md](idees.md).

## Cap personnel

C’est d’abord le jeu de son auteur, le jeu ultime. Le critère de réussite n’est pas le marché : c’est le plaisir de jouer.

Conséquences de design :

- Une session doit donner envie de relancer le temps, pas de cocher des tâches.
- La complexité s’ouvre quand elle crée du plaisir, pas quand elle « fait sérieux ».
- Les arbitrages durs existent, mais la partie doit rester désirable : voir le camp vivre, grandir, et se souvenir.
- Si une feature n’amuse pas ce joueur unique, elle attend.

## Références de l’auteur

Deux références portent le plaisir visé. Les autres inspirations restent secondaires.

**Banished.** Survivre à quelques personnes, puis faire grandir le groupe jusqu’à un village autonome et florissant. Le plaisir vient de la survie, puis de la croissance : plus de monde, et plus de capacité.

**Civilization III, IV et V.** Gérer le territoire, faire évoluer la culture et la technique, tenir une partie sur plusieurs dizaines d’heures. La victoire contre d’autres joueurs intéresse moins.

Ce que le jeu retient :

- un petit groupe fragile qui peut devenir une colonie capable ;
- la satisfaction de voir monter le nombre d’habitants et le niveau de la colonie ;
- le territoire comme sol à organiser, pas comme carte à conquérir ;
- culture et technologie comme évolution longue ;
- une partie longue, solo, centrée sur sa propre civilisation.

Ce que le jeu laisse de côté comme moteur principal :

- la course à la victoire contre des adversaires ;
- le 4X comme boucle de domination.

## Identité

**Titre :** Tison. Un tison garde le feu d’un foyer à l’autre. Détail et logo : [identite.md](identite.md).

**Pitch :** Tu fondes un camp néolithique. Les mêmes familles, le même sol et les mêmes ruines traversent les millénaires. Le camp devient village, cité, capitale, puis porte vers la Lune. On survit d’abord, puis on fait grandir le groupe en nombre et en capacité. En solo, la victoire est de faire tenir sa civilisation jusqu’à la première colonie lunaire. Un mode à deux est nommé dans le GDD, sans règles.

**Genre :** jeu de gestion / colony sim, temps réel avec pause. Solo, jeu de base.

**Support :** web, jouable dans le navigateur. WebGPU requis, car le rendu 3D passe par w3dts.

**Fantaisie centrale :** le joueur ne pilote pas une armée. Il organise des gens, des métiers, des stocks et des choix collectifs. L’intergalactique est l’horizon, pas le tutoriel.

## Contrainte moteur

Tout rendu 3D du jeu passe par **w3dts** (paquets npm `@naanouff/w3dts-*`). Le rendu 3D reste dans cet écosystème.

w3dts est un moteur WebGPU / TypeScript en alpha SDK `0.x` : ECS, PBR, ombres, terrain procédural, végétation, navmesh, agents, particules, audio, input. Les APIs peuvent encore bouger. Le jeu consomme le moteur ; il ne le réécrit pas.

Répartition prévue :

- **Rendu et scène :** `@naanouff/w3dts-core`, loaders GLB, matériaux.
- **Lieu :** `@naanouff/w3dts-terrain` et `@naanouff/w3dts-vegetation` pour la vallée, l’eau, les arbres.
- **Gens dans l’espace :** navmesh et agents pour les trajets ; animation GLB plus tard.
- **Ambiance :** lumières, ciel, particules (feu, fumée, plus tard industrie).
- **Hors moteur :** simulation de colonie, UI 2D, sauvegarde. React et le DOM restent autorisés pour l’interface.

Caméra de jeu : vue de gestion 3/4, zoom du camp à l’atelier, orbite limitée. Pas de première personne. L’isométrie orthographique reste une option de lisibilité.

La maquette DA de l’étape 1 se fait dans cette contrainte : une scène w3dts.

## Piliers

- **Un lieu, une lignée.** Tout se passe sur une implantation. Les décisions anciennes restent visibles : clairière, nécropole, carrière épuisée, première usine, premier pas de tir.
- **Survivre, puis prospérer.** Au début, quelques personnes tiennent contre la faim et le froid. Ensuite, le plaisir est de voir le groupe grandir et le village devenir autonome.
- **Grandir en nombre et en capacité.** Plus d’habitants compte. Plus de savoir-faire, d’outils, de culture et de territoire organisé compte aussi.
- **Les besoins changent d’ère.** Au début : faim, froid, abri. Plus tard : travail spécialisé, énergie, savoir, cohésion. Une ère trop avancée pour les institutions de la colonie crée des crises, pas un simple bonus.
- **La chaîne de production est le jeu.** Chaque ère ajoute une transformation de matière. On apprend à faire du pain, du bronze, de l’acier, de l’énergie, puis des modules de lancement.
- **Culture et technique sur la durée.** L’évolution culturelle et technologique se joue sur toute la partie, une dizaine d’heures, comme une longue partie de civilisation.
- **Les événements racontent.** Sécheresse, disette, découverte, épidémie, contact. Le joueur arbitre. L’histoire de la partie est celle de ces arbitrages.
- **Lisible et agréable à regarder.** Silhouettes 3D claires, caméra de gestion, peu d’UI au début. Le plaisir visuel compte autant que la clarté.

## Boucle de jeu

```mermaid
flowchart LR
  Needs[Besoins de la colonie] --> Assign[Affecter les gens]
  Assign --> Produce[Collecter et transformer]
  Produce --> Build[Construire et stocker]
  Build --> Events[Saisons et evenements]
  Events --> Culture[Lois savoir cohesion]
  Culture --> Era[Passage d ere]
  Era --> Needs
```

**Minute par minute :** observer, prioriser, affecter, construire, réagir à une crise courte.

**Session :** une partie complète d’une dizaine d’heures, sauvegardable. Une ère doit se sentir comme un chapitre. Les années sont compressées après le premier printemps. Chaque passage d’ère saute plusieurs générations.

**Échec :** famine, exode, effondrement social, ou colonie incapable de franchir le seuil d’une ère. L’échec est narratif : la lignée s’arrête. Même une défaite doit laisser une histoire qu’on a envie de rejouer autrement.

**Fin de partie :** la première colonie lunaire. Le contenu intergalactique complet reste hors des premières étapes.

## Courbe de progression

Une seule implantation, dont l’échelle visuelle et systémique grandit. Le territoire se gère : clairière, champs, bois, carrières, puis quartiers. En solo, la carte ne se conquiert pas. Cadre : Europe tempérée.

Neuf ères, détail dans le [GDD](gdd/gdd.md) : néolithique, village agricole, âge des métaux, âge du fer, cité antique, Moyen Âge, époque moderne, âge industriel, âge spatial. Dès l’âge industriel, le joueur choisit une voie vers la Lune : vapeur, pétrole, plasma ou atome.

Règle de design : chaque ère réutilise le même lieu et les mêmes familles. Un bâtiment ancien peut devenir ruine, musée, carrière ou fondation. La carte grandit. Elle ne se reset pas.

## Gameplay, en systèmes

**Population.** Individus nommés, âges, métiers, liens familiaux simples. Le joueur gère des priorités plus que chaque micro-action. Dans le monde 3D, on les voit aller, porter, travailler.

**Besoins.** Survie d’abord, puis confort, sens et stabilité. Un besoin non couvert réduit le travail et peut déclencher une crise.

**Espace.** Carte locale 3D : relief, eau, bois, pierre, fertilité. Construire transforme le terrain. Gérer le territoire, c’est choisir où vivre, cultiver, extraire et plus tard densifier. L’espace manque quand la cité grandit.

**Production.** Stocks visibles, recettes courtes, goulets d’étranglement lisibles. Pas de tableur au premier écran.

**Temps.** Jour, saison, année, génération. La vitesse se règle. La pause est un outil de jeu. La lumière suit le jour et la saison.

**Savoir et culture.** Le progrès vient du travail, de l’observation et de choix collectifs. Deux colonies de même ère peuvent avoir des institutions différentes.

**Menaces.** D’abord nature et pénurie. Plus tard : maladies, accidents industriels, risques technologiques. Le combat de masse n’est pas le cœur.

Ces systèmes seront spécifiés en détail à l’étape 2, puis maquettés. L’étape 1 n’en fige que le rôle dans le plaisir de jeu.

## Inspirations

Références principales : voir [Références de l’auteur](#références-de-lauteur).

- **Banished :** survie d’un petit groupe, croissance vers un village autonome, plaisir du nombre et de la capacité.
- **Civilization III, IV et V :** territoire, culture, technologie, durée de partie. Pas la victoire contre les autres comme cœur.
- **Frostpunk :** saisons et arbitrages durs, en soutien de la survie.
- **RimWorld :** histoires émergentes via événements et traits, sans copier le ton cynique.
- **Against the Storm / Timberborn :** lisibilité des chaînes, crises périodiques.
- **The Universim :** arc ères, de la préhistoire à l’espace, colonie vue en 3D.
- **Anno :** chaînes de production et ville qui s’étale.
- **Univers Nintendo :** direction artistique — coloré, simplifié, non réaliste. Langage visuel seulement.

Positionnement : l’intimité et la croissance de Banished, la durée et l’évolution de Civilization, sur un seul lieu qui traverse les ères. Filtre final : est-ce que ça donne envie de jouer.

## Direction artistique

**3D colorée, simplifiée, lisible, dans l’esprit des univers Nintendo.** Référence de langage visuel seulement : formes claires, couleurs franches, monde accueillant. Aucun personnage, logo ou univers Nintendo n’est repris.

**Cible d’auteur :** les illustrations Gemini de l’étape 1, dans [mocup/illustrations/](mocup/illustrations/README.md). Elles fixent l’ambiance, la palette, les habitants et la vue de colonie.

![Cible : vallée, jour](mocup/illustrations/01-vallee-jour.jpg)

![Cible : même lieu, nuit](mocup/illustrations/02-vallee-nuit.jpg)

![Cible : habitants stylisés](mocup/illustrations/03-planche-personnages.jpg)

![Cible : zoom camp](mocup/illustrations/05-zoom-camp.jpg)

**Réalité runtime :** le jeu est une 3D navigateur sous w3dts. On vise cette cible, en version revue à la baisse : moins de props uniques, végétation plus simple, matériaux légers, détails lisibles en vue de gestion plutôt qu’en planche d’illustration. La couleur, les silhouettes et le camp restent. La densité peinte des images 2D n’est pas le budget du runtime. Captures de la maquette : [mocup/ingame/](mocup/ingame/README.md).

![Maquette w3dts : vue de gestion, jour](mocup/ingame/01-gestion-jour.jpg)

![Maquette w3dts : zoom camp](mocup/ingame/03-camp-jour.jpg)

**Budget visuel retenu :** niveau B lissé des [planches runtime](mocup/illustrations/runtime/README.md). Camp lisible, habitants présents, vallée encore désirable, moins de props, surfaces douces sans facettes low-poly. A reste trop dense. C devient trop pauvre. La densité de `r8` n’est pas le budget.

![Budget B : densité retenue](mocup/illustrations/runtime/r2-niveau-b-jour.jpg)

![Lissage retenu, densité de cette planche écartée](mocup/illustrations/runtime/r8-relance-b-lisse.jpg)

Les assets de `r8` se lisent aussi un par un, sur fond blanc : [mocup/illustrations/assets-r8/](mocup/illustrations/assets-r8/README.md). Ces fiches aident la DA. La maquette porte les GLB `r8` du blocking.

![Fiche r8 : hutte](mocup/illustrations/assets-r8/r8-h1-hutte-gauche.png)

![Fiche r8 : arbre](mocup/illustrations/assets-r8/r8-v1-arbre.png)

- **Caméra :** vue de gestion 3/4 au-dessus de la vallée. Zoom du camp entier jusqu’aux ateliers. Orbite limitée. Pas de première personne.
- **Formes :** volumes simples, silhouettes fortes, peu de détails. Les gens restent petits, colorés, reconnaissables à leur métier et à leur charge.
- **Personnages :** stylisés et simplifiés, dans le même esprit Nintendo que le monde. Corps, vêtements, coiffure et outil restent lisibles. Ce sont des habitants, pas des bonhommes bâton. L’ultra-réalisme n’est pas la voie : pas de peau poreuse, pas de costume hyper-détaillé. Le métier se lit à la silhouette, à la couleur et à l’outil.
- **Rendu :** w3dts, look stylisé. Couleurs plates ou matériaux très simples. Ombres lisibles, ciel clair, feu chaleureux. Le réalisme matière n’est pas l’objectif.
- **Palette :** vive dès le néolithique : verts francs, terre chaude, ciel clair, feu orange. Les ères suivantes restent colorées : pierre et bronze plus saturés, industrie qui garde des accents lisibles, puis lumières froides et accents lumineux plus tard. Le lieu change d’époque sans devenir gris.
- **Une vallée par graine :** chaque partie peut tirer sa région, toujours jouable. Détail : [GDD](gdd/gdd.md), section 4.
- **Le lieu comme mémoire :** même vallée, même rivière, relief simple et lisible. Chaque ère repeint le paysage. Les ruines des ères précédentes restent en volume dans la scène.
- **Assets :** la maquette DA de l’étape 1 porte déjà les GLB `r8` du blocking et les six corps types. Les assets finaux n’arrivent qu’à l’étape 5, après le blocking.
- **UI :** overlay 2D par-dessus le canvas 3D. Formes simples, couleurs claires, peu de chrome. L’interface peut vieillir avec la civilisation sans perdre cette simplicité.
- **Ton :** lumineux et désirable, même quand la survie est tendue. L’émerveillement vient du temps qui passe : un descendant du camp voit, des générations plus tard, la première fusée.
- **Son (intention) :** vent, feu, travail manuel, puis machines, puis silence technique et signal. Musique rare, liée aux ères et aux crises.

Pourquoi cette voie : elle colle au goût de l’auteur, reste lisible en vue de gestion, et tient dans w3dts sans viser le photoréalisme.

## Points encore ouverts

- Ton des crises : jusqu’où la partie peut être dure tout en restant désirable.
- Équilibre précis entre survie Banished et évolution longue Civilization, une fois la boucle jouable.
- Chiffres laissés aux étapes 4 et 6 par le [GDD](gdd/gdd.md), section 17.
