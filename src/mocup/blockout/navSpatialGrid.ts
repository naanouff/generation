import type { TriangleNavMesh } from '@naanouff/w3dts-navmesh';

export const NAV_SPATIAL_CELL = 1;

export type NavSpatialGrid = {
  vertices: Float32Array;
  indices: Uint32Array;
  cellSize: number;
  minX: number;
  minZ: number;
  cols: number;
  rows: number;
  cells: Int32Array[];
};

const meshGrids = new WeakMap<TriangleNavMesh, NavSpatialGrid>();

export function createNavSpatialGrid(
  vertices: Float32Array | number[],
  indices: Uint32Array | number[],
  cellSize = NAV_SPATIAL_CELL
): NavSpatialGrid {
  const verts = vertices instanceof Float32Array ? vertices : Float32Array.from(vertices);
  const tris = indices instanceof Uint32Array ? indices : Uint32Array.from(indices);
  let minX = Number.POSITIVE_INFINITY;
  let minZ = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let maxZ = Number.NEGATIVE_INFINITY;
  for (let offset = 0; offset < verts.length; offset += 3) {
    const x = verts[offset]!;
    const z = verts[offset + 2]!;
    if (x < minX) minX = x;
    if (z < minZ) minZ = z;
    if (x > maxX) maxX = x;
    if (z > maxZ) maxZ = z;
  }
  if (!Number.isFinite(minX)) {
    minX = 0;
    minZ = 0;
    maxX = 0;
    maxZ = 0;
  }

  const cols = Math.max(1, Math.ceil((maxX - minX) / cellSize) || 1);
  const rows = Math.max(1, Math.ceil((maxZ - minZ) / cellSize) || 1);
  const buckets: number[][] = Array.from({ length: cols * rows }, () => []);
  const triangleCount = Math.floor(tris.length / 3);

  for (let triangle = 0; triangle < triangleCount; triangle += 1) {
    const ia = tris[triangle * 3]! * 3;
    const ib = tris[triangle * 3 + 1]! * 3;
    const ic = tris[triangle * 3 + 2]! * 3;
    const ax = verts[ia]!;
    const az = verts[ia + 2]!;
    const bx = verts[ib]!;
    const bz = verts[ib + 2]!;
    const cx = verts[ic]!;
    const cz = verts[ic + 2]!;
    const triMinX = Math.min(ax, bx, cx);
    const triMaxX = Math.max(ax, bx, cx);
    const triMinZ = Math.min(az, bz, cz);
    const triMaxZ = Math.max(az, bz, cz);
    const col0 = clampIndex(Math.floor((triMinX - minX) / cellSize), cols);
    const col1 = clampIndex(Math.floor((triMaxX - minX) / cellSize), cols);
    const row0 = clampIndex(Math.floor((triMinZ - minZ) / cellSize), rows);
    const row1 = clampIndex(Math.floor((triMaxZ - minZ) / cellSize), rows);
    for (let row = row0; row <= row1; row += 1) {
      for (let col = col0; col <= col1; col += 1) {
        buckets[row * cols + col]!.push(triangle);
      }
    }
  }

  return {
    vertices: verts,
    indices: tris,
    cellSize,
    minX,
    minZ,
    cols,
    rows,
    cells: buckets.map((bucket) => Int32Array.from(bucket)),
  };
}

export function findTriangleAtXZ(grid: NavSpatialGrid, x: number, z: number): number {
  const col = Math.floor((x - grid.minX) / grid.cellSize);
  const row = Math.floor((z - grid.minZ) / grid.cellSize);
  if (col < 0 || row < 0 || col >= grid.cols || row >= grid.rows) return -1;
  const cell = grid.cells[row * grid.cols + col];
  if (!cell) return -1;
  for (let index = 0; index < cell.length; index += 1) {
    const triangle = cell[index]!;
    if (triangleContainsPointXZ(grid, triangle, x, z)) return triangle;
  }
  return -1;
}

export function findMeshTriangleAtXZ(mesh: TriangleNavMesh, x: number, z: number): number {
  let grid = meshGrids.get(mesh);
  if (!grid) {
    grid = createNavSpatialGrid(mesh.vertices, mesh.indices);
    meshGrids.set(mesh, grid);
  }
  return findTriangleAtXZ(grid, x, z);
}

function clampIndex(value: number, size: number): number {
  if (value < 0) return 0;
  if (value >= size) return size - 1;
  return value;
}

function triangleContainsPointXZ(
  grid: NavSpatialGrid,
  triangle: number,
  x: number,
  z: number
): boolean {
  const ia = grid.indices[triangle * 3]! * 3;
  const ib = grid.indices[triangle * 3 + 1]! * 3;
  const ic = grid.indices[triangle * 3 + 2]! * 3;
  return pointInTriangleXZ(
    x,
    z,
    grid.vertices[ia]!,
    grid.vertices[ia + 2]!,
    grid.vertices[ib]!,
    grid.vertices[ib + 2]!,
    grid.vertices[ic]!,
    grid.vertices[ic + 2]!
  );
}

function pointInTriangleXZ(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number,
  cx: number,
  cz: number
): boolean {
  const ab = orient(px, pz, ax, az, bx, bz);
  const bc = orient(px, pz, bx, bz, cx, cz);
  const ca = orient(px, pz, cx, cz, ax, az);
  const hasNeg = ab < 0 || bc < 0 || ca < 0;
  const hasPos = ab > 0 || bc > 0 || ca > 0;
  return !(hasNeg && hasPos);
}

function orient(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number
): number {
  return (px - bx) * (az - bz) - (pz - bz) * (ax - bx);
}
