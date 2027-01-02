import type { CinematicSet } from '../sets';
import { groundsOf, joined, type GroundKind, type GroundShape, type Rows } from './groundShape';

export type GroundJob = { set: string; kind: GroundKind; rows: Rows };
export type GroundWorker = Pick<Worker, 'postMessage' | 'terminate' | 'onmessage' | 'onerror'>;
/** Rend un maillage du décor, dès qu’il est prêt. */
export type Grounds = (set: string, kind: GroundKind) => Promise<GroundShape>;

/** Le moteur, la page et le navigateur gardent de la place. */
const MOST_WORKERS = 6;
/** Un grand sol se partage en bandes de cette hauteur, en rangées. */
const BAND = 75;

const hire = (): GroundWorker => new Worker(new URL('./groundWorker.ts', import.meta.url), { type: 'module' });

/** Calcule les sols des décors sur plusieurs cœurs, les plus longs d’abord, pendant que le reste se charge. */
export function startGrounds(sets: readonly CinematicSet[], open = hire, cores = navigator.hardwareConcurrency): Grounds {
  const waiting = sets
    .flatMap((set) => Object.entries(groundsOf(set)).map(([kind, { ground }]) => ({ set: set.name, kind: kind as GroundKind, resolution: ground.resolution })))
    .sort((a, b) => b.resolution - a.resolution)
    .flatMap(({ resolution, ...place }) => bandsOf(resolution).map((rows) => ({ ...place, rows })))
    .map((job) => {
      let settle!: { resolve: (shape: GroundShape) => void; reject: (reason: Error) => void };
      const shape = new Promise<GroundShape>((resolve, reject) => (settle = { resolve, reject }));
      // Une panne se signale à qui attend ce sol, pas avant.
      shape.catch(() => undefined);
      return { job, shape, ...settle };
    });
  const bands = new Map<string, Promise<GroundShape>[]>();
  for (const { job, shape } of waiting) {
    const key = `${job.set}/${job.kind}`;
    bands.set(key, [...(bands.get(key) ?? []), shape]);
  }

  const work = (worker: GroundWorker): void => {
    const next = waiting.shift();
    if (!next) return worker.terminate();
    worker.onmessage = ({ data }: MessageEvent<GroundShape>) => {
      next.resolve(data);
      work(worker);
    };
    worker.onerror = ({ message }) => {
      next.reject(new Error(`Le sol du décor ${next.job.set} ne se calcule pas : ${message}`));
      worker.terminate();
      if (waiting.length > 0) work(open());
    };
    worker.postMessage(next.job);
  };
  const workers = Math.max(1, Math.min(MOST_WORKERS, cores - 2, waiting.length));
  for (let count = 0; count < workers; count += 1) work(open());
  return async (set, kind) => {
    const shapes = bands.get(`${set}/${kind}`);
    if (!shapes) throw new Error(`Le décor ${set} n’a pas de « ${kind} ».`);
    return joined(await Promise.all(shapes));
  };
}

function bandsOf(resolution: number): Rows[] {
  return Array.from({ length: Math.ceil(resolution / BAND) }, (_, index) => ({ from: index * BAND, to: Math.min(resolution, (index + 1) * BAND) }));
}
