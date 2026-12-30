import { describe, expect, it } from 'vitest';
import { createGiftReveal, riseAt } from '../src/mocup/scene/giftReveal';

describe('rise of a given workshop', () => {
  it('starts from the ground, overshoots a little, then settles', () => {
    expect(riseAt(0)).toBe(0);
    expect(Math.max(...[0.5, 0.6, 0.7, 0.8].map(riseAt))).toBeGreaterThan(1.02);
    expect(Math.max(...[0.5, 0.6, 0.7, 0.8].map(riseAt))).toBeLessThan(1.2);
    expect(riseAt(1)).toBe(1);
  });

  it('finds the workshops of a resumed game already standing', () => {
    const reveal = createGiftReveal();
    expect(reveal.share('hide_frame:0', 'hide_frame', 100)).toBe(1);
    reveal.settle();
    expect(reveal.share('hide_frame:0', 'hide_frame', 200)).toBe(1);
    expect(reveal.share('sewing_shelter:0', 'sewing_shelter', 200)).toBe(0);
    expect(reveal.share('sewing_shelter:0', 'sewing_shelter', 2000)).toBe(1);
  });

  it('leaves alone what the camp builds itself', () => {
    const reveal = createGiftReveal();
    reveal.settle();
    expect(reveal.share('hut:0', 'hut', 100)).toBe(1);
  });
});
