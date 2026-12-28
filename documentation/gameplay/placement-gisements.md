# Placement libre, gisements et entrepôt primitif

**Statut :** livré  
**Étape :** 2 — maquette gameplay  
**Spécification :** [../etape-2.md](../etape-2.md)  
**Sprint :** [sprint-placement-gisements.md](sprint-placement-gisements.md)  
**Modèle de données :** [modele-donnees.md](modele-donnees.md)  
**Sélection :** [selection.md](selection.md)  
**Architecture :** [architecture-systemes.md](architecture-systemes.md)  
**Dossier :** [README.md](README.md)

`MGP-6` dit que la saison se joue, et que la boucle reste trop contemplative. Le modèle `MOD` tient huttes, séchoir, foyer, postes et stocks dans `Colony.structures`. Deux limites restent : les chantiers se posent sur des emplacements figés, et le bois, la cueillette et la pierre n’existent que comme nombres abstraits. Cette passe rend le camp posable au sol, et fait des arbres, rochers, buissons, champignons et carottes des gisements quantitatifs.

## Constat avant le sprint

- **Emplacements figés.** `hut:2` et `dryer` naissent en `plot` dans `src/game/model/campPreset.ts`. Les fantômes de `src/mocup/blockout/campGhost.ts` sont à coordonnées fixes. Le navmesh de `src/mocup/blockout/valleyNavMesh.ts` est cuit une fois, dans un rayon de `16 m`.
- **Ressources décoratives.** Les arbres (`src/mocup/blockout/valleyTrees.ts`), rochers et buissons (`src/mocup/blockout/meadowScatter.ts`) n’existent pas dans `Colony`. La récolte ajoute des nombres en fin de journée depuis des postes abstraits. `stone` n’existe pas dans `src/game/model/resources.ts`.
- **Bois hors rive du camp.** Les bosquets sont surtout rive ouest, au-delà de la rivière. Seuls six arbres isolés (`90` bois) sont rive camp, alors qu’une saison consomme environ `120–145` bois. Le navmesh s’arrête avant ces arbres.

## Décisions

- **Récolte automatique par métier, plus priorisation au clic.** Un travailleur de coupe, de cueillette ou de pierre va au gisement valide le plus proche. Un clic sur un gisement lit sa quantité et le cible en priorité. Le sélecteur `selectHarvestTarget` reste isolé, pour qu’une future zone de déboisement s’y branche sans recoller le runner. Cette zone est rangée dans [../idees.md](../idees.md).
- **Bois, flore sauvage, pierre et entrepôt dès ce sprint.** Quatre stocks : `fresh`, `dried`, `wood`, `stone`. La chasse reste un rendement abstrait de poste. Les végétaux récoltés alimentent `fresh` ; chaque gisement garde son contrat de terrain.
- **Comportement au cas par cas.** Un arbre, un rocher et une touffe de carottes s’épuisent et disparaissent. Un buisson à baies reste en place, se vide, et refait ses baies l’été suivant. Un rond de champignons pousse à l’automne, disparaît une fois cueilli ou hors saison, et revient l’automne suivant.
- **Placement libre.** Le joueur choisit le point, la rotation et le type de bâtiment. Pas d’emplacement pré-posé. Plusieurs chantiers peuvent être ouverts. Les bâtisseurs avancent le chantier prioritaire, sinon le plus ancien, vers sa position réelle.
- **Capacités finies des tas initiaux.** `wood_pile` `45`, `food_cache` `35`, nouveau `stone_pile` `25` à `0` pierre au départ. L’entrepôt primitif devient un jalon : plus de place, et moins de perte sur le frais.
- **Isolation moteur inchangée.** Aucun module de `src/game/` n’importe `@naanouff/w3dts-*`. Le picking, le fantôme et le navmesh restent dans w3dts.
- **Assets reçus, convertis dans le sprint.** Cinq USDZ Meshy, passés en GLB runtime WebP. L’entrepôt avait les murs arrière et latéraux incomplets : la passe Blender les a refermés avant l’export.

## Vue d’ensemble

```mermaid
flowchart TB
  subgraph catalog [Catalogue statique - src/game/model]
    ResDef["ResourceDef (fresh, dried, wood, stone)"]
    StructDef["StructureArchetype (hut, dryer, warehouse, campfire, piles)"]
    NodeDef["ResourceNodeArchetype (tree, berry_bush, mushroom_patch, wild_carrot, stone)"]
  end

  subgraph colonyState [Etat pur serialisable - Colony]
    Structures["structures: StructureInstance (position, yaw, state, stored)"]
    Nodes["resourceNodes: ResourceNodeInstance (position, remaining, active)"]
    Priority["priorityNodeId: string or null"]
  end

  subgraph systems [Systemes purs - src/game/systems]
    Placement["placement.ts (canPlaceStructure: eau, pente, collisions)"]
    Buildings["buildings.ts (build libre -> site -> standing)"]
    Harvest["harvesting.ts (ciblage proche ou prioritaire, debit continu, repousse)"]
  end

  subgraph scene [Presentation w3dts - src/gameView et src/mocup]
    Draft["buildPlacement.ts (raycast curseur, fantome mobile, rotation R)"]
    DynamicScene["Structures dynamiques, swap baies / feuillu d'hiver, retrait arbre ou rocher"]
    Nav["valleyNavMesh.ts (rayon etendu rive camp, rebake sur changement d'obstacle)"]
  end

  Structures -->|"kind"| StructDef
  Nodes -->|"kind"| NodeDef
  Placement --> Structures
  Placement --> Nodes
  Buildings --> Structures
  Harvest --> Nodes
  Harvest --> Structures
  Draft --> Placement
  Structures --> DynamicScene
  Nodes --> DynamicScene
  DynamicScene --> Nav
```

## 1. Ressources, métiers et gisements

### Ressources et métiers

`ResourceId` devient `'fresh' | 'dried' | 'wood' | 'stone'`. `stone` : `category: 'material'`, `rationValue: 0`, `spoilRatePerDay: 0`.

`Job` devient `'gathering' | 'hunting' | 'wood' | 'stone' | 'drying' | 'building'`.

Les végétaux sauvages récoltés alimentent `fresh`. Les repas et le séchoir restent sur `fresh` / `dried`.

### Contrats de gisements

`ResourceNodeArchetype` vit dans `src/game/model/resourceNodes.ts`. `ResourceNodeInstance` porte `id`, `kind`, `position`, `yaw`, `scale`, `remaining`, `active`. Le preset déterministe de la rive du camp vit dans `src/game/model/valleyNodesPreset.ts`.

| `kind` | Ressource | Métier | `maxAmount` | Repousse | Quand `remaining === 0` |
| ------ | --------- | ------ | ----------- | -------- | ----------------------- |
| `broadleaf_tree`, `fir_tree` | `wood` | `wood` | `15` | aucune | l’arbre disparaît et libère son emprise |
| `stone_boulder` | `stone` | `stone` | `15` | aucune | le bloc disparaît |
| `stone_outcrop` | `stone` | `stone` | `8` | aucune | l’affleurement disparaît |
| `berry_bush` | `fresh` | `gathering` | `4` | `lateSummer`, `autumn` ; recharge à `lateSummer` | le buisson reste, variante nue `r8-v2-buisson.glb` ; baies l’été suivant |
| `mushroom_patch` | `fresh` | `gathering` | `6` | `autumn` ; recharge à `autumn` | le rond disparaît ; revient à l’automne suivant |
| `wild_carrot` | `fresh` | `gathering` | `5` | aucune | la touffe disparaît |

La carotte reste récoltable de la fin de l’été à la fin de l’automne. En hiver, cueillette à `0`, comme aujourd’hui. Le buisson se récolte en `lateSummer` et `autumn` tant que `remaining > 0`. Les champignons ne se récoltent qu’en `autumn`.

### Disposition sur la rive du camp

`valleyNodesPreset.ts` place à pied, de manière déterministe, une lisière rive camp :

- `15` à `18` arbres, soit `225` à `270` bois ;
- `6` à `8` buissons à baies ;
- `6` ronds de champignons, près des arbres et des berges ;
- `6` touffes de carottes sauvages, en prairie ;
- `6` à `8` gisements de pierre.

**Remplacé depuis :** la forêt de la rive ouest se récolte, voir [outils-glace-ressources.md](outils-glace-ressources.md). Au moment du sprint : la forêt mixte rive ouest reste décorative. Les invariants de `tests/valleyTrees.test.ts` (`24` à `48` arbres, `fir >= 8`, `broadleaf >= 8`, distance au camp `> 16 m`, hors lit de rivière) restent vrais. Les gisements récoltables de la rive camp s’ajoutent comme instances de `Colony`, distinctes de cette forêt décorative.

### Entrepôt primitif et dépôts

`ConstructibleContract` porte `footprintRadius`. `maxCount` passe à `null` pour `hut`, `dryer` et `warehouse`.

| `kind` | Contrats | Attributs |
| ------ | -------- | --------- |
| `warehouse` | `ConstructibleContract` + `StorageContract` | `cost: { wood: 18, stone: 8 }`, `buildPoints: 5`, `footprintRadius: 2.6`, `maxCount: null` ; `acceptedResources: ['wood', 'stone', 'fresh', 'dried']`, `capacity: 120`, `spoilFactor: 0.35` |
| `wood_pile` | `StorageContract` | `capacity: 45` |
| `food_cache` | `StorageContract` | `capacity: 35` |
| `stone_pile` | `StorageContract` | `acceptedResources: ['stone']`, `capacity: 25`, départ `0` |

`addStock` range d’abord dans le dépôt au plus faible `spoilFactor`, puis selon la place restante. Le plancher sur pilotis de l’entrepôt protège le frais (`spoilFactor: 0.35`).

## 2. Placement libre

### Validation pure

`createCampStructures()` ne crée plus `hut:2` ni `dryer` en `plot`, ni les postes fixes devenus inutiles pour la marche (`post:wood`, `post:gathering`, `post:building`, `post:stone`). Les postes de chasse, de séchage, le foyer et les tas du camp restent. `StructureInstance` porte `yaw`.

`validateStructurePlacement(colony, terrain, kind, { x, z, yaw })` est du TypeScript pur :

- le point est sur la rive du camp, dans le périmètre constructible ;
- l’emprise reste hors lit et hors berges (`distanceToRiver`) ;
- la pente sous l’emprise reste sous le seuil (centre et quatre coins, `sampleValleyHeight`) ;
- aucune intersection d’emprise, plus une marge d’agent, avec une `StructureInstance`, un `ResourceNodeInstance` encore là, ou un rocher fixe ;
- le seuil d’entrée, devant le bâtiment selon `yaw`, tombe sur un sol praticable.

`startConstruction(colony, { kind, x, z, yaw })` crée une `StructureInstance` en `site`. Les ressources se dépensent à la pose, pas pendant l’aperçu. `advanceConstruction` avance le chantier prioritaire, sinon le plus ancien.

### Fantôme et interaction

Cliquer `Hutte`, `Séchoir` ou `Entrepôt` dans le HUD ouvre un `BuildDraft` local. Le raycast écran → terrain vit dans `src/mocup/scene/valleyPick.ts` : inversion de `viewProjection`, intersection avec `ValleyHeightfield`.

- le fantôme w3dts suit le relief et tourne avec `R`, par pas de `45°` ;
- teinte valide ambre clair, invalide rouge brique, plus un anneau d’emprise ;
- clic gauche valide envoie `{ type: 'build', kind, x, z, yaw }` ; clic droit ou `Échap` annule.

`src/mocup/scene/dynamicStructures.ts` synchronise `colony.structures` vers la scène : fantôme progressif tant que `state === 'site'`, mesh complet quand `state === 'standing'`, contour d’un pixel branché sur chaque nouvelle entité.

## 3. Récolte, navigation, inspection

### Système de récolte

De `7 h` à `19 h`, `stepHarvesting(colony, workDayFraction)` répartit `wood`, `gathering` et `stone` sur les gisements exploitables. `selectHarvestTarget` prend `priorityNodeId` s’il correspond au métier et reste récoltable, sinon le plus proche du camp.

Le prélèvement décrémente `node.remaining` et crédite les dépôts via `addStock`, plafonné par la capacité restante de cette ressource. Un dépôt plein arrête le prélèvement.

Au changement de saison, `refreshSeasonalNodes(colony, season)` recharge les buissons et les champignons à l’ouverture de leur cycle, et ferme leur récolte hors saison.

### Navigation

La zone navigable de la rive du camp s’étend jusqu’à environ `30 m` hors lit de rivière, pour que les habitants rejoignent la lisière, les rochers, les buissons et n’importe quel chantier.

`colonyView` envoie bûcherons, cueilleurs, carriers et bâtisseurs vers le `{ x, z }` de leur cible. La nuit, un habitant logé marche vers la porte calculée depuis `{ position, yaw }` de son logement.

`ValleyNavRuntime` tient une clé légère des obstacles (`standing` / `site`, plus arbres et rochers restants). `bakeCampNavMesh` et `planner.start` ne relancent que lorsqu’un bâtiment est posé, ou qu’un arbre ou un rocher tombe.

### Rendu et fiche

- un arbre, un rocher ou une touffe de carottes épuisés quittent la scène ;
- en `winter`, chaque feuillu encore debout — gisement rive camp et forêt décorative rive ouest — passe de `r8-v1-arbre.glb` à `r8-v12-arbre-hiver.glb`, puis reprend le feuillage vert au printemps ;
- un `berry_bush` montre `r8-v9-buisson-baies.glb` quand `remaining > 0` en saison active, et `r8-v2-buisson.glb` vide ou en hiver ;
- un `mushroom_patch` montre `r8-v10-champignons.glb` en `autumn` tant que `remaining > 0`, et se masque une fois cueilli ou hors saison ;
- une touffe de `wild_carrot` montre `r8-v11-carotte-sauvage.glb` tant qu’elle n’est pas arrachée.

Un clic sélectionne `{ kind: 'node', id }`. Contour d’un pixel. La fiche lit le nom, les unités restantes (`12 / 15 bois`, `8 / 8 baies — repousse chaque été`, `6 / 6 champignons — pousse d’automne`, `5 / 5 carottes sauvages — arrachage`) et propose **Cibler en priorité**.

Le HUD ajoute le compteur **Pierre**, l’affichage `actuel / capacité` des stocks, et la ligne de métier **Pierre**. Le menu de construction propose aussi l’entrepôt, avec son coût bois et pierre.

## 4. Assets 3D

Le chargeur `parsePropGlb` lit un GLB mono-mesh avec `EXT_texture_webp`. Les sources restent dans [../mocup/models/](../mocup/models/README.md). Les copies runtime WebP vont dans `public/models/`. Palier `1024` pour l’entrepôt et l’arbre d’hiver ; palier `512` pour les petits props. Voir [../mocup/optimisation.md](../mocup/optimisation.md) et `tests/modelBudget.test.ts`.

### Déjà dans le dépôt

- arbres : `public/models/r8-v1-arbre.glb`, `public/models/r8-v8-sapin.glb` ;
- buisson nu : `public/models/r8-v2-buisson.glb` ;
- rochers : `public/models/r8-r1-gros-bloc.glb`, `public/models/r8-l3-rocher-rive.glb` ;
- tas de pierre : [../mocup/models/r8-s7-pierre-taille.glb](../mocup/models/r8-s7-pierre-taille.glb), à exporter en WebP `512` vers `public/models/`.

### USDZ reçus, à convertir dans le sprint

| Source | Runtime | Correction |
| ------ | ------- | ---------- |
| `Meshy_AI_Thatched_Timber_Cottage_20261227_texture.usdz` | `r8-s8-entrepot.glb` | refermer les murs arrière et latéraux incomplets ; pivot au sol ; entrée alignée sur les huttes ; gabarit ~`4,2 × 2,8 × 2,7 m` ; WebP `1024` |
| `Meshy_AI_Snow_Crowned_Tree_20261227_texture.usdz` | `r8-v12-arbre-hiver.glb` | aligner pivot et gabarit sur `r8-v1-arbre.glb` ; vent `foliageMaterial` ; WebP `1024` |
| `Meshy_AI_Berry_Bush_20261227_texture.usdz` | `r8-v9-buisson-baies.glb` | aligner sur `r8-v2-buisson.glb` (~`0,74 m`) ; WebP `512` |
| `Meshy_AI_Mushroom_Meadow_20261227_texture.usdz` | `r8-v10-champignons.glb` | mesh unique, ~`0,32 m` ; WebP `512` |
| `Meshy_AI_Cartoon_Carrot_20261227_texture.usdz` | `r8-v11-carotte-sauvage.glb` | touffe de `2–3` carottes, pivot au collet, ~`0,35 m` hors sol ; WebP `512` |

Fermeture des murs de l’entrepôt : inspection des quatre faces, panneaux refermés entre poteaux et sous la pente de chaume, UV projetés sur les zones de clayonnage et de bois déjà présentes dans l’atlas.

Tant qu’un GLB n’est pas encore dans `public/models/`, le chargeur peut montrer un fallback de blocking aux bonnes dimensions. Dès que le fichier est déposé, il le charge.

## Hors passe

- Zone de déboisement dessinée à la main — consignée dans [../idees.md](../idees.md).
- Chasse spatiale, pêche, agriculture.
- Portage physique des ressources par les marcheurs.
- Sélection des tas de stock.
- Sauvegarde, liens familiaux, ères, lore, assets finaux d’étape 5.
- Variante d’hiver du sapin.
