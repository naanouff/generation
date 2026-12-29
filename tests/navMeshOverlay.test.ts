import { describe, expect, it } from 'vitest';
import {
  createNavMeshOverlay,
  navMeshOverlayGeometry,
  NAV_BORDER_WIDTH,
  NAV_OVERLAY_LIFT,
} from '../src/mocup/navMeshOverlay';

const STRIDE = 20;

/** Un carré de deux triangles, et un sommet qu’aucun triangle n’utilise. */
const square = () => ({
  vertices: new Float32Array([0, 1, 0, 1, 1, 0, 9, 9, 9, 0, 1, 1, 1, 1, 1]),
  indices: new Uint32Array([0, 3, 1, 1, 3, 4]),
});

describe('nav mesh overlay geometry', () => {
  it('covers the walkable triangles and leaves unused vertices out', () => {
    const { vertices, fillIndexCount } = navMeshOverlayGeometry(square());
    const xs = Array.from({ length: vertices.length / STRIDE }, (_, index) => vertices[index * STRIDE]!);

    expect(fillIndexCount).toBe(6);
    expect(Math.max(...xs)).toBeLessThan(2);
    expect(vertices[1]).toBeCloseTo(1 + NAV_OVERLAY_LIFT, 5);
  });

  it('strokes the border only, never the diagonal shared by two triangles', () => {
    const { vertices, indices, fillIndexCount } = navMeshOverlayGeometry(square());
    const border = indices.slice(fillIndexCount);
    const at = (index: number) => [vertices[index * STRIDE]!, vertices[index * STRIDE + 2]!] as const;

    expect(border.length / 6).toBe(4);
    for (let index = 0; index < border.length; index += 6) {
      const [ax, az] = at(border[index]!);
      const [bx, bz] = at(border[index + 1]!);
      expect(Math.hypot(ax - bx, az - bz)).toBeCloseTo(NAV_BORDER_WIDTH, 5);
    }
  });
});

describe('nav mesh overlay', () => {
  const record = () => {
    const shown: unknown[] = [];
    const overlay = createNavMeshOverlay({
      show: (geometry) => shown.push(geometry),
      hide: () => shown.push('hidden'),
    });
    return { overlay, shown };
  };

  it('builds the mesh once and keeps it from frame to frame', () => {
    const { overlay, shown } = record();
    const mesh = square();
    for (let frame = 0; frame < 5; frame += 1) overlay.sync(mesh, true);
    expect(shown).toHaveLength(1);
  });

  it('builds nothing while the overlay is off, then follows a new bake', () => {
    const { overlay, shown } = record();
    overlay.sync(square(), false);
    expect(shown).toHaveLength(0);
    overlay.sync(square(), true);
    overlay.sync(square(), true);
    expect(shown).toHaveLength(2);
    overlay.sync(square(), false);
    overlay.sync(square(), false);
    expect(shown.slice(2)).toEqual(['hidden']);
  });
});
