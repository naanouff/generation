import { describe, expect, it } from 'vitest';
import { inSight, looksSmall } from '../../src/cinematic/stage/crowdSight';

const camera = { eye: [0, 0, 0], target: [0, 0, -10], fov: 40 } as const;
const tree = (x: number, z: number, reach = 1) => ({ x, y: 0, z, reach });

describe('trees in sight', () => {
  it('keeps what the frame shows, the nearest first', () => {
    expect(inSight([tree(0, -50), tree(2, -10), tree(0, 30), tree(80, -20)], camera, 16 / 9)).toEqual([1, 0]);
  });

  it('keeps a tree whose foot is out of the frame but whose crown reaches it', () => {
    const edge = tree(12, -10);
    expect(inSight([edge], camera, 16 / 9)).toEqual([]);
    expect(inSight([{ ...edge, reach: 6 }], camera, 16 / 9)).toEqual([0]);
  });

  it('never drops a point of the frame, corners included', () => {
    const high = Math.tan((20 * Math.PI) / 180);
    const corners = [-1, 1].flatMap((side) => [-1, 1].map((up) => ({ x: side * high * (16 / 9) * 30, y: up * high * 30, z: -30, reach: 0 })));
    expect(inSight(corners, camera, 16 / 9)).toHaveLength(4);
  });
});

describe('small trees', () => {
  it('takes the light model far away only, and later through a long lens', () => {
    expect(looksSmall(tree(0, -10, 4), camera)).toBe(false);
    expect(looksSmall(tree(0, -150, 4), camera)).toBe(true);
    expect(looksSmall(tree(0, -150, 4), { ...camera, fov: 8 })).toBe(false);
  });
});
