# Modèle de données — Contrats et instances

**Statut :** livré (`MOD`)  
**Étape :** 2 — maquette gameplay  
**Spécification :** [../etape-2.md](../etape-2.md)  
**Sprint :** [sprint-modele-donnees.md](sprint-modele-donnees.md)  
**Architecture :** [architecture-systemes.md](architecture-systemes.md)  
**Sélection :** [selection.md](selection.md)  
**Dossier :** [README.md](README.md)

Le modèle est livré dans `src/game/model/` et `Colony.structures`. L’état aplati (`hutCount`, `dryerBuilt`, `fireLit`, `site`, `stocks`) n’est plus la source de vérité. Les règles d’étape 2 restent constantes.

## Constat dans le code actuel

- **État aplati dans `src/game/colony.ts`.** Les huttes debout tiennent dans un entier `hutCount`, le séchoir dans un booléen `dryerBuilt`, le foyer dans `fireLit`, le chantier unique dans `site` et les ressources dans `stocks`. Deux logements aux bonus différents, un second foyer ou un grenier avec capacité ne peuvent pas s’exprimer sans ajouter de nouveaux champs spéciaux.
- **Contrat de bâtiment monolithique.** `BuildingDef` (`src/game/systems/buildings.ts`) mélange coût de construction, places de logement et postes débloqués dans un seul type.
- **Constantes et coordonnées recopiées.** `src/game/systems/thermal.ts` lit `BALANCE.hutPlaces` et `BALANCE.hutWarmthC` en dur et recopie les positions du foyer et des postes déjà présentes dans `src/gameView/jobPosts.ts` et `src/mocup/layout.ts`.
- **Entités reconstruites côté vue.** `src/gameView/selection.ts` reconstitue des cibles (`hut:0..2`, `dryer`, `site`, `fire`, `post:<job>`) qui n’existent pas comme instances dans `Colony`.

## Décisions

- **Interfaces TypeScript et composition de capacités** plutôt que hiérarchie rigide de classes : une même structure peut cumuler plusieurs contrats (demain, un foyer qui chauffe et sert d’atelier de cuisson, ou une maison longue qui loge et stocke), tout en gardant des contrats dédiés explicites (`HousingContract`, `HeatSourceContract`, `WorkshopContract`, `StorageContract`, `ConstructibleContract`).
- **Séparation catalogue statique / état d’instance.** Les archétypes immuables vivent dans `src/game/model/`. L’état `Colony` ne porte que des instances de données pures JSON-sérialisables (`Person`, `StructureInstance`), prêtes pour les tests déterministes et une future sauvegarde.
- **Migration à règles constantes sur l’étape 2.** Les chiffres de `src/game/balance.ts` ne bougent pas. Les tas de bois et de nourriture portent `capacity: null` et `spoilFactor: 1` à cette passe pour préserver à l’identique la saison jouable.
- **Source unique (DRY) pour les stocks et les positions du camp.** Les stocks vivent dans `stored` des instances de stockage ; `stocksOf(colony)` en calcule la somme. Les positions logiques `{ x, z }` des structures vivent une seule fois sur les instances de `Colony`.
- **Isolation moteur inchangée.** Aucun module de `src/game/` n’importe `@naanouff/w3dts-*`.

## Vue d’ensemble

```mermaid
flowchart TB
  subgraph catalogue [Catalogue statique - src/game/model]
    ResDef["ResourceDef (fresh, dried, wood)"]
    AgeDef["AgeClassDef (adult, adolescent, child)"]
    StructBase["StructureArchetype (kind, label)"]
    Constructible["ConstructibleContract (cost, buildPoints, maxCount)"]
    Housing["HousingContract (capacity, heatBonusC)"]
    Heat["HeatSourceContract (radiusM, heatNearC, heatFarC, fuel)"]
    Workshop["WorkshopContract (job, workerSlots, recipe)"]
    Storage["StorageContract (acceptedResources, capacity, spoilFactor)"]
  end

  subgraph state [Etat pur serialisable - Colony]
    People["Person list (id, age, hunger, cold, health, job)"]
    Structures["StructureInstance list (id, kind, state, position, lit, stored, points)"]
    Assign["Assignments (par Job)"]
    Events["Events et horloge"]
  end

  StructBase --> Constructible
  StructBase --> Housing
  StructBase --> Heat
  StructBase --> Workshop
  StructBase --> Storage

  Structures -->|"kind resout"| StructBase
  People -->|"age resout"| AgeDef
  Structures -->|"stored reference"| ResDef
```

## Catalogue statique et contrats (`src/game/model/`)

### 1. Ressources (`src/game/model/resources.ts`)

| Ressource | Catégorie | Valeur ration | Perte / jour | Priorité repas |
| --------- | --------- | ------------- | ------------ | -------------- |
| `fresh` | `food` | `1` | `0.03` (`BALANCE.freshSpoilRate`) | `1` |
| `dried` | `food` | `1` | `0` | `2` |
| `wood` | `material` | `0` | `0` | `null` |

### 2. Classes d’âge et habitants (`src/game/model/inhabitants.ts`)

| Classe | Rendement travail | Ration / jour | Travaille | Reproduit au printemps |
| ------ | ----------------- | ------------- | --------- | ---------------------- |
| `adult` | `1` | `1` | oui | oui |
| `adolescent` | `0.75` | `1` | oui | non |
| `child` | `0` | `0.6` | non | non |
| `elder` | `0.75` | `1` | oui | non |

Chaque `Person` dans `Colony.people` garde ses données pures : `id`, `name`, `sex`, `age`, `bornYear`, `parents`, `alive`, `health`, `hunger`, `cold`, `outfit` (matière et jours portés, ou `null`), `job`.

### 3. Contrats de structures (`src/game/model/structures.ts`)

```ts
export type WorldPoint = { x: number; z: number };
export type StructureState = 'plot' | 'site' | 'standing';

export interface ConstructibleContract {
  readonly cost: Partial<ResourceAmounts>;
  readonly buildPoints: number;
  readonly maxCount: number;
}

export interface HousingContract {
  readonly capacity: number;
  readonly heatBonusC: number;
}

export interface HeatSourceContract {
  readonly radiusM: number;
  readonly heatNearC: number;
  readonly heatFarC: number;
  readonly fuelResource: ResourceId;
  readonly dailyFuelBySeason: Record<Season, number>;
  readonly nightOnlySeasons: readonly Season[];
}

export interface WorkshopRecipe {
  readonly inputs?: Partial<ResourceAmounts>;
  readonly outputs?: Partial<ResourceAmounts>;
}

export interface WorkshopContract {
  readonly job: Job;
  readonly workerSlots: number | null;
  readonly requiresStanding: boolean;
  readonly recipe?: WorkshopRecipe;
}

export interface StorageContract {
  readonly acceptedResources: readonly ResourceId[];
  readonly capacity: number | null;
  readonly spoilFactor: number;
}

export interface StructureArchetype {
  readonly kind: string;
  readonly constructible?: ConstructibleContract;
  readonly housing?: HousingContract;
  readonly heatSource?: HeatSourceContract;
  readonly workshop?: WorkshopContract;
  readonly storage?: StorageContract;
}

export interface HousingArchetype extends StructureArchetype {
  readonly housing: HousingContract;
}

export interface HeatSourceArchetype extends StructureArchetype {
  readonly heatSource: HeatSourceContract;
}

export interface WorkshopArchetype extends StructureArchetype {
  readonly workshop: WorkshopContract;
}

export interface StorageArchetype extends StructureArchetype {
  readonly storage: StorageContract;
}
```

Des gardes de type (`isHousingArchetype`, `isHeatSourceArchetype`, `isWorkshopArchetype`, `isStorageArchetype`, `isConstructibleArchetype`) permettent à chaque système de ne dépendre que du contrat qui le concerne.

### 4. Archétypes du camp d’étape 2

| `kind` | Contrat(s) | Attributs clés |
| ------ | ---------- | -------------- |
| `hut` | `HousingArchetype` + `ConstructibleContract` | `capacity: 3`, `heatBonusC: 10`, `cost: { wood: 15 }`, `buildPoints: 4`, `maxCount: 3` |
| `campfire` | `HeatSourceArchetype` | `radiusM: 20`, `heatNearC: 20`, `heatFarC: 4`, `fuelResource: 'wood'`, bois saisonnier `2 / 3 / 6`, `nightOnlySeasons: ['lateSummer']` |
| `dryer` | `WorkshopArchetype` + `ConstructibleContract` | `job: 'drying'`, `requiresStanding: true`, `recipe: { inputs: { fresh: 4 }, outputs: { dried: 4 } }`, `cost: { wood: 10 }`, `buildPoints: 3`, `maxCount: 1` |
| `gathering_post`, `hunting_post`, `wood_post`, `building_post` | `WorkshopArchetype` | `job` dédié, `requiresStanding: false`, `workerSlots: null` |
| `wood_pile` | `StorageArchetype` | `acceptedResources: ['wood']`, `capacity: null`, `spoilFactor: 1` |
| `food_cache` | `StorageArchetype` | `acceptedResources: ['fresh', 'dried']`, `capacity: null`, `spoilFactor: 1` |

## État d’instance dans `Colony` (`src/game/model/campPreset.ts` et `src/game/colony.ts`)

```ts
export interface StructureInstance {
  readonly id: string;
  readonly kind: string;
  readonly position: WorldPoint;
  readonly state: StructureState;
  readonly buildPoints?: number;
  readonly lit?: boolean;
  readonly stored?: Partial<ResourceAmounts>;
}
```

`createColony(seed)` instancie les structures initiales du camp dans `colony.structures` (qui remplace `hutCount`, `dryerBuilt`, `site`, `fireLit` et `stocks`) :

- `hut:0` (`standing`), `hut:1` (`standing`) aux positions des deux abris de départ ;
- `fire` (`campfire`, `standing`, `lit: true`) au centre du camp ;
- `post:gathering`, `post:hunting`, `post:wood`, `post:stone`, `post:drying`, `post:building` (`standing`) aux points de poste ;
- `storage:wood` (`standing`, `stored: { wood: 25 }`), `storage:food` (`standing`, `stored: { fresh: 20, dried: 0 }`) et `storage:stone` (`standing`, `stored: { stone: 0 }`) ;
- `resourceNodes` : gisements de la rive du camp, voir [placement-gisements.md](placement-gisements.md).

Le poste de séchage reste une instance à part du séchoir, pour que la sélection et la marche vers le poste gardent leur place d’étape 2.

Sélecteurs et mutateurs purs associés :

- `stocksOf(colony)` agrège les ressources de tous les dépôts `standing` ;
- `addStock(colony, resource, amount)` et `takeStock(colony, resource, amount)` répartissent dans les dépôts compatibles (en honorant `capacity` dès qu’elle est non nulle) ;
- `standingStructures(colony, kind?)`, `activeConstructionSite(colony)` et `homeAssignmentOf(colony, person)` exposent l’état sans dupliquer de compteurs.

## Impact par couche

- **`src/game/systems/buildings.ts`** — registre `STRUCTURE_DEFS` (`registerStructureDef`, `resetStructureDefs`). `startConstruction` crée un `site` à la pose choisie après retrait de `constructible.cost` ; `advanceConstruction` monte `buildPoints` jusqu’à passer l’instance à `standing`.
- **`src/game/kernel/modifiers.ts`** — somme `housing.capacity` des logements debout et ouvre les métiers dont le `WorkshopContract` est satisfait.
- **`src/game/systems/thermal.ts`** — loge les habitants vivants dans les instances `HousingArchetype` debout (chacune portant son propre `capacity` et `heatBonusC`) et calcule la chaleur depuis les instances `HeatSourceArchetype` allumées et leurs positions réelles.
- **`src/game/systems/production.ts` et `needs.ts`** — lisent `AgeClassDef`, `ResourceDef`, `HeatSourceContract` et `WorkshopContract`, et appliquent la perte journalière par dépôt (`spoilRatePerDay * storage.spoilFactor`).
- **`src/hud/` et `src/gameView/`** — `hudView.ts`, `colonyView.ts`, `selection.ts`, `selectionOutline.ts`, `jobPosts.ts` et `valleyPick.ts` lisent `colony.structures`, `colony.resourceNodes` et `stocksOf(colony)`, sans règle métier dans le DOM.

## Hors passe

- Stocks physiquement portés par les marcheurs, ou sélection des tas de stock (P1).
- Nouveaux bâtiments, outils, vêtements, recettes ou maladies.
- Schéma de sauvegarde persistée sur disque / navigateur, liens familiaux, étapes 3 à 6.
- Placement libre, gisements, pierre, plafonds des tas et entrepôt : livré, [placement-gisements.md](placement-gisements.md).
