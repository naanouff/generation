import { PointLightComponent, TransformComponent } from '@naanouff/w3dts-core';
import { vec3 } from 'gl-matrix';
import { PropStage, type StageContext } from '../../cinematic/stage/propStage';
import { SceneryStage } from '../../cinematic/stage/sceneryStage';
import type { Vec3 } from '../../cinematic/sequence';
import { setGroundAt } from '../../cinematic/sets';
import { HUT_INTERIOR as HUT } from '../../cinematic/sets/hutInterior';
import { hiddenWalls, HUT_PROPS } from '../hutWalls';
import { attachEntityToScene } from '../../mocup/blockout/spawn';

const SETS = { [HUT.name]: HUT_PROPS };
/** La lumière du portrait : devant la personne, un peu haute et de côté. */
const KEY_LIGHT = { x: 0.7, y: 2.05, z: 1.25, intensity: 2.4, range: 3.2, color: [1, 0.86, 0.7] } as const;

/** Où se tient la personne : devant le foyer, les peaux et les réserves derrière elle. */
export const HUT_SPOT = { x: 0.1, z: 1.3 };

export function hutGround(x: number, z: number): number {
  return setGroundAt(HUT, x, z) ?? 0;
}

/** Monte la hutte, ses braises allumées. Rend de quoi l’ouvrir du côté de la caméra. */
export async function raiseHut(context: StageContext): Promise<(eye: Vec3) => void> {
  const ground = (_set: string, x: number, z: number): number => hutGround(x, z);
  const scenery = new SceneryStage(context, ground);
  const props = new PropStage(context, ground, [HUT]);
  await Promise.all([scenery.build([HUT]), props.sync(SETS, '', new Set())]);
  context.roots.show([HUT.name]);
  const models = new Map(HUT_PROPS.map(({ id, model }) => [id, model]));
  scenery.glow(scenery.hotSpots(HUT.name, props.boxes(HUT.name), (id) => models.get(id)), 1);
  lightFace(context);
  let shown = '';
  return ([x, , z]) => {
    const walls = hiddenWalls({ x: x - HUT_SPOT.x, z: z - HUT_SPOT.z });
    if (walls.join() === shown) return;
    shown = walls.join();
    void props.sync(SETS, '', new Set(walls.map((id) => `${HUT.name}/${id}`)));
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
