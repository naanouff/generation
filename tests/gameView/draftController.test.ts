import { describe, expect, it } from 'vitest';
import { startBuildDraft, pinBuildDraft } from '../../src/gameView/buildPlacement';
import { createDraftController, type DraftController } from '../../src/gameView/draftController';

function pinnedHut(controller: DraftController): void {
  controller.toggleKind('hut');
  controller.pointerMove({ x: -7.5, z: -8.5 });
  controller.pointerDown({ x: -7.5, z: -8.5 });
  controller.pointerUp({ x: -7.5, z: -8.5 }, 0, 0);
}

describe('draft controller', () => {
  it('pins the draft on a ground click without emitting a build command', () => {
    const controller = createDraftController();
    controller.toggleKind('hut');
    controller.pointerMove({ x: -7.5, z: -8.5 });
    const down = controller.pointerDown({ x: -7.5, z: -8.5 });
    expect(down.capture).toBe(false);
    const up = controller.pointerUp({ x: -7.5, z: -8.5 }, 0, 0);
    expect(up.command).toBeNull();
    expect(controller.draft()?.pinned).toBe(true);
    expect(controller.draft()).toMatchObject({ kind: 'hut', x: -7.5, z: -8.5 });
  });

  it('captures pointer drags on the ring and footprint, and leaves outside drags free for the camera', () => {
    const controller = createDraftController();
    pinnedHut(controller);
    const draft = controller.draft()!;
    const ring = { x: draft.x, z: draft.z + 2.95 };
    const body = { x: draft.x, z: draft.z };
    const outside = { x: draft.x + 12, z: draft.z };

    expect(controller.dragging()).toBeNull();
    expect(controller.pointerDown(ring).capture).toBe(true);
    expect(controller.dragging()).toBe('rotate');
    controller.pointerMove({ x: draft.x + 2, z: draft.z });
    expect(controller.draft()?.yaw).toBeCloseTo(Math.PI / 2);
    controller.pointerUp({ x: draft.x + 2, z: draft.z }, 40, 0);
    expect(controller.dragging()).toBeNull();
    expect(controller.draft()?.pinned).toBe(true);
    expect(controller.draft()?.x).toBe(draft.x);

    expect(controller.pointerDown(body).capture).toBe(true);
    expect(controller.dragging()).toBe('move');
    controller.pointerMove({ x: draft.x + 1, z: draft.z + 0.5 });
    expect(controller.draft()?.x).toBeCloseTo(draft.x + 1);
    expect(controller.draft()?.z).toBeCloseTo(draft.z + 0.5);
    controller.pointerUp({ x: draft.x + 1, z: draft.z + 0.5 }, 20, 10);
    expect(controller.dragging()).toBeNull();

    expect(controller.pointerDown(outside).capture).toBe(false);
    controller.pointerUp(outside, 30, 20);
    expect(controller.draft()?.x).toBeCloseTo(draft.x + 1);
  });

  it('moves a pinned draft on a short outside click without changing yaw', () => {
    const controller = createDraftController();
    pinnedHut(controller);
    const yaw = controller.draft()!.yaw;
    const outside = { x: 8, z: 8 };
    controller.pointerDown(outside);
    controller.pointerUp(outside, 0, 0);
    expect(controller.draft()).toMatchObject({ x: 8, z: 8, yaw, pinned: true });
  });

  it('validates with Enter only when pinned and valid, rotates with R, and cancels with Escape', () => {
    const controller = createDraftController();
    expect(controller.key('Enter', true).command).toBeNull();

    pinnedHut(controller);
    expect(controller.draft()?.pinned).toBe(true);
    expect(controller.key('Enter', false).command).toBeNull();
    expect(controller.draft()?.pinned).toBe(true);
    expect(controller.key('r', true).command).toBeNull();
    expect(controller.draft()?.yaw).toBeCloseTo(Math.PI / 4);

    const confirmed = controller.key('Enter', true);
    expect(confirmed.command).toEqual({
      type: 'build',
      kind: 'hut',
      x: -7.5,
      z: -8.5,
      yaw: Math.PI / 4,
    });
    expect(controller.draft()).toBeNull();

    controller.toggleKind('dryer');
    expect(controller.key('Escape', false)).toMatchObject({ cancelledDraft: true, deselect: false });
    expect(controller.draft()).toBeNull();
    expect(controller.key('Escape', false)).toMatchObject({ cancelledDraft: false, deselect: true });
  });

  it('cancels an unpinned draft without spending resources', () => {
    const controller = createDraftController();
    controller.toggleKind('hut');
    expect(controller.draft()).toEqual(startBuildDraft('hut'));
    controller.cancel();
    expect(controller.draft()).toBeNull();
    expect(pinBuildDraft(startBuildDraft('hut'), { x: 1, z: 2 }).pinned).toBe(true);
  });
});
