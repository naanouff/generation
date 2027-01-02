import {
  InstancedMeshComponent,
  Material,
  PointLightComponent,
  PrimitiveFactory,
  SceneNode,
  Mesh,
  TransformComponent,
  type ShaderGraph,
} from '@naanouff/w3dts-core';
import type { ParticleGraph } from '@naanouff/w3dts-particles';
import { vec3 } from 'gl-matrix';
import { CAMP_FIRE_SMOKE_COUNT, CAMP_FIRE_SPARK_COUNT, campFireGraphs, createCampFireParticleMaterialOptions, particleLookGraph, type ParticleLook } from '../../mocup/blockout/campFire';
import { createGrassTuftMesh } from '../../mocup/blockout/grassMesh';
import { createMatteMaterialOptions, matteMaterial, tuftMaterial } from '../../mocup/blockout/materials';
import { MEADOW_SCATTER_STRIDE, packMeadowScatterInstances, type PackedInstancePose } from '../../mocup/blockout/meadowScatter';
import { applyMeshVisibility } from '../../mocup/blockout/meshVisibility';
import { FIRE_LIFE_NODE } from '../../mocup/blockout/fireLifeNode';
import { particleFlowGraph, particleNode, spawnParticleEmitter } from '../../mocup/blockout/particleEmitters';
import { loadPbrGraph } from '../../mocup/blockout/pbrGraph';
import { loadUploadedProp, propPlacement } from '../../mocup/blockout/propModels';
import { collectRainSplashes, splashAt, splashMaterial, type RainSurface } from '../../mocup/blockout/rainSplashes';
import { applyPose, attachEntityToScene, spawnMesh } from '../../mocup/blockout/spawn';
import { VALLEY_WORLD_SIZE } from '../../mocup/blockout/valleyGraph';
import type { PropBox } from '../pickBox';
import type { CameraPose } from '../evaluate';
import type { Strike } from '../dust';
import { ACTOR_IDS, type Vec3 } from '../sequence';
import { CINEMATIC_SETS, type CinematicSet } from '../sets';
import { closeShare, indoors, linear, mix, MODELS, smoothstep, SWAYING, type Crowded, type Placed, type Tuft } from '../sets/kit';
import { inSight, looksSmall, type Standing } from './crowdSight';
import { farMesh } from './farMesh';
import { createEarMesh } from './earMesh';
import { startGrounds, type Grounds } from './groundCrew';
import { VERTEX_STRIDE, type GroundKind } from './groundShape';
import { roadMesh, streamMesh } from './islandMesh';
import { createPebbleMesh } from './pebbleMesh';
import { createDaisyMesh, createDandelionMesh, createLawnMesh } from './plantMesh';
import { lookGraph } from './lookGraph';
import { fireSpan } from '../fireTrack';
import { EMBERS, type AirPlaces } from './picture';
import { BeastStage } from './beastStage';
import { FishStage } from './fishStage';
import { FootprintStage } from './footprintStage';
import type { Print } from '../footprints';
import type { StageContext } from './propStage';

/** La part de ses triangles que garde un arbre vu de loin. */
const FAR_SHARE = 0.5;

type Ground = (setName: string, x: number, z: number) => number;
/** `heart` : le lit de braises, à plat, vu de dessus. `halo` : sa lueur, vue de côté. */
/** Le dessus d’une braise, et la largeur de ce qui la porte. */
export type EmberSpot = {
  at: Vec3;
  width: number;
  /** D’où sa lumière éclaire, si ce n’est pas juste au-dessus : trop près d’un corps, elle le brûle. */
  lamp?: Vec3;
};
type Ember = { light: PointLightComponent; lamp: TransformComponent; heart: SceneNode; halo: SceneNode };

const CLOSE_UP: ReadonlySet<string> = new Set(['lawn', 'pressed', 'daisies', 'pebbles']);
const EMBER_LIGHT = 4;
const EMBER_REACH = 5;
/** L’herbe de la vallée se regarde de haut ; celle d’un décor, de près : ses brins sont plus écartés. */
const TUFT_SPREAD = 3;
/** De combien l’air éclaircit l’arbre le plus lointain. */
const PALEST = 5;
const SPRAY_COUNT = 160;
const BLOWN_SMOKE_COUNT = 140;
/** La fumée d’une hutte dans la tempête : elle monte un peu, puis le vent la couche. Épaisse, pour se voir de loin sur la neige. */
const BLOWN_SMOKE = particleFlowGraph('blown-smoke', 'smoke', [
  particleNode('emit', 'EmitPoint', { rate: 44, speed: 2.2, life: 3, spread: 0.12, lateral: 0.2 }),
  particleNode('integrate', 'IntegrateEuler'),
  particleNode('wind', 'ForceConstant', { ax: 2.2, ay: -0.3, az: 0.3 }),
  particleNode('kill', 'KillByAge', { maxAge: 3 }),
  particleNode('life', FIRE_LIFE_NODE, { startSize: 0.9, endSize: 3.4 }),
  particleNode('billboard', 'BillboardOutput'),
  particleNode('out', 'ParticleOutput'),
]);
/** La fumée d’un petit feu : un filet qui monte droit et s’élargit. */
const HEARTH_SMOKE = particleFlowGraph('hearth-smoke', 'smoke', [
  particleNode('emit', 'EmitPoint', { rate: 9, speed: 0.42, life: 4, spread: 0.05, lateral: 0.12 }),
  particleNode('integrate', 'IntegrateEuler'),
  particleNode('turbulence', 'ForceTurbulence', { strength: 0.08, frequency: 0.5 }),
  particleNode('drift', 'ForceConstant', { ax: -0.02, ay: 0.03, az: -0.03 }),
  particleNode('kill', 'KillByAge', { maxAge: 4 }),
  particleNode('life', FIRE_LIFE_NODE, { startSize: 0.12, endSize: 0.75 }),
  particleNode('billboard', 'BillboardOutput'),
  particleNode('out', 'ParticleOutput'),
]);
/** Quelques étincelles, fines et rares. */
const HEARTH_SPARKS = particleFlowGraph('hearth-sparks', 'sparks', [
  particleNode('emit', 'EmitPoint', { rate: 6, speed: 0.45, life: 1.5, spread: 0.1, lateral: 0.35 }),
  particleNode('integrate', 'IntegrateEuler'),
  particleNode('turbulence', 'ForceTurbulence', { strength: 0.5, frequency: 1.3 }),
  particleNode('rise', 'ForceConstant', { ax: 0, ay: 0.2, az: 0 }),
  particleNode('kill', 'KillByAge', { maxAge: 1.5 }),
  particleNode('life', FIRE_LIFE_NODE, { startSize: 0.022, endSize: 0.008 }),
  particleNode('billboard', 'BillboardOutput'),
  particleNode('out', 'ParticleOutput'),
]);
/** L’eau rejaillit au pied d’une chute, puis retombe. */
const SPRAY = particleFlowGraph('cascade-spray', 'spray', [
  particleNode('emit', 'EmitPoint', { rate: 110, speed: 2.4, life: 1.4, spread: 1.1, lateral: 1.6 }),
  particleNode('integrate', 'IntegrateEuler'),
  particleNode('fall', 'ForceConstant', { ax: -0.8, ay: -2.4, az: 0 }),
  particleNode('kill', 'KillByAge', { maxAge: 1.4 }),
  particleNode('life', FIRE_LIFE_NODE, { startSize: 0.3, endSize: 1.5 }),
  particleNode('billboard', 'BillboardOutput'),
  particleNode('out', 'ParticleOutput'),
]);

/** La poussière d’un pas : elle s’élève un peu, s’étale et retombe. */
const DUST = particleFlowGraph('step-dust', 'dust', [
  particleNode('emit', 'EmitPoint', { rate: 70, speed: 0.13, life: 2.6, spread: 0.24, lateral: 0.8 }),
  particleNode('integrate', 'IntegrateEuler'),
  particleNode('fall', 'ForceConstant', { ax: 0.1, ay: -0.1, az: 0 }),
  particleNode('kill', 'KillByAge', { maxAge: 2.6 }),
  particleNode('life', FIRE_LIFE_NODE, { startSize: 0.07, endSize: 0.42 }),
  particleNode('billboard', 'BillboardOutput'),
  particleNode('out', 'ParticleOutput'),
]);
const DUST_COUNT = 60;
/** Un pas ne lève de la poussière qu’un instant, en secondes. Ensuite, l’émetteur attend sous terre. */
const DUST_PUFF = 0.16;
const BURIED = -6;
/** Vue de tout près, une braise se cacherait derrière sa propre lueur. En mètres, puis ce qu’il reste de sa lueur et de sa lumière. */
const CLOSE_EMBER = { near: 0.8, far: 1.5, glow: 0.5, light: 0.5 };

/** Ce qui habille les décors sans se choisir : sols, eau, herbe, lointains, fumées et braises. Chaque chose pend à la racine de son décor, qui la montre ou la cache. */
export class SceneryStage {
  private embers: Ember[] = [];
  private footprints!: FootprintStage;
  private fish: FishStage | null = null;
  private beasts: BeastStage | null = null;
  private readonly rain = new Map<string, { crowd: InstancedMeshComponent; count: number }>();
  private readonly dust = new Map<string, SceneNode[]>();
  private quad!: Mesh;
  /** Les petites plantes de chaque décor, et leur nombre vu de tout près. */
  private readonly close: { set: CinematicSet; crowd: InstancedMeshComponent; count: number }[] = [];

  /** Les forêts de chaque décor : seuls les arbres que la caméra voit sont dessinés, les petits avec un modèle allégé. */
  private readonly forests: { set: CinematicSet; near: InstancedMeshComponent; far: InstancedMeshComponent; packed: Float32Array; standing: Standing[] }[] = [];
  private readonly farMeshes = new Map<Mesh, Mesh>();
  private sightKey = '';
  private matter: Material | null = null;

  public constructor(
    private readonly context: StageContext,
    private readonly ground: Ground
  ) {}

  /** Tout se pose au chargement : changer de plan ne fige pas l’image. */
  public async build(sets: readonly CinematicSet[] = Object.values(CINEMATIC_SETS), grounds: Grounds = startGrounds(sets), skip?: AbortSignal): Promise<void> {
    this.quad = PrimitiveFactory.createQuad();
    this.context.resourceManager.uploadMesh(this.quad);
    const graph = await loadPbrGraph();
    for (const set of sets) {
      skip?.throwIfAborted();
      await this.dress(set, graph, grounds);
    }
    this.footprints = new FootprintStage(this.context);
    const fish = new FishStage(this.context);
    await fish.build(sets);
    this.fish = fish;
    const beasts = new BeastStage(this.context, this.ground);
    await beasts.build(sets);
    this.beasts = beasts;
    this.embers = Array.from({ length: EMBERS }, (_, index) => this.ember(index));
  }

  /** Les pas faits jusqu’ici, là où la neige les garde. */
  public tread(setName: string, prints: readonly Print[]): void {
    const set = CINEMATIC_SETS[setName];
    this.footprints?.show(set?.scenery?.prints ? prints.filter(({ x, z }) => !indoors(set, x, z)) : [], (x, z) => this.ground(setName, x, z));
  }

  /** Garde les petites plantes que cet œil voit d’assez près. */
  public thin(setName: string, eye: Vec3): void {
    for (const { set, crowd, count } of this.close) {
      const spot = set.scenery?.closeUp;
      if (set.name !== setName || !spot) continue;
      const away = vec3.distance(eye, [spot.x, this.heightAt(set, spot.x, spot.z), spot.z]);
      crowd.instanceCount = Math.round(count * closeShare(away));
    }
  }

  /** Ne dessine des forêts que ce que voit cette caméra. Sans caméra, tout : la vue libre regarde partout. */
  public watch(setName: string, camera: CameraPose | null, aspect: number): void {
    const key = camera ? `${setName}|${camera.eye.join()}|${camera.target.join()}|${camera.fov}` : setName;
    if (key === this.sightKey) return;
    this.sightKey = key;
    for (const { set, near, far, packed, standing } of this.forests) {
      if (set.name !== setName) continue;
      const seen = camera ? inSight(standing, camera, aspect) : standing.map((_, index) => index);
      const small = (index: number): boolean => camera !== null && looksSmall(standing[index]!, camera);
      this.fill(near, packed, seen.filter((index) => !small(index)));
      this.fill(far, packed, seen.filter(small));
    }
  }

  private fill(crowd: InstancedMeshComponent, packed: Float32Array, shown: readonly number[]): void {
    const poses = new Float32Array(shown.length * MEADOW_SCATTER_STRIDE);
    shown.forEach((index, rank) => poses.set(packed.subarray(index * MEADOW_SCATTER_STRIDE, (index + 1) * MEADOW_SCATTER_STRIDE), rank * MEADOW_SCATTER_STRIDE));
    if (shown.length > 0) this.context.device.queue.writeBuffer(crowd.instanceBuffer, 0, poses);
    crowd.instanceCount = shown.length;
  }

  /** Allégé une fois par modèle, quel que soit le nombre de décors qui le plantent. */
  private farMeshOf(mesh: Mesh, name: string): Mesh {
    let far = this.farMeshes.get(mesh);
    if (!far) {
      far = farMesh(mesh, FAR_SHARE, name);
      this.context.resourceManager.uploadMesh(far);
      this.farMeshes.set(mesh, far);
    }
    return far;
  }

  /** Les poissons et les bêtes du décor, à cet instant du plan. */
  public live(setName: string, time: number): void {
    this.fish?.show(setName, time);
    this.beasts?.show(setName, time, CINEMATIC_SETS[setName]?.scenery?.clearWater?.level ?? 0);
  }

  /** Prépare les impacts de la pluie, une fois les modèles posés. */
  public wet(sets: readonly CinematicSet[], surfaces: (setName: string, around: { x: number; z: number }, reach: number) => RainSurface[]): void {
    for (const set of sets) {
      const { rained } = set.scenery ?? {};
      if (!rained) continue;
      const splashes = collectRainSplashes(surfaces(set.name, rained.around, rained.reach), rained.drops.map((drop) => splashAt(...drop)));
      const crowd = this.crowd(set, 'rain', this.quad, splashMaterial(this.context.resourceManager, 1), splashes)!;
      this.rain.set(set.name, { crowd, count: splashes.length });
    }
  }

  public setRain(falling: boolean): void {
    for (const { crowd, count } of this.rain.values()) crowd.instanceCount = falling ? count : 0;
  }

  /** La poussière des derniers pas, un par acteur. */
  public raiseDust(setName: string, strikes: readonly (Strike | null)[]): void {
    this.dust.get(setName)?.forEach((node, index) => {
      const strike = strikes[index];
      const raised = strike && strike.age < DUST_PUFF;
      applyPose(this.context.world, node, raised ? { x: strike.x, y: this.ground(setName, strike.x, strike.z) + 0.03, z: strike.z } : { x: 0, y: BURIED, z: 0 });
    });
  }

  /** Où sont les braises des modèles posés. */
  public hotSpots(setName: string, boxes: Iterable<readonly [string, PropBox]>, modelOf: (id: string) => string | undefined): EmberSpot[] {
    const glowing = CINEMATIC_SETS[setName]?.scenery?.glowing ?? [];
    return [...boxes]
      .filter(([id]) => glowing.includes(modelOf(id) ?? ''))
      .map(([, { position: [x, y, z], min, max, scale }]) => ({ at: [x, y + max[1] * scale, z], width: (max[0] - min[0]) * scale }));
  }

  /** Les feux cachés derrière une porte, pendant ce plan. */
  public doorways(setName: string, shot: string): EmberSpot[] {
    const set = CINEMATIC_SETS[setName];
    return (set?.scenery?.doorways ?? [])
      .filter((door) => door.shot === shot)
      .map(({ x, z, lift, width }) => ({ at: [x, this.heightAt(set!, x, z) + lift, z], width }));
  }

  /** Ce qui change l’air du décor. Le sol se prend sous l’œil : la brume suit une pente. */
  public air(setName: string, [eyeX, , eyeZ]: Vec3): AirPlaces {
    const set = CINEMATIC_SETS[setName];
    const floor = set ? this.heightAt(set, eyeX, eyeZ) : 0;
    if (!set?.scenery) return { floor };
    const { fires, beam, clearWater } = set.scenery;
    const fire = fires?.[0];
    const at: Vec3 | null = fire ? [fire.x, this.heightAt(set, fire.x, fire.z), fire.z] : null;
    return {
      floor,
      ...(fire && at && { fire: { at, size: fire.size } }),
      ...(beam && { beam }),
      ...(clearWater && { mirror: clearWater.level }),
    };
  }

  /** Une lueur sur chaque braise, plus ou moins vive selon `fire`, de 0 à 1. `eye` : la caméra du plan. */
  public glow(spots: readonly EmberSpot[], fire: number, eye: Vec3 | null = null): void {
    const span = fireSpan(fire);
    this.embers.forEach(({ light, lamp, heart, halo }, index) => {
      const spot = spots[index];
      const { near, far } = CLOSE_EMBER;
      const away = spot && eye ? smoothstep(near, far, vec3.distance(eye, spot.at)) : 1;
      light.intensity = spot ? EMBER_LIGHT * fire * mix(CLOSE_EMBER.light, 1, away) : 0;
      const wide = span * mix(CLOSE_EMBER.glow, 1, away);
      for (const node of [heart, halo]) applyMeshVisibility(this.context.world, node, spot !== undefined && fire > 0, false);
      if (!spot) return;
      const { at: [x, top, z], width } = spot;
      vec3.copy(lamp.position, spot.lamp ?? [x, top + 0.25, z]);
      lamp.updateLocalTransform();
      applyPose(this.context.world, heart, { x, y: top - width * 0.12, z, pitch: -Math.PI / 2, scale: [width * 0.95 * wide, width * 0.95 * wide, 1] });
      applyPose(this.context.world, halo, { x, y: top, z, scale: [width * 1.3 * wide, width * 1.3 * wide, 1] });
    });
  }

  private async dress(set: CinematicSet, graph: ShaderGraph, grounds: Grounds): Promise<void> {
    const { roots, world, resourceManager } = this.context;
    const root = roots.of(set.name);
    const { name, island, surround, scenery } = set;
    const solid = (label: string, mesh: Mesh, material: Material): void => {
      spawnMesh(root, world, resourceManager, `set-${name}-${label}`, mesh, material, { x: 0, y: 0, z: 0 });
    };
    const shaped = async (kind: GroundKind): Promise<Mesh> => {
      const { vertices, indices } = await grounds(name, kind);
      return new Mesh(vertices, indices, `${name}-${kind}`);
    };
    if (island) solid('ground', await shaped('ground'), island.matter ? this.groundMaterial(graph) : matteMaterial(resourceManager, 'SetGround', [1, 1, 1]));
    if (surround) solid('surround', await shaped('surround'), matteMaterial(resourceManager, 'SetGround', [1, 1, 1]));
    scenery?.roads?.forEach((road, index) => solid(`road-${index}`, roadMesh(`${name}-${index}`, road), this.groundMaterial(graph)));
    scenery?.streams?.forEach((stream, index) => solid(`stream-${index}`, streamMesh(`${name}-${index}`, stream), this.lookedMaterial('SetStream', torrentGraph(graph), { roughness: 0.35 })));
    if (scenery?.clearWater) {
      solid('water', await shaped('water'), this.lookedMaterial('SetRiver', riverGraph(graph), { roughness: 0.12, tag: 'transparent' }));
    }
    if (scenery?.tufts) {
      const tuft = createGrassTuftMesh();
      for (let at = 0; at < tuft.vertices.length; at += VERTEX_STRIDE) {
        tuft.vertices[at]! *= TUFT_SPREAD;
        tuft.vertices[at + 2]! *= TUFT_SPREAD;
      }
      this.meadow(set, 'tufts', tuft, scenery.tufts);
    }
    if (scenery?.pebbles) {
      const pebble = createPebbleMesh();
      resourceManager.uploadMesh(pebble);
      this.crowd(set, 'pebbles', pebble, matteMaterial(resourceManager, 'SetPebbles', [1, 1, 1]), scenery.pebbles.map(({ x, z, yaw, height, color }) => {
        return { x, y: this.heightAt(set, x, z) + height * 0.08, z, yaw, scale: height, color: linear(color) };
      }), true);
    }
    if (scenery?.ears) this.meadow(set, 'ears', createEarMesh(), scenery.ears);
    if (scenery?.lawn) this.meadow(set, 'lawn', createLawnMesh(), scenery.lawn);
    if (scenery?.pressed) this.meadow(set, 'pressed', createLawnMesh(0.3), scenery.pressed);
    if (scenery?.daisies) this.meadow(set, 'daisies', createDaisyMesh(), scenery.daisies);
    if (scenery?.dandelions) this.meadow(set, 'dandelions', createDandelionMesh(), scenery.dandelions);
    for (const model of new Set(scenery?.forest?.map((tree) => tree.model))) {
      await this.forest(set, model, scenery!.forest!.filter((tree) => tree.model === model));
    }
    for (const { x, z, lift, blown } of scenery?.smokes ?? []) {
      const [look, graph, count] = blown ? (['storm_smoke_look', BLOWN_SMOKE, BLOWN_SMOKE_COUNT] as const) : (['camp_smoke_look', campFireGraphs().smoke, CAMP_FIRE_SMOKE_COUNT] as const);
      this.puffs(set, look, graph, count, { x, y: this.heightAt(set, x, z) + lift, z });
    }
    for (const { x, z, size } of scenery?.fires ?? []) {
      const at = { x, y: this.heightAt(set, x, z), z };
      const flame = spawnMesh(root, world, resourceManager, `set-${name}-flame`, this.quad, this.lookMaterial('camp_flame_look'), {
        ...at, y: at.y + size * 0.56, scale: [size, size, 1],
      });
      applyMeshVisibility(world, flame, true, false);
      this.puffs(set, 'camp_smoke_look', HEARTH_SMOKE, CAMP_FIRE_SMOKE_COUNT, { ...at, y: at.y + size * 0.9 });
      this.puffs(set, 'camp_spark_look', HEARTH_SPARKS, CAMP_FIRE_SPARK_COUNT, { ...at, y: at.y + size * 0.5 });
    }
    if (scenery?.wornWay) this.dust.set(name, ACTOR_IDS.map(() => this.puffs(set, 'dust_look', DUST, DUST_COUNT, { x: 0, y: BURIED, z: 0 })));
    for (const at of scenery?.sprays ?? []) this.puffs(set, 'spray_look', SPRAY, SPRAY_COUNT, at);
  }

  private heightAt({ name, surround }: CinematicSet, x: number, z: number): number {
    const outside = surround && Math.max(Math.abs(x), Math.abs(z)) > VALLEY_WORLD_SIZE / 2;
    return outside ? surround.height(x, z) : this.ground(name, x, z);
  }

  private meadow(set: CinematicSet, label: string, mesh: Mesh, tufts: readonly Tuft[]): void {
    const { resourceManager } = this.context;
    resourceManager.uploadMesh(mesh);
    this.crowd(set, label, mesh, tuftMaterial(resourceManager), tufts.map(({ height, x, z, yaw, color }) => {
      return { x, y: this.heightAt(set, x, z), z, yaw, scale: height, color: linear(color) };
    }));
  }

  private async forest(set: CinematicSet, model: Placed['model'], trees: readonly Crowded[]): Promise<void> {
    const { resourceManager, device } = this.context;
    const file = MODELS[model];
    const { parsed, mesh, material } = await loadUploadedProp(resourceManager, device, { id: `studio-outdoor-${file}`, url: `/models/${file}.glb` }, SWAYING[file]);
    const poses = trees.map((tree) => {
      const { x, z } = tree;
      const groundY = this.heightAt(set, x, z) + (tree.lift ?? 0);
      const light = 1 + PALEST * (tree.pale ?? 0);
      return { ...propPlacement({ groundY, minY: parsed.min[1], maxY: parsed.max[1], targetHeight: tree.height, x, z, yaw: tree.yaw }), color: [light, light, light] as const };
    });
    const shadow = trees.some((tree) => tree.shadow);
    const crowd = this.crowd(set, model, mesh, material, poses, shadow);
    // Un arbre hors du cadre peut y jeter son ombre : ceux-là restent tous.
    if (!crowd || shadow) return;
    const far = this.crowd(set, `${model}-far`, this.farMeshOf(mesh, `${file}-far`), material, poses)!;
    far.instanceCount = 0;
    const reach = Math.hypot(...[0, 1, 2].map((axis) => Math.max(Math.abs(parsed.min[axis]!), Math.abs(parsed.max[axis]!))));
    this.forests.push({ set, near: crowd, far, packed: packMeadowScatterInstances(poses), standing: poses.map(({ x, y, z, scale }) => ({ x, y, z, reach: reach * scale })) });
  }

  /** Beaucoup de copies d’un même modèle, dessinées d’un coup, sans ombre portée si rien ne la demande. */
  private crowd(set: CinematicSet, label: string, mesh: Mesh, material: Material, poses: readonly PackedInstancePose[], shadow = false): InstancedMeshComponent | null {
    const { roots, world, device } = this.context;
    if (poses.length === 0) return null;
    const packed = packMeadowScatterInstances(poses);
    const buffer = device.createBuffer({
      label: `set-${set.name}-${label}`,
      size: poses.length * MEADOW_SCATTER_STRIDE * 4,
      usage: GPUBufferUsage.VERTEX | GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST,
    });
    device.queue.writeBuffer(buffer, 0, packed.buffer as ArrayBuffer, packed.byteOffset, packed.byteLength);
    const node = new SceneNode(`set-${set.name}-${label}`, world);
    roots.of(set.name).add(node);
    const crowd = new InstancedMeshComponent(mesh, material, buffer, poses.length, Number.POSITIVE_INFINITY, 0, undefined, undefined, shadow);
    crowd.castShadow = shadow;
    world.addComponent(node.entityId, crowd);
    if (set.scenery?.closeUp && CLOSE_UP.has(label)) this.close.push({ set, crowd, count: poses.length });
    return crowd;
  }

  private puffs(set: CinematicSet, look: 'camp_smoke_look' | 'storm_smoke_look' | 'camp_spark_look' | 'spray_look' | 'dust_look', graph: ParticleGraph, maxParticles: number, at: { x: number; y: number; z: number }): SceneNode {
    const { roots, world } = this.context;
    return spawnParticleEmitter(roots.of(set.name), world, `set-${set.name}-${look}`, this.quad, this.lookMaterial(look), graph, { ...at, maxParticles }).node;
  }

  private ember(index: number): Ember {
    const { scene, world, resourceManager } = this.context;
    const entity = world.createEntity();
    const lamp = new TransformComponent();
    const light = new PointLightComponent({ intensity: 0, range: EMBER_REACH, shadowsEnabled: false });
    vec3.set(light.color, 1, 0.36, 0.1);
    world.addComponent(entity, lamp);
    world.addComponent(entity, light);
    attachEntityToScene(scene, world, entity);
    const glow = (label: string, faceCamera: boolean): SceneNode => {
      const node = spawnMesh(scene, world, resourceManager, `ember-${label}-${index}`, this.quad, this.lookMaterial('ember_look', faceCamera), { x: 0, y: 0, z: 0 });
      applyMeshVisibility(world, node, false);
      return node;
    };
    return { light, lamp, heart: glow('heart', false), halo: glow('halo', true) };
  }

  private lookMaterial(look: ParticleLook, faceCamera = true): Material {
    const options = createCampFireParticleMaterialOptions(particleLookGraph(look));
    const material = new Material({ ...options, name: `Set_${look}`, properties: { ...options.properties, cylindricalBillboard: faceCamera } });
    this.context.resourceManager.uploadMaterial(material);
    return material;
  }

  /** Le sol a sa propre passe, après tout le reste : ce que cachent les arbres et l’herbe n’est pas calculé. */
  private groundMaterial(graph: ShaderGraph): Material {
    return (this.matter ??= this.lookedMaterial('SetMatter', groundGraph(graph), { tag: 'ground' }));
  }

  private lookedMaterial(name: string, graph: ShaderGraph, { roughness = 0.92, tag }: { roughness?: number; tag?: 'ground' | 'transparent' } = {}): Material {
    const options = createMatteMaterialOptions(name, [1, 1, 1], graph);
    const material = new Material({ ...options, roughness, ...(tag === 'transparent' && { alphaMode: 'BLEND' as const }), properties: { ...options.properties, roughness, ...(tag && { tag }) } });
    this.context.resourceManager.uploadMaterial(material);
    return material;
  }
}

/** L’eau du torrent : sa couleur et ses vagues suivent la pente et l’heure. */
export function torrentGraph(source: ShaderGraph): ShaderGraph {
  return lookGraph(source, 'Torrent', { albedo: 'torrent_look', normal: 'torrent_normal' });
}

/** Une rivière calme : son lit se voit de près, le ciel s’y reflète au loin. */
export function riverGraph(source: ShaderGraph): ShaderGraph {
  return lookGraph(source, 'River', { albedo: 'river_look', opacity: 'river_opacity', normal: 'river_normal', emission: 'river_shine' });
}

/** Le sol de près : son grain, ses graviers, sa neige, et l’air qui le voile au loin. */
export function groundGraph(source: ShaderGraph): ShaderGraph {
  return lookGraph(source, 'SetMatter', { albedo: 'set_ground_look', normal: 'set_ground_normal', emission: 'set_ground_haze' });
}
