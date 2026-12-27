import type { ResourceManager, World } from '@naanouff/w3dts-core';
import type { Colony } from '../../game/colony';
import { applyValleyPresentation } from '../../gameView/applyValleyPresentation';
import { colonyView } from '../../gameView/colonyView';
import { syncActivityMarks, type ActivityMarkHandle } from '../blockout/activityMarks';
import type { CampGhostHandle } from '../blockout/campGhost';
import type { ValleyHeightfield } from '../blockout/valleyHeight';
import type { WeatherPrecipHandle } from '../blockout/weatherPrecip';
import {
  setValleyInhabitantDrives,
  setValleyPace,
  setValleyPaused,
  setValleyWalkSpeed,
  type ValleyNavRuntime,
} from '../navRuntime';
import type { SceneNode } from '@naanouff/w3dts-core';

export type ColonySceneHandles = {
  world: World;
  field: ValleyHeightfield;
  inhabitantEntities: number[];
  huts: Array<{ node: SceneNode; scale: number }>;
  wood: { node: SceneNode; scale: number };
  food: { node: SceneNode; scale: number };
  dryer: { node: SceneNode; scale: number };
  ghost: CampGhostHandle;
  indoor: Map<string, boolean>;
  activityMarks: ActivityMarkHandle;
  navRuntime: ValleyNavRuntime;
  resourceManager: ResourceManager;
  weatherPrecip: WeatherPrecipHandle | null;
};

export function followColonyScene(handles: ColonySceneHandles, colony: Colony) {
  const view = colonyView(colony);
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
    },
    view
  );
  setValleyInhabitantDrives(handles.navRuntime, presented.drives);
  setValleyPaused(handles.navRuntime, colony.paused);
  setValleyPace(handles.navRuntime, colony.speed, colony.paused);
  setValleyWalkSpeed(handles.world, colony.speed, colony.paused);
  handles.weatherPrecip?.setPaused(colony.paused);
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
