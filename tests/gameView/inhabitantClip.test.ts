import { describe, expect, it } from 'vitest';
import { FISH_CLIP, SLEEP_CLIP, workClipFor } from '../../src/gameView/inhabitantClip';

describe('inhabitant work clip mapping', () => {
  it('pulls carrots out, and bends to pick anything else', () => {
    expect(workClipFor({ activity: 'gathering', nodeKind: 'wild_carrot' })).toBe('Pull_Radish');
    for (const nodeKind of ['berry_bush', 'mushroom_patch', 'nest']) {
      expect(workClipFor({ activity: 'gathering', nodeKind })).toBe('Collect_Object');
    }
  });

  it('chops trees, breaks stone and hammers on a site, each with its own gesture', () => {
    const clips = [
      workClipFor({ activity: 'wood', nodeKind: 'fir_tree' }),
      workClipFor({ activity: 'stone', nodeKind: 'stone_boulder' }),
      workClipFor({ activity: 'building', nodeKind: null, onSite: true }),
    ];
    expect(clips).toEqual(['coupe_arbre_hache', 'Heavy_Hammer_Swing', 'Attack']);
  });

  it('bends to draw water and to turn the drying food', () => {
    expect(workClipFor({ activity: 'water', nodeKind: null })).toBe('Collect_Object');
    expect(workClipFor({ activity: 'drying', nodeKind: null })).toBe('Collect_Object');
  });

  it('holds a rod over the water', () => {
    expect(workClipFor({ activity: 'fishing', nodeKind: null })).toBe(FISH_CLIP);
  });

  it('lies down at night', () => {
    expect(workClipFor({ activity: 'sleep', nodeKind: null })).toBe(SLEEP_CLIP);
  });

  it('strikes nothing when there is nothing to strike', () => {
    for (const activity of ['wood', 'stone', 'building', 'gathering', 'hunting', 'idle']) {
      expect(workClipFor({ activity, nodeKind: null })).toBeNull();
    }
  });
});
