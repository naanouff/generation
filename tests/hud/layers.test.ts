import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const page = readFileSync('index.html', 'utf8');

describe('game hud layers', () => {
  it('draws the inhabitant marks under every panel', () => {
    const marks = /id="hud-agent-marks"\s+class="([^"]+)"/.exec(page)?.[1]?.split(' ');

    expect(marks).toContain('-z-10');
    expect(page.indexOf('id="hud-agent-marks"')).toBeLessThan(page.indexOf('id="hud-top"'));
  });
});
