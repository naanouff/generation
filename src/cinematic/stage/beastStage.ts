import { TransformComponent } from '@naanouff/w3dts-core';
import { quat, vec3 } from 'gl-matrix';
import { ANIMAL_BODIES, animalStrides } from '../../mocup/blockout/animalMotion';
import { ANIMAL_URLS, DUCK_HEN_URL } from '../../mocup/blockout/animalModels';
import { PoseMixer } from '../../mocup/blockout/poseMixer';
import { loadSkinnedModel, spawnSkinnedModel, type SkinnedBody } from '../../mocup/blockout/skinnedModel';
import { beastAt, type Animal, type Beast } from '../beasts';
import type { CinematicSet } from '../sets';
import type { StageContext } from './propStage';

const URLS: Record<Animal, string> = {
  aurochs: '/models/animal-aurochs.glb',
  horse: '/models/animal-cheval.glb',
  doe: ANIMAL_URLS.deer,
  fawn: '/models/animal-faon.glb',
  hare: ANIMAL_URLS.rabbit,
  drake: ANIMAL_URLS.duck,
  duck: DUCK_HEN_URL,
};

/** `foot` : du centre du modèle à ses pattes, à l’échelle de la scène. */
type Standing = { set: string; beast: Beast; body: SkinnedBody; mixer: PoseMixer; scale: number; foot: number };

/** Les bêtes d’un décor. Tout se lit dans le temps du plan. */
export class BeastStage {
  private readonly herd: Standing[] = [];

  public constructor(
    private readonly context: StageContext,
    private readonly ground: (setName: string, x: number, z: number) => number
  ) {}

  public async build(sets: readonly CinematicSet[]): Promise<void> {
    const { roots, world, resourceManager, device } = this.context;
    const beasts = sets.flatMap(({ name, scenery }) => (scenery?.beasts ?? []).map((beast) => ({ set: name, beast })));
    const kinds = [...new Set(beasts.map(({ beast }) => beast.animal))];
    const models = new Map(await Promise.all(kinds.map(async (kind) => [kind, await loadSkinnedModel(resourceManager, device, { id: `studio-${kind}`, url: URLS[kind] })] as const)));
    beasts.forEach(({ set, beast }, index) => {
      const model = models.get(beast.animal)!;
      const { min, max, clips } = model.parsed;
      const body = spawnSkinnedModel({ scene: roots.of(set), world, resourceManager, device }, `set-${set}-beast-${index}`, model, clips);
      const mixer = new PoseMixer(body.player.clips, animalStrides);
      body.player.source = mixer;
      const scale = beast.height / (max[1] - min[1]);
      this.herd.push({ set, beast, body, mixer, scale, foot: -min[1] * scale });
    });
  }

  /** `water` : la hauteur de l’eau, pour qui nage. */
  public show(setName: string, time: number, water: number): void {
    for (const { set, beast, body, mixer, scale, foot } of this.herd) {
      if (set !== setName) continue;
      const { x, z, clip, time: at, strides } = beastAt(beast, time);
      mixer.hold([{ clip, weight: 1, time: at, strides }]);
      const transform = this.context.world.getComponent(body.root.entityId, TransformComponent)!;
      const y = beast.act === 'swim' ? water + ANIMAL_BODIES.duck.waterline! * scale : this.ground(set, x, z) + foot;
      vec3.set(transform.position, x, y, z);
      quat.setAxisAngle(transform.rotation, [0, 1, 0], beast.yaw);
      vec3.set(transform.scale, scale, scale, scale);
      transform.updateLocalTransform();
    }
  }
}
