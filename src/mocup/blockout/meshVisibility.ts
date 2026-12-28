import {
  RenderableComponent,
  setEntityLocallyVisible,
  type SceneNode,
  type World,
} from '@naanouff/w3dts-core';

export function applyMeshVisibility(
  world: World,
  node: SceneNode,
  visible: boolean,
  castShadow = visible
): void {
  const renderable = world.getComponent(node.entityId, RenderableComponent);
  if (!renderable) return;
  setEntityLocallyVisible(world, node.entityId, visible);
  renderable.castShadow = visible ? castShadow : false;
}
