import { Mesh, PrimitiveFactory, TransformComponent, type SceneNode } from '@naanouff/w3dts-core';
import { quat, vec3 } from 'gl-matrix';
import { matteMaterial } from '../../mocup/blockout/materials';
import { applyMeshVisibility } from '../../mocup/blockout/meshVisibility';
import { PoseMixer } from '../../mocup/blockout/poseMixer';
import { loadSkinnedModel, spawnSkinnedModel, type SkinnedBody } from '../../mocup/blockout/skinnedModel';
import { applyPose, spawnMesh } from '../../mocup/blockout/spawn';
import { dropsAt, fishAt, splashesAt, type Fish } from '../fish';
import type { CinematicSet } from '../sets';
import { VERTEX_STRIDE, writeVertex } from './groundShape';
import type { StageContext } from './propStage';

const TROUT = '/models/animal-truite.glb';
/** Battements de queue par seconde de clip : calme dans le courant, vif en l’air. */
const BEAT = { calm: 0.9, leaping: 3 };
const RINGS = 2;
const RING_SPEED = 0.55;

type Swimmer = { set: string; fish: Fish; body: SkinnedBody; mixer: PoseMixer };

/** Les poissons d’un décor, et l’eau qu’ils font jaillir. Tout se lit dans le temps du plan. */
export class FishStage {
  private readonly swimmers: Swimmer[] = [];
  private readonly drops = new Map<string, SceneNode[]>();
  private readonly rings = new Map<string, SceneNode[]>();
  private readonly levels = new Map<string, number>();

  public constructor(private readonly context: StageContext) {}

  public async build(sets: readonly CinematicSet[]): Promise<void> {
    const { roots, world, resourceManager, device } = this.context;
    for (const { name, scenery } of sets) {
      const { shoal } = scenery ?? {};
      if (!shoal) continue;
      this.levels.set(name, shoal.level);
      const model = await loadSkinnedModel(resourceManager, device, { id: 'studio-trout', url: TROUT });
      const root = roots.of(name);
      shoal.fish.forEach((fish, index) => {
        const body = spawnSkinnedModel({ scene: root, world, resourceManager, device }, `set-${name}-fish-${index}`, model, model.parsed.clips);
        const mixer = new PoseMixer(body.player.clips, () => null);
        body.player.source = mixer;
        this.swimmers.push({ set: name, fish, body, mixer });
      });
      const white = matteMaterial(resourceManager, 'SetSplash', [0.85, 0.92, 0.95]);
      const ripple = matteMaterial(resourceManager, 'SetRipple', [0.56, 0.62, 0.64]);
      const most = shoal.fish.length * RINGS;
      const spawn = (label: string, mesh: Mesh, count: number, material = white): SceneNode[] => Array.from({ length: count }, (_, index) => {
        const node = spawnMesh(root, world, resourceManager, `set-${name}-${label}-${index}`, mesh, material, { x: 0, y: 0, z: 0 });
        applyMeshVisibility(world, node, false);
        return node;
      });
      this.drops.set(name, spawn('drop', PrimitiveFactory.createSphere(1, 8, 6), 40));
      this.rings.set(name, spawn('ring', ringMesh(), Math.min(6, most * 2), ripple));
    }
  }

  public show(setName: string, time: number): void {
    const { world } = this.context;
    const level = this.levels.get(setName);
    if (level === undefined) return;
    const splashes = this.swimmers.flatMap(({ set, fish }) => (set === setName ? splashesAt(fish, time) : []));
    for (const { set, fish, body, mixer } of this.swimmers) {
      if (set !== setName) continue;
      const { x, z, yaw, rise, pitch } = fishAt(fish, time);
      mixer.hold([{ clip: 'Nage', weight: 1, time: time * (rise > 0 ? BEAT.leaping : BEAT.calm) + fish.x, strides: 0 }]);
      const transform = world.getComponent(body.root.entityId, TransformComponent)!;
      vec3.set(transform.position, x, level - fish.depth + rise, z);
      quat.setAxisAngle(transform.rotation, [0, 1, 0], yaw);
      quat.rotateX(transform.rotation, transform.rotation, -pitch);
      vec3.set(transform.scale, fish.length, fish.length, fish.length);
      transform.updateLocalTransform();
    }
    const thrown = splashes.flatMap(({ x, z, age }) => dropsAt(age).map((drop) => ({ x: x + drop.x, y: level + drop.y, z: z + drop.z, scale: [drop.size, drop.size, drop.size] as const })));
    this.pose(this.drops.get(setName)!, thrown);
    // Un rond s’élargit en s’enfonçant : l’eau l’efface.
    this.pose(this.rings.get(setName)!, splashes.flatMap(({ x, z, age }) => [0, 0.28].flatMap((late) => {
      const since = age - late;
      const wide = 0.05 + RING_SPEED * since;
      return since > 0 ? [{ x, y: level + 0.012 - 0.03 * since, z, scale: [wide, 1, wide] as const }] : [];
    })));
  }

  private pose(nodes: readonly SceneNode[], poses: readonly Parameters<typeof applyPose>[2][]): void {
    nodes.forEach((node, index) => {
      const pose = poses[index];
      applyMeshVisibility(this.context.world, node, pose !== undefined, false);
      if (pose) applyPose(this.context.world, node, pose);
    });
  }
}

/** Un cercle mince, à plat, de rayon 1. Son trait s’amincit par endroits : une ride n’est jamais régulière. */
function ringMesh(): Mesh {
  const sides = 48;
  const vertices = new Float32Array((sides + 1) * 2 * VERTEX_STRIDE);
  const indices: number[] = [];
  for (let side = 0; side <= sides; side += 1) {
    const turn = (side / sides) * Math.PI * 2;
    const thin = 0.004 + 0.034 * (0.5 + 0.5 * Math.sin(turn * 3 + 1)) * (0.6 + 0.4 * Math.sin(turn * 5));
    [1 - thin, 1].forEach((radius, edge) => writeVertex(vertices, side * 2 + edge, [Math.cos(turn) * radius, 0, Math.sin(turn) * radius], [0, 1, 0], [0, 0], [1, 1, 1]));
    if (side < sides) indices.push(side * 2, side * 2 + 2, side * 2 + 1, side * 2 + 1, side * 2 + 2, side * 2 + 3);
  }
  return new Mesh(vertices, new Uint32Array(indices), 'splash-ring');
}
