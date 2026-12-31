import { describe, expect, it } from 'vitest';
import { avatarOf, CAST, eyeTint, hairTint, skinTint, statureScale, STATURE_SPAN } from '../../src/avatar/avatar';
import { PLAIN_AVATAR } from '../../src/avatar/traits';

const awa = { id: 'awa', parents: null };
const tor = { id: 'tor', parents: null };
const child = (index: number) => ({ id: `born:${index}`, parents: { mother: 'awa', father: 'tor' } });
const stranger = (index: number) => ({ id: `visitor:${index}`, parents: null });

describe('avatars', () => {
  it('keeps Awa and Tor as the author cast them, whatever the game', () => {
    for (const seed of [1, 2, 99]) {
      expect(avatarOf(awa, [awa, tor], seed)).toBe(CAST.get('awa')!.avatar);
      expect(avatarOf(tor, [awa, tor], seed)).toBe(CAST.get('tor')!.avatar);
    }
  });

  it('leaves the paint alone when every trait is zero', () => {
    expect(skinTint(PLAIN_AVATAR)).toEqual([1, 1, 1]);
    expect(hairTint(PLAIN_AVATAR)).toEqual([1, 1, 1]);
    expect(statureScale(PLAIN_AVATAR)).toBe(1);
    expect(eyeTint(PLAIN_AVATAR)[3]).toBe(0);
  });

  it('goes from dark brown eyes to blue ones', () => {
    const [dark, green, blue] = [-1, 0.5, 1].map((eyes) => eyeTint({ ...PLAIN_AVATAR, eyes }));
    expect(dark![0]).toBeGreaterThan(dark![2]);
    expect(green![1]).toBeGreaterThan(Math.max(green![0], green![2]));
    expect(blue![2]).toBeGreaterThan(2 * blue![0]);
    for (const tint of [dark, green, blue]) expect(tint![3]).toBe(1);
  });

  it('gives the same person the same avatar each time the game is opened', () => {
    const people = [awa, tor, child(2)];
    expect(avatarOf(child(2), people, 7)).toEqual(avatarOf(child(2), people, 7));
    expect(avatarOf(child(2), people, 7)).not.toEqual(avatarOf(child(2), people, 8));
  });

  it('never draws two people alike in a large camp', () => {
    const people = [awa, tor, ...Array.from({ length: 50 }, (_, index) => child(index)), ...Array.from({ length: 50 }, (_, index) => stranger(index))];
    const seen = people.slice(2).map((person) => JSON.stringify(avatarOf(person, people, 3)));
    expect(new Set(seen).size).toBe(100);
  });

  it('makes children look like their parents more than strangers do', () => {
    const distance = (person: ReturnType<typeof child> | ReturnType<typeof stranger>) =>
      Math.abs(avatarOf(person, [awa, tor], 5).skin - CAST.get('awa')!.avatar.skin);
    const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;
    const indexes = Array.from({ length: 200 }, (_, index) => index);
    expect(mean(indexes.map((index) => distance(child(index))))).toBeLessThan(mean(indexes.map((index) => distance(stranger(index)))) / 2);
  });

  it('keeps every trait within its bounds, over many generations', () => {
    const people: { id: string; parents: { mother: string; father: string } | null }[] = [stranger(0), stranger(1)];
    for (let index = 2; index < 40; index += 1) {
      people.push({ id: `born:${index}`, parents: { mother: people[index - 1]!.id, father: people[index - 2]!.id } });
    }
    for (const person of people) {
      const avatar = avatarOf(person, people, 11);
      for (const trait of ['skin', 'hair', 'eyes', 'stature'] as const) expect(Math.abs(avatar[trait])).toBeLessThanOrEqual(1);
      expect(avatar.red).toBeGreaterThanOrEqual(0);
      expect(avatar.red).toBeLessThanOrEqual(1);
      expect(Math.abs(statureScale(avatar) - 1)).toBeLessThanOrEqual(STATURE_SPAN + 1e-9);
    }
  });
});
