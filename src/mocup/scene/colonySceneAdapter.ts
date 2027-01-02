import type { ResourceManager, World } from '@naanouff/w3dts-core';
import type { Colony } from '../../game/colony';
import { applyValleyPresentation } from '../../gameView/applyValleyPresentation';
import type { BuildDraft } from '../../gameView/buildPlacement';
import { colonyView, walkerView, type ColonyView } from '../../gameView/colonyView';
import type { RoadFolk } from '../../gameView/roadFolk';
import type { SeasonLook } from '../../gameView/seasonLook';
import type { CampGhostHandle } from '../blockout/campGhost';
import { restingBodies, syncInhabitantBodies, type InhabitantBodies } from '../blockout/inhabitants';
import { syncDraftHelper, type DraftHelperHandle } from '../blockout/draftHelper';
import type { ValleyHeightfield } from '../blockout/valleyHeight';
import type { WeatherPrecipHandle } from '../blockout/weatherPrecip';
import {
  rebakeValleyNav,
  setValleyInhabitantDrives,
  setValleyPace,
  setValleyPaused,
  setValleyWalkSpeed,
  type ValleyNavRuntime,
} from '../navRuntime';
import { syncDynamicStructures, type DynamicStructureHandle } from './dynamicStructures';
import { collectRainSurfaces, rainSurfaceSignature } from './rainSurfaces';
import { syncResourceNodes, type ResourceNodeSceneHandle } from './resourceNodeScene';
import { syncStockPiles, type StockPileHandle } from './stockPiles';
import { syncRiverFish, type RiverFishHandle } from './riverFishScene';
import { syncWildlife, type WildlifeHandle } from './wildlifeScene';

export type ColonySceneHandles = {
  world: World;
  field: ValleyHeightfield;
  inhabitantBodies: InhabitantBodies;
  stockPiles: StockPileHandle;
  ghost: CampGhostHandle;
  draftHelper: DraftHelperHandle;
  indoor: Map<string, boolean>;
  roadFolk: RoadFolk;
  navRuntime: ValleyNavRuntime;
  resourceManager: ResourceManager;
  weatherPrecip: WeatherPrecipHandle | null;
  resourceNodes: ResourceNodeSceneHandle;
  seasonLook: SeasonLook;
  dynamicStructures: DynamicStructureHandle;
  wildlife: WildlifeHandle;
  riverFish: RiverFishHandle;
  scene: import('@naanouff/w3dts-core').Scene;
  device: GPUDevice;
  draft: (BuildDraft & { valid: boolean }) | null;
};

export function followColonyScene(handles: ColonySceneHandles, colony: Colony, view: ColonyView = colonyView(colony)) {
  rebakeValleyNav(handles.world, handles.field, handles.navRuntime, colony);
  void syncResourceNodes(
    handles.resourceNodes,
    handles.scene,
    handles.world,
    handles.resourceManager,
    handles.device,
    handles.field,
    colony,
    handles.seasonLook
  );
  // Un ouvrage que le réseau refuse se redemande à l’image suivante.
  syncDynamicStructures(
    handles.dynamicStructures,
    handles.scene,
    handles.world,
    handles.resourceManager,
    handles.device,
    handles.field,
    colony
  ).catch(() => undefined);
  const walkers = handles.roadFolk(colony);
  const starts = new Map(walkers.map(({ person, from }) => [person.id, from]));
  // Après les habitants : le reste du jeu lit les corps dans l’ordre du camp.
  const everyone = [...colony.people, ...walkers.map(({ person }) => person)];
  syncInhabitantBodies(handles.world, handles.inhabitantBodies, everyone, colony.seed, (id) => starts.get(id));
  const presented = applyValleyPresentation(
    {
      world: handles.world,
      field: handles.field,
      inhabitantEntities: handles.inhabitantBodies.entities,
      ghost: handles.ghost,
      indoor: handles.indoor,
      draft: handles.draft,
      nodePoint: (id) => {
        const node = colony.resourceNodes.find((entry) => entry.id === id);
        return node ? node.position : null;
      },
      nodeKind: (id) => colony.resourceNodes.find((entry) => entry.id === id)?.kind ?? null,
    },
    { ...view, people: [...view.people, ...walkers.map(walkerView)] }
  );
  syncStockPiles(handles.stockPiles, handles.device, handles.field, colony.structures);
  const river = { pace: colony.paused ? 0 : colony.speed, riverFrozen: handles.navRuntime.riverFrozen };
  syncRiverFish(handles.riverFish, handles.world, river, performance.now());
  syncWildlife(
    handles.wildlife,
    handles.world,
    handles.field,
    view.animals,
    river,
    handles.resourceManager,
    performance.now()
  );
  handles.navRuntime.wildlife = handles.wildlife.bodies;
  for (const entity of restingBodies(handles.inhabitantBodies)) {
    presented.drives.set(entity, { visible: false, destination: null, wander: false });
  }
  setValleyInhabitantDrives(handles.navRuntime, presented.drives);
  setValleyPaused(handles.navRuntime, colony.paused);
  setValleyPace(handles.navRuntime, colony.speed, colony.paused);
  setValleyWalkSpeed(handles.world, colony.speed, colony.paused, handles.navRuntime);
  handles.weatherPrecip?.setPaused(colony.paused);
  handles.weatherPrecip?.followSurfaces(() => rainSurfaceSignature(handles), () => collectRainSurfaces(handles));
  syncDraftHelper(handles.world, handles.field, handles.draftHelper, handles.draft);
  return { view, visible: presented.visible };
}
