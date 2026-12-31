import type { FootHold } from '../../avatar/feet';
import { SIDES, type Side } from '../../avatar/sides';
import { useAvatarStudio } from '../useAvatarStudio';
import { HoldSection, type HoldSetting } from './HoldSection';

const NAMES: Record<Side, string> = { left: 'Pied gauche', right: 'Pied droit' };
const SETTINGS: readonly HoldSetting<Exclude<keyof FootHold, 'at'>>[] = [
  { key: 'weight', min: 0, label: { name: 'Force', low: 'geste', high: 'cible' } },
  { key: 'knee', min: -1, label: { name: 'Genou', low: 'rentré', high: 'écarté' } },
  { key: 'point', min: -1, label: { name: 'Pointe', low: 'baissée', high: 'levée' } },
  { key: 'turn', min: -1, label: { name: 'Tourner', low: 'en dedans', high: 'en dehors' } },
];

/** Une cible par pied : on la tire dans la vue. Si la jambe est trop courte, le bassin descend et l’autre pied reste posé. */
export function FeetPanel() {
  const { acting, change, toggleFoot, setFoot } = useAvatarStudio();
  return (
    <div className="studio-panel avatar-panel">
      {SIDES.map((side) => (
        <HoldSection
          key={side}
          title={NAMES[side]}
          hold={acting.feet[side]}
          settings={SETTINGS}
          free="Le pied suit le geste."
          pulled={acting.pulled === `${side}Foot`}
          onToggle={() => toggleFoot(side)}
          onPull={() => change({ pulled: `${side}Foot` })}
          onSet={(key, value) => setFoot(side, { [key]: value })}
        />
      ))}
    </div>
  );
}
