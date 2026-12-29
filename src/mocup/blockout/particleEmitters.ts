import {
  type Material,
  type PrimitiveFactory,
  SceneNode,
  TransformComponent,
  type Scene,
  type World,
} from '@naanouff/w3dts-core';
import {
  ParticleEmitterComponent,
  type ParticleGraph,
  type ParticleGraphLink,
  type ParticleGraphNode,
} from '@naanouff/w3dts-particles';
import { vec3 } from 'gl-matrix';

export function particleNode(
  id: string,
  type: string,
  properties?: Record<string, number>
): ParticleGraphNode {
  return properties ? { id, type, properties } : { id, type };
}

export function particleFlowGraph(id: string, kind: string, nodes: ParticleGraphNode[]): ParticleGraph {
  return {
    version: 1,
    id,
    name: id,
    nodes,
    links: flowLinks(nodes),
    metadata: { kind, simMode: 'stateful' },
  };
}

export function spawnParticleEmitter(
  scene: Scene,
  world: World,
  name: string,
  mesh: ReturnType<typeof PrimitiveFactory.createQuad>,
  material: Material,
  graph: ParticleGraph,
  pose: { x: number; y: number; z: number; maxParticles: number }
): { emitter: ParticleEmitterComponent; node: SceneNode } {
  const sceneNode = new SceneNode(name, world);
  scene.add(sceneNode);
  const transform = world.getComponent(sceneNode.entityId, TransformComponent);
  if (transform) {
    vec3.set(transform.position, pose.x, pose.y, pose.z);
    transform.updateLocalTransform();
  }

  const emitter = new ParticleEmitterComponent({
    graph,
    maxParticles: pose.maxParticles,
    palette: 'ember',
  });
  emitter.mesh = mesh;
  emitter.material = material;
  emitter.castShadow = false;
  world.addComponent(sceneNode.entityId, emitter);
  return { emitter, node: sceneNode };
}

function flowLinks(nodes: ParticleGraphNode[]): ParticleGraphLink[] {
  const links: ParticleGraphLink[] = [];
  for (let index = 1; index < nodes.length; index += 1) {
    const from = nodes[index - 1];
    const to = nodes[index];
    if (!from || !to) continue;
    links.push({
      fromNodeId: from.id,
      fromSocketId: 'flow',
      toNodeId: to.id,
      toSocketId: 'flow',
    });
  }
  return links;
}
