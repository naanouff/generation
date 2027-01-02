import type { Mesh, ResourceManager } from '@naanouff/w3dts-core';
import type { ResourceId } from '../../game/model/resources';
import type { HutGlbMesh } from './hutGlb';
import { hutModelForShelter, HUT_GROUND_SINK, HUT_WORLD_HEIGHT } from './hutModels';
import { loadUploadedProp, PROP_GROUND_SINK, type PropModelRef, type PropSurface } from './propModels';
import type { propMaterial } from './materials';

/** Un objet laissé sur l’ouvrage : sa place en mètres, depuis le centre de l’ouvrage et le sol. */
export type StructureProp = PropModelRef & { x: number; y: number; z: number; yaw: number };

export type StructureModel = PropModelRef & {
  height: number;
  sink: number;
  surface?: PropSurface;
  /** Rayon sans herbe : rien ne pousse à travers un ouvrage. */
  grassFreeRadius: number;
  /** Son aspect quand la ressource qu’on y travaille manque. Même taille que le modèle plein. */
  empty?: PropModelRef & { without: ResourceId };
  props?: readonly StructureProp[];
};

const STRUCTURE_MODELS: Record<string, StructureModel> = {
  hut: { ...hutModelForShelter(2), height: HUT_WORLD_HEIGHT, sink: HUT_GROUND_SINK, grassFreeRadius: 1.5 },
  common_hut: { id: 'r8-h4', url: '/models/r8-h4-grande-hutte.glb', height: 3.4, sink: HUT_GROUND_SINK, grassFreeRadius: 2.8 },
  campfire: { id: 'r8-f1', url: '/models/r8-f1-foyer.glb', height: 0.48, sink: PROP_GROUND_SINK, surface: 'sheltered', grassFreeRadius: 0.75 },
  well: { id: 'r8-s34', url: '/models/r8-s34-puits-camp.glb', height: 2.3, sink: PROP_GROUND_SINK, grassFreeRadius: 0.85 },
  dryer: { id: 'r8-s5', url: '/models/r8-s5-sechoir.glb', height: 1.6, sink: PROP_GROUND_SINK, grassFreeRadius: 0.6 },
  hide_frame: {
    id: 'r8-s11',
    url: '/models/r8-s11-cadre-peaux.glb',
    height: 1.7,
    sink: PROP_GROUND_SINK,
    grassFreeRadius: 0.8,
    empty: { id: 'r8-s22', url: '/models/r8-s22-cadre-peaux-vide.glb', without: 'hide' },
  },
  sewing_shelter: {
    id: 'r8-s12',
    url: '/models/r8-s12-atelier-couture.glb',
    height: 2.6,
    sink: PROP_GROUND_SINK,
    grassFreeRadius: 1.4,
    props: [{ id: 'r8-s36', url: '/models/r8-s36-bobine.glb', x: 0.2, y: 0.43, z: -0.43, yaw: 0 }],
  },
  fishing_stand: {
    id: 'r8-s16',
    url: '/models/r8-s16-poste-peche.glb',
    height: 2,
    sink: PROP_GROUND_SINK,
    grassFreeRadius: 0.9,
    props: [{ id: 'r8-s35', url: '/models/r8-s35-nasse.glb', x: 0.45, y: 0.89, z: 0.2, yaw: 0.15 }],
  },
  polisher: { id: 'r8-s19', url: '/models/r8-s19-polissoir.glb', height: 0.5, sink: PROP_GROUND_SINK, grassFreeRadius: 0.75 },
  granary: { id: 'r8-s13', url: '/models/r8-s13-grenier.glb', height: 3.8, sink: PROP_GROUND_SINK, grassFreeRadius: 1.5 },
  warehouse: { id: 'r8-s8', url: '/models/r8-s8-entrepot.glb', height: 2.8, sink: PROP_GROUND_SINK, grassFreeRadius: 2.5 },
};

export function structureModel(kind: string): StructureModel | undefined {
  return STRUCTURE_MODELS[kind];
}

/** Le modèle à montrer selon les réserves du camp. */
export function stockedModel(model: StructureModel, stocks: Record<ResourceId, number>): StructureModel {
  const { empty } = model;
  return empty && stocks[empty.without] <= 0 ? { ...model, id: empty.id, url: empty.url } : model;
}

export function modelledStructureKinds(): string[] {
  return Object.keys(STRUCTURE_MODELS);
}

export function structurePlacement(
  model: StructureModel,
  bounds: { minY: number; maxY: number },
  ground: { x: number; y: number; z: number; yaw: number }
): { x: number; y: number; z: number; yaw: number; scale: number } {
  const scale = model.height / Math.max(bounds.maxY - bounds.minY, 1e-5);
  return {
    x: ground.x,
    y: ground.y - bounds.minY * scale - model.sink,
    z: ground.z,
    yaw: ground.yaw,
    scale,
  };
}

/** La place d’un objet dans le repère de l’ouvrage, qui porte sa propre échelle. */
export function structurePropPose(
  prop: StructureProp,
  scale: number,
  minY: number
): { x: number; y: number; z: number; yaw: number; scale: [number, number, number] } {
  const size = 1 / scale;
  return { x: prop.x * size, y: minY + prop.y * size, z: prop.z * size, yaw: prop.yaw, scale: [size, size, size] };
}

export function loadStructureModel(
  resourceManager: ResourceManager,
  device: GPUDevice,
  model: StructureModel
): Promise<{ parsed: HutGlbMesh; mesh: Mesh; material: ReturnType<typeof propMaterial> }> {
  return loadUploadedProp(resourceManager, device, model, undefined, model.surface);
}
