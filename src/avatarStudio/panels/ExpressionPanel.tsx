import { EXPRESSIONS, FACE_CONTROLS, type Expression } from '../../avatar/face';
import { Section } from '../../studio/panels/fields';
import { Slider } from '../fields';
import { EXPRESSION_LABELS, SHAPE_LABELS } from '../labels';
import { useAvatarStudio } from '../useAvatarStudio';

export function ExpressionPanel() {
  const { acting, weights, canAct, change } = useAvatarStudio();
  const setStrength = (strength: number): void => change({ strength, manual: null });
  return (
    <div className="studio-panel avatar-panel">
      {!canAct && <p className="avatar-warning">Cette tête ne joue pas : seul le gros plan des adultes a un visage qui bouge.</p>}
      <fieldset disabled={!canAct}>
        <Section title="Expression">
          <div className="studio-row-buttons">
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
          <Slider label={{ name: 'Force' }} min={0} value={acting.strength} preview={setStrength} commit={setStrength} disabled={!canAct} />
        </Section>
        <Section title="Formes, une par une">
          {FACE_CONTROLS.map((shape, index) => {
            const setShape = (value: number): void => change({ manual: weights.map((weight, at) => (at === index ? value : weight)) });
            return (
              <Slider key={shape} label={{ name: SHAPE_LABELS[shape] }} min={0} value={weights[index]!} preview={setShape} commit={setShape} disabled={!canAct} />
            );
          })}
        </Section>
      </fieldset>
    </div>
  );
}
