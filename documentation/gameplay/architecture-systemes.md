# Architecture — Ségrégation et interopérabilité des systèmes

**Statut :** implémenté (`MAS-0` à `MAS-6`)  
**Étape :** 2 — maquette gameplay  
**Spécification :** [../etape-2.md](../etape-2.md)  
**Sprint :** [sprint-architecture-systemes.md](sprint-architecture-systemes.md)  
**Dossier :** [README.md](README.md)

La saison de l’étape 2 se joue jusqu’au printemps, mais la boucle reste trop contemplative (`MGP-6`). Pour enrichir le jeu sans transformer le code en monolithe fragile, la suite amènera quatre familles de systèmes complexes :

- événements, dilemmes et crises dynamiques ;
- santé détaillée, qualité et diversité de l’alimentation, fatigue et soin ;
- nouveaux bâtiments, outils, vêtements et chaînes de transformation ;
- besoins, inventaire ou comportements individuels des habitants.

Avant d’ajouter ces systèmes, on réorganise toute la pile (`src/game`, `src/gameView`, `src/hud`, `src/mocup`) afin que chaque système soit isolé, testable seul et interopérable par contrats explicites, sans changer les règles actuelles de l’étape 2.

## Constat dans le code actuel

- **Couplage central dans `src/game/`.** `Colony` (`src/game/colony.ts`) et `src/game/step.ts` relient directement le coup de froid, les deux bâtiments (`hut`, `dryer`), les cinq postes et la détection des décès.
- **Dépendances croisées sur un événement concret.** `src/game/climate.ts`, `src/game/needs.ts`, `src/game/production.ts` et `src/gameView/colonyView.ts` importent tous `src/game/coldSnap.ts`. Ajouter une seconde crise obligerait à modifier chacun de ces fichiers.
- **Règles dupliquées dans le HUD.** `src/hud/gameHud.ts` importe huit modules de `src/game/` et recalcule les gains estimés par poste, les coûts et blocages de chantier, ainsi que l’affichage du coup de froid.
- **Fichiers scène au seuil critique.** `src/mocup/ValleyProject.ts` (727 lignes) et `src/mocup/navRuntime.ts` (712 lignes) concentrent chargement GPU, ciel, météo, caméra, foule navmesh, animation et suivi de la colonie.
- **Garde-fou d’isolation plat.** `tests/game/isolation.test.ts` ne lit que le premier niveau de `src/game/` et ne couvrirait pas des sous-dossiers `kernel/` ou `systems/`.

## Principes directeurs

- **w3dts uniquement** pour tout rendu 3D ; `src/game/` et `src/hud/hudView.ts` n’importent jamais `@naanouff/w3dts-*`.
- **SOLID sans sur-abstraction (YAGNI + KISS).** Données immuables et enregistrements de fonctions pures. Chaque contrat posé a au moins un appelant immédiat dans la boucle actuelle d’étape 2. Aucune case vide pour les ères futures, les maladies d’étape 4 ou la sauvegarde.
- **DRY.** Une règle de coût de bâtiment, de rendement de poste ou d’effet d’événement n’est écrite qu’une seule fois, puis projetée vers le HUD et la scène.

## Vue d’ensemble

```mermaid
flowchart TB
  subgraph uiLayer [DOM HUD - src/hud]
    GameHud["gameHud.ts (DOM et commandes)"]
    HudView["hudView.ts (Projection pure)"]
  end

  subgraph simLayer [Simulation pure - src/game]
    StepKernel["kernel/runner.ts (Commandes et ticks)"]
    EventBus["kernel/events.ts (File DomainEvent)"]
    Modifiers["kernel/modifiers.ts (ColonyModifiers)"]
    SysTime["systems/time"]
    SysEvents["systems/events (Registre EventDef)"]
    SysBuildings["systems/buildings (Registre BuildingDef)"]
    SysPop["systems/population"]
    SysProd["systems/production (Registre JobDef)"]
    SysNeeds["systems/needs (Thermique et sante)"]
    SysOutcome["systems/outcome"]
  end

  subgraph bridgeLayer [Adaptateur 3D - src/gameView]
    ColonyView["colonyView.ts"]
    ValleyPres["applyValleyPresentation.ts"]
  end

  subgraph sceneLayer [Scene w3dts - src/mocup]
    ValleyProj["ValleyProject.ts (Orchestrateur)"]
    SceneEnv["scene/valleyEnvironment.ts"]
    SceneCam["scene/valleyCamera.ts"]
    SceneBuild["scene/valleyWorldBuilder.ts"]
    SceneColony["scene/colonySceneAdapter.ts"]
    NavRun["navRuntime.ts + navCrowdStep.ts + navPoseSystem.ts"]
  end

  GameHud -->|"GameCommand"| StepKernel
  StepKernel --> SysTime
  StepKernel --> SysEvents
  StepKernel --> SysBuildings
  StepKernel --> SysPop
  StepKernel --> SysProd
  StepKernel --> SysNeeds
  StepKernel --> SysOutcome
  SysEvents -->|"contribue"| Modifiers
  SysBuildings -->|"contribue"| Modifiers
  Modifiers -->|"lu par"| SysProd
  Modifiers -->|"lu par"| SysNeeds
  Modifiers -->|"lu par"| ColonyView
  SysNeeds -->|"emet DomainEvent"| EventBus
  SysEvents -->|"emet DomainEvent"| EventBus
  SysBuildings -->|"emet DomainEvent"| EventBus
  EventBus -->|"pause auto et sync postes"| StepKernel
  StepKernel -->|"Colony"| HudView
  HudView --> GameHud
  StepKernel -->|"Colony"| ColonyView
  ColonyView --> ValleyPres
  ValleyPres --> SceneColony
  ValleyProj --> SceneEnv
  ValleyProj --> SceneCam
  ValleyProj --> SceneBuild
  ValleyProj --> SceneColony
  SceneColony --> NavRun
```

## 1. Noyau de simulation et canaux d’interopérabilité (`src/game/kernel/`)

Deux systèmes métier ne s’importent plus directement pour altérer leurs règles mutuelles. Ils communiquent par trois canaux déterministes gérés par le noyau :

### Canal A — Modificateurs agrégés (`src/game/kernel/modifiers.ts`)

À chaque pas ou lecture, `resolveModifiers(colony)` agrège les contributions des systèmes actifs (bâtiments debout, événements en cours, futurs états de santé ou d’équipement) dans un contrat unique `ColonyModifiers` :

- `outdoorTempOffsetC: number` — décalage thermique extérieur (ex. `−10 °C` sous coup de froid) ;
- `weatherOverride: 'clear' | 'rain' | 'fog' | 'snow' | null` — météo forcée par un événement ;
- `fireWoodFactor: number` — multiplicateur de consommation du foyer ;
- `blockedJobs: ReadonlySet<Job>` — postes impraticables (ex. chasse sous blizzard) ;
- `unlockedJobs: ReadonlySet<Job>` — postes ouverts par les bâtiments construits (ex. séchage) ;
- `housingPlaces: number` — capacité totale d’abri ;
- `rationPlan: { intake: number; hungerRise: number } | null` — consigne alimentaire active.

Le climat, la production, les besoins et la vue lisent `ColonyModifiers` sans jamais savoir quel événement ou bâtiment l’a produit.

### Canal B — File d’événements domaine (`src/game/kernel/events.ts`)

Pendant une commande ou un tick, un système peut émettre un fait typé `DomainEvent` dans une file éphémère au pas courant :

- `personDied` (`personId`, `day`, `hour`) ;
- `dilemmaAnnounced` (`eventId`, `day`) ;
- `buildingCompleted` (`kind`, `day`, `hour`) ;
- `daySettled` (`day`).

En fin de pas, le noyau applique les réactions transverses : pause automatique sur `personDied` (`pauseReason: 'death'`) ou `dilemmaAnnounced` (`pauseReason: 'event'`), et resynchronisation des affectations si l’effectif ou les postes débloqués changent.

### Canal C — Pipeline de systèmes (`src/game/kernel/system.ts` et `runner.ts`)

Chaque système implémente une interface étroite :

```ts
export type SimulationContext = {
  modifiers: ColonyModifiers;
  emit: (event: DomainEvent) => void;
};

export type SimulationSystem = {
  id: string;
  contributeModifiers?: (colony: Colony) => PartialColonyModifiers;
  handleCommand?: (colony: Colony, command: GameCommand, ctx: SimulationContext) => Colony;
  tickHours?: (colony: Colony, window: HourWindow, ctx: SimulationContext) => Colony;
  settleDay?: (colony: Colony, ctx: SimulationContext) => Colony;
};
```

Le runner expose `stepGame(colony, deltaSeconds): { colony: Colony; events: DomainEvent[] }` et `dispatchCommand(colony, command): { colony: Colony; events: DomainEvent[] }`. `src/game/step.ts` conserve les façades `createGame`, `applyCommand`, `tickGame` et `resolveDay` pour garantir zéro régression sur les tests existants.

## 2. Systèmes métier par registres d’adaptateurs (`src/game/systems/`)

- **`buildings.ts` (`BUILDING_DEFS`)** — catalogue déclaratif des bâtiments (`hut`, `dryer`) : coût en bois, points de chantier, plafond d’exemplaires, places d’abri ajoutées, postes débloqués. Supprime les branchements `if (kind === 'hut')` dispersés entre chantier et HUD.
- **`production.ts` (`JOB_DEFS`)** — catalogue des postes (`gathering`, `hunting`, `wood`, `drying`, `building`) : calcul unifié du rendement journalier réel et du gain estimé pour le HUD, filtré par `modifiers.blockedJobs` et `modifiers.unlockedJobs`.
- **`events.ts` (`EVENT_DEFS`)** — contrat d’événement dynamique (tirage déterministe, condition d’annonce, choix `EventChoiceDef`, modificateurs actifs). `coldSnap` devient le premier adaptateur enregistré. Une commande générique `{ type: 'eventChoice'; eventId: string; choiceId: string }` remplace le couplage fixe aux boutons du coup de froid (tout en gardant l’alias `coldSnap` compatible).
- **`population.ts`, `thermal.ts`, `needs.ts`** — gestion des habitants, affectations, bonus thermiques en degrés, usure horaire et solde journalier des jauges, avec émission de `personDied` dès que la santé tombe à `0`.
- **`climate.ts` et `outcome.ts`** — température extérieure et conditions de fin de partie, branchées sur `ColonyModifiers`. Naissances, âges et morts de vieillesse : `lineage.ts`.

## 3. Projection pure du HUD et de la vue 3D (`src/hud/`, `src/gameView/`)

- **`src/hud/hudView.ts`** — projection pure `selectHudView(colony): HudView`, intégralement testable sous Vitest sans DOM. Fournit l’horloge formatée, la température extérieure, les stocks, les lignes de postes (`assigned`, `canIncrement`, `estimatedGain`), les fiches habitants (`hunger`, `cold`, `health`, `feltTempC`), les boutons de construction (`woodCost`, `points`, `canBuild`) et la fenêtre générique `activeDilemma` (texte + liste de choix `{ choiceId, label }`).
- **`src/hud/gameHud.ts`** — pur composant DOM (< 200 lignes) qui affiche `HudView` et émet `GameCommand`, y compris des boutons générés dynamiquement pour `activeDilemma`.
- **`src/gameView/colonyView.ts`** — dérive `ColonyView` depuis `Colony` et `resolveModifiers(colony)`, sans importer `coldSnap.ts`.

## 4. Découpage des systèmes de scène w3dts (`src/mocup/`)

### Contrôleurs de scène (`src/mocup/scene/`)

`src/mocup/ValleyProject.ts` revient à un rôle d’orchestrateur (~200 lignes) déléguant à cinq modules dédiés :

- `src/mocup/scene/shaderGraphs.ts` — enregistrement des fonctions WGSL terrain/eau/flaques et chargement des graphes PBR et particules ;
- `src/mocup/scene/valleyWorldBuilder.ts` — instanciation du terrain, de la rivière, de la végétation, du camp, des fantômes, des habitants et des repères d’activité (`ValleySceneHandles`) ;
- `src/mocup/scene/valleyEnvironment.ts` — horloge du ciel, soleil, lumière du feu, météo, flaques de pluie, brouillard, cascades CSM et HBAO ;
- `src/mocup/scene/valleyCamera.ts` — presets orbitaux, bornage d’angle/distance et LOD de l’herbe ;
- `src/mocup/scene/colonySceneAdapter.ts` — pont `followColony` reliant `colonyView`, `applyValleyPresentation`, pause/vitesse de navigation, météo et repères de poste.

### Découpage de la navigation (`src/mocup/nav*.ts`)

`src/mocup/navRuntime.ts` est scindé en trois responsabilités claires :

- `src/mocup/navCrowdStep.ts` — séparation des corps, évitement, demi-tour face à face, détection de blocage (`stallWatch`) et maintien sur le navmesh ;
- `src/mocup/navPoseSystem.ts` — mélange d’animation GLTF marche/idle, cadence des clips selon `pace` et `paused`, hauteur terrain et pli de l’herbe ;
- `src/mocup/navRuntime.ts` — état runtime, client worker de planification, API publique (`setValleyInhabitantDrives`, `setValleyPaused`, `setValleyPace`, `setValleyWalkSpeed`) et assemblage des systèmes ECS.

## Hors de ce plan

- Aucun changement des chiffres de `src/game/balance.ts` ni des règles jouables de [../etape-2.md](../etape-2.md).
- Aucun nouveau système de gameplay dans cette passe : les nouvelles crises, la santé complète, les chaînes d’outils/vêtements et l’autonomie fine des habitants viendront dans les sprints suivants, branchés sur ces contrats.
- Pas de sauvegarde, pas d’ères ultérieures, pas de placement libre.
