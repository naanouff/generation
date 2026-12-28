import { describe, expect, it } from 'vitest';
import {
  draftAnchorHeight,
  draftGhostColor,
  draftHelperRadius,
  pickDraftZone,
  pinBuildDraft,
  rotateBuildYaw,
  startBuildDraft,
  toggleBuildDraft,
  yawTowards,
} from '../../src/gameView/buildPlacement';

describe('build placement draft', () => {
  it('rotates the ghost by 45 degrees', () => {
    expect(rotateBuildYaw(0)).toBeCloseTo(Math.PI / 4);
    expect(rotateBuildYaw(Math.PI / 4)).toBeCloseTo(Math.PI / 2);
  });

  it('tints a valid placement draft warm and an invalid draft red', () => {
    expect(draftGhostColor(true)).toEqual([0.96, 0.88, 0.7]);
    const invalid = draftGhostColor(false);
    expect(invalid[0]).toBeGreaterThan(invalid[1]);
    expect(invalid[0]).toBeGreaterThan(invalid[2]);
  });

  it('toggles a moving draft, pins it on the ground, and cancels when the same kind is clicked again', () => {
    const opened = toggleBuildDraft(null, 'hut');
    expect(opened).toMatchObject({ kind: 'hut', pinned: false, yaw: 0 });

    const moved = { ...opened!, x: -7.5, z: -8.5 };
    const pinned = pinBuildDraft(moved, { x: -7.5, z: -8.5 });
    expect(pinned.pinned).toBe(true);
    expect(pinned.x).toBe(-7.5);
    expect(pinned.z).toBe(-8.5);
    expect(pinned.yaw).toBe(0);

    expect(toggleBuildDraft(pinned, 'hut')).toBeNull();
    expect(toggleBuildDraft(pinned, 'dryer')?.kind).toBe('dryer');
    expect(startBuildDraft('warehouse').pinned).toBe(false);
  });

  it('faces the entrance yaw toward a ground point', () => {
    expect(yawTowards({ x: 0, z: 0 }, { x: 0, z: 2 })).toBeCloseTo(0);
    expect(yawTowards({ x: 0, z: 0 }, { x: 2, z: 0 })).toBeCloseTo(Math.PI / 2);
  });

  it('picks rotate on the helper ring, move inside the footprint, and outside beyond the ring', () => {
    const draft = pinBuildDraft(
      { ...startBuildDraft('hut'), x: 0, z: 0, yaw: 0 },
      { x: 0, z: 0 }
    );
    const radius = draftHelperRadius('hut');
    expect(radius).toBeGreaterThan(2.3);
    expect(pickDraftZone(draft, { x: 0, z: radius })).toBe('rotate');
    expect(pickDraftZone(draft, { x: 0, z: radius * 1.4 })).toBe('rotate');
    expect(pickDraftZone(draft, { x: 0, z: 0 })).toBe('move');
    expect(pickDraftZone(draft, { x: radius + 2, z: 0 })).toBe('outside');
    expect(draftAnchorHeight('hut')).toBeGreaterThanOrEqual(2.5);
    expect(draftAnchorHeight('dryer')).toBeGreaterThanOrEqual(1.8);
  });
});
