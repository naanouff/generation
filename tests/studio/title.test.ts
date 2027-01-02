import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CORE, LETTERS, MIDDLE_FLAME, OUTER_FLAME, STONES } from '../../src/cinematic/player/title/logoShapes';
import { embersAt, fireAt, flameAt, lettersAt, stoneAt } from '../../src/cinematic/player/title/titleMotion';

const FLAME = { start: 0.5, length: 1.6, sway: 0.03, period: 3 };

describe('the title that lights up', () => {
  it('draws the official logo, shape for shape', () => {
    const logo = readFileSync('public/brand/tison-logo.svg', 'utf8').replace(/\s+/g, ' ');
    // Le point du i est un cercle dans le logo ; le cœur y est un vide, un peu plus haut ici.
    for (const path of [...STONES.map((stone) => stone.path), OUTER_FLAME, MIDDLE_FLAME, ...LETTERS.filter((_, index) => index !== 1)]) expect(logo).toContain(path);
    expect(logo).toContain(CORE.slice(20, 200));
  });

  it('starts from nothing: stones first, then the fire, then the letters', () => {
    expect(stoneAt(0, 0).alpha).toBe(0);
    expect(stoneAt(0.3, 0).alpha).toBeGreaterThan(stoneAt(0.3, 1).alpha);
    expect(flameAt(0.5, FLAME).alpha).toBe(0);
    expect(lettersAt(1)).toMatchObject({ traced: 0, filled: 0, gleam: null });
    expect(embersAt(0.3).every(({ alpha }) => alpha === 0)).toBe(true);
  });

  it('ends on the whole logo, sharp, where only the fire still lives', () => {
    expect(lettersAt(5)).toEqual({ traced: 1, outline: 0, filled: 1, gleam: null });
    expect(fireAt(5)).toEqual({ alpha: 1, scale: 1, blur: 0, light: 1 });
    expect(STONES.every((_, index) => stoneAt(5, index).alpha === 1)).toBe(true);
    expect(flameAt(5, FLAME).tall).not.toBe(flameAt(5.5, FLAME).tall);
    expect(embersAt(5).some(({ alpha }) => alpha > 0.3)).toBe(true);
  });

  it('shows the same picture at the same moment, and never jumps', () => {
    expect(embersAt(3.3)).toEqual(embersAt(3.3));
    for (let into = 0; into < 7; into += 0.01) {
      const [now, next] = [flameAt(into, FLAME), flameAt(into + 0.01, FLAME)];
      expect(Math.abs(next.tall - now.tall), `${into}`).toBeLessThan(0.1);
    }
  });
});
