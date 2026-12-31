import type { HandHold } from '../../avatar/hands';
import { SIDES, type Side } from '../../avatar/sides';
import { useAvatarStudio } from '../useAvatarStudio';
import { HoldSection, type HoldSetting } from './HoldSection';

const NAMES: Record<Side, string> = { left: 'Main gauche', right: 'Main droite' };
const SETTINGS: readonly HoldSetting<Exclude<keyof HandHold, 'at'>>[] = [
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
      {SIDES.map((side) => (
        <HoldSection
          key={side}
          title={NAMES[side]}
          hold={acting.hands[side]}
          settings={SETTINGS}
          free="La main suit le geste."
          pulled={acting.pulled === `${side}Hand`}
          onToggle={() => toggleHand(side)}
          onPull={() => change({ pulled: `${side}Hand` })}
          onSet={(key, value) => setHand(side, { [key]: value })}
        />
      ))}
    </div>
  );
}
