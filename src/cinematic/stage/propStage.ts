import { TransformComponent, type Mesh, type ResourceManager, type Scene, type SceneNode, type World } from '@naanouff/w3dts-core';
import { applyMeshVisibility } from '../../mocup/blockout/meshVisibility';
import { loadUploadedProp, propPlacement } from '../../mocup/blockout/propModels';
import type { RainSurface } from '../../mocup/blockout/rainSplashes';
import { applyPose, spawnMesh } from '../../mocup/blockout/spawn';
import { quat } from 'gl-matrix';
import type { PropBox } from '../pickBox';
import type { Sequence, SetProp, Vec3 } from '../sequence';
import { CINEMATIC_SETS, setProps, type CinematicSet } from '../sets';
import { indoors, SWAYING } from '../sets/kit';
import type { SetRoots } from './setRoots';

export type StageContext = { scene: Scene; roots: SetRoots; world: World; resourceManager: ResourceManager; device: GPUDevice };

/** `move` : en mètres. `roll` : de combien il penche dans sa longueur, en radians. */
export type Shift = { move: Vec3; roll: number };

type Placed = {
  set: CinematicSet;
  prop: SetProp;
  visible: boolean;
  /** De combien un geste l’écarte de sa place, à cet instant. */
  shift?: Shift;
  /** Absents tant que le modèle charge. */
  node?: SceneNode;
  mesh?: Mesh;
  bounds?: { min: Vec3; max: Vec3 };
  box?: PropBox;
};

/** Les modèles des décors à l’écran. Ils suivent la séquence : ajoutés, déplacés ou cachés dès qu’elle change. */
export class PropStage {
  public onFailure: (message: string) => void = (message) => console.error(message);
  private readonly placed = new Map<string, Placed>();
  private shownSets: Sequence['sets'] | null = null;
  private shownShot = '';
  private shownHidden: ReadonlySet<string> | null = null;

  public constructor(
    private readonly context: StageContext,
    private readonly ground: (setName: string, x: number, z: number) => number,
    private readonly sets: readonly CinematicSet[] = Object.values(CINEMATIC_SETS)
  ) {}

  /** `hidden` : les modèles masqués pour travailler, en `décor/identifiant`. Rend la promesse des modèles à charger : le studio attend ceux d’origine avant de s’ouvrir. */
  public async sync(sets: Sequence['sets'], shot: string, hidden: ReadonlySet<string>): Promise<void> {
    if (sets === this.shownSets && shot === this.shownShot && hidden === this.shownHidden) return;
    this.shownSets = sets;
    this.shownShot = shot;
    this.shownHidden = hidden;
    const loading: Promise<void>[] = [];
    const wanted = new Set<string>();
    for (const set of this.sets) {
      for (const prop of setProps(sets, set.name)) {
        const key = keyOf(set.name, prop);
        wanted.add(key);
        const visible = (prop.shot === undefined || prop.shot === shot) && !hidden.has(`${set.name}/${prop.id}`);
        const known = this.placed.get(key);
        if (!known) {
          const added: Placed = { set, prop, visible };
          this.placed.set(key, added);
          loading.push(this.load(key, added));
          continue;
        }
        if (known.prop !== prop) {
          known.prop = prop;
          this.pose(known);
        }
        this.show(known, visible);
      }
    }
    // Un modèle retiré reste chargé, caché : l’annuler le rend aussitôt.
    for (const [key, entry] of this.placed) if (!wanted.has(key)) this.show(entry, false);
    await Promise.all(loading);
  }

  /** Les boîtes des modèles visibles d’un décor, par identifiant. */
  public *boxes(setName: string): Generator<readonly [string, PropBox]> {
    for (const { set, prop, visible, box } of this.placed.values()) {
      if (visible && box && set.name === setName) yield [prop.id, box];
    }
  }

  /** Les modèles debout que la pluie frappe, à moins de `reach` mètres d’un point. */
  public rained(setName: string, { x, z }: { x: number; z: number }, reach: number): RainSurface[] {
    return [...this.placed.values()].flatMap(({ set, prop, visible, mesh, box }) => {
      if (!visible || !mesh || !box || prop.tilt || set.name !== setName || Math.hypot(prop.x - x, prop.z - z) > reach) return [];
      const [atX, y, atZ] = box.position;
      return [{ mesh, poses: [{ x: atX, y, z: atZ, yaw: box.yaw, scale: box.scale }], shelters: false }];
    });
  }

  /** Écarte de leur place les modèles qu’un acteur est en train de poser. `shiftOf` : rien pour ceux qui sont déjà posés. */
  public shift(setName: string, shiftOf: (prop: SetProp) => Shift | undefined): void {
    for (const entry of this.placed.values()) {
      const shift = entry.visible && entry.set.name === setName ? shiftOf(entry.prop) : undefined;
      if (JSON.stringify(shift) === JSON.stringify(entry.shift)) continue;
      entry.shift = shift;
      this.pose(entry);
    }
  }

  /** La boîte du premier modèle visible de ce genre. */
  public boxOfModel(setName: string, model: string): PropBox | null {
    for (const { set, prop, visible, box } of this.placed.values()) if (visible && box && set.name === setName && prop.model === model) return box;
    return null;
  }

  public entityOf(setName: string, id: string): number | null {
    for (const { set, prop, visible, node } of this.placed.values()) {
      if (visible && node && set.name === setName && prop.id === id) return node.entityId;
    }
    return null;
  }

  private async load(key: string, entry: Placed): Promise<void> {
    const { roots, world, resourceManager, device } = this.context;
    const { model, x, z, height } = entry.prop;
    // La hutte qui fait la pièce, plus haute que tout ce qu’elle contient, reste dehors.
    const inside = indoors(entry.set, x, z) && height < entry.set.room!.radius;
    const surface = entry.set.sheltered || inside ? 'sheltered' : undefined;
    try {
      const ref = { id: `studio-${surface ?? 'outdoor'}-${model}`, url: `/models/${model}.glb` };
      const { parsed, mesh, material } = await loadUploadedProp(resourceManager, device, ref, surface ? undefined : SWAYING[model], surface);
      entry.mesh = mesh;
      entry.bounds = { min: parsed.min, max: parsed.max };
      entry.node = spawnMesh(roots.of(entry.set.name), world, resourceManager, `set-${key}`, mesh, material, { x: 0, y: 0, z: 0 });
      this.pose(entry);
      applyMeshVisibility(world, entry.node, entry.visible);
    } catch (error) {
      this.onFailure(`Modèle « ${model} » illisible : ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  private show(entry: Placed, visible: boolean): void {
    if (entry.visible === visible) return;
    entry.visible = visible;
    if (entry.node) applyMeshVisibility(this.context.world, entry.node, visible);
  }

  private pose(entry: Placed): void {
    const { node, bounds, set, prop } = entry;
    if (!node || !bounds) return;
    const lying = tiltedBounds(bounds, prop.tilt ?? 0);
    const { x, z } = prop;
    const rest = propPlacement({
      groundY: this.ground(set.name, x, z) + prop.lift,
      minY: lying.min[1],
      maxY: lying.max[1],
      // La taille d’un objet couché reste celle qu’il a debout.
      targetHeight: (prop.height * (lying.max[1] - lying.min[1])) / (bounds.max[1] - bounds.min[1]),
      x,
      z,
      yaw: prop.yaw,
    });
    const { move, roll } = entry.shift ?? { move: [0, 0, 0], roll: 0 };
    const place = { ...rest, x: rest.x + move[0], y: rest.y + move[1], z: rest.z + move[2] };
    const tilt = (prop.tilt ?? 0) + roll;
    applyPose(this.context.world, node, { ...place, scale: [place.scale, place.scale, place.scale] });
    const transform = tilt ? this.context.world.getComponent(node.entityId, TransformComponent) : undefined;
    if (transform) {
      quat.rotateZ(transform.rotation, transform.rotation, tilt);
      transform.updateLocalTransform();
    }
    entry.box = { position: [place.x, place.y, place.z], yaw: prop.yaw, scale: place.scale, ...lying };
  }
}

/** Les bornes d’un modèle penché, avant de le tourner sur le sol. */
export function tiltedBounds({ min, max }: { min: Vec3; max: Vec3 }, tilt: number): { min: Vec3; max: Vec3 } {
  const [sin, cos] = [Math.sin(tilt), Math.cos(tilt)];
  const corners = [min[0], max[0]].flatMap((x) => [min[1], max[1]].map((y) => [x * cos - y * sin, x * sin + y * cos] as const));
  const [xs, ys] = [corners.map(([x]) => x), corners.map(([, y]) => y)];
  return { min: [Math.min(...xs), Math.min(...ys), min[2]], max: [Math.max(...xs), Math.max(...ys), max[2]] };
}

function keyOf(setName: string, prop: SetProp): string {
  return `${setName}/${prop.id}/${prop.model}`;
}
