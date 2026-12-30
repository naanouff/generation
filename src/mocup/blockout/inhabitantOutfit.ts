import { SceneNode, SkinnedMeshComponent, type World } from '@naanouff/w3dts-core';
import { applyMeshVisibility } from './meshVisibility';

/** La tenue de peau d’un corps : cousue sur ses os, visible dès que son porteur en a une. */
export class InhabitantOutfitComponent {
  public static readonly componentName = 'InhabitantOutfitComponent';

  public worn: boolean | null = null;

  public constructor(public readonly outfit: number) {}
}

export function wearOutfit(world: World, body: number, worn: boolean): void {
  const held = world.getComponent(body, InhabitantOutfitComponent);
  if (!held || held.worn === worn) return;
  held.worn = worn;
  // Une tenue rangée ne suit pas les os : une grande colonie en porterait autant de calculs pour rien.
  const skin = world.getComponent(held.outfit, SkinnedMeshComponent);
  if (skin) skin.jointCount = worn ? skin.jointEntities.length : 0;
  applyMeshVisibility(world, new SceneNode(undefined, world, undefined, undefined, undefined, held.outfit), worn);
}
