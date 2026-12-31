import { describe, expect, it } from 'vitest';
import { rehearsalFace } from '../../src/avatar/stage/rehearsalFace';
import { checkSharedSkeleton, DETAILED_BODIES, detailedBodyUrl } from '../../src/mocup/blockout/detailedBodies';
import { campModelUrls } from '../../src/mocup/blockout/modelPrefetch';
import { BODIES, readBody } from '../bodyFixtures';

describe('the two resolutions of a body', () => {
  it('asks for the close version only when there is one', () => {
    expect(detailedBodyUrl('corps-f-adulte', new Set(['corps-f-adulte']))).toBe('/models/gros-plan/corps-f-adulte.glb');
    expect(detailedBodyUrl('corps-h-adulte', new Set(['corps-f-adulte']))).toBeNull();
  });

  it('never makes the game wait for a close version', () => {
    expect(campModelUrls().filter((url) => url.includes('gros-plan'))).toEqual([]);
  });

  it('takes a body with the bones of the game, and eyes at the end', () => {
    const game = readBody('corps-f-adulte');
    expect(() => checkSharedSkeleton('corps-f-adulte', game, rehearsalFace('corps-f-adulte', game))).not.toThrow();
  });

  it('takes a body without eye bones when only the rehearsal face has them', () => {
    const game = readBody('corps-f-adulte');
    expect(() => checkSharedSkeleton('corps-f-adulte', rehearsalFace('corps-f-adulte', game), game)).not.toThrow();
  });

  it('refuses a body whose bones are in another order, and names the first one', () => {
    const game = readBody('corps-f-adulte');
    const jointIndices = [...game.jointIndices];
    [jointIndices[3], jointIndices[4]] = [jointIndices[4]!, jointIndices[3]!];
    const wrong = game.nodes[game.jointIndices[3]!]!.name;
    expect(() => checkSharedSkeleton('corps-f-adulte', game, { ...game, jointIndices })).toThrow(wrong);
  });

  it('only lists bodies of the game', () => {
    expect([...DETAILED_BODIES].filter((file) => !BODIES.includes(file))).toEqual([]);
  });
});
