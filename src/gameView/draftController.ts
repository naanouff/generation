import {
  pickDraftZone,
  pinBuildDraft,
  rotateBuildYaw,
  startBuildDraft,
  toggleBuildDraft,
  yawTowards,
  type BuildDraft,
} from './buildPlacement';

export type BuildCommand = {
  type: 'build';
  kind: string;
  x: number;
  z: number;
  yaw: number;
};

export type DraftPointerResult = {
  capture: boolean;
  command: BuildCommand | null;
};

export type DraftKeyResult = {
  command: BuildCommand | null;
  cancelledDraft: boolean;
  deselect: boolean;
};

export type DraftController = {
  draft: () => BuildDraft | null;
  dragging: () => 'rotate' | 'move' | null;
  toggleKind: (kind: string) => void;
  cancel: () => void;
  pointerMove: (ground: { x: number; z: number } | null) => void;
  pointerDown: (ground: { x: number; z: number } | null) => DraftPointerResult;
  pointerUp: (
    ground: { x: number; z: number } | null,
    dx: number,
    dy: number
  ) => DraftPointerResult;
  key: (key: string, valid: boolean) => DraftKeyResult;
  confirm: (valid: boolean) => BuildCommand | null;
};

export function createDraftController(): DraftController {
  let draft: BuildDraft | null = null;
  let drag: 'rotate' | 'move' | null = null;

  const commandOf = (current: BuildDraft): BuildCommand => ({
    type: 'build',
    kind: current.kind,
    x: current.x,
    z: current.z,
    yaw: current.yaw,
  });

  return {
    draft: () => draft,
    dragging: () => drag,
    toggleKind(kind) {
      draft = toggleBuildDraft(draft, kind);
      drag = null;
    },
    cancel() {
      draft = null;
      drag = null;
    },
    pointerMove(ground) {
      if (!draft || !ground) return;
      if (!draft.pinned) {
        draft = { ...draft, x: ground.x, z: ground.z };
        return;
      }
      if (drag === 'rotate') {
        draft = { ...draft, yaw: yawTowards(draft, ground) };
        return;
      }
      if (drag === 'move') {
        draft = { ...draft, x: ground.x, z: ground.z };
      }
    },
    pointerDown(ground) {
      if (!draft || !ground) return { capture: false, command: null };
      if (!draft.pinned) return { capture: false, command: null };
      const zone = pickDraftZone(draft, ground);
      if (zone === 'rotate' || zone === 'move') {
        drag = zone;
        return { capture: true, command: null };
      }
      drag = null;
      return { capture: false, command: null };
    },
    pointerUp(ground, dx, dy) {
      const dragged = drag;
      drag = null;
      if (!draft || !ground) return { capture: false, command: null };
      if (Math.hypot(dx, dy) > 6) return { capture: false, command: null };
      if (!draft.pinned) {
        draft = pinBuildDraft(draft, ground);
        return { capture: false, command: null };
      }
      if (dragged) return { capture: false, command: null };
      if (pickDraftZone(draft, ground) === 'outside') {
        draft = { ...draft, x: ground.x, z: ground.z };
      }
      return { capture: false, command: null };
    },
    key(key, valid) {
      if (key === 'Escape') {
        if (draft) {
          draft = null;
          drag = null;
          return { command: null, cancelledDraft: true, deselect: false };
        }
        return { command: null, cancelledDraft: false, deselect: true };
      }
      if (!draft) return { command: null, cancelledDraft: false, deselect: false };
      if (key === 'r' || key === 'R') {
        draft = { ...draft, yaw: rotateBuildYaw(draft.yaw) };
        return { command: null, cancelledDraft: false, deselect: false };
      }
      if (key === 'Enter') {
        const command = this.confirm(valid);
        return { command, cancelledDraft: false, deselect: false };
      }
      return { command: null, cancelledDraft: false, deselect: false };
    },
    confirm(valid) {
      if (!draft?.pinned || !valid) return null;
      const command = commandOf(draft);
      draft = null;
      drag = null;
      return command;
    },
  };
}

export { startBuildDraft };
