import { describe, expect, it } from 'vitest';
import { activityMark } from '../../src/gameView/activityMarks';

describe('activity marks', () => {
  it('gives each job a distinct readable colour, and hides idle or sleeping marks', () => {
    const gathering = activityMark('gathering');
    const hunting = activityMark('hunting');
    const wood = activityMark('wood');
    expect(gathering?.color).not.toEqual(hunting?.color);
    expect(hunting?.color).not.toEqual(wood?.color);
    expect(activityMark('drying')?.color).not.toEqual(activityMark('building')?.color);
    expect(wood?.color).not.toEqual(gathering?.color);
    expect(activityMark('idle')).toBeNull();
    expect(activityMark('sleep')).toBeNull();
    expect(activityMark('hidden')).toBeNull();
  });
});
