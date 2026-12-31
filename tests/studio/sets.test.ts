import { describe, expect, it } from 'vitest';
import { CINEMATIC_SETS, cinematicSet, setGroundAt } from '../../src/cinematic/sets';

const VALLEY_REACH = 60;

describe('cinematic sets', () => {
  it('names every set of the intro', () => {
    expect(Object.keys(CINEMATIC_SETS).sort()).toEqual(
      ['combe', 'forest-dusk', 'hut-interior', 'mountain-camp', 'path', 'torrent-slope'].sort()
    );
  });

  it('keeps every island away from the valley and from the others', () => {
    const islands = Object.values(CINEMATIC_SETS).filter((set) => set.island);
    for (const set of islands) {
      expect(Math.hypot(set.origin.x, set.origin.z)).toBeGreaterThan(VALLEY_REACH + set.island!.size / 2);
      for (const other of islands) {
        if (other === set) continue;
        const gap = Math.hypot(set.origin.x - other.origin.x, set.origin.z - other.origin.z);
        expect(gap).toBeGreaterThan((set.island!.size + other.island!.size) / 2);
      }
    }
  });

  it('puts six huts in the mountain camp', () => {
    const huts = cinematicSet('mountain-camp')!.island!.props.filter((prop) => prop.model.includes('-hutte-'));
    expect(huts).toHaveLength(6);
  });

  it('reads the island ground in world coordinates', () => {
    const set = cinematicSet('torrent-slope')!;
    const { x, z } = set.origin;
    expect(setGroundAt(set, x + 10, z)).toBeCloseTo(set.island!.height(10, 0));
  });

  it('knows no set by an unknown name', () => {
    expect(cinematicSet('moon')).toBeNull();
  });
});
