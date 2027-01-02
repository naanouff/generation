import { onGameKey } from '../typing';
import type { Colony } from '../game/colony';
import { placementTerrain, validateStructurePlacement } from '../game/systems/placement';
import type { BuildCommand, createDraftController } from '../gameView/draftController';
import type { SelectionTarget } from '../gameView/selection';
import type { ValleyProject } from './ValleyProject';

/** La souris et le clavier dans la vallée : choisir, survoler, poser un chantier. */
export function bindValleySelection(
  canvas: HTMLCanvasElement,
  colonyOf: () => Colony,
  project: ValleyProject,
  onSelect: (target: SelectionTarget | null) => void,
  onHover: (target: SelectionTarget | null) => void,
  draftInput: ReturnType<typeof createDraftController>,
  applyBuild: (command: BuildCommand | null) => void
): { resolveHover: () => void } {
  let start: { x: number; y: number } | null = null;
  let hoverPoint: { x: number; y: number } | null = null;
  let hoverDirty = false;
  const groundOf = (event: PointerEvent): { x: number; z: number } | null =>
    project.raycastGround(canvas, project.clickPoint(canvas, event));
  const draftPlaneOf = (
    event: PointerEvent,
    draft: NonNullable<ReturnType<typeof draftInput.draft>>
  ): { x: number; z: number } | null =>
    project.raycastDraftPlane(canvas, draft, project.clickPoint(canvas, event));

  const releaseDrag = (pointerId?: number): void => {
    project.setCameraOrbitLocked(false);
    if (pointerId !== undefined && canvas.hasPointerCapture(pointerId)) {
      canvas.releasePointerCapture(pointerId);
    }
  };

  window.addEventListener(
    'pointerdown',
    (event) => {
      if (event.button !== 0 || event.target !== canvas) return;
      start = { x: event.clientX, y: event.clientY };
      const draft = draftInput.draft();
      const hitPoint = draft?.pinned
        ? (draftPlaneOf(event, draft) ?? groundOf(event))
        : groundOf(event);
      let result = draftInput.pointerDown(hitPoint);
      if (
        !result.capture &&
        draft?.pinned &&
        project.hitDraftBody(canvas, draft, project.clickPoint(canvas, event))
      ) {
        result = draftInput.pointerDown({ x: draft.x, z: draft.z });
      }
      if (!result.capture) return;
      project.setCameraOrbitLocked(true);
      event.preventDefault();
      event.stopImmediatePropagation();
      try {
        canvas.setPointerCapture(event.pointerId);
      } catch {
        // Synthetic DOM pointer events may not carry an active OS pointer id.
      }
    },
    true
  );
  window.addEventListener(
    'mousedown',
    (event) => {
      if (event.button !== 0 || !draftInput.dragging()) return;
      event.preventDefault();
      event.stopImmediatePropagation();
    },
    true
  );
  window.addEventListener(
    'touchstart',
    (event) => {
      if (!draftInput.dragging()) return;
      event.preventDefault();
      event.stopImmediatePropagation();
    },
    { capture: true, passive: false }
  );
  window.addEventListener('pointerup', (event) => {
    if (event.button !== 0 || !start) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    start = null;
    releaseDrag(event.pointerId);
    if (draftInput.draft()) {
      const result = draftInput.pointerUp(groundOf(event), dx, dy);
      applyBuild(result.command);
      return;
    }
    if (event.target !== canvas || Math.hypot(dx, dy) > 6) return;
    onSelect(project.pickAt(canvas, colonyOf(), project.clickPoint(canvas, event)));
  });
  window.addEventListener('pointercancel', (event) => {
    start = null;
    draftInput.pointerUp(null, 99, 99);
    releaseDrag(event.pointerId);
  });
  window.addEventListener('blur', () => {
    start = null;
    draftInput.pointerUp(null, 99, 99);
    releaseDrag();
  });
  window.addEventListener('pointermove', (event) => {
    const draft = draftInput.draft();
    if (draft) {
      if (!draft.pinned && event.buttons !== 0) return;
      const point =
        draftInput.dragging() === 'rotate'
          ? (draftPlaneOf(event, draft) ?? groundOf(event))
          : groundOf(event);
      draftInput.pointerMove(point);
      return;
    }
    if (event.target !== canvas || event.buttons !== 0) return;
    hoverPoint = { x: event.clientX, y: event.clientY };
    hoverDirty = true;
  });
  onGameKey((event) => {
    const draft = draftInput.draft();
    const valid = draft
      ? validateStructurePlacement(colonyOf(), placementTerrain(), draft.kind, draft).ok
      : false;
    if (event.key === 'Escape' || ((event.key === 'r' || event.key === 'R' || event.key === 'Enter') && draft)) {
      event.preventDefault();
    }
    const result = draftInput.key(event.key, valid);
    applyBuild(result.command);
    if (result.deselect) onSelect(null);
  });
  canvas.addEventListener('contextmenu', (event) => {
    if (!draftInput.draft()) return;
    event.preventDefault();
    draftInput.cancel();
  });
  canvas.addEventListener('pointerleave', () => {
    hoverPoint = null;
    hoverDirty = false;
    onHover(null);
  });

  return {
    resolveHover() {
      if (draftInput.draft() || !hoverDirty || !hoverPoint) return;
      hoverDirty = false;
      const bounds = canvas.getBoundingClientRect();
      onHover(
        project.pickAt(canvas, colonyOf(), {
          x: hoverPoint.x - bounds.left,
          y: hoverPoint.y - bounds.top,
        })
      );
    },
  };
}
