import { SceneNode, type World } from '@naanouff/w3dts-core';
import { applyMeshVisibility } from './meshVisibility';

/** La tenue de peau d’un corps : cousue sur ses os, visible dès que son porteur en a une. */
export class InhabitantOutfitComponent {
  public static readonly componentName = 'InhabitantOutfitComponent';

  public constructor(public readonly outfit: number) {}
}

export function wearOutfit(world: World, body: number, worn: boolean): void {
  const held = world.getComponent(body, InhabitantOutfitComponent);
  if (!held) return;
  applyMeshVisibility(world, new SceneNode(undefined, world, undefined, undefined, undefined, held.outfit), worn);
}
