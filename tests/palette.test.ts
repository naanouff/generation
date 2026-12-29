import { describe, expect, it } from 'vitest';
import { PALETTE } from '../src/mocup/palette';

describe('neolithic palette', () => {
  it('keeps frank greens, warm earth, clear sky, and orange fire', () => {
    const [gr, gg, gb] = PALETTE.grass;
    const [er, eg, eb] = PALETTE.earth;
    const [sr, sg, sb] = PALETTE.sky;
    const [fr, fg, fb] = PALETTE.fire;

    expect(gg).toBeGreaterThan(gr);
    expect(gg).toBeGreaterThan(gb);
    expect(er).toBeGreaterThan(eg);
    expect(eg).toBeGreaterThan(eb);
    expect(sb).toBeGreaterThan(sr);
    expect(sb).toBeGreaterThan(sg);
    expect(fr).toBeGreaterThan(fg);
    expect(fg).toBeGreaterThan(fb);
  });
});
