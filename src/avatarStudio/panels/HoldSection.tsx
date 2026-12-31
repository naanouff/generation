import { Crosshair } from 'lucide-react';
import { Section } from '../../studio/panels/fields';
import { Slider } from '../fields';

/** Un réglage d’une main ou d’un pied tenu : de `min` à 1. */
export type HoldSetting<Key extends string> = { key: Key; min: number; label: { name: string; low: string; high: string } };

type HoldSectionProps<Key extends string> = {
  title: string;
  hold: Readonly<Record<Key, number>> | null;
  settings: readonly HoldSetting<Key>[];
  /** Ce qu’on lit quand rien ne le tient. */
  free: string;
  /** Vrai si le trident tire cette cible. */
  pulled: boolean;
  onToggle: () => void;
  onPull: () => void;
  onSet: (key: Key, value: number) => void;
};

/** La cible d’une main ou d’un pied : la poser, reprendre ses flèches, et ses réglages. */
export function HoldSection<Key extends string>({ title, hold, settings, free, pulled, onToggle, onPull, onSet }: HoldSectionProps<Key>) {
  return (
    <Section title={title}>
      <div className="studio-row-buttons">
        <button type="button" className={hold ? 'is-on' : ''} aria-pressed={hold !== null} onClick={onToggle}>
          <Crosshair size={13} /> Cible dans la vue
        </button>
        {hold && !pulled && (
          <button type="button" onClick={onPull}>
            Reprendre les flèches
          </button>
        )}
      </div>
      {hold ? (
        settings.map(({ key, min, label }) => (
          <Slider key={key} label={label} min={min} value={hold[key]} preview={(value) => onSet(key, value)} commit={(value) => onSet(key, value)} />
        ))
      ) : (
        <p className="studio-hint">{free}</p>
      )}
    </Section>
  );
}
