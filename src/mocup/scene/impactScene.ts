import {
  GltfAnimationPlayerComponent,
  InstancedMeshComponent,
  Material,
  PrimitiveFactory,
  SceneNode,
  TransformComponent,
  type ResourceManager,
  type Scene,
  type World,
} from '@naanouff/w3dts-core';
import { vec3, type mat4 } from 'gl-matrix';
import type { Colony } from '../../game/colony';
import { isTree } from '../../game/model/plants';
import type { ResourceNodeInstance } from '../../game/model/resourceNodes';
import { waterFacing } from '../../gameView/fisherStance';
import { seasonLookAt } from '../../gameView/seasonLook';
import { contactsBetween, gestureOf, type Gesture, type Playing } from '../../impacts/gestures';
import { grainsAt, IMPACT_SECONDS, MAX_GRAINS_PER_IMPACT, type Color, type Grain, type GrainLook, type Impact } from '../../impacts/grains';
import type { Strike } from '../../impacts/workSounds';
import { createCampFireParticleMaterialOptions, particleLookGraph } from '../blockout/campFire';
import { InhabitantIkComponent } from '../blockout/inhabitantIk';
import { MEADOW_SCATTER_STRIDE } from '../blockout/meadowScatter';
import { PoseMixer } from '../blockout/poseMixer';
import { WATER_SURFACE_LIFT } from '../blockout/riverIce';
import { sampleRiverWaterHeight } from '../blockout/valleyElevation';
import { sampleValleyHeight, type ValleyHeightfield } from '../blockout/valleyHeight';
import type { InhabitantDrive } from '../navRuntime';
import { isRock, type Departed } from './departingNodes';
import { sizeOf, type ResourceNodeSceneHandle } from './resourceNodeScene';
import { createTreeShakes, writeLeaning } from './treeShake';

/** À cent habitants, les plus anciens contacts laissent la place. */
export const MAX_IMPACTS = 20;
const MAX_GRAINS = MAX_IMPACTS * MAX_GRAINS_PER_IMPACT;
/** La tête d’un outil, depuis le poing qui le tient. */
const TOOL_HEAD = [0, 0.3, 0.1] as const;
const TREE_REACH = 2.6;
const TRUNK_RADIUS = 0.28;
const MAX_BLADE_GAP = 0.6;
/** Où l’eau gicle au plus près, devant qui puise et devant qui pêche. */
const WATER_AHEAD: Partial<Record<Gesture, number>> = { draw: 0.5, hook: 1.7 };
/** Plus loin, ce n’est plus la rivière qu’on puise, mais un puits. */
const WATER_REACH = 3;
/** La hauteur d’un arbre adulte. */
const TREE_METERS = 3.2;
/** Ce que le dessin lit dans la quatrième valeur de l’instance, avec l’opacité. Le moteur la borne à 1 : tout y tient en tiers. */
const LOOK_CODE: Record<GrainLook, number> = { soft: 0, solid: 1, spark: 2 };

type Worker = { playing: Playing; gesture: Gesture };

export type ImpactFrame = {
  /** Secondes de jeu : nulles en pause, quadruplées en vitesse ×4. */
  seconds: number;
  colony: Colony;
  drives: ReadonlyMap<number, InhabitantDrive>;
  riverFrozen: boolean;
  view: mat4;
};

export type ImpactScene = {
  /** Rend les contacts de cette image, pour qu’ils s’entendent. */
  step: (frame: ImpactFrame) => Strike[];
  /** Une cut scene ou une nouvelle partie : plus rien ne vole. */
  clear: () => void;
};

export function spawnImpactScene(
  scene: Scene,
  world: World,
  resourceManager: ResourceManager,
  device: GPUDevice,
  field: ValleyHeightfield,
  nodes: ResourceNodeSceneHandle
): ImpactScene {
  const { instanced, buffer } = spawnGrains(scene, world, resourceManager, device);
  const shakes = createTreeShakes();
  const workers = new Map<number, Worker>();
  let live: { impact: Impact; age: number }[] = [];
  let count = 0;

  const struckBy = ({ drives, colony, riverFrozen }: ImpactFrame): Impact[] => {
    const impacts: Impact[] = [];
    for (const entity of workers.keys()) if (!drives.has(entity)) workers.delete(entity);
    for (const [entity, drive] of drives) {
      const source = drive.visible ? world.getComponent(entity, GltfAnimationPlayerComponent)?.source : null;
      const playing = source instanceof PoseMixer ? source.playing : null;
      const gesture = playing ? gestureOf(drive.activity, playing.clip) : null;
      if (!playing || !gesture) {
        workers.delete(entity);
        continue;
      }
      const before = workers.get(entity);
      workers.set(entity, { playing, gesture });
      if (riverFrozen && gesture in WATER_AHEAD) continue;
      for (const strength of contactsBetween(gesture, before?.playing, playing)) {
        impacts.push(impactOf(world, field, entity, gesture, strength, colony));
      }
    }
    return impacts;
  };

  return {
    step(frame) {
      for (const entry of live) entry.age += frame.seconds;
      const struck = struckBy(frame);
      for (const impact of struck) {
        live.push({ impact, age: 0 });
        if (impact.gesture !== 'axe') continue;
        const tree = nearestTree(frame.colony, impact);
        if (!tree) continue;
        const away = { x: -impact.toward.x, z: -impact.toward.z };
        shakes.strike(tree.position, away, impact.strength);
        nodes.departures.struck(tree.position, away);
      }
      live = live.filter(({ age }) => age < IMPACT_SECONDS).slice(-MAX_IMPACTS);
      shakes.step(device, nodes, frame.seconds);
      const { falling, departed } = nodes.departures.step(frame.seconds);
      for (const fall of falling) writeLeaning(device, nodes, fall);
      for (const departure of departed) {
        const shocks = shocksOf(departure, field, frame.colony);
        live.push(...shocks.map((impact) => ({ impact, age: 0 })));
        // Un arbre touche le sol sur toute sa longueur, mais ne fait qu’un bruit.
        struck.push(shocks[0]!);
      }

      const grains = live.flatMap(({ impact, age }) => grainsAt(impact, age)).slice(0, MAX_GRAINS);
      if (grains.length > 0) {
        const packed = packGrains(grains, frame.view);
        device.queue.writeBuffer(buffer, 0, packed.buffer as ArrayBuffer, packed.byteOffset, packed.byteLength);
      }
      if (grains.length !== count) instanced.instanceCount = count = grains.length;
      return struck.map(({ gesture, x, y, z, strength }) => ({ gesture, x, y, z, strength }));
    },
    clear() {
      live = [];
      workers.clear();
      nodes.departures.clear();
      instanced.instanceCount = count = 0;
    },
  };
}

/** Chaque grain fait face à la caméra, même vu d’en haut. */
export function packGrains(grains: readonly Grain[], view: mat4): Float32Array {
  const packed = new Float32Array(grains.length * MEADOW_SCATTER_STRIDE);
  const [right, up, front] = [0, 1, 2].map((row) => [view[row]!, view[row + 4]!, view[row + 8]!]) as [number[], number[], number[]];
  grains.forEach(({ x, y, z, size, roll, color, look, opacity }, index) => {
    const at = index * MEADOW_SCATTER_STRIDE;
    const [cos, sin] = [Math.cos(roll), Math.sin(roll)];
    for (let axis = 0; axis < 3; axis += 1) {
      const across = right[axis]! * cos + up[axis]! * sin;
      const along = up[axis]! * cos - right[axis]! * sin;
      packed[at + axis] = across * size;
      packed[at + 4 + axis] = along * size;
      packed[at + 8 + axis] = front[axis]! * size;
      packed[at + 16 + axis] = across / size;
      packed[at + 20 + axis] = along / size;
      packed[at + 24 + axis] = front[axis]! / size;
    }
    packed.set([x, y, z, 1], at + 12);
    packed[at + 31] = 1;
    packed.set(color, at + 32);
    packed[at + 35] = (LOOK_CODE[look] + Math.min(0.99, Math.max(0, opacity))) / 3;
  });
  return packed;
}

function spawnGrains(scene: Scene, world: World, resourceManager: ResourceManager, device: GPUDevice) {
  const mesh = PrimitiveFactory.createQuad();
  resourceManager.uploadMesh(mesh);
  const options = createCampFireParticleMaterialOptions(particleLookGraph('impact_look', 0));
  const material = new Material({
    ...options,
    name: 'ImpactGrains',
    properties: { ...options.properties, amount: 0, cylindricalBillboard: false },
  });
  resourceManager.uploadMaterial(material);
  const buffer = device.createBuffer({
    label: 'ImpactGrains',
    size: MAX_GRAINS * MEADOW_SCATTER_STRIDE * 4,
    usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
  });
  const node = new SceneNode('ImpactGrains', world);
  scene.add(node);
  const instanced = new InstancedMeshComponent(mesh, material, buffer, 0, Number.POSITIVE_INFINITY, 0, undefined, undefined, false);
  instanced.castShadow = false;
  world.addComponent(node.entityId, instanced);
  return { instanced, buffer };
}

let strikes = 0;

function impactOf(
  world: World,
  field: ValleyHeightfield,
  entity: number,
  gesture: Gesture,
  strength: number,
  colony: Colony
): Impact {
  const body = world.getComponent(entity, TransformComponent)!.position;
  const ahead = WATER_AHEAD[gesture];
  const water = ahead === undefined ? null : waterBefore(field, { x: body[0], z: body[2] }, ahead);
  const [x, y, z] = water ?? toolPoint(world, entity, body);
  const ground = water ? water[1] : sampleValleyHeight(field, x, z);
  const reach = Math.max(Math.hypot(body[0] - x, body[2] - z), 1e-3);
  const look = seasonLookAt(colony.day, colony.hour);
  strikes = (strikes + 1) % 997;
  const impact: Impact = {
    gesture,
    x,
    y,
    z,
    ground,
    toward: { x: (body[0] - x) / reach, z: (body[2] - z) / reach },
    strength,
    seed: strikes,
    snowy: look.snow > 0.5,
  };
  const tree = gesture === 'axe' ? nearestTree(colony, impact) : null;
  if (tree) Object.assign(impact, towardBark(impact, tree.position));
  const color = tree && crownColor(tree, look);
  if (!tree || !color) return impact;
  const { position, growth } = tree;
  // Juste sous la cime : plus haut, les feuilles qui tombent se perdraient dans les autres.
  return { ...impact, crown: { ...position, y: sampleValleyHeight(field, position.x, position.z) + 0.5 + 1.1 * growth, color } };
}

/** Le nuage du rocher, ou ceux que l’arbre soulève le long de son tronc, le milieu d’abord. */
export function shocksOf({ node, away }: Departed, field: ValleyHeightfield, colony: Pick<Colony, 'day' | 'hour'>): Impact[] {
  const look = seasonLookAt(colony.day, colony.hour);
  const rock = isRock(node.kind);
  const color = rock ? null : crownColor(node, look);
  const length = rock ? 0 : TREE_METERS * sizeOf(node);
  return (rock ? [0] : [0.6, 0.3, 0.9]).map((share) => {
    const [x, z] = [node.position.x + away.x * length * share, node.position.z + away.z * length * share];
    const ground = sampleValleyHeight(field, x, z);
    strikes = (strikes + 1) % 997;
    return {
      gesture: rock ? 'crumble' : 'fall',
      x,
      y: ground + (rock ? 0.35 : 0.25),
      z,
      ground,
      toward: away,
      strength: rock ? 1 : Math.max(0.4, sizeOf(node)),
      seed: strikes,
      snowy: look.snow > 0.5,
      // Le tronc nu est au pied : les feuilles volent du reste.
      ...(color && share > 0.5 ? { crown: { x, y: ground + 1.1, z, color } } : {}),
    };
  });
}

/** Ce qu’un coup fait tomber de la cime. */
export function crownColor(tree: Pick<ResourceNodeInstance, 'kind' | 'diedOn'>, look: { snow: number; autumn: number; leaves: number }): Color | null {
  if (look.snow > 0.5) return [0.93, 0.95, 0.99];
  if (tree.diedOn !== null) return null;
  if (tree.kind === 'fir_tree') return [0.3, 0.42, 0.22];
  if (look.leaves < 0.2) return null;
  return look.autumn > 0.5 ? [0.84, 0.5, 0.14] : [0.62, 0.74, 0.28];
}

/** La lame s’arrête un peu avant le tronc : les copeaux, eux, sortent de l’écorce. */
function towardBark({ x, z }: { x: number; z: number }, trunk: { x: number; z: number }): { x: number; z: number } {
  const away = Math.hypot(trunk.x - x, trunk.z - z);
  const share = Math.min(MAX_BLADE_GAP, Math.max(0, away - TRUNK_RADIUS)) / Math.max(away, 1e-3);
  return { x: x + (trunk.x - x) * share, z: z + (trunk.z - z) * share };
}

function nearestTree(colony: Colony, { x, z }: { x: number; z: number }): ResourceNodeInstance | null {
  let [nearest, shortest]: [ResourceNodeInstance | null, number] = [null, TREE_REACH];
  for (const node of colony.resourceNodes) {
    if (!isTree(node.kind)) continue;
    const away = Math.hypot(node.position.x - x, node.position.z - z);
    if (away >= shortest) continue;
    [nearest, shortest] = [node, away];
  }
  return nearest;
}

type Point = [number, number, number];

/** La tête de l’outil, ou la main de qui n’en a pas. */
function toolPoint(world: World, entity: number, body: ArrayLike<number>): Point {
  const ik = world.getComponent(entity, InhabitantIkComponent);
  const held = ik?.tool && ik.tool !== 'basket' ? ik.tools[ik.tool] : undefined;
  const transform = ik && world.getComponent(held ?? ik.rightHand, TransformComponent);
  if (!transform) return [body[0]!, body[1]! + 0.8, body[2]!];
  return vec3.transformMat4(vec3.create(), held === undefined ? [0, 0.1, 0] : TOOL_HEAD, transform.worldTransform) as Point;
}

/** La première eau libre vers la rivière, à partir de cette distance. */
export function waterBefore(field: ValleyHeightfield, from: { x: number; z: number }, ahead: number): Point | null {
  const aim = waterFacing(from);
  const length = Math.max(Math.hypot(aim.x - from.x, aim.z - from.z), 1e-3);
  for (let far = ahead; far <= Math.min(WATER_REACH, length); far += 0.1) {
    const [x, z] = [from.x + ((aim.x - from.x) / length) * far, from.z + ((aim.z - from.z) / length) * far];
    const y = sampleRiverWaterHeight(x, z) + WATER_SURFACE_LIFT;
    if (y > sampleValleyHeight(field, x, z) + 0.03) return [x, y, z];
  }
  return null;
}
