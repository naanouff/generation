import { describe, expect, it } from 'vitest';
import type { CinematicSet } from '../../src/cinematic/sets';
import { startGrounds, type GroundJob, type GroundWorker } from '../../src/cinematic/stage/groundCrew';
import { groundShape, joined, type GroundShape } from '../../src/cinematic/stage/groundShape';

const set = (name: string, resolution: number): CinematicSet => ({
  name,
  label: name,
  island: { size: 1, resolution, height: () => 0, paint: () => [0, 0, 0], props: [] },
});
const SHAPE: GroundShape = { vertices: new Float32Array(1), indices: new Uint32Array(1) };

function crew() {
  const workers: { jobs: GroundJob[]; ended: boolean; worker: GroundWorker }[] = [];
  const open = (): GroundWorker => {
    const entry = { jobs: [] as GroundJob[], ended: false, worker: null as unknown as GroundWorker };
    entry.worker = {
      postMessage: (job: GroundJob) => void entry.jobs.push(job),
      terminate: () => void (entry.ended = true),
      onmessage: null,
      onerror: null,
    } as GroundWorker;
    workers.push(entry);
    return entry.worker;
  };
  const answer = (index: number): void => (workers[index]!.worker.onmessage as (event: unknown) => void)({ data: SHAPE });
  const fail = (index: number): void => (workers[index]!.worker.onerror as (event: unknown) => void)({ message: 'panne' });
  return { workers, open, answer, fail };
}

describe('ground crew', () => {
  it('starts with the longest grounds, then hands out the next ones and lets its workers go', async () => {
    const { workers, open, answer } = crew();
    const grounds = startGrounds([set('small', 10), set('large', 70), set('middle', 50)], open, 4);
    expect(workers.map(({ jobs }) => jobs[0]!.set)).toEqual(['large', 'middle']);
    answer(0);
    expect(workers[0]!.jobs.map((job) => job.set)).toEqual(['large', 'small']);
    await expect(grounds('large', 'ground')).resolves.toEqual(SHAPE);
    answer(0);
    answer(1);
    expect(workers.every(({ ended }) => ended)).toBe(true);
  });

  it('shares a large ground out in bands that join without a seam', () => {
    const { workers, open } = crew();
    startGrounds([set('huge', 200)], open, 8);
    expect(workers.map(({ jobs }) => jobs[0]!.rows)).toEqual([{ from: 0, to: 75 }, { from: 75, to: 150 }, { from: 150, to: 200 }]);

    const ground = { size: 6, resolution: 7, height: (x: number, z: number) => Math.sin(x) * z, paint: (x: number) => [Math.abs(x) / 3, 0.2, 0.4] as const };
    const hole = (x: number, z: number): boolean => Math.hypot(x, z) < 1;
    const bands = [{ from: 0, to: 3 }, { from: 3, to: 7 }].map((rows) => groundShape(ground, hole, rows));
    expect(joined(bands)).toEqual(groundShape(ground, hole));
  });

  it('tells which ground failed and still computes the others', async () => {
    const { workers, open, answer, fail } = crew();
    const grounds = startGrounds([set('large', 70), set('small', 10)], open, 1);
    fail(0);
    await expect(grounds('large', 'ground')).rejects.toThrow('large');
    answer(1);
    await expect(grounds('small', 'ground')).resolves.toEqual(SHAPE);
    expect(workers[0]!.ended).toBe(true);
  });
});
