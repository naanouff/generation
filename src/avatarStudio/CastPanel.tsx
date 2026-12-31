import { FOUNDERS } from '../avatar/cast';
import { LOWEST_AVATAR, PLAIN_AVATAR, TRAITS } from '../avatar/traits';
import { INHABITANT_BODIES, type InhabitantBody } from '../mocup/layout';
import { BODY_LABELS, TRAIT_LABELS } from './labels';
import type { useCast } from './useCast';

export function CastPanel({ cast, height }: { cast: ReturnType<typeof useCast>; height: number }) {
  const { member } = cast;
  if (!member) return <aside className="panel" />;
  return (
    <aside className="panel">
      <h2>Personnages</h2>
      <div className="choices">
        {cast.cast.map((person) => (
          <button key={person.id} className={person === member ? 'is-on' : ''} onClick={() => cast.choose(person.id)}>
            {person.name}
          </button>
        ))}
        <button onClick={cast.add}>+ Ajouter</button>
      </div>

      <h2>Fiche</h2>
      <label className="field">
        Nom
        <input
          value={member.name}
          onChange={(event) => cast.preview({ name: event.target.value })}
          onBlur={() => (member.name.trim() ? cast.settle() : cast.change({ name: member.id }))}
        />
      </label>
      <label className="field">
        Corps
        <select value={member.body} onChange={(event) => cast.change({ body: event.target.value as InhabitantBody })}>
          {INHABITANT_BODIES.map((body) => (
            <option key={body} value={body}>
              {BODY_LABELS[body]}
            </option>
          ))}
        </select>
      </label>
      {TRAITS.map((trait) => {
        const { name, low, high } = TRAIT_LABELS[trait];
        return (
          <label key={trait} className="slider">
            <span>
              {name} <output>{member.avatar[trait].toFixed(2)}</output>
            </span>
            <input
              type="range"
              min={LOWEST_AVATAR[trait]}
              max={1}
              step={0.01}
              value={member.avatar[trait]}
              onChange={(event) => cast.preview({ avatar: { ...member.avatar, [trait]: Number(event.target.value) } })}
              onPointerUp={cast.settle}
              onKeyUp={cast.settle}
              onBlur={cast.settle}
            />
            <small>
              <span>{low}</span>
              <span>{high}</span>
            </small>
          </label>
        );
      })}
      <p className="hint">Hauteur : {height.toFixed(2)} m. La taille reste dans celle de l’âge.</p>
      <div className="choices">
        <button onClick={() => cast.change({ avatar: PLAIN_AVATAR })}>Revenir au corps peint</button>
        <button disabled={FOUNDERS.includes(member.id)} onClick={cast.remove}>
          Retirer
        </button>
      </div>
    </aside>
  );
}
