# Sprint — Placement libre, gisements et entrepôt (`PLG`)

**Statut :** livré (`PLG-0` à `PLG-7`)  
**Date :** 2026-12-27  
**Branche :** `feature/etape-2-gameplay`  
**Étape :** 2

Plan : [placement-gisements.md](placement-gisements.md).  
Spécification gameplay : [../etape-2.md](../etape-2.md).  
Modèle de données : [modele-donnees.md](modele-donnees.md).  
Architecture : [architecture-systemes.md](architecture-systemes.md).  
Sélection : [selection.md](selection.md).  
Sprint maquette gameplay : [sprint-maquette-gameplay.md](sprint-maquette-gameplay.md).

En cas de divergence : [../etape-2.md](../etape-2.md) > [placement-gisements.md](placement-gisements.md) > ce sprint > le code.

## Objectif

Rendre la saison moins contemplative : poser hutte, séchoir et entrepôt où le joueur le décide, et faire du bois, de la flore sauvage et de la pierre des gisements visibles, quantitatifs, épuisables ou saisonniers.

Critère de sortie :

- un chantier de hutte, de séchoir ou d’entrepôt se pose au sol, avec rotation, hors eau, hors pente trop forte et hors collision ;
- un arbre de `15` bois s’abat jusqu’à disparaître ; un rocher de pierre s’extrait de même ; une touffe de carottes s’arrache ;
- un buisson à baies se vide, reste nu, et refait ses baies l’été suivant ; un rond de champignons pousse à l’automne ;
- les travailleurs de bois, cueillette et pierre marchent jusqu’au gisement le plus proche, ou jusqu’à la cible prioritaire ;
- l’entrepôt primitif augmente la capacité et ralentit la perte du frais ;
- en hiver, les feuillus encore debout passent à `r8-v12-arbre-hiver.glb` ;
- `src/game/**/*.ts` reste sans import `@naanouff/w3dts-*` ;
- `pnpm check`, Vitest, `pnpm build` et une session `pnpm dev` tiennent.

## Socle

Pas de nouvelle dépendance npm. Tout rendu 3D reste sur `@naanouff/w3dts-*`. Conversion USDZ → GLB par Blender, hors navigateur. Aucun chiffre déjà figé de `src/game/balance.ts` ne bouge, sauf l’ajout de constantes nouvelles (`stone`, coûts d’entrepôt, plafonds des tas) documentées dans le plan.

Fichiers prévus :

```text
src/game/model/resources.ts
src/game/model/inhabitants.ts
src/game/model/structures.ts
src/game/model/campPreset.ts
src/game/model/resourceNodes.ts
src/game/model/valleyNodesPreset.ts
src/game/colony.ts
src/game/colonyState.ts
src/game/systems/placement.ts
src/game/systems/buildings.ts
src/game/systems/harvesting.ts
src/game/systems/production.ts
src/game/kernel/runner.ts
src/gameView/buildPlacement.ts
src/gameView/colonyView.ts
src/gameView/selection.ts
src/hud/gameHud.ts
src/hud/hudView.ts
src/mocup/scene/valleyPick.ts
src/mocup/scene/dynamicStructures.ts
src/mocup/scene/resourceNodeScene.ts
src/mocup/blockout/valleyNavMesh.ts
src/mocup/blockout/valleyTrees.ts
src/mocup/navRuntime.ts
public/models/r8-s7-pierre-taille.glb
public/models/r8-s8-entrepot.glb
public/models/r8-v9-buisson-baies.glb
public/models/r8-v10-champignons.glb
public/models/r8-v11-carotte-sauvage.glb
public/models/r8-v12-arbre-hiver.glb
documentation/mocup/models/r8-s8-entrepot.glb
documentation/mocup/models/r8-v9-buisson-baies.glb
documentation/mocup/models/r8-v10-champignons.glb
documentation/mocup/models/r8-v11-carotte-sauvage.glb
documentation/mocup/models/r8-v12-arbre-hiver.glb
tests/game/resourceNodes.test.ts
tests/game/placement.test.ts
tests/game/warehouseStorage.test.ts
tests/modelBudget.test.ts
```

## TDD

Chaque palier de code commence par un test qui échoue, en anglais.

- `RESOURCE_DEFS` exposes `stone` as a non-food material, and `Job` includes `stone` ;
- `createColony` instantiates camp-bank resource nodes with remaining amounts, plus capped `wood_pile`, `food_cache`, and empty `stone_pile` ;
- harvesting a `broadleaf_tree` from `15` wood down to `0` removes the node; a `wild_carrot` patch of `5` is removed the same way ;
- a harvested `berry_bush` stays in place at `0` and refills at the next `lateSummer`; a `mushroom_patch` is gatherable only in `autumn` and refills then ;
- `selectHarvestTarget` prefers `priorityNodeId` when it matches the job, otherwise the nearest valid node ;
- `validateStructurePlacement` rejects water, steep slope, overlap with a structure or remaining node, and accepts flat free ground with a `yaw` ;
- `startConstruction` spends `{ wood: 18, stone: 8 }` for a warehouse and creates a `site` at the chosen pose ;
- `addStock` fills the warehouse before open piles and applies the warehouse `spoilFactor` to `fresh` ;
- `stocksOf` reports `stone`, and HUD projections show stone, capacities, and the stone job.

Hors TDD : conversion Blender des USDZ, réparation des murs de l’entrepôt, contrôle visuel live dans `pnpm dev`.

## Tickets

| Id | Titre | Dépend | Statut |
| -- | ----- | ------ | ------ |
| **PLG-0** | Consigne plan, sprint, spec, index, journal, idées | — | ✅ |
| **PLG-1** | Convertir les USDZ en GLB source et runtime WebP ; refermer les murs de l’entrepôt ; exporter `r8-s7` ; étendre `modelBudget.test.ts` | PLG-0 | ✅ |
| **PLG-2** | TDD modèle : `stone`, gisements, preset rive camp, entrepôt, plafonds des tas | PLG-0 | ✅ |
| **PLG-3** | TDD placement et construction libres | PLG-2 | ✅ |
| **PLG-4** | TDD récolte spatiale, ciblage, épuisement, repousse saisonnière | PLG-2 | ✅ |
| **PLG-5** | Scène w3dts : fantôme rotatif, structures dynamiques, swap des gisements et feuillus d’hiver, navmesh élargi et rebake | PLG-1, PLG-3, PLG-4 | ✅ |
| **PLG-6** | HUD, sélection et contours des gisements | PLG-5 | ✅ |
| **PLG-7** | Non-régression (`isolation`, check, tests, build, session `pnpm dev`) et bilan | PLG-6 | ✅ |

## Détail

### PLG-0 — Consigne

- [x] Plan : [placement-gisements.md](placement-gisements.md)
- [x] Ce sprint : `sprint-placement-gisements.md`, prêt à lancer sur `feature/etape-2-gameplay`
- [x] Spécification d’étape 2, index documentation, dossier gameplay, roadmap, journal, idées

### PLG-1 — Assets USDZ → GLB runtime

- [x] Importer chaque USDZ dans Blender. Fusionner en un mesh. Centrer le pivot au sol.
- [x] Entrepôt : inspecter les quatre faces, refermer les murs arrière et latéraux incomplets, UV sur l’atlas existant, entrée alignée sur les huttes.
- [x] Arbre d’hiver : aligner pivot et gabarit sur `r8-v1-arbre.glb`.
- [x] Buisson à baies : aligner hauteur et centre sur `r8-v2-buisson.glb`.
- [x] Carotte : assembler une touffe de `2–3` racines, pivot au collet.
- [x] Archiver les sources dans `documentation/mocup/models/`. Exporter les runtime WebP dans `public/models/` (`1024` entrepôt et arbre d’hiver, `512` le reste, y compris `r8-s7-pierre-taille.glb`).
- [x] Ajouter les six fichiers à `TIER_1024` / `TIER_512` dans `tests/modelBudget.test.ts`.

### PLG-2 — Catalogue gisements, pierre et entrepôt

- [x] Écrire les tests de contrats : `stone`, archétypes de gisements, `warehouse`, capacités des tas.
- [x] Étendre `resources.ts` et `inhabitants.ts`.
- [x] Créer `resourceNodes.ts` et `valleyNodesPreset.ts` : lisière rive camp déterministe, forêt rive ouest inchangée.
- [x] Ajouter `warehouse` et `stone_pile` dans `structures.ts` ; plafonner `wood_pile` et `food_cache` ; retirer les `plot` et postes de marche devenus inutiles dans `campPreset.ts` ; ajouter `yaw`.
- [x] Brancher `addStock` sur `spoilFactor` puis place restante. Mettre `Colony.resourceNodes` et `priorityNodeId`.

### PLG-3 — Placement et construction libres

- [x] Écrire `tests/game/placement.test.ts`.
- [x] Implémenter `validateStructurePlacement`.
- [x] Adapter `startConstruction` et `advanceConstruction` à `{ kind, x, z, yaw }` et à plusieurs chantiers.
- [x] Vérifier que le seuil d’entrée suit `yaw`.

### PLG-4 — Récolte spatiale

- [x] Écrire `tests/game/resourceNodes.test.ts` et `tests/game/warehouseStorage.test.ts`.
- [x] Implémenter `selectHarvestTarget`, `stepHarvesting` et `refreshSeasonalNodes`.
- [x] Remplacer le rendement abstrait de cueillette et de bois par le prélèvement sur gisements, en gardant la chasse abstraite.
- [x] Arrêter le prélèvement quand le stockage de la ressource est plein.

### PLG-5 — Scène, fantôme, navmesh

- [x] Raycast terrain et `BuildDraft` : fantôme qui suit le curseur, rotation `R`, teinte valide / invalide, anneau d’emprise.
- [x] Synchroniser les structures dynamiques (chantier progressif, bâtiment debout).
- [x] Synchroniser les gisements : disparition, buisson nu, champignons d’automne, feuillu d’hiver.
- [x] Étendre le navmesh rive camp jusqu’à ~`30 m`. Rebaker seulement quand un obstacle change.
- [x] Faire marcher bûcherons, cueilleurs, carriers et bâtisseurs vers leur cible réelle.

### PLG-6 — HUD et sélection

- [x] Compteur Pierre, stocks `actuel / capacité`, métier Pierre, menu Entrepôt.
- [x] Sélection `{ kind: 'node', id }`, fiche, **Cibler en priorité**, contour d’un pixel.
- [x] La sélection d’un chantier libre et d’un bâtiment posé suit le picking déjà livré.

### PLG-7 — Non-régression et relecture

- [x] `tests/game/isolation.test.ts`, `pnpm check`, Vitest, `pnpm build`.
- [x] Session `pnpm dev` : poser hutte, séchoir et entrepôt avec rotation ; abattre un arbre de `15` bois ; cueillir un buisson qui devient nu et des champignons d’automne ; extraire de la pierre ; voir les contours.
- [x] Mettre à jour le journal, l’état du sprint et la spécification d’étape 2.

## Hors sprint

- Zone de déboisement dessinée à la main.
- Chasse spatiale, pêche, agriculture.
- Portage physique des ressources.
- Sélection des tas de stock.
- Variante d’hiver du sapin.
- Sauvegarde, liens familiaux, ères, lore, assets finaux d’étape 5.

## Ordre d’exécution

1. `PLG-0`, consigne documentaire. Fait.
2. `PLG-1`, conversion et réparation des assets. Peut avancer en parallèle de `PLG-2`.
3. `PLG-2`, catalogue et état.
4. `PLG-3` et `PLG-4`, placement et récolte, en TDD.
5. `PLG-5`, scène et navmesh.
6. `PLG-6`, HUD et sélection.
7. `PLG-7`, validation complète.
