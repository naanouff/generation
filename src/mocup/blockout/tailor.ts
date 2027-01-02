import type { Mesh } from '@naanouff/w3dts-core';
import { shapeOffsets, type FormDeltas, type Shape } from '../../avatar/shape';
import { followSkin, gripSkin, restPositions, shiftPositions, type Grip } from './bodyShape';

/** Rend un maillage du corps, d’une tenue ou de leur silhouette, à la carrure demandée. */
export type Tailor = (mesh: Mesh, shape: Shape) => Mesh;

type Pattern = {
  /** Les maillages de peau : mêmes sommets, faces différentes. */
  readonly skins: readonly Mesh[];
  /** Les silhouettes : les sommets d’une peau, puis ceux d’une tenue. */
  readonly silhouettes: ReadonlyMap<Mesh, Mesh>;
};

/**
 * Le tailleur d’un corps. Un maillage se coud la première fois qu’une carrure le porte, puis se partage :
 * on ne garde que ce qui se voit. La carrure neutre rend le maillage d’origine.
 */
export function createTailor(deltas: FormDeltas, { skins, silhouettes }: Pattern, sew: (from: Mesh, vertices: Float32Array) => Mesh): Tailor {
  const rest = restPositions(skins[0]!.vertices);
  const grips = new Map<Mesh, Grip>();
  const sewn = new Map<Mesh, Map<Shape, Mesh>>();

  const moved = (mesh: Mesh, shape: Shape): Float32Array => {
    const skin = shapeOffsets(deltas, shape, rest.length);
    if (skins.includes(mesh)) return skin;
    const cloth = silhouettes.get(mesh);
    if (cloth) {
      const worn = moved(cloth, shape);
      const both = new Float32Array(skin.length + worn.length);
      both.set(skin);
      both.set(worn, skin.length);
      return both;
    }
    const grip = grips.get(mesh) ?? gripSkin(restPositions(mesh.vertices), rest);
    grips.set(mesh, grip);
    return followSkin(grip, skin);
  };

  return (mesh, shape) => {
    if (Object.values(shape).every((amount) => amount === 0)) return mesh;
    const known = sewn.get(mesh) ?? new Map<Shape, Mesh>();
    sewn.set(mesh, known);
    const fitted = known.get(shape) ?? sew(mesh, shiftPositions(mesh.vertices, moved(mesh, shape)));
    known.set(shape, fitted);
    return fitted;
  };
}
