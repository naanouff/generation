import { describe, expect, it } from 'vitest';
import { SLEEP_CLIP, workClipFor } from '../../src/gameView/inhabitantClip';

describe('inhabitant work clip mapping', () => {
  it('plays Pull_Radish on carrots, Collect_Object on berries, and Attack on wood', () => {
    expect(workClipFor({ activity: 'gathering', nodeKind: 'wild_carrot' })).toBe('Pull_Radish');
    expect(workClipFor({ activity: 'gathering', nodeKind: 'berry_bush' })).toBe('Collect_Object');
    expect(workClipFor({ activity: 'gathering', nodeKind: 'mushroom_patch' })).toBe('Collect_Object');
    expect(workClipFor({ activity: 'wood', nodeKind: 'broadleaf_tree' })).toBe('Attack');
    expect(workClipFor({ activity: 'wood', nodeKind: 'fir_tree' })).toBe('Attack');
  });

  it('lies down at night', () => {
    expect(workClipFor({ activity: 'sleep', nodeKind: null })).toBe(SLEEP_CLIP);
  });

  it('keeps stone, hunting, drying and building in Wait', () => {
    expect(workClipFor({ activity: 'stone', nodeKind: 'stone_boulder' })).toBeNull();
    expect(workClipFor({ activity: 'hunting', nodeKind: null })).toBeNull();
    expect(workClipFor({ activity: 'drying', nodeKind: null })).toBeNull();
    expect(workClipFor({ activity: 'building', nodeKind: null })).toBeNull();
    expect(workClipFor({ activity: 'idle', nodeKind: null })).toBeNull();
  });
});
