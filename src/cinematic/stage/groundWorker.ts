import { CINEMATIC_SETS } from '../sets';
import type { GroundJob } from './groundCrew';
import { groundShape, groundsOf } from './groundShape';

self.addEventListener('message', ({ data: { set, kind, rows } }: MessageEvent<GroundJob>) => {
  const { ground, skip } = groundsOf(CINEMATIC_SETS[set]!)[kind]!;
  const shape = groundShape(ground, skip, rows);
  self.postMessage(shape, { transfer: [shape.vertices.buffer, shape.indices.buffer] });
});
