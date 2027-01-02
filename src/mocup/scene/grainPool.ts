import { InstancedMeshComponent, Material, PrimitiveFactory, SceneNode, type ResourceManager, type Scene, type World } from '@naanouff/w3dts-core';
import type { mat4 } from 'gl-matrix';
import type { Grain, GrainLook } from '../../impacts/grains';
import { createCampFireParticleMaterialOptions, particleLookGraph } from '../blockout/campFire';
import { MEADOW_SCATTER_STRIDE } from '../blockout/meadowScatter';

/** Ce que le dessin lit dans la quatrième valeur de l’instance, avec l’opacité. Le moteur la borne à 1 : tout y tient en tiers. */
const LOOK_CODE: Record<GrainLook, number> = { soft: 0, solid: 1, spark: 2 };

export type GrainPool = { show: (grains: readonly Grain[], view: mat4) => void };

/** Une réserve de grains dessinée d’un coup : aucune forme ne naît à chaque impact. `name` : propre à chaque réserve, le moteur range les matières par leur nom. */
export function spawnGrainPool(
  { scene, world, resourceManager, device }: { scene: Scene; world: World; resourceManager: ResourceManager; device: GPUDevice },
  name: string,
  most: number
): GrainPool {
  const mesh = PrimitiveFactory.createQuad();
  resourceManager.uploadMesh(mesh);
  const options = createCampFireParticleMaterialOptions(particleLookGraph('impact_look', 0));
  const material = new Material({ ...options, name, properties: { ...options.properties, amount: 0, cylindricalBillboard: false } });
  resourceManager.uploadMaterial(material);
  const buffer = device.createBuffer({ label: name, size: most * MEADOW_SCATTER_STRIDE * 4, usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST });
  const node = new SceneNode(name, world);
  scene.add(node);
  const instanced = new InstancedMeshComponent(mesh, material, buffer, 0, Number.POSITIVE_INFINITY, 0, undefined, undefined, false);
  instanced.castShadow = false;
  world.addComponent(node.entityId, instanced);
  return {
    show(grains, view) {
      const shown = grains.slice(0, most);
      if (shown.length > 0) {
        const packed = packGrains(shown, view);
        device.queue.writeBuffer(buffer, 0, packed.buffer as ArrayBuffer, packed.byteOffset, packed.byteLength);
      }
      if (instanced.instanceCount !== shown.length) instanced.instanceCount = shown.length;
    },
  };
}

/** Chaque grain fait face à la caméra, même vu d’en haut. */
export function packGrains(grains: readonly Grain[], view: mat4): Float32Array {
  const packed = new Float32Array(grains.length * MEADOW_SCATTER_STRIDE);
  const [right, up, front] = [0, 1, 2].map((row) => [view[row]!, view[row + 4]!, view[row + 8]!]) as [number[], number[], number[]];
  grains.forEach(({ x, y, z, size, roll, color, look, opacity }, index) => {
    const at = index * MEADOW_SCATTER_STRIDE;
    const [cos, sin] = [Math.cos(roll), Math.sin(roll)];
    for (let axis = 0; axis < 3; axis += 1) {
      const across = right[axis]! * cos + up[axis]! * sin;
      const along = up[axis]! * cos - right[axis]! * sin;
      packed[at + axis] = across * size;
      packed[at + 4 + axis] = along * size;
      packed[at + 8 + axis] = front[axis]! * size;
      packed[at + 16 + axis] = across / size;
      packed[at + 20 + axis] = along / size;
      packed[at + 24 + axis] = front[axis]! / size;
    }
    packed.set([x, y, z, 1], at + 12);
    packed[at + 31] = 1;
    packed.set(color, at + 32);
    packed[at + 35] = (LOOK_CODE[look] + Math.min(0.99, Math.max(0, opacity))) / 3;
  });
  return packed;
}
