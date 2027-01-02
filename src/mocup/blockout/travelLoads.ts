import {
  SceneNode,
  TransformComponent,
  type Mesh,
  type ResourceManager,
  type Scene,
  type World,
} from '@naanouff/w3dts-core';
import { mat4, quat, vec3 } from 'gl-matrix';
import type { InhabitantBody } from '../layout';
import { refreshLimb } from './inhabitantIk';
import type { propMaterial } from './materials';
import { applyMeshVisibility } from './meshVisibility';
import type { SkinnedGlbMesh } from './skinnedGlb';
import { FIST, loadPropModel } from './toolModels';

type LoadModel = { mesh: Mesh; material: ReturnType<typeof propMaterial> };
export type TravelLoadModels = Record<'basket' | 'bag' | 'staff', LoadModel>;

/** Ce qu’un voyageur porte sur lui, et l’os qui le tient. Mesuré par `scripts/build-travel-loads.py`. */
type Pack = { load: 'basket' | 'bag'; bone: string; staff: boolean };

const PACKS: Partial<Record<InhabitantBody, Pack>> = {
  'corps-h-passant': { load: 'basket', bone: 'Spine', staff: true },
  'corps-f-passante': { load: 'bag', bone: 'Spine01', staff: false },
};

export class TravelLoadComponent {
  public static readonly componentName = 'TravelLoadComponent';
  public carried = false;

  public constructor(
    public pack: { entity: number; scale: vec3 },
    public staff: { entity: number; hand: number } | null
  ) {}
}

const LOAD_URLS: Record<keyof TravelLoadModels, string> = {
  basket: '/models/r8-o12-hotte.glb',
  bag: '/models/r8-o14-sac-voyage.glb',
  staff: '/models/r8-o13-baton.glb',
};

/** Les fichiers des charges d’un corps. Vide pour qui ne porte rien. */
export function travelLoadUrls(body: InhabitantBody): string[] {
  return PACKS[body] ? Object.values(LOAD_URLS) : [];
}

export async function loadTravelLoads(resourceManager: ResourceManager, device: GPUDevice): Promise<TravelLoadModels> {
  const [basket, bag, staff] = await Promise.all([
    loadPropModel(resourceManager, device, 'travel-basket', LOAD_URLS.basket),
    loadPropModel(resourceManager, device, 'travel-bag', LOAD_URLS.bag),
    loadPropModel(resourceManager, device, 'travel-staff', LOAD_URLS.staff),
  ]);
  return { basket, bag, staff };
}

/** Charge un corps de voyageur. Les autres corps ne portent rien. */
export function spawnTravelLoad(
  scene: Scene,
  world: World,
  models: TravelLoadModels,
  body: InhabitantBody,
  person: { name: string; root: number; nodes: readonly SceneNode[]; skeleton: Skeleton }
): void {
  const pack = PACKS[body];
  if (!pack) return;
  const boneNode = (name: string): SceneNode => {
    const node = person.nodes[person.skeleton.nodes.findIndex((entry) => entry.name === name)];
    if (!node) throw new Error(`Le squelette du voyageur n’a pas d’os ${name}.`);
    return node;
  };
  const hang = (load: keyof TravelLoadModels, bone: SceneNode): SceneNode => {
    const node = new SceneNode(`${person.name}-${load}`, world, models[load].mesh, models[load].material);
    scene.add(node);
    bone.add(node);
    return node;
  };

  const carried = hang(pack.load, boneNode(pack.bone));
  const place = bindPlace(person.skeleton, pack.bone);
  const transform = world.getComponent(carried.entityId, TransformComponent);
  if (transform) {
    vec3.copy(transform.position, place.position);
    quat.copy(transform.rotation, place.rotation);
  }
  const hand = boneNode('RightHand');
  const component = new TravelLoadComponent(
    { entity: carried.entityId, scale: place.scale },
    pack.staff ? { entity: hang('staff', hand).entityId, hand: hand.entityId } : null
  );
  world.addComponent(person.root, component);
  applyLoad(world, component);
}

export type Skeleton = Pick<SkinnedGlbMesh, 'nodes' | 'jointIndices' | 'inverseBindMatrices'>;

/** Place, sous un os, d’un objet modelé sur le corps au repos. */
export function bindPlace(skeleton: Skeleton, bone: string): { position: vec3; rotation: quat; scale: vec3 } {
  const joint = skeleton.jointIndices.findIndex((index) => skeleton.nodes[index]?.name === bone);
  if (joint < 0) throw new Error(`Le squelette du voyageur n’a pas d’os ${bone}.`);
  const bind = skeleton.inverseBindMatrices.slice(joint * 16, joint * 16 + 16) as unknown as mat4;
  return {
    position: mat4.getTranslation(vec3.create(), bind),
    rotation: mat4.getRotation(quat.create(), bind),
    scale: mat4.getScaling(vec3.create(), bind),
  };
}

/** Le voyageur garde sa charge le jour où il arrive, puis la pose. */
export function carryTravelLoad(world: World, person: number, carried: boolean): void {
  const component = world.getComponent(person, TravelLoadComponent);
  if (!component || component.carried === carried) return;
  component.carried = carried;
  applyLoad(world, component);
}

function applyLoad(world: World, { pack, staff, carried }: TravelLoadComponent): void {
  setLoadVisible(world, pack.entity, carried, pack.scale);
  if (staff) setLoadVisible(world, staff.entity, carried, vec3.fromValues(1, 1, 1));
}

function setLoadVisible(world: World, entity: number, visible: boolean, scale: vec3): void {
  applyMeshVisibility(world, new SceneNode(undefined, world, undefined, undefined, undefined, entity), visible);
  const transform = world.getComponent(entity, TransformComponent);
  if (!transform) return;
  vec3.scale(transform.scale, scale, visible ? 1 : 0);
  transform.updateLocalTransform();
}

/** Le bras balance, le bâton reste droit : son pied touche le sol sous la main. */
export function steadyStaffs(world: World): void {
  for (const [person, [load]] of world.query<[TravelLoadComponent]>([TravelLoadComponent]).iter()) {
    if (!load.staff || !load.carried) continue;
    refreshLimb(world, person);
    const body = world.getComponent(person, TransformComponent);
    const hand = world.getComponent(load.staff.hand, TransformComponent);
    const staff = world.getComponent(load.staff.entity, TransformComponent);
    const toHand = hand && mat4.invert(mat4.create(), hand.worldTransform);
    if (!body || !hand || !staff || !toHand) continue;

    const foot = vec3.transformMat4(vec3.create(), FIST as vec3, hand.worldTransform);
    foot[1] = body.worldTransform[13]!;
    vec3.transformMat4(staff.position, foot, toHand);
    const handTurn = mat4.getRotation(quat.create(), hand.worldTransform);
    const bodyTurn = mat4.getRotation(quat.create(), body.worldTransform);
    quat.multiply(staff.rotation, quat.conjugate(handTurn, handTurn), bodyTurn);
    staff.updateLocalTransform();
  }
}
