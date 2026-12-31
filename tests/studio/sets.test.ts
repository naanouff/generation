import { describe, expect, it } from 'vitest';
import { CINEMATIC_SETS, cinematicSet, setGroundAt } from '../../src/cinematic/sets';

describe('cinematic sets', () => {
  it('names every set of the intro', () => {
    expect(Object.keys(CINEMATIC_SETS).sort()).toEqual(
      ['combe', 'forest-dusk', 'hut-interior', 'mountain-camp', 'overlook', 'path', 'riverbank', 'torrent-slope'].sort()
    );
  });

  it('puts six huts in the mountain camp', () => {
    const huts = cinematicSet('mountain-camp')!.island!.props.filter((prop) => prop.model.includes('-hutte-'));
    expect(huts).toHaveLength(6);
  });

  it('reads the ground of an island, and leaves the valley to its own', () => {
    const set = cinematicSet('torrent-slope')!;
    expect(setGroundAt(set, 10, 0)).toBe(set.island!.height(10, 0));
    expect(setGroundAt(cinematicSet('combe')!, 10, 0)).toBeNull();
  });

  it('knows no set by an unknown name', () => {
    expect(cinematicSet('moon')).toBeNull();
  });
});
