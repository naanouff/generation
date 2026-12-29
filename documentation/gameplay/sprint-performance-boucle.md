# Sprint — Performance de la boucle jouable (`PFB`)

**Statut :** livré (`PFB-0` à `PFB-5`)  
**Date :** 2026-12-28  
**Branche :** `feature/etape-2-gameplay`  
**Étape :** 2 — correctif de performance post-`PLG`

Plan : [performance-boucle.md](performance-boucle.md).  
Placement et gisements : [placement-gisements.md](placement-gisements.md).  
Spécification gameplay : [../etape-2.md](../etape-2.md).  
Optimisation d’étape 1.5 : [../mocup/optimisation.md](../mocup/optimisation.md).

En cas de divergence : [../etape-2.md](../etape-2.md) > [performance-boucle.md](performance-boucle.md) > ce sprint > le code.

## Objectif

Éliminer les chutes de FPS continues et les freezes ponctuels apparus après `PLG`, sans changer les règles de simulation ni le rendu de la vallée.

Critère de sortie :

- les requêtes de triangle XZ du navmesh (`30 m`) passent en `O(1)` via une grille spatiale, et `nearestCampNavPoint` est mémoïsé par état d’obstacles ;
- le bake du navmesh ne duplique plus `TriangleNavMesh` sur le thread principal et ramène son pas à un budget fluide ;
- `syncResourceNodes` et `syncDynamicStructures` ne lancent jamais deux chargements concurrents pour une même entité et ne fuient ni `SceneNode` ni `GPUTexture` ;
- `syncSelectionOutlines` garde `world.generation` fixe tant que la sélection et le survol ne changent pas ;
- les gisements/fantômes masqués coupent `RenderableComponent.visible`, et les petits gisements au sol ne projettent plus dans les cascades d’ombres ;
- le survol est évalué au plus une fois par image (hors `draft`), et le HUD / l’atelier n’écrivent dans le DOM que sur changement ;
- `src/game/**/*.ts` reste inchangé et sans import `@naanouff/w3dts-*` ;
- `pnpm check`, Vitest, `pnpm build` et une mesure sous `pnpm dev` valident le gain.

## Socle

Pas de nouvelle dépendance npm. Tout rendu 3D reste sur `@naanouff/w3dts-*`. Aucun fichier de `src/game/` n’a besoin de changer.

Fichiers prévus :

```text
src/mocup/blockout/navSpatialGrid.ts
src/mocup/blockout/valleyNavMesh.ts
src/mocup/blockout/campNavPlanner.ts
src/mocup/blockout/navPath.ts
src/mocup/blockout/inhabitantPlacementGuard.ts
src/mocup/blockout/propModels.ts
src/mocup/blockout/campGhost.ts
src/mocup/blockout/activityMarks.ts
src/mocup/navRuntime.ts
src/mocup/navCrowdStep.ts
src/mocup/ValleyProject.ts
src/mocup/atelierPanel.ts
src/mocup/scene/colonySceneAdapter.ts
src/mocup/scene/resourceNodeScene.ts
src/mocup/scene/dynamicStructures.ts
src/mocup/scene/selectionOutline.ts
src/gameView/applyValleyPresentation.ts
src/hud/gameHud.ts
src/main.ts
tests/navSpatialGrid.test.ts
tests/resourceNodeScene.test.ts
tests/selectionOutlineVisibility.test.ts
```

## TDD

Chaque palier de code commence par un test qui échoue, en anglais.

- `createNavSpatialGrid` finds the exact same containing triangle as `TriangleNavMesh.findTriangleContainingXZ` across walkable and obstacle points ;
- `nearestCampNavPoint` caches obstacle approach queries until `navObstacleKey` changes ;
- concurrent `syncResourceNodes` and `syncDynamicStructures` calls while a model load is pending spawn only one `SceneNode` per instance and mark hidden nodes `RenderableComponent.visible = false` ;
- `syncSelectionOutlines` leaves `world.generation` unchanged when called repeatedly with the same `selected` and `hovered` targets, and shares a single disc mesh across resource-node proxies.

Hors TDD : mesure live FPS / frame-time / draws dans `pnpm dev`.

## Tickets

| Id | Titre | Dépend | Statut |
| -- | ----- | ------ | ------ |
| **PFB-0** | Consigne analyse, plan, sprint, index, journal, idées | — | ✅ |
| **PFB-1** | TDD grille spatiale XZ du navmesh, cache `nearestCampNavPoint` et allègement du bake/pathfinding | PFB-0 | ✅ |
| **PFB-2** | TDD verrous async, cache de props et visibilité GPU (`visible` + `castShadow`) sur gisements, structures et fantômes | PFB-0 | ✅ |
| **PFB-3** | TDD stabilisation de `syncSelectionOutlines` (`world.generation`) et mutualisation des disques de gisements | PFB-0 | ✅ |
| **PFB-4** | Survol différé `1x/frame`, déduplication de `colonyView` et réduction des écritures DOM HUD/atelier | PFB-1, PFB-2, PFB-3 | ✅ |
| **PFB-5** | Non-régression (`check`, Vitest, `build`), mesure live sous `pnpm dev` et bilan documentaire | PFB-4 | ✅ |

## Détail

### PFB-0 — Consigne

- [x] Analyse et plan : [performance-boucle.md](performance-boucle.md)
- [x] Ce sprint : `sprint-performance-boucle.md`, prêt à lancer sur `feature/etape-2-gameplay`

### PFB-1 — Navmesh spatial `O(1)` et allègement du bake

- [x] Écrire `tests/navSpatialGrid.test.ts` (parité avec `findTriangleContainingXZ`, points hors maillage, cache `nearestCampNavPoint` invalidé par `navObstacleKey`).
- [x] Créer `src/mocup/blockout/navSpatialGrid.ts` et brancher `isOnCampNavMesh`, `nearestCampNavPoint`, `navCrowdStep`, `campNavPlanner`, `navPath` et `inhabitantPlacementGuard`.
- [x] Retirer le `new TriangleNavMesh` redondant de `bakeCampNavMesh` et garder `CAMP_NAV_STEP` à `0.25 m` : les essais `0.4` puis `0.3` cassaient les tests `valleyNavMesh`, `campNavDrive`, `campNavStall`, `inhabitantPlacementGuard` et `jobPosts`.

### PFB-2 — Syncs async sans course et visibilité GPU réelle

- [x] Écrire les tests d’idempotence concurrente et de `RenderableComponent.visible` / `castShadow` (`tests/resourceNodeScene.test.ts`).
- [x] Mettre en cache les promesses de `loadUploadedProp` dans `propModels.ts` (purgé par `resetUploadedPropCache`, appelé depuis `ValleyProject.initializeScene` après `resetMaterialCache`).
- [x] Persister le cache, les verrous `inFlight` et le dernier état appliqué dans `resourceNodeScene.ts` et `dynamicStructures.ts`.
- [x] Passer les gisements collectables (`resourceNodeScene.ts`) en GPU instancing dynamique (`InstancedMeshComponent` par variante visuelle `r8-*`), avec signature par lot pour éviter toute réécriture de `GPUBuffer` tant que `remaining > 0` sans changement d’état ou de saison.
- [x] Couper `RenderableComponent.visible = false` sur les fantômes inactifs (`campGhost.ts`), `huts[2]`, `dryer` et les `activityMarks` masqués ; passer `castShadow = false` sur les lots `mushroom_patch`, `wild_carrot` et les fantômes.

### PFB-3 — Contours sans churn `HiddenComponent`

- [x] Étendre `tests/selectionOutlineVisibility.test.ts` : `world.generation` constant sur appels répétés à état identique, et highlight/sélection 3D sur les gisements avec deux seuls proxys réutilisables.
- [x] Différencier `activeSelectionKey` / `activeHoverKey` dans `src/mocup/scene/selectionOutline.ts`, supprimer les 86 disques de gisements au sol au profit de 2 proxys 3D réutilisables (`Hover-resource-node`, `Select-resource-node`), et dériver `ValleyFoliageMask` depuis `ValleyFoliagePBR` pour synchroniser le vent sur les arbres et buissons.

### PFB-4 — Survol et DOM par image

- [x] Dans `src/main.ts`, différer `pickAt` au `requestAnimationFrame` uniquement si le pointeur a bougé et qu’aucun `draft` n’est actif.
- [x] Dans `ValleyProject.ts`, calculer `colonyView(colony)` une seule fois par `followColony`.
- [x] Dans `atelierPanel.ts` et `gameHud.ts`, éviter les écritures DOM inchangées (panneau fermé, compteurs stables, mise à jour texte d’inspection sans `paintIcons` tant que les actions ne changent pas).

### PFB-5 — Validation et mesure

- [x] Lancer `pnpm check`, la suite Vitest complète (87 fichiers, 373 tests, ~75 s avec `--maxWorkers=2` pendant `pnpm dev`) et `pnpm build`.
- [x] Mesurer en session `pnpm dev` (jour, travailleurs affectés au bois, à la pierre, à la cueillette et à un chantier, survol, pose de séchoir) : `65–67 FPS`, `14,8–15,3 ms`, `~215–274 draws`, pas de gel d’image continue, pas de doublon de hutte. La pose du séchoir a encore produit une image à ~`580 ms` (rebake `0,25 m`).
- [x] Mettre à jour ce sprint, [performance-boucle.md](performance-boucle.md), [../README.md](../README.md), [../etape-2.md](../etape-2.md), [../roadmap.md](../roadmap.md), [../idees.md](../idees.md) et [../journal.md](../journal.md).

## Hors sprint

- Modification de `src/game/` ou des règles d’équilibrage.
- Modification des paquets `@naanouff/w3dts-*`.
- Déport de `bakeCampNavMesh` dans un Web Worker dédié : résidu consigné, le rebake à `0,25 m` dépasse encore une image.

## Ordre d’exécution

1. `PFB-0`, consigne documentaire. Fait.
2. `PFB-1`, `PFB-2` et `PFB-3`, indépendants, chacun en TDD. Fait.
3. `PFB-4`, survol et allègement DOM. Fait.
4. `PFB-5`, non-régression, mesure live et bilan. Fait.
