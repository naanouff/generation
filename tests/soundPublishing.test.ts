import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { HOME_SOUNDS } from '../src/hud/homeSound';
import { campModelUrls } from '../src/mocup/blockout/modelPrefetch';
import { WORK_SOUNDS } from '../src/impacts/workTakes';
import { playedSounds, sortSounds } from '../src/soundPublishing';

const intro = readFileSync('cinematics/intro.sequence.json', 'utf8');

describe('the sounds of the published game', () => {
  it('are those of the home screen and of the cut scenes', () => {
    const played = playedSounds([intro]);
    for (const file of [...HOME_SOUNDS, ...WORK_SOUNDS, 'intro.opus', 'tor-un-autre-hiver.opus']) expect(played).toContain(file);
    expect([...played].every((file) => file.endsWith('.opus'))).toBe(true);
  });

  it('leave the others at home, pack those of the bank, and tell which are missing', () => {
    const present = ['a.opus', 'b.opus', 'banque-foyer.opus', 'banque-pluie.opus', 'banque-galet-1.opus', 'banque-oubli.opus'];
    expect(sortSounds(present, new Set(['b.opus', 'c.opus', 'banque-foyer.opus', 'banque-pluie.opus', 'banque-galet-1.opus']))).toEqual({
      single: ['b.opus'],
      packs: { accueil: ['banque-foyer.opus'], travail: ['banque-galet-1.opus'], scenes: ['banque-pluie.opus'] },
      missing: ['c.opus'],
    });
  });

  it('never make a resumed game read what belongs to the intro', () => {
    expect(campModelUrls().filter((url) => url.includes('/gros-plan/'))).toEqual([]);
    expect(HOME_SOUNDS).not.toContain('intro.opus');
  });
});
