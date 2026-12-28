import { describe, expect, it } from 'vitest';
import { toolFor } from '../src/mocup/blockout/inhabitantTools';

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

  it('shows no tool for a child, a night sleeper, an idle inhabitant, or a stone worker', () => {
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
    expect(
      toolFor({
        job: 'stone',
        body: 'corps-h-adulte',
        activity: 'stone',
        visible: true,
      })
    ).toBeNull();
  });
});
