import { ENGINE_SYSTEMS, HierarchyComponent, TransformComponent, type Scheduler, type World } from '@naanouff/w3dts-core';
import { mat4, quat, vec3 } from 'gl-matrix';
import { refreshLimb, rotateToward } from './inhabitantIk';
import { InhabitantOutfitComponent } from './inhabitantOutfit';
import type { SkinnedGlbMesh } from './skinnedGlb';

/** Les os d’une queue de cheval, du nœud à la pointe. Le dernier ne marque que le bout. */
const TAIL_BONE = /^Tail\d$/;

/** Le rappel vers la coiffure au repos, en 1/s², et le frein de l’air, en 1/s. */
const STIFFNESS = 55;
const DRAG = 4;
const GRAVITY = 9.8;
/** Une brise, en m/s² : une queue tout à fait immobile paraît de bois. */
const BREEZE = 0.7;
const STEP = 1 / 120;
/** Au-delà, le personnage a changé de place : rien ne traîne derrière lui. */
const JUMP = 0.5;
/** Les cheveux ne s’approchent pas du cou et du dos plus que cette part de leur distance au repos. */
const CLEARANCE = 0.85;
/** La capuche du manteau d’hiver est épaisse : la queue passe par-dessus, plus loin du dos de tant de mètres. */
const HOOD = 0.05;

type Bone = { entity: number; rest: quat };
type Strand = { at: vec3; before: vec3 };

export class HairTailComponent {
  public static readonly componentName = 'HairTailComponent';

  /** Où est chaque point sous le nœud. Vide avant la première image. */
  public strands: Strand[] = [];
  /** La distance au dos de chaque point, dans la pose de repos du modèle et à l’échelle 1. */
  public readonly clearances: number[] = [];
  /** La coiffure au repos à l’image d’avant, du nœud à la pointe. */
  public held: vec3[] = [];
  public late = 0;

  public constructor(
    public readonly bones: readonly Bone[],
    public readonly head: number,
    public readonly headRest: quat,
    public readonly spine: readonly [number, number] | null
  ) {}
}

/** Donne sa queue de cheval au corps, si son modèle en a une. `nodes` suit l’ordre des nœuds du GLB. */
export function attachHairTail(
  world: World,
  root: number,
  parsed: SkinnedGlbMesh['nodes'],
  nodes: readonly { entityId: number }[]
): void {
  const bones = parsed.flatMap((node, index) => (TAIL_BONE.test(node.name) ? [{ entity: nodes[index]!.entityId, rest: quat.clone(node.rotation) }] : []));
  if (bones.length < 2) return;
  refreshLimb(world, root);
  const head = parentOf(world, bones[0]!.entity)!;
  const neck = parentOf(world, head);
  const back = neck === null ? null : parentOf(world, neck);
  const spine = neck === null || back === null ? null : ([neck, back] as const);
  const tail = new HairTailComponent(bones, head, rotationOf(world, head), spine);
  if (spine) {
    const size = scaleOf(world, head);
    tail.clearances.push(...bones.slice(1).map(({ entity }) => (CLEARANCE * vec3.distance(pointOf(world, entity), onSpine(world, spine, pointOf(world, entity)))) / size));
  }
  world.addComponent(root, tail);
}

/** Passe après les gestes et le regard : la queue suit la tête, avec du retard. */
export function installHairTails(scheduler: Scheduler): () => void {
  return scheduler.wrapSystem(ENGINE_SYSTEMS.animation, (animation) => (world, deltaTime, totalTime) => {
    animation(world, deltaTime, totalTime);
    swingHairTails(world, deltaTime, totalTime);
  });
}

export function swingHairTails(world: World, deltaTime: number, totalTime: number): void {
  // Le moteur réutilise le tableau qu’il rend à chaque tour : on en sort le composant tout de suite.
  const tails: [number, HairTailComponent][] = [];
  for (const [entity, [tail]] of world.query<[HairTailComponent]>([HairTailComponent]).iter()) tails.push([entity, tail]);
  for (const [entity, tail] of tails) {
    refreshLimb(world, entity);
    const hood = world.getComponent(entity, InhabitantOutfitComponent)?.worn === 'winter' ? HOOD : 0;
    swing(world, tail, Math.min(deltaTime, 0.05), totalTime, hood);
  }
}

function swing(world: World, tail: HairTailComponent, seconds: number, now: number, hood: number): void {
  for (const { entity, rest } of tail.bones) {
    const transform = world.getComponent(entity, TransformComponent)!;
    quat.copy(transform.rotation, rest);
    transform.updateLocalTransform();
  }
  refreshLimb(world, tail.bones[0]!.entity);
  const rest = tail.bones.map(({ entity }) => pointOf(world, entity));
  if (tail.held.length === 0 || vec3.distance(rest[0]!, tail.held[0]!) > JUMP) {
    tail.strands = rest.slice(1).map((at) => ({ at: vec3.clone(at), before: vec3.clone(at) }));
    tail.held = rest;
  }

  const lengths = rest.slice(1).map((at, index) => vec3.distance(at, rest[index]!));
  const size = scaleOf(world, tail.head);
  const force = pullOf(world, tail, now);
  // Des pas égaux : la queue bouge pareil à 30 et à 144 images par seconde.
  tail.late += seconds;
  const steps = Math.floor(tail.late / STEP + 1e-6);
  tail.late -= steps * STEP;
  for (let step = 1; step <= steps; step += 1) {
    // La tête avance pas à pas entre deux images, sinon une image lente donnerait un coup de fouet.
    const goals = rest.map((at, index) => vec3.lerp(vec3.create(), tail.held[index]!, at, step / steps));
    let above = goals[0]!;
    tail.strands.forEach(({ at, before }, index) => {
      const goal = goals[index + 1]!;
      const next = vec3.create();
      for (let axis = 0; axis < 3; axis += 1) {
        const speed = (at[axis]! - before[axis]!) * (1 - DRAG * STEP);
        // Le bout prend plus de brise que le nœud.
        const pull = STIFFNESS * (goal[axis]! - at[axis]!) + force[axis]! * ((index + 1) / tail.strands.length);
        next[axis] = at[axis]! + speed + pull * STEP * STEP;
      }
      keepLength(next, above, lengths[index]!);
      if (tail.spine) {
        keepOff(next, onSpine(world, tail.spine, next), (tail.clearances[index]! + hood) * size);
        keepLength(next, above, lengths[index]!);
      }
      vec3.copy(before, at);
      vec3.copy(at, next);
      above = at;
    });
  }
  if (steps > 0) tail.held = rest;

  tail.strands.forEach(({ at }, index) => {
    const bone = tail.bones[index]!.entity;
    rotateToward(world, bone, point(pointOf(world, tail.bones[index + 1]!.entity)), point(at));
    refreshLimb(world, bone);
  });
}

/** La pesanteur et la brise. La coiffure au repos tombe déjà : seule compte l’inclinaison de la tête. */
function pullOf(world: World, tail: HairTailComponent, now: number): vec3 {
  const turned = quat.multiply(quat.create(), rotationOf(world, tail.head), quat.invert(quat.create(), tail.headRest)!);
  const held = vec3.transformQuat(vec3.create(), [0, -GRAVITY, 0], turned);
  const force = vec3.subtract(vec3.create(), [0, -GRAVITY, 0], held);
  force[0] += BREEZE * (Math.sin(now * 1.7) + 0.6 * Math.sin(now * 2.9 + 1));
  force[2] += BREEZE * 0.6 * Math.sin(now * 1.3 + 2);
  return force;
}

function keepLength(at: vec3, above: vec3, length: number): void {
  const way = vec3.subtract(vec3.create(), at, above);
  const far = vec3.length(way);
  if (far > 1e-6) vec3.scaleAndAdd(at, above, way, length / far);
}

function keepOff(at: vec3, from: vec3, distance: number): void {
  if (vec3.distance(at, from) < distance) keepLength(at, from, distance);
}

/** Le point du cou ou du haut du dos le plus proche. */
function onSpine(world: World, [neck, back]: readonly [number, number], at: vec3): vec3 {
  const top = pointOf(world, neck);
  const way = vec3.subtract(vec3.create(), pointOf(world, back), top);
  const share = vec3.dot(vec3.subtract(vec3.create(), at, top), way) / Math.max(vec3.squaredLength(way), 1e-9);
  return vec3.scaleAndAdd(vec3.create(), top, way, Math.min(1, Math.max(0, share)));
}

function pointOf(world: World, entity: number): vec3 {
  return mat4.getTranslation(vec3.create(), world.getComponent(entity, TransformComponent)!.worldTransform);
}

function rotationOf(world: World, entity: number): quat {
  const rotation = mat4.getRotation(quat.create(), world.getComponent(entity, TransformComponent)!.worldTransform);
  return quat.normalize(rotation, rotation);
}

function scaleOf(world: World, entity: number): number {
  return mat4.getScaling(vec3.create(), world.getComponent(entity, TransformComponent)!.worldTransform)[0]!;
}

function parentOf(world: World, entity: number): number | null {
  return world.getComponent(entity, HierarchyComponent)?.parent ?? null;
}

function point(at: vec3): [number, number, number] {
  return [at[0]!, at[1]!, at[2]!];
}
