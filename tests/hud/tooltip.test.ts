import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { tooltipPosition } from '../../src/hud/tooltip';

const VIEWPORT = { width: 1000, height: 600 };
const TIP = { width: 100, height: 24 };

describe('tooltip', () => {
  it('sits centered above its target', () => {
    const target = { left: 400, right: 440, top: 500, bottom: 530 };
    expect(tooltipPosition(target, TIP, VIEWPORT)).toEqual({ left: 370, top: 468 });
  });

  it('goes below a target of the top bar, and stays inside the window at the edges', () => {
    expect(tooltipPosition({ left: 970, right: 995, top: 10, bottom: 40 }, TIP, VIEWPORT)).toEqual({ left: 892, top: 48 });
    expect(tooltipPosition({ left: 0, right: 20, top: 500, bottom: 530 }, TIP, VIEWPORT).left).toBe(8);
  });

  it('replaces every native tooltip of the page', () => {
    expect(readFileSync('index.html', 'utf8')).not.toMatch(/\stitle="/);
  });
});
