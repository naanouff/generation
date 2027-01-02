import {
  SceneNode,
  TransformComponent,
  type Scene,
  type World,
} from '@naanouff/w3dts-core';
import { quat, vec3 } from 'gl-matrix';
import type { InhabitantIkComponent, InhabitantTool } from './inhabitantIk';
import { applyMeshVisibility } from './meshVisibility';
import { TOOL_GRIPS, TOOL_NAMES, type ToolModels, type ToolName } from './toolModels';

export type { InhabitantTool };

const TOOL_BY_JOB: Record<string, ToolName> = {
  wood: 'axe',
  stone: 'pick',
  building: 'mallet',
  gathering: 'basket',
  fishing: 'rod',
  water: 'jar',
  hunting: 'bow',
  scraping: 'scraper',
  sewing: 'needle',
};

export function toolFor(input: {
  job: string | null;
  body: string;
  activity: string;
  visible: boolean;
  /** Le camp sait polir la pierre : ses bûcherons ont la hache polie. */
  polished?: boolean;
}): InhabitantTool {
  if (!input.visible || !input.job) return null;
  if (input.body === 'corps-h-enfant' || input.body === 'corps-f-enfant') return null;
  if (input.activity === 'sleep' || input.activity === 'hidden' || input.activity === 'idle') {
    return null;
  }
  const tool = TOOL_BY_JOB[input.job] ?? null;
  return tool === 'axe' && input.polished ? 'polishedAxe' : tool;
}

export function spawnInhabitantTools(
  scene: Scene,
  world: World,
  models: ToolModels,
  name: string,
  hands: { leftHand: SceneNode; rightHand: SceneNode }
): Record<ToolName, number> {
  const entities = {} as Record<ToolName, number>;
  for (const tool of TOOL_NAMES) {
    const grip = TOOL_GRIPS[tool];
    const node = new SceneNode(`${name}-${tool}`, world, models.meshes[tool], models.materials[tool]);
    scene.add(node);
    (grip.hand === 'left' ? hands.leftHand : hands.rightHand).add(node);
    const transform = world.getComponent(node.entityId, TransformComponent);
    if (transform) {
      vec3.copy(transform.position, grip.position as vec3);
      quat.copy(transform.rotation, grip.rotation);
    }
    entities[tool] = node.entityId;
    setToolVisible(world, node.entityId, false);
  }
  return entities;
}

export function showInhabitantTool(
  world: World,
  ik: InhabitantIkComponent,
  tool: InhabitantTool
): void {
  ik.tool = tool;
  for (const name of TOOL_NAMES) setToolVisible(world, ik.tools[name], tool === name);
}

function setToolVisible(world: World, entity: number, visible: boolean): void {
  const node = new SceneNode(undefined, world, undefined, undefined, undefined, entity);
  applyMeshVisibility(world, node, visible);
  const transform = world.getComponent(entity, TransformComponent);
  if (!transform) return;
  const scale = visible ? 1 : 0;
  vec3.set(transform.scale, scale, scale, scale);
  transform.updateLocalTransform();
}
