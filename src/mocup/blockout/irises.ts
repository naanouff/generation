import type { SkinnedGlbMesh } from './skinnedGlb';

const VERTEX_FLOATS = 20;
/** Le vert et le bleu d’un sommet : où il est par rapport à l’iris, en rayons. Un modèle sans repère garde 1 et 1, hors du cercle. */
const ACROSS = 17;
const UP = 18;
/** Derrière la tête, rien ne doit croiser l’iris. */
const BEHIND = 1000;

type Iris = {
  /** Écart entre le nez et le centre de l’œil. */
  readonly x: number;
  readonly y: number;
  readonly radius: number;
};

/** Relevés sur chaque corps au repos, en mètres. La peinture ne dit pas ce qui est iris : souvent, il est presque noir. */
const IRISES: Readonly<Record<string, Iris>> = {
  'corps-h-adulte': { x: 0.0504, y: 1.6842, radius: 0.0175 },
  'corps-f-adulte': { x: 0.0571, y: 1.6775, radius: 0.0193 },
  'corps-h-adolescent': { x: 0.0619, y: 1.6187, radius: 0.0173 },
  'corps-f-adolescente': { x: 0.0571, y: 1.6712, radius: 0.0188 },
  'corps-h-enfant': { x: 0.1041, y: 1.4524, radius: 0.0386 },
  'corps-f-enfant': { x: 0.1013, y: 1.4681, radius: 0.0375 },
  'corps-h-ancien': { x: 0.0466, y: 1.6737, radius: 0.0105 },
  'corps-f-ancienne': { x: 0.0446, y: 1.7135, radius: 0.0105 },
  'corps-awa': { x: 0.0575, y: 1.6885, radius: 0.0188 },
  'corps-tor': { x: 0.0531, y: 1.699, radius: 0.0155 },
};

/** Dit au shader où sont les iris d’un corps. Le repère suit la peau : il tourne avec l’œil. */
export function markIrises(id: string, body: SkinnedGlbMesh): SkinnedGlbMesh {
  const iris = IRISES[id.replace(/-gros-plan$/, '')];
  if (!iris) return body;
  const vertices = body.vertices.slice();
  for (let at = 0; at < vertices.length; at += VERTEX_FLOATS) {
    const [x, y, z] = [vertices[at]!, vertices[at + 1]!, vertices[at + 2]!];
    vertices[at + ACROSS] = (Math.abs(x) - iris.x) / iris.radius;
    vertices[at + UP] = (y - iris.y) / iris.radius + (z < 0 ? BEHIND : 0);
  }
  return { ...body, vertices };
}
