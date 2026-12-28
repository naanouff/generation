import { describe, expect, it } from 'vitest';
import { isClickGesture, pickNearestProjected } from '../../src/mocup/scene/valleyPick';

describe('valley pick gestures', () => {
  it('treats a short pointer travel as a click, and a longer drag as an orbit', () => {
    expect(isClickGesture(2, 2)).toBe(true);
    expect(isClickGesture(12, 0)).toBe(false);
  });

  it('picks the nearest projected target inside the hit radius, and none on empty ground', () => {
    const hit = pickNearestProjected(
      { x: 100, y: 80 },
      [
        { id: 'hut:0', x: 104, y: 82 },
        { id: 'fire', x: 180, y: 90 },
      ],
      18
    );
    expect(hit).toBe('hut:0');
    expect(
      pickNearestProjected({ x: 10, y: 10 }, [{ id: 'fire', x: 180, y: 90 }], 18)
    ).toBeNull();
  });

  it('selects a hut when the click lands on its roof, beyond the old center radius', () => {
    const hit = pickNearestProjected(
      { x: 100, y: 40 },
      [
        {
          id: 'hut:0',
          x: 100,
          y: 80,
          box: { minX: 70, minY: 30, maxX: 130, maxY: 110 },
        },
        { id: 'fire', x: 180, y: 90 },
      ]
    );
    expect(hit).toBe('hut:0');
  });

  it('selects a resource node when the click lands on its body, beyond the old center radius', () => {
    const hit = pickNearestProjected(
      { x: 100, y: 40 },
      [
        {
          id: 'node:wild_carrot:0',
          x: 100,
          y: 80,
          box: { minX: 78, minY: 36, maxX: 122, maxY: 96 },
        },
        { id: 'fire', x: 180, y: 90 },
      ]
    );
    expect(hit).toBe('node:wild_carrot:0');
  });

  it('keeps an inhabitant selectable in front of a hut', () => {
    const hit = pickNearestProjected(
      { x: 108, y: 100 },
      [
        { id: 'agent:awa', x: 110, y: 102 },
        {
          id: 'hut:0',
          x: 100,
          y: 80,
          box: { minX: 70, minY: 30, maxX: 130, maxY: 110 },
        },
      ]
    );
    expect(hit).toBe('agent:awa');
  });
});
