# Sprint — Détails de sol (`MDS`)

**Statut :** herbe dense en relief posée, relecture auteur  
**Date :** 2026-12-25  
**Branche :** `feature/etape-1-mocup`  
**Étape :** 1

Spécification : [../etape-1.md](../etape-1.md).  
Plan : [details-sol.md](details-sol.md).  
Dossier des maquettes : [README.md](README.md).  
Sprint précédent : [sprint-maquette-da.md](sprint-maquette-da.md).  
Budget : B lissé, [illustrations/runtime/](illustrations/runtime/README.md).

![Budget B : densité](illustrations/runtime/r2-niveau-b-jour.jpg)

![Lissage r8, densité écartée](illustrations/runtime/r8-relance-b-lisse.jpg)

Échantillons de sol isolés : [illustrations/assets-r8/](illustrations/assets-r8/README.md).

![Fiche r8 : clairière](illustrations/assets-r8/r8-g1-clairiere.png)

![Fiche r8 : chemin](illustrations/assets-r8/r8-g2-chemin.png)

En cas de divergence : [../etape-1.md](../etape-1.md) > [details-sol.md](details-sol.md) > ce sprint > le code.

## Objectif

Rendre le sol de la maquette lisible : terre du village, chemins, berges étroites, herbe olive en taches. Toujours sans texture peinte, sans mesh de détail au sol.

Le relief déjà posé ne se rediscute pas dans ce sprint, sauf s’il empêche de lire une couche de sol.

Critère de sortie : en vue de gestion, le camp n’est plus posé sur un aplat d’herbe unique.

## Méthode validée

- Un mesh de heightfield, sommets blancs.
- Palette déjà en place : herbe, herbe sombre, terre, terre battue, sable.
- Masques procéduraux au pixel : prairie, berge, clairière, chemins.
- Graphe `ValleyGroundPBR`, matériau de vallée en base blanche.
- Fondu doux sur la clairière, bords plus francs sur chemins et berges.
- Clairière en lobes d’usage, chemins à largeur variable, berge irrégulière.
- Sol en taches seuillées : herbe, terre, usure.

Hors méthode : meshes de chemin ou de berge, splat maps, UltraTerrain texturé, fleurs, végétation réaliste.

## Socle

La maquette w3dts existe. `pnpm dev` l’ouvre. Pas de nouveau paquet.

Fichiers prévus :

```text
src/mocup/layout.ts
src/mocup/palette.ts
src/mocup/blockout/groundColor.ts
src/mocup/blockout/heightMesh.ts
src/mocup/blockout/valley.ts
src/mocup/blockout/valleyGroundFunctions.ts
public/shaders/shared/valley_ground_functions.wgsl
public/shader-graphs/ValleyGroundPBR.json
tests/groundColor.test.ts
tests/valleyGroundGraph.test.ts
```

`groundColor.ts` porte le contrat CPU des masques. Le shader évalue les mêmes masques au pixel. `heightMesh.ts` laisse les sommets blancs. `valley.ts` garde un seul mesh de vallée.

## TDD

Hors TDD : largeur visuelle d’un chemin, chaleur d’une berge, dosage de la variation d’herbe. Ces lectures se font dans le navigateur.

Sous TDD, tests en anglais, d’abord rouges :

- le centre du camp est de la terre ;
- une prairie loin du camp et de la rivière est de l’herbe olive ;
- l’herbe de prairie varie en taches lisibles ;
- un point de berge est sable ou terre, pas l’herbe du plateau ;
- la prairie intérieure redevient de l’herbe, la berge reste un liseré ;
- un point de chemin est de la terre usée, plus sombre que le sol du camp ;
- la clairière ouvre des anses d’herbe au lieu d’un disque peint ;
- un chemin est plus large près du feu qu’à mi-parcours ;
- la terre du camp est marbrée ;
- la largeur de berge varie le long de l’eau ;
- l’herbe de prairie se lit en taches seuillées, plus qu’en lavis ;
- la clairière garde des taches d’herbe, le foyer reste en terre ;
- un chemin s’use en taches, plus qu’en ruban continu ;
- le bord d’un chemin reste franc, la terre du camp reprend tout de suite à côté ;
- le bord d’une berge reste franc, la prairie reprend tout de suite inland ;
- le graphe de sol lit la position monde et appelle `valley_ground_look` ;
- le graphe de sol alimente la normale PBR par `valley_ground_normal` ;
- le mesh de vallée laisse les sommets blancs.

Pas de test GPU.

## Tickets

| Id | Titre | Dépend | Statut |
| -- | ----- | ------ | ------ |
| **MDS-0** | Consigne méthode, plan, sprint, index | — | ✅ |
| **MDS-1** | Masques de sol testés : terre, herbe, variation, berge, chemin | MDS-0 | ✅ |
| **MDS-2** | Couleurs de sommets sur le heightfield, matériau vallée blanc | MDS-1 | ✅ |
| **MDS-4** | Masques au pixel : clairière douce, chemins et berges francs, sans escalier | MDS-2 | ✅ |
| **MDS-5** | Sol organique : lobes d’usage, chemins usés, berge irrégulière | MDS-4 | ✅ |
| **MDS-6** | Sol en taches : herbe, clairière, usure | MDS-5 | ✅ |
| **MDS-7** | Relief de lumière aux transitions de tache | MDS-6 | ✅ |
| **MDS-8** | Champ d’herbe dense, plus haut sur l’herbe sombre | MDS-7 | ✅ |
| **MDS-3** | Relecture navigateur, jour et nuit, vue large puis zoom camp | MDS-8 | auteur |

## Détail

### MDS-0 — Consigne

- [x] Plan des détails de sol
- [x] Ce sprint
- [x] Index documentation, maquettes, journal, idées

### MDS-1 — Masques

- [x] Herbe de base et variation lente.
- [x] Berge le long de la rivière.
- [x] Clairière de terre sur le pad du village.
- [x] Chemins du feu vers abris, stocks et rivière.
- [x] Tests des cinq lectures ci-dessus.

### MDS-2 — Pose dans la maquette

- [x] Première pose par couleurs de sommets.
- [x] Un seul mesh de vallée, rivière inchangée.

### MDS-4 — Bords au pixel

- [x] Graphe `ValleyGroundPBR` et fonction `valley_ground_look`.
- [x] Sommets de vallée blancs, le shader porte la couleur.
- [x] Clairière en fondu court, chemins et berges en bord franc.

### MDS-5 — Sol organique

- [x] Clairière en lobes autour du feu, des abris, des stocks et de la rivière.
- [x] Chemins plus larges près du feu et des portes, teinte de terre usée.
- [x] Berge à largeur variable, morsures d’herbe.
- [x] Terre du camp marbrée.

### MDS-6 — Taches

- [x] Herbe en taches sombres et claires.
- [x] Clairière en taches de terre, herbe restante, foyer tenu.
- [x] Chemins en taches d’usure.

### MDS-7 — Relief de tache

- [x] Hauteur de tache tirée des mêmes masques que la couleur.
- [x] Normale procédurale branchée sur le master PBR.
- [x] Heightfield inchangé, village toujours à plat.
- [x] L’auteur garde ce relief.

### MDS-8 — Herbe dense

- [x] Champ de brins sur l’herbe peinte.
- [x] Plus l’herbe du sol est sombre, plus le brin est haut.
- [x] Pas de brin sur la terre du village, les chemins, les berges ni l’eau.
- [x] Heightfield inchangé.

### MDS-3 — Relecture

Ouvrir la maquette jour puis nuit, vue large puis zoom camp.

La passe tient si :

- le village se lit en terre chaude, entièrement à plat, bord irrégulier ;
- les chemins se suivent du feu vers les abris et la rivière ;
- les berges restent un liseré distinct de l’herbe, sans mesh de berge ;
- l’herbe olive varie en taches, sans bruit sale ;
- le jour et la nuit restent lisibles, avec ombres simples et HBAO ;
- au zoom camp, les bords n’ont plus d’escalier de grille : clairière douce, chemins et berges plus francs ;
- au zoom camp, le sol se lit comme un lieu usé, plus comme des coups de pinceau ;
- au zoom camp, herbe, terre et usure se lisent en taches, comme l’artwork ;
- au zoom camp, les transitions de tache prennent un peu de relief de lumière ;
- la prairie porte un champ d’herbe dense, plus haut là où l’herbe peinte est plus sombre, sans brin sur la terre du village, les chemins ni l’eau.

L’auteur tranche. `MDA-9` reste la relecture d’ensemble de la maquette DA. L’étape 2 attend cette validation.

## Hors sprint

- Reprise du relief, sauf blocage de lecture.
- Boucle jouable, UI de gestion, lore.
- Assets 3D / 2D finaux.
- Package `@naanouff/w3dts-vegetation`.
- Étape 2.

## Ordre d’exécution

1. MDS-1, masques testés.
2. MDS-2, pose dans la maquette.
3. MDS-4, bords au pixel.
4. MDS-5, sol organique.
5. MDS-6, taches.
6. MDS-7, relief de tache.
7. MDS-3, relecture auteur.

On s’arrête à MDS-3. Pas d’étape 2 dans ce sprint.
