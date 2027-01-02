/** Retient la réponse du dernier point : la hauteur, la couleur et la matière d’un sol reposent la même question au même endroit. */
export function remembered<T>(answer: (x: number, z: number) => T): (x: number, z: number) => T {
  let [lastX, lastZ] = [Number.NaN, Number.NaN];
  let last: T;
  return (x, z) => {
    if (x !== lastX || z !== lastZ) {
      last = answer(x, z);
      [lastX, lastZ] = [x, z];
    }
    return last;
  };
}
