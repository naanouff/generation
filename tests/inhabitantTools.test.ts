import { vec3 } from 'gl-matrix';
import { describe, expect, it } from 'vitest';
import { toolFor } from '../src/mocup/blockout/inhabitantTools';
import { TOOL_GRIPS, type ToolName } from '../src/mocup/blockout/toolModels';

describe('inhabitant tools', () => {
  it('gives an axe to an assigned woodcutter and a basket to an assigned gatherer', () => {
    expect(
      toolFor({
        job: 'wood',
        body: 'corps-h-adolescent',
        activity: 'wood',
        visible: true,
      })
    ).toBe('axe');
    expect(
      toolFor({
        job: 'gathering',
        body: 'corps-f-adolescente',
        activity: 'gathering',
        visible: true,
      })
    ).toBe('basket');
    expect(
      toolFor({ job: 'hunting', body: 'corps-h-adulte', activity: 'hunting', visible: true })
    ).toBe('bow');
  });

  it('hands the polished axe to the woodcutters once the camp can polish stone', () => {
    const tool = (job: string) => toolFor({ job, body: 'corps-h-adulte', activity: job, visible: true, polished: true });
    expect(tool('wood')).toBe('polishedAxe');
    expect(tool('stone')).toBe('pick');
  });

  it('shows no tool for a child, a night sleeper, an idle inhabitant', () => {
    expect(
      toolFor({
        job: 'wood',
        body: 'corps-h-enfant',
        activity: 'idle',
        visible: true,
      })
    ).toBeNull();
    expect(
      toolFor({
        job: 'gathering',
        body: 'corps-f-adolescente',
        activity: 'sleep',
        visible: true,
      })
    ).toBeNull();
    expect(
      toolFor({
        job: null,
        body: 'corps-f-adulte',
        activity: 'idle',
        visible: true,
      })
    ).toBeNull();
  });

  it('gives every trade its own tool', () => {
    const toolOf = (job: string) => toolFor({ job, body: 'corps-h-adulte', activity: job, visible: true });
    expect(toolOf('stone')).toBe('pick');
    expect(toolOf('building')).toBe('mallet');
    expect(toolOf('water')).toBe('jar');
    expect(toolOf('fishing')).toBe('rod');
    expect(toolOf('scraping')).toBe('scraper');
    expect(toolOf('sewing')).toBe('needle');
    expect(toolOf('drying')).toBeNull();
  });
});

describe('tool grips', () => {
  const turned = (tool: ToolName, axis: [number, number, number]) =>
    vec3.transformQuat(vec3.create(), axis, TOOL_GRIPS[tool].rotation);

  it('runs a handle across the palm, with its edge on the finger side', () => {
    for (const tool of ['axe', 'polishedAxe', 'pick', 'mallet', 'rod', 'scraper', 'needle'] as const) {
      const handle = turned(tool, [0, 1, 0]);
      expect(handle[0]).toBeGreaterThan(0.7);
      expect(handle[2]).toBeGreaterThan(0.5);
      expect(turned(tool, [0, 0, 1])[1]).toBeGreaterThan(0.9);
    }
  });

  it('hangs the basket and the jar below a lowered hand', () => {
    for (const tool of ['basket', 'jar'] as const) {
      expect(turned(tool, [0, -1, 0])[1]).toBeCloseTo(1, 3);
    }
  });
});
