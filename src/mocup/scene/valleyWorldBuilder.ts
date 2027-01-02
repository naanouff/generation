import { type ProjectLoadParams, type Scene, type ShaderGraph, type World } from '@naanouff/w3dts-core';
import { spawnCampFire, type CampFireHandle } from '../blockout/campFire';
import { spawnCampGhosts, type CampGhostHandle } from '../blockout/campGhost';
import { spawnDraftHelper, type DraftHelperHandle } from '../blockout/draftHelper';
import { type GrassLodHandle } from '../blockout/grassField';
import { bakeGroundFields } from '../blockout/groundFields';
import { buildInhabitants, type InhabitantBodies } from '../blockout/inhabitants';
import type { InhabitantBody } from '../layout';
import { spawnMeadowScatter, type MeadowScatterHandle } from '../blockout/meadowScatter';
import { spawnRainPuddles, type RainPuddleHandle } from '../blockout/rainPuddles';
import { spawnRiverBankPlants } from '../blockout/riverBankPlants';
import { spawnRiverEnds } from '../blockout/riverEnds';
import type { RiverLifeHandle } from '../blockout/riverIce';
import { spawnRiverLilies } from '../blockout/riverLilies';
import { spawnRiverStones } from '../blockout/riverStones';
import { buildValley } from '../blockout/valley';
import type { ValleyHeightfield } from '../blockout/valleyHeight';
import { prepareParticleEmitters } from '../blockout/particleEmitters';
import { spawnWeatherPrecip, type WeatherPrecipHandle } from '../blockout/weatherPrecip';
import { spawnSelectionOutlines, type SelectionOutlineHandle } from './selectionOutline';
import { spawnImpactScene, type ImpactScene } from './impactScene';
import { spawnResourceNodes, type ResourceNodeSceneHandle } from './resourceNodeScene';
import { createDynamicStructures, type DynamicStructureHandle } from './dynamicStructures';
import { spawnStockPiles, type StockPileHandle } from './stockPiles';
import { spawnSeedSack, type SeedSackHandle } from './seedSack';
import { spawnSownField, type SownFieldHandle } from './sownField';
import { spawnLandStakes, type LandStakesHandle } from './landStakes';
import { spawnRiverFish, type RiverFishHandle } from './riverFishScene';
import { animalRoots, spawnWildlife, type WildlifeHandle } from './wildlifeScene';
import { bindValleyPlacementTerrain } from './valleyPlacement';
import {
  createValleyNavRuntime,
  spawnCampNavSurface,
  type ValleyNavRuntime,
} from '../navRuntime';

export type ValleySceneHandles = {
  scene: Scene;
  world: World;
  field: ValleyHeightfield;
  grassLod: GrassLodHandle;
  meadowScatter: MeadowScatterHandle;
  navRuntime: ValleyNavRuntime;
  weatherPrecip: WeatherPrecipHandle;
  rainPuddles: RainPuddleHandle;
  riverLife: RiverLifeHandle;
  stockPiles: StockPileHandle;
  sownField: SownFieldHandle;
  seedSack: SeedSackHandle;
  campGhost: CampGhostHandle;
  draftHelper: DraftHelperHandle;
  selectionOutlines: SelectionOutlineHandle;
  inhabitantBodies: InhabitantBodies;
  campFire: CampFireHandle;
  resourceNodes: ResourceNodeSceneHandle;
  dynamicStructures: DynamicStructureHandle;
  wildlife: WildlifeHandle;
  riverFish: RiverFishHandle;
  landStakes: LandStakesHandle;
  impacts: ImpactScene;
};

export async function buildValleyWorld(
  params: ProjectLoadParams,
  particleGraph: ShaderGraph,
  /** Les corps à avoir dès la première image. */
  firstBodies: readonly InhabitantBody[],
  /** À quoi la vallée est accrochée. La météo, elle, reste à la scène. */
  valley: Scene = params.scene
): Promise<ValleySceneHandles> {
  const land = buildValley(
    valley,
    params.world,
    params.resourceManager,
    params.engine.webGPUContext.device
  );
  await bakeGroundFields(params.resourceManager, params.engine.webGPUContext.device);
  const field = land.field;
  bindValleyPlacementTerrain(field);
  const navRuntime = createValleyNavRuntime(field);
  spawnCampNavSurface(params.world, field, navRuntime);
  const resourceNodes = await spawnResourceNodes(
    valley,
    params.world,
    params.resourceManager,
    params.engine.webGPUContext.device,
    field
  );
  const meadowScatter = await spawnMeadowScatter(
    valley,
    params.world,
    params.resourceManager,
    params.engine.webGPUContext.device,
    field
  );
  await spawnRiverStones(
    valley,
    params.world,
    params.resourceManager,
    params.engine.webGPUContext.device,
    field
  );
  const lilies = await spawnRiverLilies(
    valley,
    params.world,
    params.resourceManager,
    params.engine.webGPUContext.device,
    field
  );
  await spawnRiverBankPlants(
    valley,
    params.world,
    params.resourceManager,
    params.engine.webGPUContext.device,
    field
  );
  const riverEnds = await spawnRiverEnds(
    valley,
    params.world,
    params.resourceManager,
    params.engine.webGPUContext.device,
    field,
    particleGraph
  );
  const campFire = spawnCampFire(valley, params.world, params.resourceManager, field);
  const weatherPrecip = spawnWeatherPrecip(
    params.scene,
    params.world,
    params.resourceManager,
    params.engine.webGPUContext.device,
    field,
    () => void prepareParticleEmitters(params),
    valley
  );
  const rainPuddles = spawnRainPuddles(valley, params.world, params.resourceManager, field);
  const stockPiles = await spawnStockPiles(
    valley,
    params.world,
    params.resourceManager,
    params.engine.webGPUContext.device
  );
  const sownField = await spawnSownField(valley, params.world, params.resourceManager, params.engine.webGPUContext.device, field);
  const seedSack = await spawnSeedSack(valley, params.world, params.resourceManager, params.engine.webGPUContext.device, field);
  const campGhost = spawnCampGhosts(valley, params.world, params.resourceManager, field);
  const draftHelper = spawnDraftHelper(valley, params.world, params.resourceManager, field);
  const inhabitantBodies = await buildInhabitants(
    valley,
    params.world,
    params.resourceManager,
    params.engine.webGPUContext.device,
    field,
    firstBodies
  );
  const wildlife = await spawnWildlife(
    valley,
    params.world,
    params.resourceManager,
    params.engine.webGPUContext.device
  );
  const riverFish = await spawnRiverFish(valley, params.world, params.resourceManager, params.engine.webGPUContext.device);
  const dynamicStructures = createDynamicStructures();
  const selectionOutlines = spawnSelectionOutlines({
    scene: valley,
    world: params.world,
    resourceManager: params.resourceManager,
    device: params.engine.webGPUContext.device,
    field,
    ghosts: campGhost,
    dynamicStructures,
    animals: animalRoots(wildlife),
    resourceNodes,
  });
  return {
    scene: valley,
    world: params.world,
    field,
    grassLod: land.grass,
    meadowScatter,
    navRuntime,
    weatherPrecip,
    rainPuddles,
    riverLife: {
      setSeason(bloom, frozen) {
        lilies.setSeason(bloom, frozen);
        riverEnds.setSeason(bloom, frozen);
      },
    },
    stockPiles,
    sownField,
    seedSack,
    campGhost,
    draftHelper,
    selectionOutlines,
    inhabitantBodies,
    campFire,
    resourceNodes,
    dynamicStructures,
    wildlife,
    riverFish,
    landStakes: spawnLandStakes(valley, params.world, params.resourceManager),
    impacts: spawnImpactScene(valley, params.world, params.resourceManager, params.engine.webGPUContext.device, field, resourceNodes),
  };
}
