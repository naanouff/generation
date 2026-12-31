import { TransformComponent, type Engine, type World } from '@naanouff/w3dts-core';
import { GizmoSystem, SelectedComponent, setGizmoScaleFactor } from '@naanouff/w3dts-editor';
import { vec3 } from 'gl-matrix';
import type { Vec3 } from '../sequence';

export type GizmoListener = {
  /** Le déplacement depuis le début du geste, en mètres. */
  onMove: (delta: Vec3) => void;
  onEnd: () => void;
};

/** Le moteur le dessine pour de petites pièces : à l’échelle d’une hutte, on ne le verrait pas. */
const HANDLE_SCALE = 4;

const SILENT: GizmoListener = { onMove: () => undefined, onEnd: () => undefined };

/**
 * Le trident du moteur sur le modèle choisi. Il ne déplace rien lui-même : il dit de combien on tire,
 * et la séquence décide où va le modèle, par exemple le long du terrain.
 */
export class MoveGizmo {
  public listener: GizmoListener = SILENT;
  private readonly world: World;
  private readonly gizmo: GizmoSystem;
  private entity: number | null = null;
  private readonly pulled = vec3.create();
  private ended = false;

  public constructor(engine: Engine, canvas: HTMLCanvasElement) {
    this.world = engine.ecsWorld;
    this.gizmo = new GizmoSystem(engine.ecsWorld, engine.inputManager, canvas, {
      renderer: engine.renderer,
      onGizmoTransformDragStart: () => vec3.zero(this.pulled),
      onGizmoTransformDragEnd: () => (this.ended = true),
    });
    setGizmoScaleFactor(HANDLE_SCALE);
    // Le studio entoure déjà le modèle, de plus près.
    (this.gizmo as unknown as { drawSelectionBounds: () => void }).drawSelectionBounds = () => undefined;
    engine.scheduler.addSystem(() => this.run());
  }

  /** La souris est sur le trident, ou le tire : la vue et le clic doivent le laisser faire. */
  public isBusy(): boolean {
    return this.entity !== null && this.gizmo.isInteracting();
  }

  public attach(entity: number | null): void {
    if (entity === this.entity) return;
    if (this.entity !== null) this.world.removeComponent(this.entity, SelectedComponent);
    if (entity !== null) this.world.addComponent(entity, new SelectedComponent());
    this.entity = entity;
  }

  private run(): void {
    const transform = this.entity === null ? undefined : this.world.getComponent(this.entity, TransformComponent);
    const before = transform && vec3.clone(transform.position);
    this.gizmo.run();
    if (transform && before && !vec3.exactEquals(transform.position, before)) {
      vec3.add(this.pulled, this.pulled, vec3.sub(vec3.create(), transform.position, before));
      vec3.copy(transform.position, before);
      this.listener.onMove([this.pulled[0], this.pulled[1], this.pulled[2]]);
    }
    // Après le mouvement : le relâcher arrive dans le même passage que le dernier.
    if (this.ended) this.listener.onEnd();
    this.ended = false;
  }
}
