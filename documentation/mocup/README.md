# Maquettes — Tison

Dossier des maquettes de l’étape 1. La maquette gameplay de l’étape 2 vit dans [../gameplay/](../gameplay/README.md), sur cette même vallée.

Cadrage : [../cadrage.md](../cadrage.md). Roadmap : [../roadmap.md](../roadmap.md). Spécification d’étape 1 : [../etape-1.md](../etape-1.md). Spécification d’étape 2 : [../etape-2.md](../etape-2.md). Spécification d’étape 3 : [../etape-3.md](../etape-3.md). GDD : [../gdd/gdd.md](../gdd/gdd.md). État courant : [../README.md](../README.md).

## Étape 4 — menu principal

![Menu principal](accueil/menu-principal.jpg)

[accueil/menu-principal.html](accueil/menu-principal.html) — structure validée le 1er janv. 2027, textes d’exemple. Plan : [../blocking/sprint-ouverture.md](../blocking/sprint-ouverture.md#ouv-3-écran-daccueil).

## Étape 1 — maquette DA

La maquette s’ouvre avec `pnpm dev`. Paquets : `@naanouff/w3dts-core` `0.0.39`, terrain `0.0.29`, logger `0.0.24`, input `0.0.23`, particles `0.1.6`, navmesh `0.0.21`, ai-agents `0.0.22`, animation `0.0.16`. Pour en changer : [moteur.md](moteur.md).

![Vue de gestion, jour](ingame/01-gestion-jour.jpg)

![Zoom camp, jour](ingame/03-camp-jour.jpg)

![Même lieu, nuit](ingame/02-gestion-nuit.jpg)

![Pluie et flaques](ingame/07-pluie-flaques.jpg)

![Neige](ingame/08-neige.jpg)

![Brouillard](ingame/09-brouillard.jpg)

Captures : [ingame/](ingame/README.md).

- Scène w3dts de la vallée néolithique.
- Camp, feu, six habitants, vue de gestion 3/4, zoom, orbite limitée.
- Lumière de jour et de nuit, ombres en cascades CSM, HBAO, cycle automatique de la skybox.
- Look : coloré, simplifié, non réaliste, esprit Nintendo.
- Cible peinte : [illustrations/](illustrations/README.md). Budget runtime retenu : niveau B lissé, [illustrations/runtime/](illustrations/runtime/README.md).
- Blocking du camp, des arbres et des rochers : GLB `r8`. Habitants : six corps types, marche et idle.
- Elevation map : [carte](elevation-map-proposee.png), [coupe des berges](elevation-map-coupe-berges.png). Village à plat, relief doux, berges de 20 à 60 cm. Hauteur max 6 m.

## Plans et sprints

- Sprint blockout : [sprint-maquette-da.md](sprint-maquette-da.md).
- Détails de sol : [details-sol.md](details-sol.md). Sprint : [sprint-details-sol.md](sprint-details-sol.md).
- Herbe performance : [herbe-perf.md](herbe-perf.md). Sprint : [sprint-herbe-perf.md](sprint-herbe-perf.md).
- Atelier UI : [atelier-ui.md](atelier-ui.md). Sprint : [sprint-atelier-ui.md](sprint-atelier-ui.md).
- Navmesh habitants : [navmesh-habitants.md](navmesh-habitants.md). Sprint : [sprint-navmesh-habitants.md](sprint-navmesh-habitants.md).
- Flaques de pluie : [flaques-pluie.md](flaques-pluie.md). Sprint : [sprint-flaques-pluie.md](sprint-flaques-pluie.md).
- Optimisation, étape 1.5 : [optimisation.md](optimisation.md). Sprint : [sprint-optimisation.md](sprint-optimisation.md).
- Optimisation 4K, fin de l’étape 2 : [optimisation-4k.md](optimisation-4k.md).
- Modèles : [models/](models/README.md).

## Ce que la maquette montre

Sol en taches au pixel sur le heightfield. Herbe dense, absente de la terre, animée par le vent. Cailloux, buissons, pierres et fleurs dans la prairie. Rivière transparente, courant, berges, nénuphares, iris et joncs. Jardin de pierres à la source, cascade en marches et gerbes d’écume, grotte où l’eau disparaît, avancée sur le lit et un peu enfoncée. Météo : clair, pluie, brouillard, neige. Flaques PBR sous Pluie, sur la terre nue. Forêt mixte sur la colline gauche. Les habitants marchent au hasard sur le navmesh du camp.

Critère : donner envie de poser les yeux sur le lieu et d’y jouer plus tard. `MDA-9`, `MDS-3`, `MHP-5`, `MUI-5`, `NMH-6` et `MFP-4` validés.

## Plus tard

- Étape 2 : la maquette gameplay se joue sur cette vallée. Dossier : [../gameplay/](../gameplay/README.md).
- Les assets 3D / 2D finaux n’entrent qu’à l’étape 5.

## Rendu

Tout affichage 3D passe par w3dts. Pas d’autre runtime 3D.
