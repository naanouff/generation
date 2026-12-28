import { beforeEach, describe, expect, it } from 'vitest';
import { sampleGroundColor } from '../src/mocup/blockout/groundColor';
import { resetGroundWear, stampGroundWearSegment } from '../src/mocup/blockout/groundWear';
import { PALETTE } from '../src/mocup/palette';

const RUN = { deltaTime: 1 / 60, paused: false, pace: 1 };

describe('valley ground color', () => {
  beforeEach(() => {
    resetGroundWear();
  });

  it('paints the camp center as earth', () => {
    const camp = sampleGroundColor(0, 0);
    const grass = sampleGroundColor(18, 18);

    expect(distance(camp, PALETTE.earth)).toBeLessThan(0.06);
    expect(distance(camp, PALETTE.earth)).toBeLessThan(distance(camp, grass));
    expect(camp[0]).toBeGreaterThan(camp[1]);
  });

  it('paints a meadow far from the camp and the river as olive grass', () => {
    const [r, g, b] = sampleGroundColor(18, 18);

    expect(g).toBeGreaterThan(r);
    expect(g).toBeGreaterThan(b);
    expect(r / g).toBeGreaterThan(0.52);
  });

  it('varies meadow grass in readable patches instead of a single flat green', () => {
    const greens: number[] = [];

    for (let z = 12; z <= 24; z += 2) {
      for (let x = 12; x <= 24; x += 2) {
        greens.push(sampleGroundColor(x, z)[1]);
      }
    }

    expect(Math.max(...greens) - Math.min(...greens)).toBeGreaterThan(0.06);
  });

  it('paints the river bank as sand or earth rather than plateau grass', () => {
    const bank = sampleGroundColor(-6.7, 0);
    const grass = sampleGroundColor(18, 18);

    expect(bank[0]).toBeGreaterThan(grass[0] + 0.08);
    expect(bank[0]).toBeGreaterThan(bank[2]);
  });

  it('keeps the sand bank as a thin strip along the water', () => {
    const inland = sampleGroundColor(-15.2, 0);
    const grass = sampleGroundColor(18, 18);

    expect(inland[1]).toBeGreaterThan(inland[0]);
    expect(distance(inland, grass)).toBeLessThan(distance(inland, PALETTE.sand));
  });

  it('keeps the meadow green where no inhabitant has walked yet', () => {
    const meadow = sampleGroundColor(12, 8);

    expect(meadow[1]).toBeGreaterThan(meadow[0]);
  });

  it('paints a worn passage as earth, darker than the camp floor', () => {
    wearPath(10, 8, 14, 8);
    const path = sampleGroundColor(12, 8);
    const camp = sampleGroundColor(0, 0);

    expect(path[0]).toBeLessThan(PALETTE.earth[0] - 0.04);
    expect(path[1]).toBeLessThan(PALETTE.earth[1] - 0.03);
    expect(path[0]).toBeGreaterThan(path[1]);
    expect(path[0]).toBeLessThan(camp[0]);
  });

  it('keeps the path edge frank instead of a wide dirt wash', () => {
    wearPath(10, 8, 14, 8);
    const path = sampleGroundColor(12, 8);
    const beside = sampleGroundColor(12, 9.35);

    expect(path[0]).toBeGreaterThan(path[1]);
    expect(beside[1]).toBeGreaterThan(beside[0]);
  });

  it('keeps the bank edge frank along the water', () => {
    const bank = sampleGroundColor(-11.3, 0);
    const inland = sampleGroundColor(-12.8, 0);

    expect(bank[0]).toBeGreaterThan(bank[2]);
    expect(inland[1]).toBeGreaterThan(inland[0]);
  });

  it('opens grass bays in the clearing instead of a painted disc', () => {
    const shelter = sampleGroundColor(-4.2, -2.4);
    const bay = sampleGroundColor(0, -6);

    expect(shelter[0]).toBeGreaterThan(shelter[1]);
    expect(distance(shelter, PALETTE.grass)).toBeGreaterThan(0.12);
    expect(bay[1]).toBeGreaterThan(bay[0]);
    expect(distance(bay, PALETTE.grass)).toBeLessThan(distance(bay, PALETTE.earth));
  });

  it('widens packed dirt near the fire compared with a mid-path station', () => {
    wearPath(-2.4, 0.2, -1.2, 0.2);
    const nearFire = dirtWidth(-1.8, 0.2, 0, 1);
    resetGroundWear();
    wearPath(11.2, 8, 12.4, 8);
    const midPath = dirtWidth(11.8, 8, 0, 1);

    expect(nearFire).toBeGreaterThan(midPath + 0.08);
  });

  it('mottles camp earth instead of a single flat fill', () => {
    const reds: number[] = [];

    for (const [x, z] of [
      [-1.6, -1.4],
      [1.8, -1.2],
      [-2.2, 0.8],
      [2.0, 0.6],
      [0.4, -2.4],
      [-0.6, 2.6],
    ] as const) {
      reds.push(sampleGroundColor(x, z)[0]);
    }

    expect(Math.max(...reds) - Math.min(...reds)).toBeGreaterThan(0.035);
  });

  it('varies river-bank width along the water', () => {
    const reaches = [-8, 0, 10, 18].map((z) => bankReach(z));

    expect(Math.max(...reaches) - Math.min(...reaches)).toBeGreaterThan(0.35);
  });

  it('paints meadow grass as thresholded patches rather than a smooth wash', () => {
    let jumps = 0;
    let dark = 0;
    let light = 0;

    for (let x = 12; x <= 23; x += 1) {
      const here = sampleGroundColor(x, 18)[1];
      const next = sampleGroundColor(x + 1, 18)[1];
      if (Math.abs(here - next) > 0.035) jumps += 1;
      if (here < 0.32) dark += 1;
      if (here > 0.36) light += 1;
    }

    expect(jumps).toBeGreaterThan(3);
    expect(dark).toBeGreaterThan(1);
    expect(light).toBeGreaterThan(1);
  });

  it('keeps grass taches inside the clearing instead of a filled earth pad', () => {
    const fire = sampleGroundColor(0, 0);
    let grassTaches = 0;

    for (const [x, z] of [
      [-1.8, -1.6],
      [1.6, -2.0],
      [-2.4, 1.4],
      [2.2, 1.2],
      [0.8, 2.4],
      [-0.4, -2.8],
      [3.0, 0.2],
      [-3.2, -0.8],
    ] as const) {
      const color = sampleGroundColor(x, z);
      if (color[1] > color[0]) grassTaches += 1;
    }

    expect(fire[0]).toBeGreaterThan(fire[1]);
    expect(grassTaches).toBeGreaterThan(1);
  });

  it('wears a path as a chain of taches instead of a continuous ribbon', () => {
    wearPath(10, 8, 16, 8);
    const worn: number[] = [];

    for (const x of [10.4, 11.2, 12.0, 12.8, 13.6, 14.4, 15.2]) {
      worn.push(sampleGroundColor(x, 8)[0]);
    }

    expect(Math.max(...worn) - Math.min(...worn)).toBeGreaterThan(0.02);
    expect(Math.min(...worn)).toBeLessThan(PALETTE.earth[0] - 0.03);
  });
});

function wearPath(fromX: number, fromZ: number, toX: number, toZ: number): void {
  for (let pass = 0; pass < 14; pass += 1) {
    stampGroundWearSegment(fromX, fromZ, toX, toZ, RUN);
  }
}

function dirtWidth(x: number, z: number, nx: number, nz: number): number {
  const length = Math.hypot(nx, nz) || 1;
  const ux = nx / length;
  const uz = nz / length;
  let width = 0;
  for (let t = 0; t <= 1.3; t += 0.04) {
    const color = sampleGroundColor(x + ux * t, z + uz * t);
    if (color[0] < PALETTE.earth[0] - 0.05 && color[0] > color[1]) width = t;
    else break;
  }
  return width;
}

function bankReach(z: number): number {
  const riverX = riverCenterX(z);
  let reach = 0;
  for (let inland = 2.2; inland <= 4.6; inland += 0.05) {
    const color = sampleGroundColor(riverX - inland, z);
    if (color[0] > color[1]) reach = inland;
  }
  return reach;
}

function riverCenterX(z: number): number {
  let bestX = -9;
  let bestDist = Number.POSITIVE_INFINITY;
  const spline = [
    [-10, -36],
    [-13, -22],
    [-11, -10],
    [-9, 0],
    [-11, 12],
    [-7, 24],
    [-3, 36],
  ] as const;

  for (let i = 0; i < spline.length - 1; i += 1) {
    const a = spline[i];
    const b = spline[i + 1];
    if (!a || !b) continue;
    const abz = b[1] - a[1];
    const t = abz === 0 ? 0 : Math.max(0, Math.min(1, (z - a[1]) / abz));
    const x = a[0] + (b[0] - a[0]) * t;
    const dist = Math.abs(z - (a[1] + abz * t));
    if (dist < bestDist) {
      bestDist = dist;
      bestX = x;
    }
  }

  return bestX;
}

function distance(
  a: readonly [number, number, number],
  b: readonly [number, number, number]
): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}
