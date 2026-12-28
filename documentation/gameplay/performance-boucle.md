# Performance de la boucle jouable après `PLG`

**Statut :** livré  
**Étape :** 2 — maquette gameplay  
**Spécification :** [../etape-2.md](../etape-2.md)  
**Sprint :** [sprint-performance-boucle.md](sprint-performance-boucle.md)  
**Placement et gisements :** [placement-gisements.md](placement-gisements.md)  
**Optimisation d’étape 1.5 :** [../mocup/optimisation.md](../mocup/optimisation.md)  
**Dossier :** [README.md](README.md)

Après la livraison de `PLG`, la session souffre de chutes nettes de FPS — surtout pendant les heures de travail (`7 h`–`19 h`) et au survol de la scène — ainsi que de freezes ponctuels lors de la pose ou de l’achèvement d’un bâtiment et à l’abattage d’un arbre. Cette passe corrige les six causes relevées dans la boucle par image, sans toucher aux règles de jeu de `src/game/` ni au rendu visuel.

## Constat dans le code actuel

1. **Scan linéaire `O(N)` sur ~50 000 triangles à chaque image (`nearestCampNavPoint`).** Passer `CAMP_NAV_RADIUS` de `16` à `30` (`CAMP_NAV_STEP = 0.25`) dans `src/mocup/blockout/valleyNavMesh.ts` a porté la grille à `241 × 241` sommets, soit ~50 000 triangles marchables. Or `TriangleNavMesh.findTriangleContainingXZ` (`@naanouff/w3dts-navmesh`) parcourt tous les triangles linéairement. Dans `src/gameView/applyValleyPresentation.ts`, chaque bûcheron, carrier ou bâtisseur appelle `nearestCampNavPoint(x, z)` à chaque frame vers un arbre, un rocher ou un chantier dont le centre est creusé hors du navmesh : `6` à `12` anneaux × `24` angles = `145` à `289` échecs complets × ~`50 000` triangles, soit jusqu’à **~38 millions de tests de triangles par frame** sur le thread principal. Le même scan linéaire ralentit l’évitement (`src/mocup/navCrowdStep.ts`) et le worker (`src/mocup/blockout/campNavPlanner.ts`).
2. **Rebake synchrone doublé aux changements d’obstacles.** Dans `src/mocup/navRuntime.ts` et `src/mocup/blockout/valleyNavMesh.ts`, `bakeCampNavMesh` échantillonne `58 081` sommets, évalue ~`460 000` fois `isCampWalkable`, instancie un premier `new TriangleNavMesh` (`50 000` centres et ~`150 000` clés string dans `buildNeighbors`), puis `createNavMeshSystem` de `w3dts-navmesh` en instancie aussitôt un second sur la même image, en plus de celui du worker : blocage de **~400 à 900 ms** à chaque ouverture/fin de chantier ou disparition d’arbre/rocher.
3. **Course asynchrone et fuite d’entités/textures GPU dans les syncs de scène.** `src/mocup/scene/colonySceneAdapter.ts` lance `void syncResourceNodes(...)` et `void syncDynamicStructures(...)` à chaque frame sans verrou `inFlight`. Dans `src/mocup/scene/resourceNodeScene.ts`, `const cache = new Map()` est recréé à chaque image ; pendant les frames où `await uploadGlbTexture` (`createImageBitmap`) est en attente (pose d’un bâtiment, passage à l’hiver, buisson vidé), plusieurs chargements concurrents créent des textures WebGPU et des `SceneNode` dupliqués qui restent orphelins à pleine échelle dans la scène. Sur les frames calmes, `setScale` appelle quand même `updateLocalTransform()` sur les 42 gisements.
4. **Invalidation permanente de `world._generation` par les contours.** Dans `src/mocup/scene/selectionOutline.ts`, `syncSelectionOutlines` appelle `hideAll` (`world.addComponent(..., new HiddenComponent())`) puis `showSubject` (`world.removeComponent(..., HiddenComponent)`) à chaque frame. Dès qu’une cible est sélectionnée ou survolée, `world._generation` augmente de 2 à 4 par image, ce qui invalide **tous les caches `world.query(...)`** et le **cache de batching `RenderableComponent` de `w3dts-core`** à chaque frame. De plus, `spawnPlotProxy` instancie 42 `Mesh` et 84 `Material` séparés au lieu de les mutualiser.
5. **Entités cachées par `scale = 0` toujours soumises au rendu et aux ombres CSM.** Les champignons hors automne (`32 700` triangles), les gisements épuisés, les 3 fantômes de chantier inactifs (dont `WarehouseGhost` à `17 107` triangles), `huts[2]`, `dryer` et les `activityMarks` inactifs gardent `RenderableComponent.visible = true` et `castShadow = true` avec une échelle nulle : `w3dts` inverse leur matrice singulière et soumet leurs sommets à la passe principale et aux 3 cascades CSM. Les petits gisements au sol (`wild_carrot`, `mushroom_patch`, ~`53 600` triangles cumulés) projettent aussi dans les 3 cascades CSM.
6. **Survol haute fréquence et écritures DOM redondantes.** Dans `src/main.ts`, chaque `pointermove` (`120–250 Hz`) relance `getBoundingClientRect()` et projette ~`55` cibles (~`360` allocations `vec4`), même pendant un `draft` de pose. `ValleyProject.followColony` calcule `colonyView(colony)` deux fois par image. `atelierPanel.ts` synchronise ses contrôles DOM même panneau fermé, et `gameHud.ts` reconstruit les SVG Lucide de la fiche inspectée (`paintIcons`) à chaque dixième récolté sur un gisement sélectionné.

## Vue d’ensemble

```mermaid
flowchart TD
  subgraph frameLoop [Boucle requestAnimationFrame - src/main.ts]
    Hover["Survol differe 1x/frame si pointeur deplace (hors draft)"]
    ViewOnce["colonyView calcule 1x par frame"]
    Outlines["syncSelectionOutlines par diff de cles (0 churn HiddenComponent)"]
    SceneSync["syncResourceNodes / syncDynamicStructures avec cache persistant, verrou inFlight et diff"]
    Approach["nearestCampNavPoint memoise par (obstacleKey, x, z)"]
    HudSync["HUD et atelier synchronises seulement sur valeur modifiee"]
  end

  subgraph navCore [Navigation rive camp 30 m - src/mocup]
    Step["Bake sans double TriangleNavMesh ; pas conserve a 0.25 m"]
    Grid["Index spatial XZ en cases (findTriangleAtXZ en O(1))"]
    Crowd["Evitement, separation et worker A* branches sur la grille XZ"]
  end

  Hover --> Outlines
  ViewOnce --> SceneSync
  ViewOnce --> Approach
  Step --> Grid
  Grid --> Approach
  Grid --> Crowd
```

## Décisions

- **Aucune règle de jeu ne bouge.** `src/game/` reste intact et sans import `@naanouff/w3dts-*`. La rive du camp garde son rayon navigable de `30 m`, ses gisements, ses chantiers libres et ses contours d’un pixel.
- **Pas de modification des paquets `@naanouff/w3dts-*`.** L’indexation spatiale XZ s’ajoute côté dépôt autour des tableaux `vertices` / `indices` du navmesh, sans toucher au moteur.
- **Zéro mutation ECS ou GPU sur une image stable.** Tant que la sélection, le survol, les obstacles et l’état visuel des gisements/chantiers ne changent pas, la boucle par image ne crée ni ressource GPU, ni `HiddenComponent`, ni recalcul de chemin d’approche.

## 1. Index spatial XZ et cache des points d’approche

Un module dédié `src/mocup/blockout/navSpatialGrid.ts` indexe les triangles d’un maillage `(vertices, indices)` dans une grille régulière en `XZ` (pas `1.0 m`) à partir de la boîte englobante de chaque triangle :

- `createNavSpatialGrid(vertices, indices)` construit une seule fois les listes plates d’indices de triangles par cellule ;
- `findTriangleAtXZ(grid, x, z)` teste uniquement les `2` à `8` triangles de la cellule (`O(1)` au lieu de ~`50 000`) ;
- `isOnCampNavMesh`, `nearestCampNavPoint`, `navCrowdStep` (`isWalkable`, séparation, garde de placement) et `campNavPlanner` / `navPath` (`hasNavLineOfSight`, `cornerFillet`, `snapToMesh`) passent par cette grille lorsqu’elle est disponible ;
- `nearestCampNavPoint(x, z)` est mémoïsé dans une `Map` invalidée uniquement quand `obstacleKey` change : un gisement ou un chantier ne calcule son point d’approche marchable qu’une seule fois.

## 2. Allègement du bake et du pathfinding à `30 m`

- `CAMP_NAV_STEP` reste à `0.25` m. Les essais `0.4` puis `0.3` faisaient sortir des poses d’habitants du maillage, fuyaient vers le sol non marchable et cassaient les routes de postes, portes de hutte et le garde de placement. Le bake continue d’échantillonner `241 × 241` sommets ; le gain par image vient de la grille spatiale, pas d’un maillage plus grossier.
- `bakeCampNavMesh` ne construit plus un `new TriangleNavMesh` intermédiaire inutile : `campNavMesh()` le construit paresseusement seulement lorsqu’un appel hors runtime ECS le demande, tandis que `NavMeshSystem` construit celui du runtime et le worker construit le sien.
- Dans `src/mocup/blockout/campNavPlanner.ts`, `snapToMesh` et le filtrage de `meshAvoidingReserved` réutilisent l’index spatial pour ramener la planification d’une route à quelques millisecondes.

## 3. Verrous async, cache de modèles et visibilité GPU réelle

- Dans `src/mocup/blockout/propModels.ts`, `loadUploadedProp` met en cache ses promesses de chargement par clé `(url, foliage, surface)` (vidé par `resetMaterialCache`), afin qu’aucun GLB ni aucune `GPUTexture` ne soit décodé ou envoyé deux fois en VRAM.
- Dans `src/mocup/scene/resourceNodeScene.ts` et `src/mocup/scene/dynamicStructures.ts` :
  - le cache de modèles vit sur le handle, pas dans la fonction appelée à chaque frame ;
  - une `Map<string, Promise<void>>` (`inFlight`) empêche tout `spawnMesh` concurrent pour un même `id` pendant un `await` ;
  - chaque entrée mémorise son dernier état appliqué (`visual`, `visible`, `scale`) et ne touche à `TransformComponent` / `RenderableComponent` que si l’état a changé.
- Masquage GPU réel : un helper partagé coupe `RenderableComponent.visible = false` (en plus ou à la place de `scale = 0`, uniquement lors des transitions) sur les gisements absents ou hors saison, les structures retirées, les fantômes de chantier inactifs (`src/mocup/blockout/campGhost.ts`), `huts[2]`, `dryer` et les `activityMarks` masqués.
- Ombres : `castShadow = false` sur `mushroom_patch`, `wild_carrot` et les fantômes de chantier.

## 4. Contours de sélection sans invalidation de `world.generation`

- Dans `src/mocup/scene/selectionOutline.ts`, `SelectionOutlineHandle` mémorise `activeSelectionKey: string | null` et `activeHoverKey: string | null`.
- `syncSelectionOutlines` calcule les deux nouvelles clés (`selection`, `hover`) ; si elles sont identiques à l’image précédente, la fonction sort immédiatement sans appeler `addComponent` ni `removeComponent`, gardant `world.generation` stable et préservant les caches de requêtes et de batchs de `w3dts-core`.
- `spawnPlotProxy` partage un unique `Mesh` de disque et deux matériaux `maskMaterial` (`PlotHover`, `PlotSelection`) entre les 42 gisements.

## 5. Survol différé et allègement DOM par image

- Dans `src/main.ts`, `pointermove` enregistre seulement les coordonnées client du pointeur (et ne déclenche pas de survol tant qu’un `draft` de construction est actif). `follow()` résout `pickAt` au plus une fois par image uniquement lorsque le pointeur a bougé depuis la dernière image.
- Dans `src/mocup/ValleyProject.ts`, `followColony` réutilise la vue retournée par `followColonyScene` (ou calcule `colonyView` une seule fois) au lieu de la recalculer pour la météo.
- Dans `src/mocup/atelierPanel.ts`, `sync` court-circuite les écritures internes des contrôles tant que `panelOpen` est `false` et que les réglages n’ont pas changé.
- Dans `src/hud/gameHud.ts`, les compteurs de la barre du haut ne réécrivent `textContent` / `aria-pressed` que si la chaîne change, et la fiche d’inspection sépare la clé de structure/actions de la clé des lignes de texte pour ne pas relancer `paintIcons(inspect)` à chaque dixième récolté.

## Critères de validation

- En session `pnpm dev`, de jour avec travailleurs affectés au bois, à la pierre, à la cueillette et à un chantier, le frame-time reste fluide et régulier, sans chute au survol ni doublon de mesh lors de la pose d’un bâtiment.
- `world.generation` ne bouge pas d’une image à l’autre quand la sélection et le survol restent identiques.
- Toute la suite (`pnpm check`, Vitest, `pnpm build`) passe au vert.

## Livraison

Session `pnpm dev` du 2026-12-28, automne, jour, cueillette / bois / pierre / construction affectés, hutte sélectionnée, survol, pose d’un séchoir : `65–67 FPS`, `14,8–15,3 ms`, `~215–274 draws`. Pas de doublon de hutte. `src/game/` inchangé.

`pnpm check` vert. Vitest : 87 fichiers, 373 tests. `pnpm build` vert, avec les avertissements déjà connus du logger w3dts et de la taille de chunk.

Résidu : la pose du séchoir a encore produit une image à ~`580 ms`. Le bake reste à `0,25 m` (`241 × 241`) ; le gel de près d’une seconde n’est plus le régime, un à-coup de rebake reste. Le déport du bake dans un worker est consigné.

## Hors passe

- Instancing dynamique par lots des arbres et plantes récoltables (inutile si le culling `visible = false` et le retrait des ombres des petites plantes suffisent).
- Déport complet de `bakeCampNavMesh` dans un Web Worker dédié : le pas est resté `0,25 m`, et la pose d’un chantier a encore mesuré ~`580 ms`.
- Toute modification de `src/game/` ou des paquets `@naanouff/w3dts-*`.
