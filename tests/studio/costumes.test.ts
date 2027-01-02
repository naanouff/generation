import { describe, expect, it } from 'vitest';
import { ACTOR_IDS, type ActorId } from '../../src/cinematic/sequence';
import { ACTOR_BODIES } from '../../src/cinematic/stage/actors';
import { COSTUMES, dressOf } from '../../src/cinematic/stage/costumes';
import type { SkinnedGlbMesh } from '../../src/mocup/blockout/skinnedGlb';
import { readBody } from '../bodyFixtures';

const bones = ({ nodes, jointIndices }: SkinnedGlbMesh) => jointIndices.map((node) => `${node} ${nodes[node]?.name}`);

describe('the costumes of the intro', () => {
  it.each(ACTOR_IDS as readonly ActorId[])('keeps the bones of the game in the same order for %s', (id) => {
    expect(bones(readBody(COSTUMES[id]))).toEqual(bones(readBody(ACTOR_BODIES[id])));
  });

  it('shows the outfit chosen in the avatar studio, never the painted face, unless asked', () => {
    const dressed = (['winter', 'summer', 'travel'] as const).map((outfit) => dressOf({ body: 'corps-tor', outfit }, false, 'winter'));
    expect(dressed).toEqual(['winter', 'summer', 'travel']);
    expect(dressOf({ body: 'corps-awa', outfit: 'summer' }, true, 'winter')).toBe('everyday');
  });

  it('dresses for the season whoever has no outfit yet', () => {
    expect(dressOf({ body: 'corps-awa', outfit: 'bare' }, false, 'winter')).toBe('winter');
    expect(dressOf({ body: 'corps-awa', outfit: 'bare' }, false, 'summer')).toBe('travel');
  });
});
