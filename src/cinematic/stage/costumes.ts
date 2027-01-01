import { GltfAnimationPlayerComponent, SceneNode, type ResourceManager, type Scene, type World } from '@naanouff/w3dts-core';
import { InhabitantOutfitComponent } from '../../mocup/blockout/inhabitantOutfit';
import { loadSkinnedModel, skinnedMesh, spawnWornModel } from '../../mocup/blockout/skinnedModel';
import type { InhabitantDress } from '../../mocup/layout';
import type { CastMember } from '../../avatar/cast';
import { wornAs } from '../../avatar/outfit';
import type { ActorId, Season } from '../sequence';

/** Les tenues usées de l’intro, d’un seul bloc : la tête est peinte, elle ne joue pas. Gardées pour comparer. */
export const COSTUMES: Readonly<Record<ActorId, string>> = { awa: 'tenue-usee-f-adulte', tor: 'tenue-usee-h-adulte' };

type Target = { scene: Scene; world: World; resourceManager: ResourceManager; device: GPUDevice };

/** L’habit d’un acteur : la tenue du plan ou de sa fiche, ou le costume peint, rangé à la place du corps nu. */
export function dressOf({ body, outfit }: Pick<CastMember, 'body' | 'outfit'>, painted: boolean, season: Season): InhabitantDress {
  if (painted) return 'everyday';
  const { dress } = wornAs(body, outfit);
  // Une fiche sans tenue s’habille quand même : le manteau tant qu’il y a de la neige, la tunique de voyage ensuite.
  if (dress === 'everyday') return season === 'summer' ? 'travel' : 'winter';
  return dress;
}

/** Prépare le costume peint à la place du corps nu, avec ses gestes et ses objets. */
export async function wearCostume(target: Target, entity: number, id: ActorId): Promise<void> {
  const { world, resourceManager, device } = target;
  const file = COSTUMES[id];
  const model = await loadSkinnedModel(resourceManager, device, { id: file, url: `/models/${file}.glb` });
  const outfit = world.getComponent(entity, InhabitantOutfitComponent);
  const player = world.getComponent(entity, GltfAnimationPlayerComponent);
  if (!outfit || !player) throw new Error(`Le corps de ${id} ne peut pas porter de costume.`);
  const held = (of: number): SceneNode => new SceneNode(undefined, world, undefined, undefined, undefined, of);
  const cloth = spawnWornModel(target, `${id}-costume`, model, {
    root: held(entity),
    meshNode: held(outfit.body),
    nodes: model.parsed.nodes.map((_, index) => held(player.nodeEntityByGltfIndex.get(index)!)),
    player,
  });
  // Le costume a sa propre tête : rien du corps ne reste visible dessous.
  const hidden = skinnedMesh(resourceManager, `${id}-cache`, { ...model.parsed, indices: new Uint32Array(3) });
  const look = { cloth: cloth.entityId, body: hidden, silhouette: model.mesh };
  world.addComponent(entity, new InhabitantOutfitComponent(outfit.body, { ...outfit.looks, everyday: look }));
}
