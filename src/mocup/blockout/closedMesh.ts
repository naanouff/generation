/** Position, normale, tangente, texture, couleur : la disposition des sommets du moteur. */
const STRIDE = 20;

/**
 * Un volume fermé, faces vers l’extérieur : d’en dehors, on n’en voit jamais l’intérieur.
 * Beaucoup de modèles demandent pourtant deux faces, et la carte graphique calcule alors ce dedans pour rien.
 */
export function isClosed(vertices: Float32Array, indices: ArrayLike<number>): boolean {
  const place = weld(vertices);
  const wide = place.length;
  const edges = new Map<number, number>();
  /** Chaque morceau séparé a son volume : un morceau retourné disparaîtrait. */
  const parent = Uint32Array.from({ length: wide }, (_, index) => index);
  const root = (point: number): number => {
    let at = point;
    while (parent[at] !== at) at = parent[at] = parent[parent[at]!]!;
    return at;
  };
  for (let at = 0; at + 2 < indices.length; at += 3) {
    const points = [place[indices[at]!]!, place[indices[at + 1]!]!, place[indices[at + 2]!]!] as const;
    for (let corner = 0; corner < 3; corner += 1) {
      const [from, to] = [points[corner]!, points[(corner + 1) % 3]!];
      if (from === to) continue;
      parent[root(from)] = root(to);
      // Chaque arête est parcourue autant de fois dans un sens que dans l’autre.
      const key = from < to ? from * wide + to : to * wide + from;
      edges.set(key, (edges.get(key) ?? 0) + (from < to ? 1 : -1));
    }
  }
  for (const balance of edges.values()) if (balance !== 0) return false;

  const volumes = new Map<number, number>();
  for (let at = 0; at + 2 < indices.length; at += 3) {
    const [a, b, c] = [indices[at]! * STRIDE, indices[at + 1]! * STRIDE, indices[at + 2]! * STRIDE];
    const v = vertices;
    const volume =
      v[a]! * (v[b + 1]! * v[c + 2]! - v[b + 2]! * v[c + 1]!) +
      v[a + 1]! * (v[b + 2]! * v[c]! - v[b]! * v[c + 2]!) +
      v[a + 2]! * (v[b]! * v[c + 1]! - v[b + 1]! * v[c]!);
    const piece = root(place[indices[at]!]!);
    volumes.set(piece, (volumes.get(piece) ?? 0) + volume);
  }
  return volumes.size > 0 && [...volumes.values()].every((volume) => volume > 0);
}

/** Pour chaque sommet, le premier sommet posé au même endroit : une couture de texture n’est pas un trou. */
export function weld(vertices: Float32Array): Uint32Array {
  const known = new Map<string, number>();
  return Uint32Array.from({ length: vertices.length / STRIDE }, (_, index) => {
    const at = index * STRIDE;
    const key = [0, 1, 2].map((axis) => Math.round(vertices[at + axis]! * 1e5)).join();
    const first = known.get(key) ?? index;
    known.set(key, first);
    return first;
  });
}
