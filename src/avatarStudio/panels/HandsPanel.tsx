import { Crosshair } from 'lucide-react';
import { HAND_SIDES, type HandHold, type HandSide } from '../../avatar/hands';
import { Section } from '../../studio/panels/fields';
import { Slider } from '../fields';
import { useAvatarStudio } from '../useAvatarStudio';

const NAMES: Record<HandSide, string> = { left: 'Main gauche', right: 'Main droite' };
const SETTINGS: readonly { key: Exclude<keyof HandHold, 'at'>; min: number; label: { name: string; low: string; high: string } }[] = [
  { key: 'weight', min: 0, label: { name: 'Force', low: 'geste', high: 'cible' } },
  { key: 'elbow', min: -1, label: { name: 'Coude', low: 'rentré', high: 'écarté' } },
  { key: 'bend', min: -1, label: { name: 'Plier', low: 'dos', high: 'paume' } },
  { key: 'tilt', min: -1, label: { name: 'Pencher', low: 'petit doigt', high: 'pouce' } },
  { key: 'twist', min: -1, label: { name: 'Tourner', low: 'pouce en bas', high: 'pouce en haut' } },
];

/** Une cible par main : on la tire dans la vue, le coude et le poignet se règlent ici. */
export function HandsPanel() {
  const { acting, change, toggleHand, setHand } = useAvatarStudio();
  return (
    <div className="studio-panel avatar-panel">
      {HAND_SIDES.map((side) => {
        const hold = acting.hands[side];
        return (
          <Section key={side} title={NAMES[side]}>
            <div className="studio-row-buttons">
              <button type="button" className={hold ? 'is-on' : ''} aria-pressed={hold !== null} onClick={() => toggleHand(side)}>
                <Crosshair size={13} /> Cible dans la vue
              </button>
              {hold && acting.pulled !== side && (
                <button type="button" onClick={() => change({ pulled: side })}>
                  Reprendre les flèches
                </button>
              )}
            </div>
            {hold ? (
              SETTINGS.map(({ key, min, label }) => (
                <Slider key={key} label={label} min={min} value={hold[key]} preview={(value) => setHand(side, { [key]: value })} commit={(value) => setHand(side, { [key]: value })} />
              ))
            ) : (
              <p className="studio-hint">La main suit le geste.</p>
            )}
          </Section>
        );
      })}
    </div>
  );
}
