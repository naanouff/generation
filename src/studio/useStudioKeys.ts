import { useEffect, useRef } from 'react';
import type { StudioState } from './useStudioState';

/** Les raccourcis du studio. Ils se taisent quand on écrit dans un champ. */
export function useStudioKeys(studio: StudioState): void {
  const latest = useRef(studio);
  latest.current = studio;
  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return;
      const s = latest.current;
      const command = event.ctrlKey || event.metaKey;
      const key = event.key.toLowerCase();
      if (command && key === 's') {
        event.preventDefault();
        void s.save();
      } else if (command && key === 'z' && !event.shiftKey) {
        event.preventDefault();
        s.undo();
      } else if (command && (key === 'y' || (key === 'z' && event.shiftKey))) {
        event.preventDefault();
        s.redo();
      } else if (command && key === 'd') {
        event.preventDefault();
        s.duplicateProp();
      } else if (command) {
        return;
      } else if (event.code === 'Space') {
        event.preventDefault();
        s.setPlaying(!s.playing);
      } else if (key === 'k') {
        s.keyCameraHere();
      } else if (key === 'v') {
        s.setMode(s.mode === 'shot' ? 'free' : 'shot');
      } else if (key === 'g') {
        s.setFollowGround(!s.followGround);
      } else if (key === 'b') {
        s.setRaw(!s.raw);
      } else if (key === 'r' && s.prop) {
        s.patchProp({ yaw: s.prop.yaw + ((event.shiftKey ? -15 : 15) * Math.PI) / 180 });
      } else if (key === 'delete' || key === 'backspace') {
        s.removeSelected();
      } else if (key === 'escape') {
        // D’abord ce qui est en cours, ensuite la sélection.
        if (s.placing) s.setPlacing(null);
        else s.setSelection(null);
        s.dropDraft();
      } else if (event.key === 'PageDown') {
        s.seekShot(1);
      } else if (event.key === 'PageUp') {
        s.seekShot(-1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}
