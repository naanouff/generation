import { Mesh } from '@naanouff/w3dts-core';
import { blend, linear, mix, roughNoise, seeded, smoothstep, type Pelt, type Rgb } from '../sets/kit';
import { VERTEX_STRIDE, writeVertex, type Triple } from './islandMesh';

type Ground = (x: number, z: number) => number;

const HAIRS = 26000;
const HAIR = { length: 0.055, width: 0.0045, rise: 0.016 };
/** Épaisseur du cuir et de son duvet, sous les poils. */
const THICK = 0.035;
const CELL = 0.03;

/** Les membres d’une peau étendue : départ, arrivée, largeurs. La bête est couchée le long de x, la tête vers +x, longue de 1. */
const LIMBS: ReadonlyArray<readonly [number, number, number, number, number, number]> = [
  [-0.26, 0, 0.24, 0, 0.19, 0.17],
  [0.2, 0, 0.46, 0.02, 0.13, 0.06],
  [0.2, 0.1, 0.35, 0.36, 0.085, 0.04],
  [0.2, -0.1, 0.33, -0.35, 0.085, 0.04],
  [-0.28, 0.1, -0.44, 0.35, 0.095, 0.04],
  [-0.28, -0.1, -0.42, -0.36, 0.095, 0.04],
  [-0.36, 0, -0.62, 0.05, 0.06, 0.02],
];

/** À quelle distance du bord se trouve un point de la peau, dans sa longueur : positif dedans. */
export function peltDepth(x: number, z: number): number {
  let depth = -1;
  for (const [ax, az, bx, bz, from, to] of LIMBS) {
    const [dx, dz] = [bx - ax, bz - az];
    const along = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    depth = Math.max(depth, mix(from, to, along) - Math.hypot(x - ax - dx * along, z - az - dz * along));
  }
  return depth + 0.03 * (roughNoise(x * 9 + 3, z * 9) - 0.5);
}

/** Une peau de bête au sol : un cuir bombé, couvert de poils couchés du dos vers les bords. */
export function peltMesh(name: string, pelt: Pelt, ground: Ground): Mesh {
  const { length } = pelt;
  const [cos, sin] = [Math.cos(pelt.yaw), Math.sin(pelt.yaw)];
  const place = (x: number, z: number, lift: number): Triple => {
    const [wx, wz] = [pelt.x + (x * cos + z * sin) * length, pelt.z + (z * cos - x * sin) * length];
    return [wx, ground(wx, wz) + lift, wz];
  };
  const turn = ([x, y, z]: Triple): Triple => {
    const size = Math.hypot(x, y, z) || 1;
    return [(x * cos + z * sin) / size, y / size, (z * cos - x * sin) / size];
  };
  const puff = (x: number, z: number): number => THICK * smoothstep(0, 0.06, peltDepth(x, z)) * (0.75 + 0.5 * roughNoise(x * 6, z * 6));
  const shade = (x: number, z: number, tone: number): Rgb => {
    const back = smoothstep(0.05, 0.16, peltDepth(x, z));
    return blend(blend(pelt.edge, pelt.back, back * 0.9), pelt.edge, tone * 0.35);
  };

  const vertices: number[] = [];
  const indices: number[] = [];
  const add = (at: Triple, normal: Triple, color: Rgb): number => {
    const index = vertices.length / VERTEX_STRIDE;
    writeVertex(vertices, index, at, normal, [0, 0], linear(color));
    return index;
  };

  const step = CELL / length;
  const cells = Math.ceil(1.4 / step);
  for (let row = 0; row < cells; row += 1) {
    for (let col = 0; col < cells; col += 1) {
      const [x, z] = [-0.7 + col * step, -0.7 + row * step];
      if (peltDepth(x + step / 2, z + step / 2) < 0.012) continue;
      const [a, b, c, d] = ([[x, z], [x + step, z], [x, z + step], [x + step, z + step]] as const).map(([px, pz]) =>
        add(place(px, pz, puff(px, pz) + 0.004), [0, 1, 0], blend(shade(px, pz, 0), [0.1, 0.07, 0.05], 0.45))
      ) as [number, number, number, number];
      indices.push(a, c, b, b, c, d);
    }
  }

  const random = seeded(pelt.seed);
  for (let grown = 0, tries = 0; grown < HAIRS && tries < HAIRS * 8; tries += 1) {
    const [x, z] = [mix(-0.68, 0.55, random()), mix(-0.45, 0.45, random())];
    if (peltDepth(x, z) < 0.004) continue;
    grown += 1;
    // Le poil part de l’échine, vers l’arrière et vers le flanc. Il se couche par mèches.
    const lock = (roughNoise(x * 14 + 2, z * 14) - 0.5) * 3 + (random() - 0.5) * 0.7;
    const heading = Math.atan2(z * 5, -1 + Math.min(0.7, Math.abs(z) * 2)) + lock;
    const [hx, hz] = [Math.cos(heading), Math.sin(heading)];
    const long = (HAIR.length * mix(0.7, 1.35, random())) / length;
    const wide = HAIR.width / length;
    const root = puff(x, z);
    const color = shade(x, z, random());
    const normal = turn([hx * 0.35 + (random() - 0.5) * 0.5, 1, hz * 0.35 + (random() - 0.5) * 0.5]);
    const left = add(place(x - hz * wide, z + hx * wide, root), normal, blend(color, [0.08, 0.05, 0.03], 0.35));
    const right = add(place(x + hz * wide, z - hx * wide, root), normal, blend(color, [0.08, 0.05, 0.03], 0.35));
    const tip = add(place(x + hx * long, z + hz * long, Math.max(0.006, puff(x + hx * long, z + hz * long)) + HAIR.rise * random()), normal, blend(color, [1, 0.95, 0.85], 0.18));
    indices.push(left, right, tip);
  }
  return new Mesh(new Float32Array(vertices), new Uint32Array(indices), name);
}
