import { NumericStepper } from '@naanouff/w3dts-editor-ui';
import { LiveInput } from '../studio/panels/fields';

type Props = {
  label: { name: string; low?: string; high?: string };
  min: number;
  value: number;
  /** Pendant le geste. */
  preview: (value: number) => void;
  /** Au relâcher, ou quand on tape le nombre. */
  commit: (value: number) => void;
  disabled?: boolean;
};

/** Un réglage jusqu’à 1 : un curseur pour chercher, un nombre pour être exact. */
export function Slider({ label, min, value, preview, commit, disabled }: Props) {
  return (
    <div className="avatar-slider">
      <span>{label.name}</span>
      <LiveInput
        type="range"
        value={String(value)}
        min={min}
        max={1}
        label={label.name}
        onPreview={(next) => preview(Number(next))}
        onCommit={(next) => commit(Number(next))}
      />
      <NumericStepper
        value={Number(value.toFixed(2))}
        step={0.05}
        min={min}
        max={1}
        compact
        hideButtons
        disabled={disabled}
        aria-label={`${label.name}, valeur`}
        onCommit={(next) => next !== undefined && commit(next)}
      />
      {label.low && (
        <small>
          <span>{label.low}</span>
          <span>{label.high}</span>
        </small>
      )}
    </div>
  );
}
