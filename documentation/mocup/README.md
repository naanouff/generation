# Maquettes — Tison

Dossier des maquettes. L’étape en cours fixe ce qu’on a le droit d’y mettre.

Cadrage : [../cadrage.md](../cadrage.md). Roadmap : [../roadmap.md](../roadmap.md). Spécification d’étape 1 : [../etape-1.md](../etape-1.md).

## Étape 1 — maquette DA

Les illustrations d’aide à la décision se préparent avec [prompts-gemini-da.md](prompts-gemini-da.md). Les planches générées sont dans [illustrations/](illustrations/README.md). Le niveau de détail 3D web se teste avec [prompts-gemini-runtime-3d.md](prompts-gemini-runtime-3d.md). Les planches runtime sont dans [illustrations/runtime/](illustrations/runtime/README.md). Les assets de `r8` s’isolent avec [prompts-gemini-assets-r8.md](prompts-gemini-assets-r8.md). Les fiches reçues sont dans [illustrations/assets-r8/](illustrations/assets-r8/README.md). Les corps types des habitants se préparent avec [prompts-gemini-personnages.md](prompts-gemini-personnages.md). Les fiches reçues sont dans [illustrations/corps-types/](illustrations/corps-types/README.md). La maquette de direction artistique vit ici.

![Cible : vallée, jour](illustrations/01-vallee-jour.jpg)

![Budget B : densité retenue](illustrations/runtime/r2-niveau-b-jour.jpg)

![Lissage r8 retenu, densité écartée](illustrations/runtime/r8-relance-b-lisse.jpg)

![Fiche r8 : hutte gauche](illustrations/assets-r8/r8-h1-hutte-gauche.png)

![Fiche r8 : foyer](illustrations/assets-r8/r8-f1-foyer.png)

![Fiche r8 : arbre](illustrations/assets-r8/r8-v1-arbre.png)

Elevation map posée dans la maquette : [carte](elevation-map-proposee.png), [coupe des berges](elevation-map-coupe-berges.png). Village entièrement à plat, relief doux, berges de 20 à 60 cm dans le terrain. Hauteur max 6 m. Le niveau 0 reste sous le plan d’eau. Pas de mesh de terre ni de berge.

- Scène w3dts de la vallée néolithique.
- Camp, feu, quelques personnages stylisés, simplifiés, pas des bonhommes bâton.
- Vue de gestion 3/4, zoom, orbite limitée.
- Lumière de jour et de nuit, ombres en cascades CSM, HBAO, cycle automatique de la skybox sans nuage, étoiles de nuit immobiles.
- Volumes, terrain et lumière suffisent. Pas d’assets finaux.
- Look : coloré, simplifié, non réaliste, esprit Nintendo.
- Cible : [illustrations/](illustrations/README.md). Budget runtime retenu : niveau B lissé, [illustrations/runtime/](illustrations/runtime/README.md).
- Lissage retenu : [r8](illustrations/runtime/r8-relance-b-lisse.jpg). Densité de cette planche écartée. Inventaire : [r8-inventaire.md](illustrations/runtime/r8-inventaire.md). Fiches isolées : [assets-r8](illustrations/assets-r8/README.md), avec budget tri / quad.
- Méthode : blockout w3dts, terrain du moteur. Le blocking du camp, des arbres et des rochers porte les GLB `r8`. Les six habitants portent les six corps types. Ils marchent au hasard sur le navmesh du camp, jouent `Walking`, puis l’idle de respiration. Les adolescents et les enfants sont réduits.
- Sprint blockout : [sprint-maquette-da.md](sprint-maquette-da.md).
- Détails de sol : [details-sol.md](details-sol.md). Sprint : [sprint-details-sol.md](sprint-details-sol.md).
- Herbe performance : [herbe-perf.md](herbe-perf.md). Sprint : [sprint-herbe-perf.md](sprint-herbe-perf.md).
- Atelier UI : [atelier-ui.md](atelier-ui.md). Sprint : [sprint-atelier-ui.md](sprint-atelier-ui.md).
- Navmesh habitants : [navmesh-habitants.md](navmesh-habitants.md). Sprint : [sprint-navmesh-habitants.md](sprint-navmesh-habitants.md).
- Flaques de pluie : [flaques-pluie.md](flaques-pluie.md). Sprint : [sprint-flaques-pluie.md](sprint-flaques-pluie.md).
- Modèles : GLB `r8` du blocking, essai Meshy homme adulte hors maquette : [models/](models/README.md).

La maquette s’ouvre avec `pnpm dev`. Paquets : `@naanouff/w3dts-core` `0.0.38`, terrain `0.0.28`, logger `0.0.23`, input `0.0.22`, particles `0.1.5`, navmesh `0.0.20`, ai-agents `0.0.21`, animation `0.0.15`.

Le sol de la maquette porte la terre du village, les chemins, un liseré de berge et une herbe olive, évalués au pixel sur le heightfield. Herbe, terre et usure se lisent en taches. Les transitions prennent un relief de lumière, gardé par l’auteur. La prairie porte un champ d’herbe dense, de la même couleur que le sol, plus long là où l’herbe peinte est plus sombre. Aucun brin dans la terre. Le vent fait passer des ondes dans le champ. La prairie reste éclairée des deux côtés de la caméra. Le champ est instancié, découpé en cases, avec un LOD au zoom camp. Sur cette même herbe, en plus petite quantité, apparaissent des petits cailloux, des buissons, des pierres et des fleurs. Le vent couche les fleurs, les buissons et les arbres.

Panneau d’atelier masquable posé : lumière, herbe, météo, rendu, caméra et FPS. `MUI-5` validé. Quatre cases Debug, coupées au premier chargement, montrent le navmesh du camp, la vision des agents, leurs waypoints restants et leur emprise au sol. La rivière est transparente, le courant suit le lit, l’écume tient les berges, quelques pierres restent dans le lit. L’eau est plus claire sur les bords et plus verdâtre au centre. La terre sous l’eau reste mouillée jusqu’à la ligne de berge. Le plan d’eau est baissé de 50 cm, les berges restent en place, et le plan dépasse les rives. Les rides sont organiques, le fond se déforme, et le temps clair pose des caustiques. De grosses pierres de tailles et de rotations variées marquent les virages, avec de l’écume au contact. Quelques nénuphares flottent sur l’eau et suivent les ondulations, sans le vent de la prairie. Des iris et des joncs, de tailles et de rotations variées, poussent au bord de l’eau. Les joncs peuvent atteindre 2 m. Les essais météo — pluie, brouillard, neige — changent le ciel, la lumière et le sol. La pluie et la neige tombent sur la vallée.

Flaques d’eau PBR posées : seulement sous Pluie, sur la terre nue. Le reflet vient de la roughness et du ciel. Chaque flaque a sa silhouette, avec un petit relief de bord. `MFP-4` attend la relecture de l’auteur.

Le foyer, le tas de bûches, les paniers, les arbres et les blocs portent les GLB `r8`. Le sapin `r8-v8` pousse avec le feuillu `r8-v1`. Une petite forêt mixte tient la colline gauche. Position, rotation et échelle des arbres et des blocs varient. Les huttes restent enfoncées de 8 cm. La flamme et la fumée du foyer brûlent en particules w3dts, hors mesh. Les six habitants portent les six corps types. Ils marchent au hasard sur le navmesh du camp, jouent `Walking`, s’arrêtent en idle, puis repartent. Le mesh garde un rayon de corps et écarte huttes, grosses pierres et buissons. La marche suit une courbe tendue, avec des virages en Bézier, et n’avance que dans l’axe du corps. Marche et idle se mélangent. Deux habitants ne se traversent pas. Un parcours coincé se débloque. Un habitant poussé hors du navmesh revient sur la case valide la plus proche. Quand deux habitants se font face, l’un des deux fait demi-tour. Deux chemins restent à deux rayons d’emprise. Si le pas droit quitte le mesh, le marcheur contourne. Dans la prairie, l’herbe plie sous leurs pieds. Les routes se calculent hors du thread principal. La tête et le cou prennent le regard, bornés. Les adolescents et les enfants sont réduits. `NMH-6` attend la relecture de l’auteur.

Critère : donner envie de poser les yeux sur le lieu et d’y jouer plus tard. `MDA-9` et `MDS-3` validés.

## Plus tard

- Étape 2 : maquette gameplay des fonctions de base et de la boucle.
- Les assets 3D / 2D finaux n’entrent qu’à l’étape 5.

## Rendu

Tout affichage 3D passe par w3dts. Pas d’autre runtime 3D.
