# Cadrage — Génération

**Titre de travail :** Génération  
**Statut :** définition macro validée, étape 1 en cours  
**Moteur :** [w3dts](https://github.com/naanouff/w3dts)

Ce document fige le jeu à l’échelle macro : identité, cap personnel, piliers, boucle, progression, inspirations, direction artistique et contrainte moteur.

La suite du projet est dans la [roadmap](roadmap.md). Les échanges sont dans le [journal](journal.md). Les idées priorisées sont dans [idees.md](idees.md).

## Cap personnel

C’est d’abord le jeu de son auteur, le jeu ultime. Le critère de réussite n’est pas le marché : c’est le plaisir de jouer.

Conséquences de design :

- Une session doit donner envie de relancer le temps, pas de cocher des tâches.
- La complexité s’ouvre quand elle crée du plaisir, pas quand elle « fait sérieux ».
- Les arbitrages durs existent, mais la partie doit rester désirable : voir le camp vivre, grandir, et se souvenir.
- Si une feature n’amuse pas ce joueur unique, elle attend.

## Identité

**Pitch :** Tu fondes un camp néolithique. Les mêmes familles, le même sol et les mêmes ruines traversent les millénaires. Le camp devient village, cité, capitale, puis porte vers l’orbite. La victoire n’est pas de conquérir la carte : c’est de faire tenir une communauté assez longtemps pour qu’elle change d’ère sans se briser.

**Genre :** jeu de gestion / colony sim, temps réel avec pause. Solo.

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
- **Les besoins changent d’ère.** Au début : faim, froid, abri. Plus tard : travail spécialisé, énergie, savoir, cohésion. Une ère trop avancée pour les institutions de la colonie crée des crises, pas un simple bonus.
- **La chaîne de production est le jeu.** Chaque ère ajoute une transformation de matière. On apprend à faire du pain, du bronze, de l’acier, de l’énergie, puis des modules de lancement.
- **Les événements racontent.** Sécheresse, schisme, découverte, épidémie, contact. Le joueur arbitre. L’histoire de la partie est celle de ces arbitrages.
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

**Session :** une partie longue, sauvegardable. Une ère doit se sentir comme un chapitre.

**Échec :** famine, exode, effondrement social, ou colonie incapable de franchir le seuil d’une ère. L’échec est narratif : la lignée s’arrête. Même une défaite doit laisser une histoire qu’on a envie de rejouer autrement.

**Fin de partie (horizon) :** la colonie devient capable d’un départ hors-monde. Le contenu intergalactique complet reste hors des premières étapes.

## Courbe de progression

Une seule implantation, dont l’échelle visuelle et systémique grandit. Pas de conquête de carte au départ.

- **Néolithique.** Camp, feu, cueillette, chasse, premiers abris, saisons, mortalité.
- **Sédentarisation.** Agriculture, stockage, artisanat, premiers rites, différenciation des métiers.
- **Âge des métaux et de la cité.** Mines, ateliers, murs, savoir écrit, inégalités, institutions.
- **Âge classique puis industriel.** Spécialisation, énergie, pollution, densité, tensions sociales.
- **Âge moderne et spatial.** Science, réseaux, lanceurs. La colonie regarde le ciel.
- **Horizon intergalactique.** Cité orbitale et départ. À traiter après que la boucle terrestre tienne et amuse.

Règle de design : chaque ère réutilise le même lieu et les mêmes familles. Un bâtiment ancien peut devenir ruine, musée, carrière ou fondation. La carte ne se reset pas.

## Gameplay, en systèmes

**Population.** Individus nommés, âges, métiers, liens familiaux simples. Le joueur gère des priorités plus que chaque micro-action. Dans le monde 3D, on les voit aller, porter, travailler.

**Besoins.** Survie d’abord, puis confort, sens et stabilité. Un besoin non couvert réduit le travail et peut déclencher une crise.

**Espace.** Carte locale 3D : relief, eau, bois, pierre, fertilité. Construire transforme le terrain. L’espace manque quand la cité densifie.

**Production.** Stocks visibles, recettes courtes, goulets d’étranglement lisibles. Pas de tableur au premier écran.

**Temps.** Jour, saison, année, génération. La vitesse se règle. La pause est un outil de jeu. La lumière suit le jour et la saison.

**Savoir et culture.** Le progrès vient du travail, de l’observation et de choix collectifs. Deux colonies de même ère peuvent avoir des institutions différentes.

**Menaces.** D’abord nature et pénurie. Plus tard : factions internes, accidents industriels, risques technologiques. Le combat de masse n’est pas le cœur.

Ces systèmes seront spécifiés en détail à l’étape 2, puis maquettés. L’étape 1 n’en fige que le rôle dans le plaisir de jeu.

## Inspirations

- **Banished / Frostpunk :** survie, saisons, arbitrages durs, population fragile.
- **RimWorld :** histoires émergentes via événements et traits, sans copier le ton cynique.
- **Against the Storm / Timberborn :** lisibilité des chaînes, rythme de session, crises périodiques.
- **The Universim :** arc ères, de la préhistoire à l’espace, sur une civilisation que l’on fait grandir. Référence aussi pour une colonie vue en 3D.
- **Anno :** satisfaction des chaînes de production et de la ville qui s’étale.
- **Civilization :** poids des ères et du savoir, sans le 4X comme boucle principale.

Positionnement : plus intime que Civilization, plus long et plus civilisationnel qu’un survival pur, plus ancré dans un lieu que Spore. Filtre final : est-ce que ça donne envie de jouer.

## Direction artistique

**3D stylisée, lisible, PBR simple, lumière qui change d’époque.**

- **Caméra :** vue de gestion 3/4 au-dessus de la vallée. Zoom du camp entier jusqu’aux ateliers. Orbite limitée. Pas de première personne.
- **Formes :** volumes simples, silhouettes fortes, matériaux peu nombreux par ère. Les gens restent petits et reconnaissables à leur métier et à leur charge.
- **Rendu :** pipeline PBR de w3dts, sans viser le photoréalisme. Ombres portées, ciel, feu. Le détail vient du lieu et de la lumière, pas d’une densité de textures.
- **Palette :** terre, ocre, vert sombre et feu au néolithique. Pierre et bronze ensuite. Suie et fer à l’industrie. Verre, lumière froide et nuit électrique plus tard. L’orbite introduit le noir spatial et des accents lumineux, dans le même jeu.
- **Le lieu comme mémoire :** même vallée, même rivière, relief réel. Chaque ère repeint le paysage. Les ruines des ères précédentes restent en volume dans la scène.
- **Assets :** la maquette DA de l’étape 1 peut rester en volumes, terrain et lumière. Les assets finaux n’arrivent qu’à l’étape 5, après le blocking.
- **UI :** overlay 2D par-dessus le canvas 3D. Parchemin et bois au début, puis instruments, puis écrans. L’interface vieillit avec la civilisation. Peu de chrome, beaucoup d’état du monde.
- **Ton :** grave sans être punitif en permanence. L’émerveillement vient du temps qui passe : un enfant du camp voit, des générations plus tard, la première fusée.
- **Son (intention) :** vent, feu, travail manuel, puis machines, puis silence technique et signal. Musique rare, liée aux ères et aux crises.

Pourquoi cette voie : w3dts donne déjà terrain, lumière et volumes. Une 3D stylisée reste lisible en vue de gestion, tient dans un budget web WebGPU, et montre le passage du temps sans changer de moteur à chaque ère.

## Points encore ouverts

- Titre définitif.
- Ton des crises : jusqu’où la partie peut être dure tout en restant désirable.
- Ce qui rend une session amusante pour le joueur unique de ce projet.
