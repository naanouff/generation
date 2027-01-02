import { Mesh, type ResourceManager, type Scene, type SceneNode, type World, RenderableComponent } from '@naanouff/w3dts-core';
import type { LandRing } from '../../gameView/landRing';
import { matteMaterial } from '../blockout/materials';
import { applyMeshVisibility } from '../blockout/meshVisibility';
import { applyPose, spawnMesh } from '../blockout/spawn';
import { sampleValleyHeight, type ValleyHeightfield } from '../blockout/valleyHeight';

const STAKES = 20;
const STAKE_HEIGHT = 0.55;
const STAKE_HALF = 0.05;
const STAKE_SINK = 0.12;

const TONES: Record<LandRing['tone'], [number, number, number]> = {
  free: [0.88, 0.72, 0.24],
  refused: [0.82, 0.28, 0.22],
  marked: [0.5, 0.33, 0.19],
};

export type LandStakesHandle = { nodes: SceneNode[]; shown: string };

export function spawnLandStakes(scene: Scene, world: World, resourceManager: ResourceManager): LandStakesHandle {
  const mesh = stakeMesh();
  const material = toneMaterial(resourceManager, 'marked');
  const nodes = Array.from({ length: STAKES }, (_, index) => {
    const node = spawnMesh(scene, world, resourceManager, `LandStake${index}`, mesh, material, { x: 0, y: 0, z: 0 });
    applyMeshVisibility(world, node, false);
    return node;
  });
  return { nodes, shown: '' };
}

export function syncLandStakes(
  handle: LandStakesHandle,
  world: World,
  resourceManager: ResourceManager,
  field: ValleyHeightfield,
  ring: LandRing | null
): void {
  const wanted = ring ? `${ring.x}:${ring.z}:${ring.radius}:${ring.tone}` : '';
  if (wanted === handle.shown) return;
  handle.shown = wanted;
  const material = ring && toneMaterial(resourceManager, ring.tone);
  handle.nodes.forEach((node, index) => {
    applyMeshVisibility(world, node, ring !== null);
    const renderable = world.getComponent(node.entityId, RenderableComponent);
    if (!ring || !material || !renderable) return;
    renderable.material = material;
    applyPose(world, node, { ...stakeSpot(field, ring, index), yaw: index * 2.4 });
  });
}

/** Chaque piquet suit le relief : un rond de 4 m n’est jamais tout à fait plat. */
export function stakeSpot(
  field: ValleyHeightfield,
  { x, z, radius }: Pick<LandRing, 'x' | 'z' | 'radius'>,
  index: number
): { x: number; y: number; z: number } {
  const angle = (index / STAKES) * Math.PI * 2;
  const spot = { x: x + Math.sin(angle) * radius, z: z + Math.cos(angle) * radius };
  return { ...spot, y: sampleValleyHeight(field, spot.x, spot.z) - STAKE_SINK };
}

function toneMaterial(resourceManager: ResourceManager, tone: LandRing['tone']) {
  return matteMaterial(resourceManager, `LandStake-${tone}`, TONES[tone], TONES[tone]);
}

/** Un piquet carré, taillé en pointe. */
function stakeMesh(): Mesh {
  const vertices: number[] = [];
  const indices: number[] = [];
  const face = (points: Array<[number, number, number]>, normal: [number, number, number]): void => {
    const start = vertices.length / 20;
    for (const [x, y, z] of points) vertices.push(x, y, z, 0, 0, 0, 0, ...normal, ...Array<number>(10).fill(0));
    for (let next = 1; next < points.length - 1; next += 1) indices.push(start, start + next, start + next + 1);
  };
  const neck = STAKE_HEIGHT * 0.8;
  for (const [nx, nz] of [[0, 1], [1, 0], [0, -1], [-1, 0]] as const) {
    const corner = (side: number, y: number): [number, number, number] => [
      (nx + nz * side) * STAKE_HALF,
      y,
      (nz - nx * side) * STAKE_HALF,
    ];
    face([corner(-1, 0), corner(1, 0), corner(1, neck), corner(-1, neck)], [nx, 0, nz]);
    face([corner(-1, neck), corner(1, neck), [0, STAKE_HEIGHT, 0]], [nx * 0.9, 0.44, nz * 0.9]);
  }
  return new Mesh(new Float32Array(vertices), new Uint32Array(indices), 'land-stake');
}
