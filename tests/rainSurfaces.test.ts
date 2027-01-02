import { describe, expect, it } from 'vitest';
import { rainSurfaceSignature } from '../src/mocup/scene/rainSurfaces';

type Rained = Parameters<typeof rainSurfaceSignature>[0];

function valley(applied: string, leaves: number, x = 3): Rained {
  const tree = { poses: [{ x, y: 0, z: 1, yaw: 0, scale: 1, color: [1, leaves, 0.4] }] };
  return {
    resourceNodes: { appliedSignature: applied, batches: new Map([['tree', tree]]) },
    dynamicStructures: { applied: new Map() },
    stockPiles: { pieces: new Map() },
  } as unknown as Rained;
}

describe('rain surfaces', () => {
  it('keep the splashes where they are while a tree sheds its leaves', () => {
    expect(rainSurfaceSignature(valley('a', 0.9))).toBe(rainSurfaceSignature(valley('b', 0.8)));
  });

  it('move the splashes once the tree is bare, or when it stands elsewhere', () => {
    const leafy = rainSurfaceSignature(valley('a', 0.9));
    expect(rainSurfaceSignature(valley('b', 0.5))).not.toBe(leafy);
    expect(rainSurfaceSignature(valley('c', 0.9, 4))).not.toBe(leafy);
  });
});
