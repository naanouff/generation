# Roadmap — Tison

Cadrage : [cadrage.md](cadrage.md). Idées : [idees.md](idees.md). Journal : [journal.md](journal.md).

Chaque étape a un livrable relisable ou jouable, et un critère de plaisir. On passe à la suivante quand l’étape actuelle tient.

```mermaid
flowchart TD
  E1[Etape1 Definition spec maquette DA]
  E2[Etape2 Spec et maquette gameplay]
  E3[Etape3 Scenario et lore]
  E4[Etape4 Developpement blocking]
  E5[Etape5 Assets 3D et 2D]
  E6[Etape6 Tests et equilibrage]
  E1 --> E2 --> E3 --> E4 --> E5 --> E6
```

**Maintenant :** étape 1. Maquette DA w3dts validée : [mocup/sprint-maquette-da.md](mocup/sprint-maquette-da.md), [mocup/sprint-details-sol.md](mocup/sprint-details-sol.md). L’étape 2 n’est pas commencée.

## Étape 1 — Définition, spécification, maquette DA

**Objectif :** figer le jeu sur le papier, puis montrer à quoi ressemblent la vallée, le camp, la lumière et la caméra.

**Livrables :**

- Définition macro : [cadrage.md](cadrage.md) — fait.
- Règles de dépôt, journal et backlog d’idées — fait.
- Spécification d’étape 1 : [etape-1.md](etape-1.md) — fait.
- Dossier des maquettes : [mocup/](mocup/README.md) — fait.
- Cible DA et budget runtime B lissé : [mocup/illustrations/](mocup/illustrations/README.md) — fait.

![Cible DA : vallée, jour](mocup/illustrations/01-vallee-jour.jpg)

![Budget B : densité retenue](mocup/illustrations/runtime/r2-niveau-b-jour.jpg)

![Lissage r8 retenu, densité écartée](mocup/illustrations/runtime/r8-relance-b-lisse.jpg)

Fiches isolées des assets de `r8` : [mocup/illustrations/assets-r8/](mocup/illustrations/assets-r8/README.md).
- Maquette DA : scène w3dts de la vallée néolithique, camp, feu, quelques silhouettes, vue de gestion, lumière de jour et de nuit, au budget B lissé. Sprint : [mocup/sprint-maquette-da.md](mocup/sprint-maquette-da.md).
- Détails de sol sur le heightfield : terre, chemins, berges, variation d’herbe, champ d’herbe en relief. Plan : [mocup/details-sol.md](mocup/details-sol.md). Sprint : [mocup/sprint-details-sol.md](mocup/sprint-details-sol.md).
- Optimisation du champ d’herbe : [mocup/herbe-perf.md](mocup/herbe-perf.md). Sprint : [mocup/sprint-herbe-perf.md](mocup/sprint-herbe-perf.md).
- Atelier UI de relecture, masquable : [mocup/atelier-ui.md](mocup/atelier-ui.md). Sprint : [mocup/sprint-atelier-ui.md](mocup/sprint-atelier-ui.md).
- Navmesh habitants, déplacement aléatoire dans le camp : [mocup/navmesh-habitants.md](mocup/navmesh-habitants.md). Sprint : [mocup/sprint-navmesh-habitants.md](mocup/sprint-navmesh-habitants.md).
- Flaques d’eau PBR, sur la terre nue : [mocup/flaques-pluie.md](mocup/flaques-pluie.md). Sprint : [mocup/sprint-flaques-pluie.md](mocup/sprint-flaques-pluie.md).

**Critère de passage :** la maquette donne envie de poser les yeux sur le lieu et d’y jouer plus tard.

**Hors étape :** boucle jouable, lore détaillé, blocking gameplay, assets finaux, équilibrage.

**État :** maquette DA validée. Paufinage ciel, météo et rivière validé. La pluie et la neige tombent sur la vallée. Flaques d’eau PBR, reflet du ciel par roughness, silhouettes variées et relief de bord, posées sous Pluie, sur la terre nue, `MFP-4` validé. Rivière baissée de 50 cm, berges tenues, rides organiques, fond déformé, caustiques sous Clair, écume de berge, profondeur, terre mouillée, pierres de virage, nénuphares, iris et joncs, validée. Déplacement aléatoire des habitants sur le navmesh du camp validé, `NMH-6`. Rayon de corps, courbe lissée, regard de tête, emprise debug, virages Bézier, écart des obstacles, pas dans l’axe du corps, transition marche / idle, écart entre habitants, déblocage des parcours, replacement hors mesh, demi-tour face à face, écart entre chemins, pas hors mesh, pli de l’herbe sous les pieds et plan de marche hors thread principal posés. Overlays atelier du navmesh, de la vision, des waypoints et de l’emprise posés. L’étape 2 n’est pas commencée.

## Étape 2 — Définition, spécification, maquette gameplay

**Objectif :** spécifier les fonctions de base et la boucle, puis en faire une maquette fonctionnelle.

**Livrables :**

- Spécification gameplay : population, besoins, stocks, construction, temps, pause, un événement.
- Maquette jouable : affecter, produire, construire, survivre une saison. Graphismes provisoires acceptés.

**Critère de passage :** une saison se joue, et la boucle donne envie d’en lancer une autre.

**État :** à venir.

## Étape 3 — Scénario et lore

**Objectif :** écrire l’histoire du lieu, des lignées, des ères et des événements.

**Livrables :**

- Lore du lieu et de la première lignée.
- Cadre des ères et des événements, au service des parties.

**Critère de passage :** le lore rend les sessions plus désirables, sans précéder la boucle.

**État :** à venir.

## Étape 4 — Développement en blocking

**Objectif :** jouer avant d’habiller.

**Livrables :**

- Volumes, timings, caméra, UI fonctionnelle.
- Systèmes de base en greybox, rendus par w3dts.

**Critère de passage :** une partie blocking se tient, du camp jusqu’à une première tension de saison.

**État :** à venir.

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
