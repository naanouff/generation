import { type ProjectLoadParams, type Scene, type ShaderGraph, type World } from '@naanouff/w3dts-core';
import { spawnCampFire, type CampFireHandle } from '../blockout/campFire';
import { spawnCampGhosts, type CampGhostHandle } from '../blockout/campGhost';
import { spawnDraftHelper, type DraftHelperHandle } from '../blockout/draftHelper';
import { type GrassLodHandle } from '../blockout/grassField';
import { bakeGroundFields } from '../blockout/groundFields';
import { buildInhabitants, type InhabitantBodies } from '../blockout/inhabitants';
import { spawnMeadowScatter, type MeadowScatterHandle } from '../blockout/meadowScatter';
import { prefetchCampModels } from '../blockout/modelPrefetch';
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
import { spawnResourceNodes, type ResourceNodeSceneHandle } from './resourceNodeScene';
import { createDynamicStructures, type DynamicStructureHandle } from './dynamicStructures';
import { spawnStockPiles, type StockPileHandle } from './stockPiles';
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
};

export async function buildValleyWorld(
  params: ProjectLoadParams,
  particleGraph: ShaderGraph
): Promise<ValleySceneHandles> {
  const modelsReady = prefetchCampModels();
  const valley = buildValley(
    params.scene,
    params.world,
    params.resourceManager,
    params.engine.webGPUContext.device
  );
  await bakeGroundFields(params.resourceManager, params.engine.webGPUContext.device);
  const field = valley.field;
  bindValleyPlacementTerrain(field);
  await modelsReady;
  const navRuntime = createValleyNavRuntime(field);
  spawnCampNavSurface(params.world, field, navRuntime);
  const resourceNodes = await spawnResourceNodes(
    params.scene,
    params.world,
    params.resourceManager,
    params.engine.webGPUContext.device,
    field
  );
  const meadowScatter = await spawnMeadowScatter(
    params.scene,
    params.world,
    params.resourceManager,
    params.engine.webGPUContext.device,
    field
  );
  await spawnRiverStones(
    params.scene,
    params.world,
    params.resourceManager,
    params.engine.webGPUContext.device,
    field
  );
  const lilies = await spawnRiverLilies(
    params.scene,
    params.world,
    params.resourceManager,
    params.engine.webGPUContext.device,
    field
  );
  await spawnRiverBankPlants(
    params.scene,
    params.world,
    params.resourceManager,
    params.engine.webGPUContext.device,
    field
  );
  const riverEnds = await spawnRiverEnds(
    params.scene,
    params.world,
    params.resourceManager,
    params.engine.webGPUContext.device,
    field,
    particleGraph
  );
  const campFire = spawnCampFire(params.scene, params.world, params.resourceManager, field);
  const weatherPrecip = spawnWeatherPrecip(
    params.scene,
    params.world,
    params.resourceManager,
    params.engine.webGPUContext.device,
    field,
    () => void prepareParticleEmitters(params)
  );
  const rainPuddles = spawnRainPuddles(params.scene, params.world, params.resourceManager, field);
  const stockPiles = await spawnStockPiles(
    params.scene,
    params.world,
    params.resourceManager,
    params.engine.webGPUContext.device
  );
  const sownField = await spawnSownField(params.scene, params.world, params.resourceManager, params.engine.webGPUContext.device, field);
  const campGhost = await spawnCampGhosts(params.scene, params.world, params.resourceManager, field);
  const draftHelper = spawnDraftHelper(params.scene, params.world, params.resourceManager, field);
  const inhabitantBodies = await buildInhabitants(
    params.scene,
    params.world,
    params.resourceManager,
    params.engine.webGPUContext.device,
    field
  );
  const wildlife = await spawnWildlife(
    params.scene,
    params.world,
    params.resourceManager,
    params.engine.webGPUContext.device
  );
  const riverFish = await spawnRiverFish(params.scene, params.world, params.resourceManager, params.engine.webGPUContext.device);
  const dynamicStructures = createDynamicStructures();
  const selectionOutlines = spawnSelectionOutlines({
    scene: params.scene,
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
    scene: params.scene,
    world: params.world,
    field,
    grassLod: valley.grass,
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
    campGhost,
    draftHelper,
    selectionOutlines,
    inhabitantBodies,
    campFire,
    resourceNodes,
    dynamicStructures,
    wildlife,
    riverFish,
    landStakes: spawnLandStakes(params.scene, params.world, params.resourceManager),
  };
}
