import { describe, expect, it } from 'vitest';
import { activityMark } from '../../src/gameView/activityMarks';

describe('activity marks', () => {
  it('gives each job a distinct readable colour and Lucide icon, and hides idle or sleeping marks', () => {
    const gathering = activityMark('gathering');
    const hunting = activityMark('hunting');
    const wood = activityMark('wood');
    const stone = activityMark('stone');
    const drying = activityMark('drying');
    const building = activityMark('building');
    expect(gathering?.color).not.toEqual(hunting?.color);
    expect(hunting?.color).not.toEqual(wood?.color);
    expect(drying?.color).not.toEqual(building?.color);
    expect(wood?.color).not.toEqual(gathering?.color);
    expect(gathering?.icon).toBe('leaf');
    expect(hunting?.icon).toBe('crosshair');
    expect(wood?.icon).toBe('axe');
    expect(stone?.icon).toBe('mountain');
    expect(drying?.icon).toBe('wind');
    expect(building?.icon).toBe('hammer');
    const icons = [gathering, hunting, wood, stone, drying, building].map((mark) => mark?.icon);
    expect(new Set(icons).size).toBe(6);
    expect(activityMark('idle')).toBeNull();
    expect(activityMark('sleep')).toBeNull();
    expect(activityMark('hidden')).toBeNull();
  });
});
