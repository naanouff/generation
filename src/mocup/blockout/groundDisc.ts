import { Mesh } from '@naanouff/w3dts-core';
import { sampleValleyHeight, type ValleyHeightfield } from './valleyHeight';

const RINGS = 8;
const SEGMENTS = 48;
/** Au-dessus de l’herbe : plus bas, chaque brin découperait le contour. */
const LIFT = 0.6;

/** Un rond posé sur le sol, en coordonnées du monde : il suit le relief, à hauteur de piquet. */
export function groundDiscMesh(
  field: ValleyHeightfield,
  { x, z, radius }: { x: number; z: number; radius: number }
): Mesh {
  const vertices: number[] = [];
  const indices: number[] = [];
  for (let ring = 0; ring <= RINGS; ring += 1) {
    for (let segment = 0; segment < SEGMENTS; segment += 1) {
      const angle = (segment / SEGMENTS) * Math.PI * 2;
      const px = x + Math.sin(angle) * radius * (ring / RINGS);
      const pz = z + Math.cos(angle) * radius * (ring / RINGS);
      vertices.push(px, sampleValleyHeight(field, px, pz) + LIFT, pz, 0, 0, 0, 0, 0, 1, 0, ...Array<number>(10).fill(0));
      if (ring === RINGS) continue;
      const inner = ring * SEGMENTS + segment;
      const next = ring * SEGMENTS + ((segment + 1) % SEGMENTS);
      indices.push(inner, inner + SEGMENTS, next, next, inner + SEGMENTS, next + SEGMENTS);
    }
  }
  return new Mesh(new Float32Array(vertices), new Uint32Array(indices), 'ground-disc');
}
