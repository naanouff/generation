import {
  InstancedMeshComponent,
  Material,
  PointLightComponent,
  PrimitiveFactory,
  SceneNode,
  TransformComponent,
  type Mesh,
  type ShaderGraph,
} from '@naanouff/w3dts-core';
import type { ParticleEmitterComponent } from '@naanouff/w3dts-particles';
import { vec3 } from 'gl-matrix';
import { CAMP_FIRE_SMOKE_COUNT, campFireGraphs, createCampFireParticleMaterialOptions, particleLookGraph } from '../../mocup/blockout/campFire';
import { createGrassTuftMesh } from '../../mocup/blockout/grassMesh';
import { createMatteMaterialOptions, matteMaterial } from '../../mocup/blockout/materials';
import { MEADOW_SCATTER_STRIDE, packMeadowScatterInstances, type PackedInstancePose } from '../../mocup/blockout/meadowScatter';
import { applyMeshVisibility } from '../../mocup/blockout/meshVisibility';
import { spawnParticleEmitter } from '../../mocup/blockout/particleEmitters';
import { loadPbrGraph } from '../../mocup/blockout/pbrGraph';
import { loadUploadedProp, propPlacement } from '../../mocup/blockout/propModels';
import { applyPose, attachEntityToScene, spawnMesh } from '../../mocup/blockout/spawn';
import { VALLEY_WORLD_SIZE } from '../../mocup/blockout/valleyGraph';
import type { PropBox } from '../pickBox';
import type { Vec3 } from '../sequence';
import { CINEMATIC_SETS, type CinematicSet } from '../sets';
import { linear, MODELS, type Placed } from '../sets/kit';
import { islandGroundMesh, streamMesh, VERTEX_STRIDE } from './islandMesh';
import { EMBERS } from './picture';
import type { StageContext } from './propStage';

type Ground = (setName: string, x: number, z: number) => number;
type Dressing = { set: CinematicSet; show: (visible: boolean) => void };
/** `heart` : le lit de braises, à plat, vu de dessus. `halo` : sa lueur, vue de côté. */
/** Le dessus d’une braise, et la largeur de ce qui la porte. */
export type EmberSpot = { at: Vec3; width: number };
type Ember = { light: PointLightComponent; lamp: TransformComponent; heart: SceneNode; halo: SceneNode };

const SURROUND_RESOLUTION = 151;
const EMBER_LIGHT = 4;
const EMBER_REACH = 5;
/** L’herbe de la vallée se regarde de haut ; celle d’un décor, de près : ses brins sont plus écartés. */
const TUFT_SPREAD = 3;

/** Ce qui habille les décors sans se choisir : sols, eau, herbe, lointains, fumées et braises. Un seul décor se montre à la fois. */
export class SceneryStage {
  private readonly dressings: Dressing[] = [];
  private embers: Ember[] = [];
  private quad!: Mesh;
  private shown: string | null = null;

  public constructor(
    private readonly context: StageContext,
    private readonly ground: Ground
  ) {}

  /** Tout se pose au chargement : changer de plan ne fige pas l’image. */
  public async build(): Promise<void> {
    this.quad = PrimitiveFactory.createQuad();
    this.context.resourceManager.uploadMesh(this.quad);
    const graph = await loadPbrGraph();
    for (const set of Object.values(CINEMATIC_SETS)) await this.dress(set, graph);
    this.embers = Array.from({ length: EMBERS }, (_, index) => this.ember(index));
  }

  public show(setName: string): void {
    if (setName === this.shown) return;
    this.shown = setName;
    for (const { set, show } of this.dressings) show(set.name === setName);
  }

  /** Où sont les braises des modèles posés. */
  public hotSpots(setName: string, boxes: Iterable<readonly [string, PropBox]>, modelOf: (id: string) => string | undefined): EmberSpot[] {
    const glowing = CINEMATIC_SETS[setName]?.scenery?.glowing ?? [];
    return [...boxes]
      .filter(([id]) => glowing.includes(modelOf(id) ?? ''))
      .map(([, { position: [x, y, z], min, max, scale }]) => ({ at: [x, y + max[1] * scale, z], width: (max[0] - min[0]) * scale }));
  }

  /** Une lueur sur chaque braise. */
  public glow(spots: readonly EmberSpot[]): void {
    this.embers.forEach(({ light, lamp, heart, halo }, index) => {
      const spot = spots[index];
      light.intensity = spot ? EMBER_LIGHT : 0;
      for (const node of [heart, halo]) applyMeshVisibility(this.context.world, node, spot !== undefined, false);
      if (!spot) return;
      const { at: [x, top, z], width } = spot;
      vec3.set(lamp.position, x, top + 0.25, z);
      lamp.updateLocalTransform();
      applyPose(this.context.world, heart, { x, y: top - width * 0.12, z, pitch: -Math.PI / 2, scale: [width * 0.95, width * 0.95, 1] });
      applyPose(this.context.world, halo, { x, y: top, z, scale: [width * 1.3, width * 1.3, 1] });
    });
  }

  private async dress(set: CinematicSet, graph: ShaderGraph): Promise<void> {
    const { scene, world, resourceManager } = this.context;
    const { name, origin, island, surround, scenery } = set;
    const solid = (label: string, mesh: Mesh, material: Material): void => {
      const node = spawnMesh(scene, world, resourceManager, `set-${name}-${label}`, mesh, material, { x: 0, y: 0, z: 0 });
      this.dressings.push({ set, show: (visible) => applyMeshVisibility(world, node, visible) });
    };
    if (island) solid('ground', islandGroundMesh(name, island, origin), matteMaterial(resourceManager, 'SetGround', [1, 1, 1]));
    if (surround) {
      const hole = VALLEY_WORLD_SIZE / 2 - 1;
      const inValley = (x: number, z: number): boolean => Math.max(Math.abs(x), Math.abs(z)) < hole;
      const mesh = islandGroundMesh(name, { ...surround, resolution: SURROUND_RESOLUTION }, origin, inValley);
      solid('surround', mesh, matteMaterial(resourceManager, 'SetGround', [1, 1, 1]));
    }
    if (scenery?.stream) solid('stream', streamMesh(name, scenery.stream, origin), this.streamMaterial(graph));
    if (scenery?.tufts) {
      const tuft = createGrassTuftMesh();
      for (let at = 0; at < tuft.vertices.length; at += VERTEX_STRIDE) {
        tuft.vertices[at]! *= TUFT_SPREAD;
        tuft.vertices[at + 2]! *= TUFT_SPREAD;
      }
      resourceManager.uploadMesh(tuft);
      const grass = matteMaterial(resourceManager, 'SetGrass', [1, 1, 1], undefined, { doubleSided: true });
      this.crowd(set, 'tufts', tuft, grass, scenery.tufts.map(({ height, x, z, yaw, color }) => {
        const [wx, wz] = [origin.x + x, origin.z + z];
        return { x: wx, y: this.heightAt(set, wx, wz), z: wz, yaw, scale: height, color: linear(color) };
      }));
    }
    for (const model of new Set(scenery?.forest?.map((tree) => tree.model))) {
      await this.forest(set, model, scenery!.forest!.filter((tree) => tree.model === model));
    }
    for (const smoke of scenery?.smokes ?? []) this.smoke(set, smoke);
  }

  private heightAt({ name, surround }: CinematicSet, x: number, z: number): number {
    const outside = surround && Math.max(Math.abs(x), Math.abs(z)) > VALLEY_WORLD_SIZE / 2;
    return outside ? surround.height(x, z) : this.ground(name, x, z);
  }

  private async forest(set: CinematicSet, model: Placed['model'], trees: readonly Placed[]): Promise<void> {
    const { resourceManager, device } = this.context;
    const file = MODELS[model];
    const { parsed, mesh, material } = await loadUploadedProp(resourceManager, device, { id: `studio-outdoor-${file}`, url: `/models/${file}.glb` });
    this.crowd(set, model, mesh, material, trees.map((tree) => {
      const [x, z] = [set.origin.x + tree.x, set.origin.z + tree.z];
      return propPlacement({ groundY: this.heightAt(set, x, z), minY: parsed.min[1], maxY: parsed.max[1], targetHeight: tree.height, x, z, yaw: tree.yaw });
    }));
  }

  /** Beaucoup de copies d’un même modèle, dessinées d’un coup, sans ombre portée. */
  private crowd(set: CinematicSet, label: string, mesh: Mesh, material: Material, poses: readonly PackedInstancePose[]): void {
    const { scene, world, device } = this.context;
    if (poses.length === 0) return;
    const packed = packMeadowScatterInstances(poses);
    const buffer = device.createBuffer({
      label: `set-${set.name}-${label}`,
      size: poses.length * MEADOW_SCATTER_STRIDE * 4,
      usage: GPUBufferUsage.VERTEX | GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST,
    });
    device.queue.writeBuffer(buffer, 0, packed.buffer as ArrayBuffer, packed.byteOffset, packed.byteLength);
    const node = new SceneNode(`set-${set.name}-${label}`, world);
    scene.add(node);
    const crowd = new InstancedMeshComponent(mesh, material, buffer, 0, Number.POSITIVE_INFINITY, 0, undefined, undefined, false);
    crowd.castShadow = false;
    world.addComponent(node.entityId, crowd);
    this.dressings.push({ set, show: (visible) => (crowd.instanceCount = visible ? poses.length : 0) });
  }

  private smoke(set: CinematicSet, { x, z, lift }: { x: number; z: number; lift: number }): void {
    const { scene, world } = this.context;
    const [wx, wz] = [set.origin.x + x, set.origin.z + z];
    const { emitter }: { emitter: ParticleEmitterComponent } = spawnParticleEmitter(
      scene, world, `set-${set.name}-smoke`, this.quad, this.lookMaterial('camp_smoke_look'), campFireGraphs().smoke,
      { x: wx, y: this.heightAt(set, wx, wz) + lift, z: wz, maxParticles: CAMP_FIRE_SMOKE_COUNT }
    );
    emitter.enabled = false;
    this.dressings.push({ set, show: (visible) => (emitter.enabled = visible) });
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

  private lookMaterial(look: 'camp_smoke_look' | 'ember_look', faceCamera = true): Material {
    const options = createCampFireParticleMaterialOptions(particleLookGraph(look));
    const material = new Material({ ...options, name: `Set_${look}`, properties: { ...options.properties, cylindricalBillboard: faceCamera } });
    this.context.resourceManager.uploadMaterial(material);
    return material;
  }

  private streamMaterial(graph: ShaderGraph): Material {
    const material = new Material({ ...createMatteMaterialOptions('SetStream', [1, 1, 1], torrentGraph(graph)), roughness: 0.35 });
    this.context.resourceManager.uploadMaterial(material);
    return material;
  }
}

/** Le graphe standard, dont la couleur vient de `torrent_look`. */
export function torrentGraph(source: ShaderGraph): ShaderGraph {
  const position = { x: 0, y: 0 };
  const replaced = ['albedo', 'vertex_color'];
  return {
    ...source,
    id: `${source.id}Torrent`,
    nodes: [
      ...source.nodes,
      { id: 'torrent_uv', type: 'GetUV', position, stage: 'fragment', inputs: [], outputs: [{ id: 'uv', name: 'UV', dataType: 'vec2f' }] },
      { id: 'torrent_slope', type: 'VertexColor', position, stage: 'fragment', inputs: [], outputs: [{ id: 'color', name: 'Color', dataType: 'vec4f' }] },
      { id: 'torrent_time', type: 'Time', position, stage: 'common', inputs: [], outputs: [{ id: 'out', name: 'Time', dataType: 'f32' }] },
      {
        id: 'torrent_fn',
        type: 'CustomFunction',
        position,
        stage: 'fragment',
        data: { functionName: 'torrent_look' },
        inputs: [
          { id: 'uv', name: 'UV', dataType: 'vec2f' },
          { id: 'slope', name: 'Slope', dataType: 'vec4f' },
          { id: 'time', name: 'Time', dataType: 'f32' },
        ],
        outputs: [{ id: 'out', name: 'Out', dataType: 'vec4f' }],
      },
    ],
    connections: [
      ...source.connections.filter((edge) => edge.toNodeId !== 'master' || !replaced.includes(edge.toSocketId)),
      { fromNodeId: 'torrent_uv', fromSocketId: 'uv', toNodeId: 'torrent_fn', toSocketId: 'uv' },
      { fromNodeId: 'torrent_slope', fromSocketId: 'color', toNodeId: 'torrent_fn', toSocketId: 'slope' },
      { fromNodeId: 'torrent_time', fromSocketId: 'out', toNodeId: 'torrent_fn', toSocketId: 'time' },
      { fromNodeId: 'torrent_fn', fromSocketId: 'out', toNodeId: 'master', toSocketId: 'albedo' },
    ],
  };
}
