import { EXPRESSIONS, EYE_PITCH_MAX, EYE_YAW_MAX, FACE_SHAPES, GAZE_AHEAD, type Expression, type Gaze } from '../avatar/face';
import { EXPRESSION_LABELS, SHAPE_LABELS } from './labels';

export type Acting = {
  expression: Expression;
  strength: number;
  /** Les huit formes réglées à la main, ou null quand l’expression commande. */
  manual: number[] | null;
  gaze: Gaze;
  blinking: boolean;
  breathing: boolean;
};

type Props = {
  acting: Acting;
  weights: readonly number[];
  canAct: boolean;
  change: (patch: Partial<Acting>) => void;
};

export function ActingPanel({ acting, weights, canAct, change }: Props) {
  const aim = (event: React.PointerEvent<HTMLDivElement>): void => {
    if (event.buttons === 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const box = event.currentTarget.getBoundingClientRect();
    const share = (value: number): number => Math.min(1, Math.max(-1, value * 2 - 1));
    // Vu de face, la gauche du personnage est à droite de l’image.
    const yaw = share((event.clientX - box.left) / box.width) * EYE_YAW_MAX;
    change({ gaze: { yaw, pitch: -share((event.clientY - box.top) / box.height) * EYE_PITCH_MAX } });
  };
  return (
    <aside className="panel">
      {!canAct && <p className="warning">Cette tête ne sait pas encore jouer : seuls les adultes ont un visage d’essai.</p>}
      <fieldset disabled={!canAct}>
        <h2>Expression</h2>
        <div className="choices">
          {(Object.keys(EXPRESSIONS) as Expression[]).map((expression) => (
            <button
              type="button"
              key={expression}
              className={!acting.manual && acting.expression === expression ? 'is-on' : ''}
              onClick={() => change({ expression, manual: null })}
            >
              {EXPRESSION_LABELS[expression]}
            </button>
          ))}
        </div>
        <label className="slider">
          <span>
            Force <output>{acting.strength.toFixed(2)}</output>
          </span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={acting.strength}
            onChange={(event) => change({ strength: Number(event.target.value), manual: null })}
          />
        </label>

        <h2>Regard</h2>
        <div className="gaze" onPointerDown={aim} onPointerMove={aim} aria-label="Direction du regard">
          <i
            style={{
              left: `${(acting.gaze.yaw / EYE_YAW_MAX + 1) * 50}%`,
              top: `${(1 - acting.gaze.pitch / EYE_PITCH_MAX) * 50}%`,
            }}
          />
        </div>
        <div className="choices">
          <button type="button" onClick={() => change({ gaze: GAZE_AHEAD })}>
            Droit devant
          </button>
        </div>

        <h2>Formes, une par une</h2>
        {FACE_SHAPES.map((shape, index) => (
          <label key={shape} className="slider">
            <span>
              {SHAPE_LABELS[shape]} <output>{weights[index]!.toFixed(2)}</output>
            </span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={weights[index]!}
              onChange={(event) => change({ manual: weights.map((weight, at) => (at === index ? Number(event.target.value) : weight)) })}
            />
          </label>
        ))}
      </fieldset>
      <h2>Vie</h2>
      <label className="check">
        <input type="checkbox" checked={acting.blinking} onChange={(event) => change({ blinking: event.target.checked })} />
        Cligner des yeux
      </label>
      <label className="check">
        <input type="checkbox" checked={acting.breathing} onChange={(event) => change({ breathing: event.target.checked })} />
        Respirer et bouger
      </label>
    </aside>
  );
}
