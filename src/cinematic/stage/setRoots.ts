import { InstancedMeshComponent, isEntityEffectivelyVisible, RenderableComponent, Scene, setEntityLocallyVisible, type World } from '@naanouff/w3dts-core';
import { ParticleEmitterComponent } from '@naanouff/w3dts-particles';
import { descendants } from './stageLedger';

/** La vallée du jeu : elle sert de décor à la combe, et se cache pour les autres. */
export const VALLEY_ROOT = 'valley';

/**
 * Un nœud racine par décor, tous à l’origine du monde. On ne montre que ceux du plan.
 * Le moteur ne cache avec un nœud que ses modèles simples : les foules d’instances et les fumées suivent ici.
 */
export class SetRoots {
  private readonly roots = new Map<string, Scene>();
  /** Les foules des décors cachés, retirées du monde. Qui les remplit les garde en main et continue de le faire. */
  private readonly stowed = new Map<number, InstancedMeshComponent>();
  /** Les fumées éteintes parce que leur décor est caché. */
  private readonly muted = new Set<ParticleEmitterComponent>();

  public constructor(
    private readonly scene: Scene,
    private readonly world: World
  ) {}

  public of(name: string): Scene {
    const known = this.roots.get(name);
    if (known) return known;
    const root = new Scene(this.world);
    this.scene.add(root);
    this.roots.set(name, root);
    return root;
  }

  /** Un décor qui a déjà sa racine : la vallée du jeu. */
  public adopt(name: string, root: Scene): void {
    this.roots.set(name, root);
  }

  public show(names: readonly string[]): void {
    for (const [name, { entityId }] of this.roots) setEntityLocallyVisible(this.world, entityId, names.includes(name));
    this.settle();
  }

  /** La scène s’en va sans attendre la fin de son chargement : rien d’elle ne se voit plus, et la vallée n’est pas touchée. */
  public vanish(): void {
    const { world } = this;
    for (const entity of descendants(world, this.scene.entityId)) {
      const mesh = world.getComponent(entity, RenderableComponent);
      if (mesh) mesh.visible = false;
      const smoke = world.getComponent(entity, ParticleEmitterComponent);
      if (smoke) smoke.enabled = false;
      world.removeComponent(entity, InstancedMeshComponent);
    }
  }

  /** À chaque image : ce qui finit de charger dans un décor caché se cache aussi. */
  public settle(): void {
    const { world } = this;
    const seen = (entity: number): boolean => isEntityEffectivelyVisible(world, entity);
    for (const [entity, [mesh]] of world.query<[RenderableComponent]>([RenderableComponent]).iter()) {
      if (mesh.visible && !seen(entity)) mesh.visible = false;
    }
    for (const [entity, crowd] of this.stowed) {
      if (!seen(entity)) continue;
      this.stowed.delete(entity);
      world.addComponent(entity, crowd);
    }
    for (const [entity, [crowd]] of world.query<[InstancedMeshComponent]>([InstancedMeshComponent]).iter()) if (!seen(entity)) this.stowed.set(entity, crowd);
    for (const entity of this.stowed.keys()) world.removeComponent(entity, InstancedMeshComponent);
    for (const [entity, [smoke]] of world.query<[ParticleEmitterComponent]>([ParticleEmitterComponent]).iter()) {
      if (seen(entity)) {
        if (this.muted.delete(smoke)) smoke.enabled = true;
      } else if (smoke.enabled) {
        this.muted.add(smoke);
        smoke.enabled = false;
      }
    }
  }
}
