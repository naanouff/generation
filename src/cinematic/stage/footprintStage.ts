import { TransformComponent, type SceneNode } from '@naanouff/w3dts-core';
import { quat, vec3 } from 'gl-matrix';
import type { Print } from '../footprints';
import { matteMaterial } from '../../mocup/blockout/materials';
import { applyMeshVisibility } from '../../mocup/blockout/meshVisibility';
import { spawnMesh } from '../../mocup/blockout/spawn';
import { printMesh } from './printMesh';
import type { StageContext } from './propStage';

/** Au-delà, les pas les plus anciens restent à l’écran et les derniers manquent : aucun plan n’en demande autant. */
const MOST = 60;
/** Du talon au milieu du pied : de quoi mesurer la pente sous une empreinte. */
const HALF_FOOT = 0.15;
const UP = vec3.fromValues(0, 1, 0);

/** Les empreintes que les acteurs laissent derrière eux. Reculer dans le film les efface. */
export class FootprintStage {
  private readonly nodes: SceneNode[];

  public constructor(private readonly context: StageContext) {
    const { scene, world, resourceManager } = context;
    const mesh = printMesh('footprint', [{ x: 0, z: 0, yaw: 0 }], () => 0);
    resourceManager.uploadMesh(mesh);
    const material = matteMaterial(resourceManager, 'SetPrints', [1, 1, 1], undefined, { doubleSided: true });
    this.nodes = Array.from({ length: MOST }, (_, index) => {
      const node = spawnMesh(scene, world, resourceManager, `footprint-${index}`, mesh, material, { x: 0, y: 0, z: 0 });
      applyMeshVisibility(world, node, false);
      return node;
    });
  }

  public show(prints: readonly Print[], ground: (x: number, z: number) => number): void {
    const { world } = this.context;
    this.nodes.forEach((node, index) => {
      const print = prints[index];
      applyMeshVisibility(world, node, print !== undefined, false);
      const transform = world.getComponent(node.entityId, TransformComponent);
      if (!print || !transform) return;
      const { x, z, yaw } = print;
      const slope = (dx: number, dz: number): number => ground(x - dx, z - dz) - ground(x + dx, z + dz);
      const normal = vec3.normalize(vec3.create(), [slope(HALF_FOOT, 0), 2 * HALF_FOOT, slope(0, HALF_FOOT)]);
      quat.rotationTo(transform.rotation, UP, normal);
      quat.rotateY(transform.rotation, transform.rotation, yaw);
      vec3.set(transform.position, x, ground(x, z) + 0.004, z);
      transform.updateLocalTransform();
    });
  }
}
