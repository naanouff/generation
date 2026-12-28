import { TransformComponent, type ProjectLoadParams, type Scene, type SceneNode, type ShaderGraph, type World } from '@naanouff/w3dts-core';
import { spawnActivityMarks, type ActivityMarkHandle } from '../blockout/activityMarks';
import { buildCamp } from '../blockout/camp';
import { spawnCampFire } from '../blockout/campFire';
import { spawnCampGhosts, type CampGhostHandle } from '../blockout/campGhost';
import { spawnDraftHelper, type DraftHelperHandle } from '../blockout/draftHelper';
import { type GrassLodHandle } from '../blockout/grassField';
import { spawnCampHuts } from '../blockout/hutModels';
import { buildInhabitants } from '../blockout/inhabitants';
import { spawnMeadowScatter } from '../blockout/meadowScatter';
import { prefetchCampModels } from '../blockout/modelPrefetch';
import { spawnCampDryer, spawnCampProps } from '../blockout/propModels';
import { spawnRainPuddles, type RainPuddleHandle } from '../blockout/rainPuddles';
import { spawnRiverBankPlants } from '../blockout/riverBankPlants';
import { spawnRiverEnds } from '../blockout/riverEnds';
import { spawnRiverLilies } from '../blockout/riverLilies';
import { spawnRiverStones } from '../blockout/riverStones';
import { buildTreesAndRocks } from '../blockout/trees';
import type { ValleyTreeHandle } from '../blockout/valleyTrees';
import { buildValley } from '../blockout/valley';
import type { ValleyHeightfield } from '../blockout/valleyHeight';
import { spawnWeatherPrecip, type WeatherPrecipHandle } from '../blockout/weatherPrecip';
import { DRYER_SITE } from '../../gameView/jobPosts';
import { spawnSelectionMarks, type SelectionMarkHandle } from './selectionMark';
import { spawnSelectionOutlines, type SelectionOutlineHandle } from './selectionOutline';
import { spawnResourceNodes, type ResourceNodeSceneHandle } from './resourceNodeScene';
import { createDynamicStructures, type DynamicStructureHandle } from './dynamicStructures';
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
  navRuntime: ValleyNavRuntime;
  weatherPrecip: WeatherPrecipHandle;
  rainPuddles: RainPuddleHandle;
  hutHandles: Array<{ node: SceneNode; scale: number }>;
  woodHandle: { node: SceneNode; scale: number } | null;
  foodHandle: { node: SceneNode; scale: number } | null;
  dryerHandle: { node: SceneNode; scale: number };
  campGhost: CampGhostHandle;
  draftHelper: DraftHelperHandle;
  activityMarks: ActivityMarkHandle;
  selectionMarks: SelectionMarkHandle;
  selectionOutlines: SelectionOutlineHandle;
  inhabitantEntities: number[];
  fireY: number;
  resourceNodes: ResourceNodeSceneHandle;
  dynamicStructures: DynamicStructureHandle;
  valleyTrees: ValleyTreeHandle;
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
  const field = valley.field;
  bindValleyPlacementTerrain(field);
  await modelsReady;
  const navRuntime = createValleyNavRuntime(field);
  spawnCampNavSurface(params.world, field, navRuntime);
  const valleyTrees = await buildTreesAndRocks(
    params.scene,
    params.world,
    params.resourceManager,
    params.engine.webGPUContext.device,
    field
  );
  const resourceNodes = await spawnResourceNodes(
    params.scene,
    params.world,
    params.resourceManager,
    params.engine.webGPUContext.device,
    field
  );
  await spawnMeadowScatter(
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
  await spawnRiverLilies(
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
  await spawnRiverEnds(
    params.scene,
    params.world,
    params.resourceManager,
    params.engine.webGPUContext.device,
    field,
    particleGraph
  );
  const camp = buildCamp(field);
  spawnCampFire(params.scene, params.world, params.resourceManager, particleGraph, field);
  const weatherPrecip = spawnWeatherPrecip(
    params.scene,
    params.world,
    params.resourceManager,
    particleGraph,
    field
  );
  const rainPuddles = spawnRainPuddles(params.scene, params.world, params.resourceManager, field);
  const hutHandles = await spawnCampHuts(
    params.scene,
    params.world,
    params.resourceManager,
    params.engine.webGPUContext.device,
    field
  );
  const props = await spawnCampProps(
    params.scene,
    params.world,
    params.resourceManager,
    params.engine.webGPUContext.device,
    field
  );
  const dryerHandle = await spawnCampDryer(
    params.scene,
    params.world,
    params.resourceManager,
    params.engine.webGPUContext.device,
    field,
    DRYER_SITE
  );
  const dryerTransform = params.world.getComponent(dryerHandle.node.entityId, TransformComponent);
  if (dryerTransform) {
    dryerTransform.scale[0] = 0;
    dryerTransform.scale[1] = 0;
    dryerTransform.scale[2] = 0;
    dryerTransform.updateLocalTransform();
  }
  const campGhost = await spawnCampGhosts(params.scene, params.world, params.resourceManager, field);
  const draftHelper = spawnDraftHelper(params.scene, params.world, params.resourceManager, field);
  const inhabitantEntities = await buildInhabitants(
    params.scene,
    params.world,
    params.resourceManager,
    params.engine.webGPUContext.device,
    field
  );
  const activityMarks = spawnActivityMarks(
    params.scene,
    params.world,
    params.resourceManager,
    inhabitantEntities.length
  );
  const selectionMarks = spawnSelectionMarks(
    params.scene,
    params.world,
    params.resourceManager,
    field
  );
  const fireHandle = props['r8-f1'];
  if (!fireHandle) {
    throw new Error('Le foyer du camp est introuvable.');
  }
  const selectionOutlines = spawnSelectionOutlines({
    scene: params.scene,
    world: params.world,
    resourceManager: params.resourceManager,
    device: params.engine.webGPUContext.device,
    field,
    huts: hutHandles,
    dryer: dryerHandle.node,
    fire: fireHandle.node,
    ghosts: { hut: campGhost.hut, dryer: campGhost.dryer, warehouse: campGhost.warehouse },
    posts: selectionMarks.posts,
    inhabitants: inhabitantEntities,
    resourceNodes,
  });
  return {
    scene: params.scene,
    world: params.world,
    field,
    grassLod: valley.grass,
    navRuntime,
    weatherPrecip,
    rainPuddles,
    hutHandles,
    woodHandle: props['r8-s2'] ?? null,
    foodHandle: props['r8-s4'] ?? null,
    dryerHandle,
    campGhost,
    draftHelper,
    activityMarks,
    selectionMarks,
    selectionOutlines,
    inhabitantEntities,
    fireY: camp.fireY,
    resourceNodes,
    dynamicStructures: createDynamicStructures(),
    valleyTrees,
  };
}
