import type { ResourceManager, World } from '@naanouff/w3dts-core';
import { seasonForDay } from '../../game/clock';
import type { Colony } from '../../game/colony';
import { applyValleyPresentation } from '../../gameView/applyValleyPresentation';
import type { BuildDraft } from '../../gameView/buildPlacement';
import { colonyView, type ColonyView } from '../../gameView/colonyView';
import { syncActivityMarks, type ActivityMarkHandle } from '../blockout/activityMarks';
import type { CampGhostHandle } from '../blockout/campGhost';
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
import type { SceneNode } from '@naanouff/w3dts-core';
import { syncDynamicStructures, type DynamicStructureHandle } from './dynamicStructures';
import { syncResourceNodes, type ResourceNodeSceneHandle } from './resourceNodeScene';
import { syncValleyTreeSeason, type ValleyTreeHandle } from '../blockout/valleyTrees';

export type ColonySceneHandles = {
  world: World;
  field: ValleyHeightfield;
  inhabitantEntities: number[];
  huts: Array<{ node: SceneNode; scale: number }>;
  wood: { node: SceneNode; scale: number };
  food: { node: SceneNode; scale: number };
  dryer: { node: SceneNode; scale: number };
  ghost: CampGhostHandle;
  draftHelper: DraftHelperHandle;
  indoor: Map<string, boolean>;
  activityMarks: ActivityMarkHandle;
  navRuntime: ValleyNavRuntime;
  resourceManager: ResourceManager;
  weatherPrecip: WeatherPrecipHandle | null;
  resourceNodes: ResourceNodeSceneHandle;
  dynamicStructures: DynamicStructureHandle;
  valleyTrees: ValleyTreeHandle;
  scene: import('@naanouff/w3dts-core').Scene;
  device: GPUDevice;
  draft: (BuildDraft & { valid: boolean }) | null;
};

export function followColonyScene(handles: ColonySceneHandles, colony: Colony, view: ColonyView = colonyView(colony)) {
  rebakeValleyNav(handles.world, handles.field, handles.navRuntime, colony);
  void syncValleyTreeSeason(handles.valleyTrees, seasonForDay(colony.day));
  void syncResourceNodes(
    handles.resourceNodes,
    handles.scene,
    handles.world,
    handles.resourceManager,
    handles.device,
    handles.field,
    colony
  );
  void syncDynamicStructures(
    handles.dynamicStructures,
    handles.scene,
    handles.world,
    handles.resourceManager,
    handles.device,
    handles.field,
    colony
  );
  const presented = applyValleyPresentation(
    {
      world: handles.world,
      field: handles.field,
      inhabitantEntities: handles.inhabitantEntities,
      huts: handles.huts,
      wood: handles.wood,
      food: handles.food,
      dryer: handles.dryer,
      ghost: handles.ghost,
      indoor: handles.indoor,
      draft: handles.draft,
      nodePoint: (id) => {
        const node = colony.resourceNodes.find((entry) => entry.id === id);
        return node ? node.position : null;
      },
    },
    view
  );
  setValleyInhabitantDrives(handles.navRuntime, presented.drives);
  setValleyPaused(handles.navRuntime, colony.paused);
  setValleyPace(handles.navRuntime, colony.speed, colony.paused);
  setValleyWalkSpeed(handles.world, colony.speed, colony.paused);
  handles.weatherPrecip?.setPaused(colony.paused);
  syncDraftHelper(handles.world, handles.field, handles.draftHelper, handles.draft);
  syncActivityMarks(
    handles.world,
    handles.resourceManager,
    handles.activityMarks,
    view.people,
    handles.inhabitantEntities,
    presented.visible
  );
  return view;
}
