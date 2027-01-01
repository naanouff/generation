import { VALLEY_WORLD_SIZE } from '../../mocup/blockout/valleyGraph';
import type { CinematicSet } from '../sets';
import { linear, type Island, type Rgb } from '../sets/kit';

/** La disposition des sommets du moteur : position, normale, tangente, coordonnées de texture, couleur. */
export const VERTEX_STRIDE = 20;
const SURROUND_RESOLUTION = 151;

export type Triple = readonly [number, number, number];
export type Ground = Pick<Island, 'size' | 'resolution' | 'height' | 'paint' | 'matter' | 'focus'>;
type Skip = (x: number, z: number) => boolean;
/** Un maillage nu, sans le moteur : il peut se calculer sur un autre cœur et voyager. */
export type GroundShape = { vertices: Float32Array; indices: Uint32Array };
/** Des rangées de sommets qui se suivent : de `from` compris à `to` exclu. */
export type Rows = { from: number; to: number };
export type GroundKind = 'ground' | 'surround' | 'water';

/** Les grands maillages d’un décor, longs à calculer. */
export function groundsOf({ island, surround, scenery }: CinematicSet): Partial<Record<GroundKind, { ground: Ground; skip?: Skip }>> {
  const hole = VALLEY_WORLD_SIZE / 2 - 1;
  const water = scenery?.clearWater;
  return {
    ...(island && { ground: { ground: island } }),
    ...(surround && {
      surround: {
        ground: { ...surround, resolution: SURROUND_RESOLUTION },
        skip: (x: number, z: number) => Math.max(Math.abs(x), Math.abs(z)) < hole,
      },
    }),
    ...(water && {
      water: {
        // `linear` attend une teinte d’écran : la profondeur est une donnée.
        ground: { size: water.size, resolution: water.resolution, focus: water.focus, height: () => water.level, paint: (x: number, z: number): Rgb => [water.depth(x, z) ** (1 / 2.2), 0, 0] },
        skip: (x: number, z: number) => water.depth(x, z) <= 0,
      },
    }),
  };
}

/** La place des sommets sur un côté, une rangée de plus à chaque bout. Autour de `focus`, ils se serrent. */
export function gridLine(size: number, resolution: number, focus?: { at: number; fine: number }): Float64Array {
  return Float64Array.from({ length: resolution + 2 }, (_, index) => {
    const u = ((index - 1) / (resolution - 1)) * 2 - 1;
    if (!focus) return (u * size) / 2;
    return (size / 2) * (focus.fine * u + (1 - focus.fine) * u ** 3) + focus.at * (1 - u * u);
  });
}

/** Un sol en relief, peint à ses sommets. `skip` laisse un trou : une maille dont le centre y tombe n’est pas dessinée. Un grand sol se calcule par bandes de rangées, que `joined` remet bout à bout. */
export function groundShape(ground: Ground, skip: Skip = () => false, { from, to }: Rows = { from: 0, to: ground.resolution }): GroundShape {
  const { resolution, size, height, paint, matter, focus } = ground;
  const xs = gridLine(size, resolution, focus && { at: focus.x, fine: focus.fine });
  const zs = gridLine(size, resolution, focus && { at: focus.z, fine: focus.fine });
  // Une rangée de plus de chaque côté : les pentes du bord se mesurent comme les autres.
  const wide = resolution + 2;
  const tall = to - from + 2;
  const heights = new Float32Array(tall * wide);
  for (let row = 0; row < tall; row += 1) for (let col = 0; col < wide; col += 1) heights[row * wide + col] = height(xs[col]!, zs[from + row]!);
  const read = (row: number, col: number): number => heights[(row - from + 1) * wide + col + 1]!;

  const vertices = new Float32Array((to - from) * resolution * VERTEX_STRIDE);
  const indices: number[] = [];
  for (let row = from; row < to; row += 1) {
    for (let col = 0; col < resolution; col += 1) {
      const [x, z] = [xs[col + 1]!, zs[row + 1]!];
      const slopeX = (read(row, col + 1) - read(row, col - 1)) / (xs[col + 2]! - xs[col]!);
      const slopeZ = (read(row + 1, col) - read(row - 1, col)) / (zs[row + 2]! - zs[row]!);
      const normal = unit([-slopeX, 1, -slopeZ]);
      const steep = 1 - normal[1];
      const { snow, stone, haze } = matter?.(x, z, steep) ?? { snow: 0, stone: 0, haze: 0 };
      const index = row * resolution + col;
      writeVertex(vertices, index - from * resolution, [x, read(row, col), z], normal, [snow, haze > 0 ? -haze : stone], linear(paint(x, z, steep)));
      if (row === resolution - 1 || col === resolution - 1 || skip((x + xs[col + 2]!) / 2, (z + zs[row + 2]!) / 2)) continue;
      const below = index + resolution;
      indices.push(index, below, index + 1, index + 1, below, below + 1);
    }
  }
  return { vertices, indices: new Uint32Array(indices) };
}

export function joined(bands: readonly GroundShape[]): GroundShape {
  const vertices = new Float32Array(bands.reduce((sum, band) => sum + band.vertices.length, 0));
  const indices = new Uint32Array(bands.reduce((sum, band) => sum + band.indices.length, 0));
  let [vertex, index] = [0, 0];
  for (const band of bands) {
    vertices.set(band.vertices, vertex);
    indices.set(band.indices, index);
    vertex += band.vertices.length;
    index += band.indices.length;
  }
  return { vertices, indices };
}

export function unit([x, y, z]: Triple): Triple {
  const length = Math.hypot(x, y, z) || 1;
  return [x / length, y / length, z / length];
}

export function writeVertex(
  vertices: Float32Array | number[],
  index: number,
  position: Triple,
  normal: Triple,
  [u, v]: readonly [number, number],
  color: Rgb
): void {
  // Le moteur range la texture en 3–4, avant la normale.
  const vertex = [...position, u, v, u, v, ...normal, 1, 0, 0, 0, 0, 1, ...color, 1];
  for (let at = 0; at < VERTEX_STRIDE; at += 1) vertices[index * VERTEX_STRIDE + at] = vertex[at]!;
}
