import { Mesh, type World } from '@naanouff/w3dts-core';
import { quat, vec3 } from 'gl-matrix';
import { refreshLimb } from '../../mocup/blockout/inhabitantIk';
import { LegBonesComponent } from '../../mocup/blockout/legBones';
import { pointOf, rotationOf, type Point } from './bodyPlay';
import { VERTEX_STRIDE, writeVertex, type Triple } from './groundShape';

/** L’os du pied de Tor quand la semelle est à plat, dans le repère du corps, et vers où pointe alors la botte. */
const FLAT = { turn: [-0.914, 0.204, 0.094, -0.338] as const, splay: -0.3 };
/** La semelle tient encore au talon : où, depuis la cheville, et de combien le bout peut pendre. En mètres et en radians. */
const HINGE: Point = [0, -0.062, -0.05];
export const SOLE = { length: 0.27, width: 0.112, thick: 0.017, hangs: 0.5 };
/** Où est le sol dans le repère du corps, avec l’épaisseur de la semelle : à plat, elle disparaît sous la botte. */
const GROUND = 0.045;

/** De combien la semelle s’ouvre, en radians : elle pend, mais le sol l’arrête. `clear` : la hauteur du bout de la botte. */
export const gapeAt = (clear: number): number => Math.min(SOLE.hangs, Math.asin(Math.min(1, Math.max(0, clear) / SOLE.length)));

/** La semelle décollée, sous la botte droite : c’est elle qui se pose au milieu de l’image. Après la marche. */
export function looseSole(world: World, entity: number): { at: Point; turn: quat } | null {
  const legs = world.getComponent(entity, LegBonesComponent);
  if (!legs) return null;
  refreshLimb(world, entity);
  const foot = legs.right[2];
  const flat = quat.normalize(quat.create(), FLAT.turn);
  const turn = quat.multiply(quat.create(), rotationOf(world, foot), quat.conjugate(flat, flat));
  const at = vec3.add(vec3.create(), pointOf(world, foot), vec3.transformQuat(vec3.create(), HINGE, turn));
  quat.rotateY(turn, turn, FLAT.splay);
  const ahead = vec3.transformQuat(vec3.create(), [0, 0, SOLE.length], turn);
  quat.rotateX(turn, turn, gapeAt(at[1] + ahead[1] - pointOf(world, entity)[1] - GROUND));
  return { at: [...at] as Point, turn };
}

const SLICES = 12;
/** La forme d’une semelle, du talon à la pointe : sa demi-largeur, en part de la plus grande. */
const OUTLINE = [0.55, 0.72, 0.74, 0.7, 0.66, 0.68, 0.78, 0.9, 0.99, 1, 0.92, 0.72, 0.3];

/** Une lame de cuir usée, du talon, à l’origine, vers +Z. Sa pointe s’effrange et se recourbe. */
export function createSoleMesh(): Mesh {
  const { length, width, thick } = SOLE;
  const edge = (slice: number, side: number, top: boolean): Triple => {
    const along = slice / SLICES;
    const frayed = slice > 8 ? 0.006 * Math.sin(slice * 5.1 + side * 2) : 0;
    return [side * OUTLINE[slice]! * (width / 2) + frayed, (top ? 0 : -thick) - 0.018 * Math.max(0, along - 0.5) ** 2 * 4, along * length + side * frayed];
  };
  const faces: { corners: (slice: number) => [Triple, Triple]; normal: Triple; color: Triple }[] = [
    { corners: (slice) => [edge(slice, -1, true), edge(slice, 1, true)], normal: [0, 1, 0], color: [0.075, 0.06, 0.045] },
    { corners: (slice) => [edge(slice, 1, false), edge(slice, -1, false)], normal: [0, -1, 0], color: [0.03, 0.024, 0.02] },
    { corners: (slice) => [edge(slice, 1, true), edge(slice, 1, false)], normal: [1, 0, 0], color: [0.13, 0.105, 0.08] },
    { corners: (slice) => [edge(slice, -1, false), edge(slice, -1, true)], normal: [-1, 0, 0], color: [0.13, 0.105, 0.08] },
  ];
  const vertices = new Float32Array(faces.length * (SLICES + 1) * 2 * VERTEX_STRIDE);
  const indices: number[] = [];
  faces.forEach(({ corners, normal, color }, face) => {
    for (let slice = 0; slice <= SLICES; slice += 1) {
      const first = (face * (SLICES + 1) + slice) * 2;
      corners(slice).forEach((corner, index) => writeVertex(vertices, first + index, corner, normal, [0, 0], color));
      if (slice < SLICES) indices.push(first, first + 2, first + 1, first + 1, first + 2, first + 3);
    }
  });
  return new Mesh(vertices, new Uint32Array(indices), 'loose-sole');
}
