import { describe, expect, it } from 'vitest';
import { openColony } from '../../src/game/kernel/runner';
import { createJournal } from '../../src/gameView/journal';
import { resumeText } from '../../src/hud/resumeChoice';

describe('resume choice', () => {
  it('says where the saved run stands', () => {
    const colony = { ...openColony(1), day: 12, hour: 15.5 };
    const read = { status: 'ready' as const, colony, journal: createJournal(colony).state(), trails: null };
    expect(resumeText(read)).toBe('Partie en cours : automne, an 1, jour 12, 15:30. 2 habitants.');
  });

  it('says why a save cannot be resumed', () => {
    expect(resumeText({ status: 'unreadable' })).toMatch(/ne peut pas être relue/);
  });

  it('asks nothing when there is no save', () => {
    expect(resumeText({ status: 'none' })).toBeNull();
  });
});
