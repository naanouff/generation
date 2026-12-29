# Sprint — Architecture des systèmes (`MAS`)

**Statut :** `MAS-0` à `MAS-6` livrés  
**Date :** 2026-12-27  
**Branche :** `feature/etape-2-gameplay`  
**Étape :** 2

Plan : [architecture-systemes.md](architecture-systemes.md).  
Spécification gameplay : [../etape-2.md](../etape-2.md).  
Sprint maquette gameplay : [sprint-maquette-gameplay.md](sprint-maquette-gameplay.md).

En cas de divergence : [../etape-2.md](../etape-2.md) > [architecture-systemes.md](architecture-systemes.md) > ce sprint > le code.

## Objectif

Ségréguer les systèmes de simulation, de projection HUD/3D et de scène w3dts, et poser leurs contrats d’interopérabilité (`ColonyModifiers`, `DomainEvent`, registres d’adaptateurs `BuildingDef` / `JobDef` / `EventDef`, `HudView`, contrôleurs `src/mocup/scene/*`), sans aucune régression fonctionnelle ni visuelle sur la partie jouable d’étape 2.

Critère de sortie :

- tous les tests existants et les nouveaux tests de contrats passent ;
- un bâtiment, un poste ou un événement à choix s’ajoute par registre, sans modifier le runner ni le DOM du HUD ;
- `src/hud/gameHud.ts` ne calcule plus aucune règle métier ;
- aucun fichier de logique de `src/` ne dépasse ~500 lignes ;
- `src/game/**/*.ts` reste intégralement exempt d’import `@naanouff/w3dts-*` ;
- une saison se joue dans `pnpm dev` exactement comme avant la refonte.

## Socle

Pas de nouvelle dépendance npm. Tout rendu 3D reste sur `@naanouff/w3dts-*`. La simulation reste pure, déterministe et sérialisable.

Fichiers prévus :

```text
src/game/kernel/events.ts
src/game/kernel/modifiers.ts
src/game/kernel/system.ts
src/game/kernel/runner.ts
src/game/systems/buildings.ts
src/game/systems/production.ts
src/game/systems/events.ts
src/game/systems/population.ts
src/game/systems/thermal.ts
src/game/systems/needs.ts
src/game/systems/climate.ts
src/game/systems/outcome.ts
src/game/colony.ts
src/game/step.ts
src/gameView/colonyView.ts
src/hud/hudView.ts
src/hud/gameHud.ts
src/mocup/ValleyProject.ts
src/mocup/scene/shaderGraphs.ts
src/mocup/scene/valleyWorldBuilder.ts
src/mocup/scene/valleyEnvironment.ts
src/mocup/scene/valleyCamera.ts
src/mocup/scene/colonySceneAdapter.ts
src/mocup/navRuntime.ts
src/mocup/navCrowdStep.ts
src/mocup/navPoseSystem.ts
tests/game/isolation.test.ts
tests/game/modifiers.test.ts
tests/game/kernel.test.ts
tests/game/buildingsRegistry.test.ts
tests/game/eventsRegistry.test.ts
tests/hud/hudView.test.ts
```

## TDD

Chaque palier de code commence par un test qui échoue, en anglais.

- `src/game` and all nested subdirectories never import `@naanouff/w3dts-*` ;
- `resolveModifiers` combines temperature offsets, fire wood multipliers, blocked jobs, housing places, unlocked jobs, and ration plans from multiple systems ;
- `stepGame` emits `personDied` and `dilemmaAnnounced` events and pauses the colony with the matching `pauseReason` ;
- registering a custom `BuildingDef` exposes its wood cost, build points, max count, and unlocked jobs without changing the construction runner ;
- registering a custom `EventDef` schedules, announces, applies player choices via `eventChoice`, and contributes modifiers without touching climate, needs, or production ;
- `selectHudView` projects clock, temperatures, stocks, DRY job gain estimates, inhabitant gauges, build eligibility, and generic dilemma choices without a DOM.

Hors TDD : câblage GPU de `ValleyProject` et contrôle visuel dans le navigateur (couvert par `tsc`, le build et l’essai live en `MAS-6`).

## Tickets

| Id | Titre | Dépend | Statut |
| -- | ----- | ------ | ------ |
| **MAS-0** | Consigne plan, sprint, index, journal, idées | — | ✅ |
| **MAS-1** | Isolation récursive et noyau `src/game/kernel/` (`modifiers`, `events`, `runner`) | MAS-0 | ✅ |
| **MAS-2** | Systèmes métier `src/game/systems/` et registres (`buildings`, `production`, `events`, `needs`, `thermal`, `climate`, `outcome`) | MAS-1 | ✅ |
| **MAS-3** | Projection pure `src/hud/hudView.ts`, dilemme générique HUD et découplage `colonyView.ts` | MAS-2 | ✅ |
| **MAS-4** | Découpage de `ValleyProject.ts` en contrôleurs `src/mocup/scene/*` | MAS-0 | ✅ |
| **MAS-5** | Découpage de `navRuntime.ts` (`navCrowdStep.ts`, `navPoseSystem.ts`) | MAS-0 | ✅ |
| **MAS-6** | Non-régression complète (tests, `tsc`, build, session navigateur) et bilan | MAS-3, MAS-4, MAS-5 | ✅ |

## Détail

### MAS-0 — Consigne

- [x] Plan d’architecture : [architecture-systemes.md](architecture-systemes.md)
- [x] Ce sprint : `sprint-architecture-systemes.md`
- [x] Index documentation, dossier gameplay, roadmap, journal, idées

### MAS-1 — Isolation récursive et noyau `src/game/kernel/`

- [x] Rendre `tests/game/isolation.test.ts` récursif sur toute l’arborescence `src/game/**/*.ts`.
- [x] Écrire `tests/game/modifiers.test.ts` et implémenter `ColonyModifiers` + `mergeModifiers`.
- [x] Écrire `tests/game/kernel.test.ts` et implémenter `DomainEvent`, `SimulationSystem`, `dispatchCommand` et `stepGame` (auto-pause sur `personDied` et `dilemmaAnnounced`, resynchronisation des postes).

### MAS-2 — Systèmes métier et registres (`src/game/systems/`)

- [x] Écrire `tests/game/buildingsRegistry.test.ts` et extraire `BUILDING_DEFS` + système `buildings` (`hut`, `dryer`, coûts, places, postes débloqués, émission `buildingCompleted`).
- [x] Extraire `JOB_DEFS` + système `production` (rendements réels et estimation journalière DRY, lecture de `blockedJobs` et `unlockedJobs`).
- [x] Écrire `tests/game/eventsRegistry.test.ts`, extraire `EVENT_DEFS` + système `events`, migrer `coldSnap` comme premier adaptateur et supporter la commande générique `eventChoice` (en conservant l’alias `coldSnap`).
- [x] Extraire `population`, `thermal`, `needs` (lecture de `rationPlan`, émission de `personDied`), `climate` (`outdoorTempOffsetC`) et `outcome` (`housingPlaces`).
- [x] Brancher les façades de `src/game/step.ts` et `src/game/colony.ts` sur le runner en gardant tous les tests `tests/game/*.test.ts` au vert.

### MAS-3 — Projection HUD et adaptateur vue 3D

- [x] Écrire `tests/hud/hudView.test.ts` et implémenter `src/hud/hudView.ts` (`selectHudView`).
- [x] Alléger `src/hud/gameHud.ts` pour consommer uniquement `HudView`, générer dynamiquement les boutons de choix de `activeDilemma` et retirer les calculs métier du DOM.
- [x] Mettre à jour `index.html` si nécessaire pour héberger le conteneur de boutons de choix dynamiques tout en gardant le style Tailwind/Lucide actuel.
- [x] Faire lire `resolveModifiers(colony)` par `src/gameView/colonyView.ts` et supprimer l’import direct de `coldSnap.ts`.

### MAS-4 — Contrôleurs de scène (`src/mocup/scene/`)

- [x] Extraire `shaderGraphs.ts` (fonctions WGSL et chargement des graphes).
- [x] Extraire `valleyWorldBuilder.ts` (création de la vallée, rivière, végétation, camp, habitants et repères, retournant `ValleySceneHandles`).
- [x] Extraire `valleyEnvironment.ts` (ciel, soleil, lumière du feu, météo, flaques, brouillard, ombres CSM, HBAO).
- [x] Extraire `valleyCamera.ts` (presets orbitaux, bornage et LOD d’herbe).
- [x] Extraire `colonySceneAdapter.ts` (`followColony`).
- [x] Ramener `src/mocup/ValleyProject.ts` à un orchestrateur. Il tient 336 lignes, sous le plafond ~500 du sprint ; le ticket visait < 250.

### MAS-5 — Découpage de `navRuntime.ts`

- [x] Extraire `src/mocup/navCrowdStep.ts` (séparation, évitement, demi-tour face à face, `stallWatch`, garde de placement sur le mesh).
- [x] Extraire `src/mocup/navPoseSystem.ts` (mélange marche/idle, cadence selon `pace` et `paused`, hauteur terrain, pli de l’herbe).
- [x] Conserver dans `src/mocup/navRuntime.ts` l’état runtime, le client worker, les fonctions publiques et l’assemblage ECS (< 350 lignes), avec tous les tests `campNav*` et `inhabitant*` au vert.

### MAS-6 — Non-régression et relecture

- [x] Passer `pnpm test` et `pnpm build` (`tsc && vite build`) sans erreur. 75 fichiers, 323 tests.
- [x] Vérifier le nombre de lignes des fichiers refondus (aucun god-file). `ValleyProject.ts` 336, `navCrowdStep.ts` 333, `navRuntime.ts` 290, `gameHud.ts` 276.
- [x] Vérifier dans le navigateur (`pnpm dev`) : HUD, affectation, chantier masqué, nuit en hutte à x4, pause habitants/météo, annonce et choix d’événement.
- [x] Mettre à jour le journal et l’état du sprint.

## Hors sprint

- Ajout de nouveaux événements, maladies, fatigues, recettes ou bâtiments.
- Modification des valeurs d’équilibrage de `src/game/balance.ts`.
- Sauvegarde, liens familiaux, placement libre, étapes 3 à 6.

## Ordre d’exécution

1. `MAS-0`, consigne documentaire. Fait.
2. `MAS-1`, garde-fou récursif et noyau `kernel/` en TDD. Fait.
3. `MAS-2`, migration des systèmes métier et registres en TDD. Fait.
4. `MAS-3`, découplage `HudView`, `gameHud` et `colonyView`. Fait.
5. `MAS-4` et `MAS-5`, découpage scène et navigation w3dts. Fait.
6. `MAS-6`, validation complète et relecture. Fait.
