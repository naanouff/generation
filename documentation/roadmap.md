# Roadmap — Tison

Cadrage : [cadrage.md](cadrage.md). Idées : [idees.md](idees.md). Journal : [journal.md](journal.md).

Chaque étape a un livrable relisable ou jouable, et un critère de plaisir. On passe à la suivante quand l’étape actuelle tient.

```mermaid
flowchart TD
  E1[Etape1 Definition spec maquette DA]
  E2[Etape2 Spec et maquette gameplay]
  E3[Etape3 Game design document]
  E4[Etape4 Developpement blocking]
  E5[Etape5 Assets 3D et 2D]
  E6[Etape6 Tests et equilibrage]
  E1 --> E2 --> E3 --> E4 --> E5 --> E6
```

**Maintenant :** étape 4, développement en blocking. Spécification : [etape-4.md](etape-4.md). Lot 1 joué : la partie qui dure. Lot 2 livré : l’arbre et le passage. Lot 3 ouvert : la fin du néolithique. À côté, l’intro est montée dans le [studio de cut scenes](studio.md). Prochain chantier proposé : finir l’ère, jouer l’intro dans le jeu et refaire l’accueil, [blocking/sprint-ouverture.md](blocking/sprint-ouverture.md). Branche `feature/etape-4-blocking`. État courant : [README.md](README.md).

## Étape 1 — Définition, spécification, maquette DA

**Objectif :** figer le jeu sur le papier, puis montrer à quoi ressemblent la vallée, le camp, la lumière et la caméra.

**Livrables :**

- Définition macro : [cadrage.md](cadrage.md) — fait.
- Règles de dépôt, journal et backlog d’idées — fait.
- Spécification d’étape 1 : [etape-1.md](etape-1.md) — fait.
- Dossier des maquettes : [mocup/](mocup/README.md) — fait.
- Cible DA et budget runtime B lissé : [mocup/illustrations/](mocup/illustrations/README.md) — fait.
- Captures de la maquette : [mocup/ingame/](mocup/ingame/README.md) — fait.

![Maquette w3dts : vue de gestion, jour](mocup/ingame/01-gestion-jour.jpg)

- Cible peinte : [mocup/illustrations/](mocup/illustrations/README.md). Fiches isolées des assets de `r8` : [mocup/illustrations/assets-r8/](mocup/illustrations/assets-r8/README.md).
- Maquette DA : scène w3dts de la vallée néolithique, camp, feu, quelques silhouettes, vue de gestion, lumière de jour et de nuit, au budget B lissé. Sprint : [mocup/sprint-maquette-da.md](mocup/sprint-maquette-da.md).
- Détails de sol sur le heightfield : terre, chemins, berges, variation d’herbe, champ d’herbe en relief. Plan : [mocup/details-sol.md](mocup/details-sol.md). Sprint : [mocup/sprint-details-sol.md](mocup/sprint-details-sol.md).
- Optimisation du champ d’herbe : [mocup/herbe-perf.md](mocup/herbe-perf.md). Sprint : [mocup/sprint-herbe-perf.md](mocup/sprint-herbe-perf.md).
- Atelier UI de relecture, masquable : [mocup/atelier-ui.md](mocup/atelier-ui.md). Sprint : [mocup/sprint-atelier-ui.md](mocup/sprint-atelier-ui.md).
- Navmesh habitants, déplacement aléatoire dans le camp : [mocup/navmesh-habitants.md](mocup/navmesh-habitants.md). Sprint : [mocup/sprint-navmesh-habitants.md](mocup/sprint-navmesh-habitants.md).
- Flaques d’eau PBR, sur la terre nue : [mocup/flaques-pluie.md](mocup/flaques-pluie.md). Sprint : [mocup/sprint-flaques-pluie.md](mocup/sprint-flaques-pluie.md).

**Critère de passage :** la maquette donne envie de poser les yeux sur le lieu et d’y jouer plus tard.

**Hors étape :** boucle jouable, lore détaillé, blocking gameplay, assets finaux, équilibrage.

**État :** maquette DA validée. Détail : [mocup/README.md](mocup/README.md).

### Étape 1.5 — optimisation intermédiaire

Correctif du livrable de l’étape 1, avant d’ouvrir l’étape 2. On baisse le poids, la VRAM et le temps de chargement de la maquette, sans changer son look. Textures des GLB en paliers 1024 / 512, WebP, chargement parallèle, coût par image.

Plan : [mocup/optimisation.md](mocup/optimisation.md). Sprint : [mocup/sprint-optimisation.md](mocup/sprint-optimisation.md).

**Critère de passage :** les captures se reconnaissent, et la maquette charge et tourne plus léger.

**État :** validée.

## Étape 2 — Définition, spécification, maquette gameplay

**Objectif :** spécifier les fonctions de base et la boucle, puis en faire une maquette fonctionnelle.

**Livrables :**

- Spécification gameplay : [etape-2.md](etape-2.md) — chiffres figés dans `src/game/balance.ts`.
- Dossier : [gameplay/](gameplay/README.md). Sprint : [gameplay/sprint-maquette-gameplay.md](gameplay/sprint-maquette-gameplay.md).
- Architecture modulaire et interopérable des systèmes : [gameplay/architecture-systemes.md](gameplay/architecture-systemes.md). Sprint : [gameplay/sprint-architecture-systemes.md](gameplay/sprint-architecture-systemes.md) (`MAS` livré).
- Sélection dans la vallée : [gameplay/selection.md](gameplay/selection.md). Sprint : [gameplay/sprint-selection.md](gameplay/sprint-selection.md) (`SEL` livré).
- Modèle de données par contrats et instances : [gameplay/modele-donnees.md](gameplay/modele-donnees.md). Sprint : [gameplay/sprint-modele-donnees.md](gameplay/sprint-modele-donnees.md) (`MOD` livré).
- Placement libre, gisements et entrepôt : [gameplay/placement-gisements.md](gameplay/placement-gisements.md). Sprint : [gameplay/sprint-placement-gisements.md](gameplay/sprint-placement-gisements.md) (`PLG` livré).
- Correctif de performance de la boucle jouable : [gameplay/performance-boucle.md](gameplay/performance-boucle.md). Sprint : [gameplay/sprint-performance-boucle.md](gameplay/sprint-performance-boucle.md) (`PFB` livré).
- Orientation sur la carte et annulation des chantiers : [gameplay/orientation-chantier.md](gameplay/orientation-chantier.md). Sprint : [gameplay/sprint-orientation-chantier.md](gameplay/sprint-orientation-chantier.md) (`OCH` livré).
- Usure des chemins par les habitants : [gameplay/usure-chemins.md](gameplay/usure-chemins.md). Sprint : [gameplay/sprint-usure-chemins.md](gameplay/sprint-usure-chemins.md) (`TCH` livré).
- Icônes d’activité au-dessus des habitants : [gameplay/icones-activite.md](gameplay/icones-activite.md). Sprint : [gameplay/sprint-icones-activite.md](gameplay/sprint-icones-activite.md) (`ICA` livré).
- Banque d’animation et locomotion des habitants : [gameplay/banque-animation.md](gameplay/banque-animation.md). Sprint : [gameplay/sprint-banque-animation.md](gameplay/sprint-banque-animation.md) (`BAN` livré).
- Camp organique : [gameplay/camp-organique.md](gameplay/camp-organique.md) — spécifié. Tranche Foundation retenue, pose joueur conservée, procédural sous DA.
- Variété d’abris : [gameplay/variete-abris.md](gameplay/variete-abris.md). Sprint : [gameplay/sprint-variete-abris.md](gameplay/sprint-variete-abris.md) (`VAB` spécifié, code en attente).
- Maquette jouable : affecter, produire, construire, survivre une saison. Graphismes provisoires acceptés. Posée. Rapport de saison : [gameplay/rapport-saison-3194493506.md](gameplay/rapport-saison-3194493506.md).

**Critère de passage :** une saison se joue, et la boucle donne envie d’en lancer une autre.

**État :** validée. Saison jouable. Envie de relancer, relecture du 28 déc. 2026 au soir, départ à deux.

## Étape 3 — Game design document

**Objectif :** rédiger le GDD du jeu entier, lore compris, du couple néolithique jusqu’à la colonie lunaire.

**Livrables :**

- GDD : [gdd/gdd.md](gdd/gdd.md).
- Annexe, assets et systèmes : [gdd/annexe-assets-systemes.md](gdd/annexe-assets-systemes.md).
- Listes par ère : [assets](gdd/assets-par-ere.md), [systèmes](gdd/systemes-par-ere.md).
- Index : [gdd/README.md](gdd/README.md).

Spécification : [etape-3.md](etape-3.md).

**Critère de passage :** le GDD rend les sessions plus désirables, sans précéder la boucle.

**État :** close le 29 déc. 2026. GDD validé.

## Étape 4 — Développement en blocking

**Objectif :** jouer avant d’habiller.

**Livrables :**

- Spécification : [etape-4.md](etape-4.md). Dossier : [blocking/](blocking/README.md).
- Premier sprint : [blocking/sprint-partie-qui-dure.md](blocking/sprint-partie-qui-dure.md) (`PQD`). Deuxième : [blocking/sprint-arbre-passage.md](blocking/sprint-arbre-passage.md) (`ARB`). Troisième : [blocking/sprint-fin-neolithique.md](blocking/sprint-fin-neolithique.md) (`NEO`).
- Outils locaux, hors du jeu publié : [studio de cut scenes](studio.md), [studio d’avatar](avatar.md).
- Volumes, timings, caméra, UI fonctionnelle.
- Systèmes de base en greybox, rendus par w3dts.

**Critère de passage :** une partie blocking se tient, du camp jusqu’à une première tension de saison.

**État :** ouverte. Périmètre retenu. Lots 1 et 2 livrés. Lot 3 ouvert : pêche, graines, champ, grenier et tenues livrés ; restent la santé complète et les départs. Branche `feature/etape-4-blocking`.

## Étape 5 — Assets 3D / 2D

**Objectif :** remplacer le blocking par les modèles, matériaux, UI et sons de la DA validée.

**Livrables :**

- Assets 3D du lieu, des bâtiments et des gens, au moins pour l’ère jouable.
- UI 2D et sons d’intention.

**Critère de passage :** le jeu blocking devient le jeu de la DA, sans perdre la lisibilité.

**État :** à venir.

## Étape 6 — Tests et équilibrage

**Objectif :** sessions réelles, rythme, difficulté, plaisir.

**Livrables :**

- Notes de session.
- Ajustements de rythme, de coûts, de crises et de lisibilité.

**Critère de passage :** le joueur a envie de continuer.

**État :** à venir.
