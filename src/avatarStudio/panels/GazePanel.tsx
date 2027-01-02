import { Crosshair } from 'lucide-react';
import { EYE_PITCH_MAX, EYE_YAW_MAX, GAZE_AHEAD } from '../../avatar/face';
import { Section } from '../../studio/panels/fields';
import { useAvatarStudio } from '../useAvatarStudio';

/** Où va le regard, et ce qui rend vivant : battre des paupières, respirer. */
export function GazePanel() {
  const { acting, canAct, change, toggleTarget } = useAvatarStudio();
  const aim = (event: React.PointerEvent<HTMLDivElement>): void => {
    if (event.buttons === 0 || !canAct) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const box = event.currentTarget.getBoundingClientRect();
    const share = (value: number): number => Math.min(1, Math.max(-1, value * 2 - 1));
    // Vu de face, la gauche du personnage est à droite de l’image.
    const yaw = share((event.clientX - box.left) / box.width) * EYE_YAW_MAX;
    change({ gaze: { yaw, pitch: -share((event.clientY - box.top) / box.height) * EYE_PITCH_MAX }, target: null });
  };
  return (
    <div className="studio-panel avatar-panel">
      <fieldset disabled={!canAct}>
        <Section title="Regard">
          <div className="avatar-gaze" onPointerDown={aim} onPointerMove={aim} aria-label="Direction du regard">
            {!acting.target && (
              <i
                style={{
                  left: `${(acting.gaze.yaw / EYE_YAW_MAX + 1) * 50}%`,
                  top: `${(1 - acting.gaze.pitch / EYE_PITCH_MAX) * 50}%`,
                }}
              />
            )}
          </div>
          <div className="studio-row-buttons">
            <button type="button" onClick={() => change({ gaze: GAZE_AHEAD, target: null })}>
              Droit devant
            </button>
            <button type="button" className={acting.target ? 'is-on' : ''} aria-pressed={acting.target !== null} onClick={toggleTarget}>
              <Crosshair size={13} /> Cible dans la vue
            </button>
            {acting.target && acting.pulled !== 'gaze' && (
              <button type="button" onClick={() => change({ pulled: 'gaze' })}>
                Reprendre les flèches
              </button>
            )}
          </div>
          <p className="studio-hint">
            {acting.target ? 'Tirer les flèches : la tête et le cou suivent les yeux.' : 'Ici, seuls les yeux bougent.'}
          </p>
        </Section>
      </fieldset>
      <Section title="Vie">
        <label className="avatar-check">
          <input type="checkbox" checked={acting.blinking} onChange={(event) => change({ blinking: event.target.checked })} />
          Cligner des yeux
        </label>
        <label className="avatar-check">
          <input type="checkbox" checked={acting.breathing} onChange={(event) => change({ breathing: event.target.checked })} />
          Respirer et bouger
        </label>
      </Section>
    </div>
  );
}
