import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { openColony } from '../../src/game/kernel/runner';
import { createJournal } from '../../src/gameView/journal';
import { latestHighlights, runText } from '../../src/hud/homeScreen';

describe('home screen', () => {
  const colony = { ...openColony(1), day: 12, hour: 15.5 };
  const highlights = Array.from({ length: 40 }, (_, day) => ({ day, icon: 'sprout', title: `${day}`, text: '' }));
  const ready = { status: 'ready' as const, colony, journal: { ...createJournal(colony).state(), highlights }, trails: null };

  it('says where the saved run stands', () => {
    expect(runText(ready)).toBe('Automne, an 1 · 2 habitants');
  });

  it('says why a save cannot be resumed', () => {
    expect(runText({ status: 'unreadable' })).toMatch(/ne peut pas être relue/);
  });

  it('tells the latest highlights first, and nothing without a saved run', () => {
    const told = latestHighlights(ready);
    expect(told[0]!.day).toBe(39);
    expect(told).toHaveLength(30);
    expect(latestHighlights({ status: 'none' })).toEqual([]);
  });

  it('shows multiplayer without letting it be chosen', () => {
    const page = readFileSync('index.html', 'utf8');
    const [, panel] = /<section id="home-multiplayer"([\s\S]*?)<\/section>/.exec(page)!;
    expect(panel).toContain('Pas encore disponible');
    expect(panel).not.toMatch(/<button|<a /);
  });

  it('names the voices the song borrows', () => {
    const page = readFileSync('index.html', 'utf8');
    for (const credit of ['Vocal: CHiAKi (DiffSinger)', 'Guide Vocal: CHiAKi (DiffSinger)', 'wik_wav, Lem singing corpus, CC BY 4.0, voix modifiée']) expect(page).toContain(credit);
  });
});
