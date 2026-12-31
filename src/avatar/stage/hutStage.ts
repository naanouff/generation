import { PointLightComponent, TransformComponent } from '@naanouff/w3dts-core';
import { vec3 } from 'gl-matrix';
import { PropStage, type StageContext } from '../../cinematic/stage/propStage';
import { SceneryStage } from '../../cinematic/stage/sceneryStage';
import type { Vec3 } from '../../cinematic/sequence';
import { setGroundAt, type CinematicSet } from '../../cinematic/sets';
import { HUT_INTERIOR } from '../../cinematic/sets/hutInterior';
import { hiddenWalls, HUT_PROPS } from '../hutWalls';
import { attachEntityToScene } from '../../mocup/blockout/spawn';
import { VALLEY_WORLD_SIZE } from '../../mocup/blockout/valleyGraph';

/**
 * L’intérieur de hutte des scènes, juste au bord de la vallée.
 * Le leur est à des centaines de mètres : de si loin du centre du monde, les calculs mouchettent un visage en gros plan.
 */
const HUT: CinematicSet = { ...HUT_INTERIOR, origin: { x: VALLEY_WORLD_SIZE / 2 + 10, z: 0 } };
const SETS = { [HUT.name]: HUT_PROPS };
/** La lumière du portrait : devant la personne, un peu haute et de côté. */
const KEY_LIGHT = { x: 0.7, y: 2.05, z: 1.25, intensity: 2.4, range: 3.2, color: [1, 0.86, 0.7] } as const;

/** Où se tient la personne : devant le foyer, les peaux et les réserves derrière elle. */
export const HUT_SPOT = { x: HUT.origin.x + 0.1, z: HUT.origin.z + 1.3 };

export function hutGround(x: number, z: number): number {
  return setGroundAt(HUT, x, z) ?? 0;
}

/** Monte la hutte, ses braises allumées. Rend de quoi l’ouvrir du côté de la caméra. */
export async function raiseHut(context: StageContext): Promise<(eye: Vec3) => void> {
  const ground = (_set: string, x: number, z: number): number => hutGround(x, z);
  const scenery = new SceneryStage(context, ground);
  const props = new PropStage(context, ground, [HUT]);
  await Promise.all([scenery.build([HUT]), props.sync(SETS, { set: HUT.name, id: '' }, new Set())]);
  scenery.show(HUT.name);
  const models = new Map(HUT_PROPS.map(({ id, model }) => [id, model]));
  scenery.glow(scenery.hotSpots(HUT.name, props.boxes(HUT.name), (id) => models.get(id)), 1);
  lightFace(context);
  let shown = '';
  return ([x, , z]) => {
    const walls = hiddenWalls({ x: x - HUT_SPOT.x, z: z - HUT_SPOT.z });
    if (walls.join() === shown) return;
    shown = walls.join();
    void props.sync(SETS, { set: HUT.name, id: '' }, new Set(walls.map((id) => `${HUT.name}/${id}`)));
  };
}

function lightFace({ scene, world }: StageContext): void {
  const { x, y, z, intensity, range, color } = KEY_LIGHT;
  const entity = world.createEntity();
  const place = new TransformComponent();
  vec3.set(place.position, HUT_SPOT.x + x, hutGround(HUT_SPOT.x, HUT_SPOT.z) + y, HUT_SPOT.z + z);
  place.updateLocalTransform();
  const light = new PointLightComponent({ intensity, range, shadowsEnabled: false });
  vec3.set(light.color, ...color);
  world.addComponent(entity, place);
  world.addComponent(entity, light);
  attachEntityToScene(scene, world, entity);
}
