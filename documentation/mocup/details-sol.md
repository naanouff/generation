# Détails de sol — maquette DA

Le relief de vallée est tenu : village à plat, berges de 20 à 60 cm, hauteur max 6 m. La suite de l’étape 1 porte sur la lecture du sol.

Cible : [r2](illustrations/runtime/r2-niveau-b-jour.jpg) et [r8](illustrations/runtime/r8-relance-b-lisse.jpg). Terre sous le camp, chemins de terre, berges chaudes et étroites, herbe olive en taches claires et sombres. L’auteur demande ensuite un champ d’herbe dense en relief, plus haut là où la peinture d’herbe est plus sombre.

Fiches isolées du sol et de l’eau : [assets-r8](illustrations/assets-r8/README.md). Ce sont des échantillons. La maquette garde le heightfield.

![Fiche r8 : clairière](illustrations/assets-r8/r8-g1-clairiere.png)

![Fiche r8 : chemin](illustrations/assets-r8/r8-g2-chemin.png)

![Fiche r8 : cailloux du camp](illustrations/assets-r8/r8-g3-cailloux-camp.png)

![Fiche r8 : rivière](illustrations/assets-r8/r8-l2-riviere.png)

![Fiche r8 : herbe](illustrations/assets-r8/r8-v3-herbe.png)

Sprint : [sprint-details-sol.md](sprint-details-sol.md).  
Performance du champ : [herbe-perf.md](herbe-perf.md).

![Maquette : sol, rivière et prairie](ingame/05-riviere.jpg)

## Ce que le sol doit montrer

- Clairière de terre sous le village, sur le pad plat, taches d’usage autour du feu, des abris et des stocks, anses d’herbe entre.
- Chemins de terre usée, plus larges près du feu et des portes, plus sombres que le sol du camp, sans ruban peint.
- Berges sable ou terre, liseré étroit et irrégulier le long de l’eau, avec des morsures d’herbe, sans mesh de berge.
- Herbe olive en taches lisibles de deux ou trois verts, formes irrégulières, sans bruit sale.
- Clairière en taches de terre, avec de l’herbe qui reste dedans.
- Chemins en taches d’usure, plus sombres au passage.
- Terre du camp en taches, plus qu’en aplat.

Hors passe : densité de `r8`, textures peintes, assets finaux.

## Méthode

Un mesh de vallée, celui du heightfield, porte la peinture du sol. Les masques s’évaluent au pixel, depuis la position monde. Le graphe `ValleyGroundPBR` alimente l’albédo PBR et une normale. Les sommets restent blancs. Un second mesh porte le champ d’herbe.

Le sol se lit en taches, comme l’artwork. L’herbe est faite de plaques seuillées. La clairière n’est plus un aplat : des taches de terre se recouvrent, l’herbe reste en taches dedans, le foyer reste en terre. Les chemins sont un chapelet de taches usées. La berge varie en largeur, l’herbe y mord par endroits. Chemins et berges gardent un bord plus franc.

Chaque transition de tache porte un relief de lumière : les mêmes masques donnent une hauteur de tache, puis une normale par différences finies. Le heightfield ne bouge pas. Le village reste à plat. L’auteur garde ce relief.

Un champ de brins couvre la prairie. Chaque brin prend la couleur de l’herbe peinte sous lui. Plus cette peinture est sombre, plus le brin est long. Pas de brin dans la terre : village, chemins, berges et eau restent nus. Le vent couche les brins en ondes, comme un champ au printemps. Les brins restent éclairés des deux côtés de la caméra : une normale vers le ciel ne se retourne pas vers le sol.

Sur cette même prairie, et seulement là où l’herbe pousse, des petits cailloux, des buissons, des pierres et des fleurs apparaissent en plus petite quantité. Ils sont instanciés comme l’herbe. La terre du village, les chemins, les berges et l’eau restent nues. La densité de `r8` reste écartée. Le même vent couche les fleurs, les buissons et les arbres. La base reste plantée. Les fleurs bougent le plus. Cailloux et pierres restent immobiles. Le sapin pousse avec le feuillu. Une petite forêt mixte tient la colline gauche.

Le shader du sol porte le look live. `valleyGroundLook.ts` en est le jumeau CPU, pour placer, colorer et mesurer les brins. `groundColor.ts` reste le contrat des tests de peinture.

Écarté :

- meshes de chemin, de berge ou de clairière ;
- splat maps et graphes UltraTerrain texturés ;
- couleurs de sommets pour les bords, parce que la grille du heightfield y dessine des escaliers.

```mermaid
flowchart LR
  heightfield[Heightfield]
  mesh[MeshVallee]
  world[PositionMonde]
  masks[MasquesAuPixel]
  albedo[AlbedoPBR]
  normal[NormalePBR]
  heightfield --> mesh
  world --> masks
  masks --> albedo
  masks --> normal
```

## Couches

Une seule source de vérité pour la couleur du sol, dans cet ordre :

1. Herbe olive en taches sombres et claires.
2. Berge le long de la rivière, liseré étroit, bord court, taches de terre.
3. Clairière du village en taches de terre, herbe restante, foyer tenu.
4. Chemins d’usure plus sombres. La maquette DA les peignait d’après des polylignes figées. L’étape 2 les relie aux trajets des habitants : [../gameplay/usure-chemins.md](../gameplay/usure-chemins.md) (`TCH` livré).

Les masques suivent le relief déjà en place. La rivière est transparente, le courant suit le lit, l’écume tient les berges. Capture : [ingame/05-riviere.jpg](ingame/05-riviere.jpg). L’eau est cristalline et bleue sur les bords, plus verdâtre au centre. La terre sous l’eau reste plus foncée jusqu’à la ligne d’eau. Le plan d’eau est baissé de 50 cm, les berges restent en place, et le plan dépasse les rives. Les rides sont organiques, le fond se déforme, et le temps clair pose des caustiques. De grosses pierres, de tailles et de rotations variées, occupent les virages, avec de l’écume à leur contact. Quelques nénuphares flottent sur l’eau et suivent les ondulations. Des iris et des joncs poussent au bord de l’eau. La pluie mouille le sol, la neige le blanchit. Sous Pluie, des flaques d’eau PBR se posent sur la terre nue : [flaques-pluie.md](flaques-pluie.md).

Fondues :

- clairière : environ 0,70 m, bord irrégulier ;
- berge : environ 12 cm ;
- chemin : environ 10 cm.

## Critère

En vue de gestion, jour et nuit : le village se lit en terre chaude, les chemins se suivent, les berges restent un liseré, l’herbe olive se lit en taches. Au zoom camp, le sol a le rendu en taches de l’artwork, sans escalier de grille. Les bords de tache prennent un peu de lumière. La prairie porte un champ d’herbe dense, de la même couleur que le sol, plus long sur les taches sombres. Aucun brin dans la terre. Le vent fait passer des ondes dans le champ. La prairie reste éclairée en tournant autour de la vallée. Des cailloux, buissons, pierres et fleurs ponctuent l’herbe, sans remplir la prairie. Le vent couche les fleurs, les buissons et les arbres. La rivière coule, quelques nénuphares suivent ses ondulations, et des iris et des joncs tiennent le bord de l’eau. La lumière garde le chroma du sol.
