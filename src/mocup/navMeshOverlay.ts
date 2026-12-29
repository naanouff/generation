import {
  Mesh,
  RenderableComponent,
  TransformComponent,
  type ResourceManager,
  type World,
} from '@naanouff/w3dts-core';
import { navOverlayMaterial } from './blockout/materials';

export const NAV_OVERLAY_LIFT = 0.12;
export const NAV_BORDER_WIDTH = 0.08;
const BORDER_LIFT = NAV_OVERLAY_LIFT + 0.03;
const STRIDE = 20;

export type NavMeshTriangles = { vertices: Float32Array; indices: Uint32Array };

export type NavMeshOverlayGeometry = NavMeshTriangles & {
  /** Les premiers indices peignent la surface, les suivants son bord. */
  fillIndexCount: number;
};

export type NavMeshOverlay = {
  sync: (mesh: NavMeshTriangles | null, visible: boolean) => void;
};

type NavMeshOverlayView = {
  show: (geometry: NavMeshOverlayGeometry) => void;
  hide: () => void;
};

export function navMeshOverlayGeometry({ vertices, indices }: NavMeshTriangles): NavMeshOverlayGeometry {
  const packed: number[] = [];
  const triangles: number[] = [];
  const placed = new Map<number, number>();
  const count = vertices.length / 3;

  const push = (x: number, y: number, z: number): number => {
    packed.push(x, y, z, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 1, 1, 1, 1);
    return packed.length / STRIDE - 1;
  };
  const corner = (index: number): [number, number, number] => [
    vertices[index * 3]!,
    vertices[index * 3 + 1]!,
    vertices[index * 3 + 2]!,
  ];

  // Une arête de bord n’appartient qu’à un triangle : la seconde fois qu’on la croise, on la retire.
  const border = new Map<number, [number, number]>();
  for (let index = 0; index < indices.length; index += 1) {
    const a = indices[index]!;
    const b = indices[index % 3 === 2 ? index - 2 : index + 1]!;
    if (!placed.has(a)) {
      const [x, y, z] = corner(a);
      placed.set(a, push(x, y + NAV_OVERLAY_LIFT, z));
    }
    triangles.push(placed.get(a)!);
    const key = Math.min(a, b) * count + Math.max(a, b);
    if (!border.delete(key)) border.set(key, [a, b]);
  }

  const fillIndexCount = triangles.length;
  for (const [a, b] of border.values()) {
    const [ax, ay, az] = corner(a);
    const [bx, by, bz] = corner(b);
    const reach = NAV_BORDER_WIDTH / 2 / (Math.hypot(bx - ax, bz - az) || 1);
    const sideX = (az - bz) * reach;
    const sideZ = (bx - ax) * reach;
    const first = push(ax + sideX, ay + BORDER_LIFT, az + sideZ);
    push(ax - sideX, ay + BORDER_LIFT, az - sideZ);
    push(bx + sideX, by + BORDER_LIFT, bz + sideZ);
    push(bx - sideX, by + BORDER_LIFT, bz - sideZ);
    triangles.push(first, first + 1, first + 2, first + 2, first + 1, first + 3);
  }

  return { vertices: new Float32Array(packed), indices: new Uint32Array(triangles), fillIndexCount };
}

/** Le calque ne se refait que lorsque le navmesh change : l’afficher ne coûte qu’un tracé. */
export function createNavMeshOverlay(view: NavMeshOverlayView): NavMeshOverlay {
  let shown: NavMeshTriangles | null = null;
  return {
    sync(mesh, visible) {
      const wanted = visible ? mesh : null;
      if (wanted === shown) return;
      shown = wanted;
      if (wanted) view.show(navMeshOverlayGeometry(wanted));
      else view.hide();
    },
  };
}

export function spawnNavMeshOverlay(world: World, resourceManager: ResourceManager): NavMeshOverlay {
  const entity = world.createEntity();
  world.addComponent(entity, new TransformComponent());
  let renderable: RenderableComponent | null = null;

  return createNavMeshOverlay({
    show({ vertices, indices }) {
      const mesh = new Mesh(vertices, indices, 'NavMeshOverlay');
      resourceManager.uploadMesh(mesh);
      if (renderable) {
        const former = renderable.mesh;
        renderable.mesh = mesh;
        renderable.visible = true;
        resourceManager.releaseMeshGpuBuffers(former);
        return;
      }
      renderable = new RenderableComponent(mesh, navOverlayMaterial(resourceManager), false, true);
      renderable.skipFrustumCulling = true;
      world.addComponent(entity, renderable);
    },
    hide() {
      if (renderable) renderable.visible = false;
    },
  });
}
