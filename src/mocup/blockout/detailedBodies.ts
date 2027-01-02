import { EYE_BONES } from '../../avatar/face';
import type { SkinnedGlbMesh } from './skinnedGlb';

/**
 * Les corps qui ont une version de gros plan, dans `public/models/gros-plan/`.
 * Le jeu ne la charge jamais : elle sert aux cut scenes et au studio d’avatar.
 */
export const DETAILED_BODIES: ReadonlySet<string> = new Set<string>([
  'corps-awa',
  'corps-tor',
  'corps-f-nu',
  'corps-h-nu',
  'corps-f-ancienne',
  'corps-h-ancien',
]);

export function detailedBodyUrl(file: string, detailed: ReadonlySet<string> = DETAILED_BODIES): string | null {
  return detailed.has(file) ? closeUrl(file) : null;
}

/** Où est la version de gros plan d’un modèle. */
export function closeUrl(file: string): string {
  return `/models/gros-plan/${file}.glb`;
}

/**
 * Les gestes et les tenues du jeu se posent tels quels sur le gros plan : les os du jeu doivent y être,
 * dans le même ordre. Des os en plus, comme les yeux, se rangent à la fin.
 */
export function checkSharedSkeleton(file: string, game: SkinnedGlbMesh, detailed: SkinnedGlbMesh): void {
  const eyes: readonly string[] = EYE_BONES;
  const bones = ({ nodes, jointIndices }: SkinnedGlbMesh) => jointIndices.map((node) => `${node} ${nodes[node]?.name}`);
  const shown = bones(detailed);
  // Le corps du jeu peut porter les yeux du visage d’essai : aucun geste ne s’en sert.
  const wrong = bones(game).findIndex(
    (bone, joint) => shown[joint] !== bone && !eyes.includes(game.nodes[game.jointIndices[joint]!]?.name ?? '')
  );
  if (wrong < 0) return;
  const name = game.nodes[game.jointIndices[wrong]!]?.name;
  throw new Error(`Le gros plan de ${file} n’a pas les os du jeu dans le même ordre, à partir de ${name}.`);
}
