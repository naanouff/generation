# Sprint — Modèle de données (`MOD`)

**Statut :** livré (`MOD-0` à `MOD-5`)  
**Date :** 2026-12-27  
**Branche :** `feature/etape-2-gameplay`  
**Étape :** 2

Plan : [modele-donnees.md](modele-donnees.md).  
Spécification gameplay : [../etape-2.md](../etape-2.md).  
Architecture : [architecture-systemes.md](architecture-systemes.md).  
Sélection : [selection.md](selection.md).  
Sprint maquette gameplay : [sprint-maquette-gameplay.md](sprint-maquette-gameplay.md).

En cas de divergence : [../etape-2.md](../etape-2.md) > [modele-donnees.md](modele-donnees.md) > ce sprint > le code.

## Objectif

Poser le modèle de données du jeu dans `src/game/model/` par contrats d’interfaces (`HousingContract`, `HeatSourceContract`, `WorkshopContract`, `StorageContract`, `ConstructibleContract`, `ResourceDef`, `AgeClassDef`) et migrer `Colony` vers des instances pures sérialisables (`structures: StructureInstance[]`), à règles et équilibrage constants sur l’étape 2.

Critère de sortie :

- `Colony` ne porte plus de compteurs ad hoc (`hutCount`, `dryerBuilt`, `fireLit`, `site`, `stocks`) : logements, foyer, ateliers/postes, chantiers et dépôts passent par `colony.structures` ;
- chaque logement porte son propre `capacity` et `heatBonusC`, lu par la thermique, la naissance de printemps et la fiche de sélection ;
- le foyer porte son `HeatSourceContract`, les postes et le séchoir leur `WorkshopContract`, les dépôts leur `StorageContract` ;
- les stocks ont une seule source de vérité dans les instances de stockage (`stocksOf`, `addStock`, `takeStock`) ;
- les positions logiques du camp ne sont plus dupliquées dans `thermal.ts` et `jobPosts.ts` ;
- `src/game/**/*.ts` reste sans import `@naanouff/w3dts-*`, aucun module ne dépasse ~500 lignes, et toute la suite Vitest + `pnpm build` passe ;
- une saison se joue dans `pnpm dev` exactement comme avant, sélection et contours compris.

## Socle

Pas de nouvelle dépendance npm. Tout rendu 3D reste sur `@naanouff/w3dts-*`. Aucun chiffre de `src/game/balance.ts` ne bouge.

Fichiers prévus :

```text
src/game/model/resources.ts
src/game/model/inhabitants.ts
src/game/model/structures.ts
src/game/model/campPreset.ts
src/game/colony.ts
src/game/kernel/modifiers.ts
src/game/kernel/runner.ts
src/game/systems/buildings.ts
src/game/systems/thermal.ts
src/game/systems/production.ts
src/game/systems/needs.ts
src/game/systems/outcome.ts
src/hud/hudView.ts
src/gameView/colonyView.ts
src/gameView/jobPosts.ts
src/gameView/selection.ts
src/gameView/selectionOutline.ts
src/mocup/scene/valleyPick.ts
tests/game/modelContracts.test.ts
tests/game/colonyStructures.test.ts
```

## TDD

Chaque palier de code commence par un test qui échoue, en anglais.

- `STRUCTURE_DEFS` exposes `HousingContract`, `HeatSourceContract`, `WorkshopContract`, `StorageContract`, and `ConstructibleContract` through narrow type guards ;
- `createColony` instantiates standing huts, buildable plots, campfire, job posts, and storage piles with single-source stocks via `stocksOf`, `addStock`, and `takeStock` ;
- `addStock` respects storage `acceptedResources` and optional `capacity` limits while keeping step-2 open piles uncapped ;
- `feltTempC` and `homeAssignmentOf` use each standing housing structure's own `capacity` and `heatBonusC` and each lit heat source's `HeatSourceContract` ;
- `startConstruction` and `advanceConstruction` transition a structure instance from `plot` to `site` to `standing` and unlock its `WorkshopContract` job ;
- `selectHudView`, `colonyView`, and `selectInspectView` project stocks, plots, sites, huts, fire, and posts directly from `colony.structures`.

Hors TDD : contrôle visuel live dans `pnpm dev` en `MOD-5`.

## Tickets

| Id | Titre | Dépend | Statut |
| -- | ----- | ------ | ------ |
| **MOD-0** | Consigne plan, sprint, spec, index, journal, idées | — | ✅ |
| **MOD-1** | Contrats et catalogue statique `src/game/model/` (`resources`, `inhabitants`, `structures`, `campPreset`), en TDD | MOD-0 | ✅ |
| **MOD-2** | Migration de `Colony` vers `structures: StructureInstance[]` et sélecteurs/mutateurs purs de stocks et structures, en TDD | MOD-1 | ✅ |
| **MOD-3** | Branchement des systèmes (`buildings`, `thermal`, `production`, `needs`, `outcome`, `modifiers`) sur les contrats, en TDD | MOD-2 | ✅ |
| **MOD-4** | Adaptation des projections et du picking (`hudView`, `colonyView`, `selection`, `selectionOutline`, `jobPosts`, `valleyPick`) | MOD-3 | ✅ |
| **MOD-5** | Non-régression complète (`isolation`, Vitest, `pnpm check`, `pnpm build`, session `pnpm dev`) et bilan | MOD-4 | ✅ |

## Détail

### MOD-0 — Consigne

- [x] Plan du modèle de données : [modele-donnees.md](modele-donnees.md)
- [x] Ce sprint : `sprint-modele-donnees.md`, prêt à lancer sur `feature/etape-2-gameplay`
- [x] Spécification d’étape 2, index documentation, dossier gameplay, roadmap, journal, idées

### MOD-1 — Contrats et catalogue statique (`src/game/model/`)

- [x] Écrire `tests/game/modelContracts.test.ts`.
- [x] Implémenter `resources.ts` (`ResourceId`, `ResourceAmounts`, `ResourceDef`, `RESOURCE_DEFS`).
- [x] Implémenter `inhabitants.ts` (`AgeClass`, `AgeClassDef`, `AGE_CLASS_DEFS`).
- [x] Implémenter `structures.ts` (`ConstructibleContract`, `HousingContract`, `HeatSourceContract`, `WorkshopContract`, `StorageContract`, `StructureArchetype` et ses interfaces dérivées, gardes de type, registre `STRUCTURE_DEFS` / `registerStructureDef` / `resetStructureDefs`).
- [x] Implémenter `campPreset.ts` (`StructureInstance`, positions uniques du camp d’étape 2, fabrique initiale des structures, y compris `post:drying`).

### MOD-2 — État `Colony` et gestion pure des stocks / structures

- [x] Écrire `tests/game/colonyStructures.test.ts`.
- [x] Remplacer `hutCount`, `dryerBuilt`, `site`, `fireLit` et `stocks` dans `Colony` (`src/game/colony.ts`) par `structures: StructureInstance[]`.
- [x] Implémenter `stocksOf`, `addStock`, `takeStock`, `standingStructures`, `standingCount`, `activeConstructionSite` et les helpers de test purs permettant d’ajuster stocks ou état d’une structure sans violer l’unicité de la source.
- [x] Mettre à jour `tests/game/colony.test.ts`.

### MOD-3 — Systèmes métier sur contrats

- [x] Adapter `src/game/systems/buildings.ts` et `tests/game/buildingsRegistry.test.ts` + `tests/game/construction.test.ts` pour piloter les transitions `plot` → `site` → `standing` sur `colony.structures` tout en conservant l’extensibilité par registre.
- [x] Adapter `src/game/kernel/modifiers.ts` et `tests/game/modifiers.test.ts` pour sommer `housing.capacity` et débloquer `workshop.job` depuis les instances debout.
- [x] Adapter `src/game/systems/thermal.ts` et `tests/game/heat.test.ts` pour lire `HousingContract` (`capacity`, `heatBonusC` propre à chaque logement), `HeatSourceContract` et les positions des instances de `colony.structures` (avec un test prouvant que deux logements aux `heatBonusC` distincts chauffent différemment leurs occupants).
- [x] Adapter `src/game/systems/production.ts`, `src/game/systems/needs.ts`, `src/game/systems/outcome.ts` et `src/game/kernel/runner.ts` (+ tests associés) pour lire `AgeClassDef`, `ResourceDef`, `HeatSourceContract`, `WorkshopContract` et muter les dépôts `StorageContract`.

### MOD-4 — Projections HUD, vue 3D et sélection

- [x] Adapter `src/hud/hudView.ts` et `tests/hud/hudView.test.ts` sur `stocksOf(colony)` et les archétypes constructibles.
- [x] Adapter `src/gameView/colonyView.ts`, `src/gameView/jobPosts.ts`, `src/gameView/selection.ts`, `src/gameView/selectionOutline.ts` et `src/mocup/scene/valleyPick.ts` (+ leurs tests) pour lire directement `colony.structures` et ses positions uniques.

### MOD-5 — Non-régression et relecture

- [x] Vérifier `tests/game/isolation.test.ts` sur `src/game/model/*.ts`.
- [x] Passer `pnpm check`, `pnpm test` et `pnpm build`.
- [x] Vérifier dans `pnpm dev` : HUD, stocks, affectation, lancement et avancement d’un chantier, nuit en hutte, sélection et contour 1 px sur huttes / habitants / feu / postes / emplacements.
- [x] Mettre à jour le journal et l’état du sprint.

## Hors sprint

- Plafonds actifs de stockage en jeu, portage physique des ressources ou sélection des tas de stock.
- Nouveaux bâtiments, métiers, événements, vêtements ou règles de santé.
- Sauvegarde sur disque / `localStorage`, liens familiaux, placement libre, étapes 3 à 6.
- Modification des constantes de `src/game/balance.ts`.

## Ordre d’exécution

1. `MOD-0`, consigne documentaire. Fait.
2. `MOD-1`, contrats et catalogue statique en TDD. Fait.
3. `MOD-2`, migration de `Colony` et sélecteurs de stocks/structures en TDD. Fait.
4. `MOD-3`, systèmes métier branchés sur les contrats en TDD. Fait.
5. `MOD-4`, projections HUD / 3D et sélection. Fait.
6. `MOD-5`, validation complète et session navigateur. Fait.
