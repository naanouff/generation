import { describe, expect, it } from 'vitest';
import { contactsBetween, gestureOf } from '../../src/impacts/gestures';
import { workClipFor } from '../../src/gameView/inhabitantClip';

const axe = (time: number) => ({ clip: 'coupe_arbre_hache', time, duration: 3.4 });

describe('the contacts of a gesture', () => {
  it('are told once, on the frame that passes them', () => {
    expect(contactsBetween('axe', axe(0.7), axe(0.74))).toEqual([]);
    expect(contactsBetween('axe', axe(0.74), axe(0.76))).toEqual([1]);
    expect(contactsBetween('axe', axe(0.76), axe(0.9))).toEqual([]);
  });

  it('are neither lost nor doubled over a whole turn, at any frame rate', () => {
    for (const step of [0.016, 0.066, 0.4]) {
      let told = 0;
      for (let at = 0; at < 34 - step / 2; at += step) told += contactsBetween('axe', axe(at % 3.4), axe((at + step) % 3.4)).length;
      expect(told).toBe(30);
    }
  });

  it('wait for a clip to be seen twice, and stay silent in pause', () => {
    expect(contactsBetween('axe', undefined, axe(0.8))).toEqual([]);
    expect(contactsBetween('axe', { clip: 'Walking', time: 0.1, duration: 1 }, axe(0.8))).toEqual([]);
    expect(contactsBetween('axe', axe(0.75), axe(0.75))).toEqual([]);
  });

  it('follow the clip the game plays for each trade', () => {
    const played = (activity: string, nodeKind: string | null = null) => gestureOf(activity, workClipFor({ activity, nodeKind, onSite: true })!);
    expect(played('wood', 'fir_tree')).toBe('axe');
    expect(played('stone', 'stone_boulder')).toBe('pick');
    expect(played('building')).toBe('mallet');
    expect(played('gathering', 'berry_bush')).toBe('pluck');
    expect(played('gathering', 'wild_carrot')).toBe('uproot');
    expect(played('water')).toBe('draw');
    expect(played('fishing')).toBe('hook');
    expect(played('sewing')).toBeNull();
    expect(gestureOf('wood', 'Walking')).toBeNull();
  });
});
