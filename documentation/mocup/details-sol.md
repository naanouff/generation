# Détails de sol — maquette DA

Le relief de vallée est tenu : village à plat, berges de 20 à 60 cm, hauteur max 6 m. La suite de l’étape 1 porte sur la lecture du sol.

Cible : [r2](illustrations/runtime/r2-niveau-b-jour.jpg) et [r8](illustrations/runtime/r8-relance-b-lisse.jpg). Terre sous le camp, chemins de terre, berges chaudes et étroites, herbe olive en taches claires et sombres.

Sprint : [sprint-details-sol.md](sprint-details-sol.md).

## Ce que le sol doit montrer

- Clairière de terre sous le village, sur le pad plat, taches d’usage autour du feu, des abris et des stocks, anses d’herbe entre.
- Chemins de terre usée, plus larges près du feu et des portes, plus sombres que le sol du camp, sans ruban peint.
- Berges sable ou terre, liseré étroit et irrégulier le long de l’eau, avec des morsures d’herbe, sans mesh de berge.
- Herbe olive en taches lisibles de deux ou trois verts, formes irrégulières, sans bruit sale.
- Clairière en taches de terre, avec de l’herbe qui reste dedans.
- Chemins en taches d’usure, plus sombres au passage.
- Terre du camp en taches, plus qu’en aplat.

Hors passe : brins d’herbe, fleurs, densité de `r8`, textures peintes, assets finaux.

## Méthode

Un seul mesh de vallée, celui du heightfield. Les masques de sol s’évaluent au pixel, depuis la position monde. Le graphe `ValleyGroundPBR` alimente l’albédo PBR et une normale. Les sommets restent blancs.

Le sol se lit en taches, comme l’artwork. L’herbe est faite de plaques seuillées. La clairière n’est plus un aplat : des taches de terre se recouvrent, l’herbe reste en taches dedans, le foyer reste en terre. Les chemins sont un chapelet de taches usées. La berge varie en largeur, l’herbe y mord par endroits. Chemins et berges gardent un bord plus franc.

Chaque transition de tache porte un relief de lumière : les mêmes masques donnent une hauteur de tache, puis une normale par différences finies. Le heightfield ne bouge pas. Le village reste à plat. L’auteur garde ce relief.

`groundColor.ts` reste le contrat CPU des tests. Le shader porte le look live. Les deux suivent la même palette et les mêmes largeurs de fondu.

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
4. Chemins du feu vers les abris, les stocks et la rivière, taches d’usure plus sombres.

Les masques suivent le relief déjà en place. La rivière reste un ruban d’eau.

Fondues :

- clairière : environ 0,70 m, bord irrégulier ;
- berge : environ 12 cm ;
- chemin : environ 10 cm.

## Critère

En vue de gestion, jour et nuit : le village se lit en terre chaude, les chemins se suivent, les berges restent un liseré, l’herbe olive se lit en taches. Au zoom camp, le sol a le rendu en taches de l’artwork, sans escalier de grille. Les bords de tache prennent un peu de lumière. La lumière garde le chroma du sol.
