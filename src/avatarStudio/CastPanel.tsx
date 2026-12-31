import { FOUNDERS } from '../avatar/cast';
import { outfitsOf } from '../avatar/outfit';
import { BODY_FORMS, FACE_FORMS, PLAIN_SHAPE, type Form } from '../avatar/shape';
import { LOWEST_AVATAR, PLAIN_AVATAR, TRAITS } from '../avatar/traits';
import { INHABITANT_BODIES, type InhabitantBody } from '../mocup/layout';
import { BODY_LABELS, FORM_LABELS, OUTFIT_LABELS, TRAIT_LABELS } from './labels';
import type { useCast } from './useCast';

/** Les voyageurs ont le corps des adultes : leurs habits sont une tenue. */
const BODIES = INHABITANT_BODIES.filter((body) => !/passante?$/.test(body));

export function CastPanel({ cast, height, hasFace }: { cast: ReturnType<typeof useCast>; height: number; hasFace: boolean }) {
  const { member } = cast;
  if (!member) return <aside className="panel" />;
  const changeBody = (body: InhabitantBody): void =>
    cast.change({ body, outfit: outfitsOf(body).includes(member.outfit) ? member.outfit : 'bare' });
  const form = (name: Form) => (
    <TwoWaySlider
      key={name}
      label={FORM_LABELS[name]}
      low={-1}
      value={member.shape[name]}
      preview={(value) => cast.preview({ shape: { ...member.shape, [name]: value } })}
      settle={cast.settle}
    />
  );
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
        <select value={member.body} onChange={(event) => changeBody(event.target.value as InhabitantBody)}>
          {BODIES.map((body) => (
            <option key={body} value={body}>
              {BODY_LABELS[body]}
            </option>
          ))}
        </select>
      </label>
      <h2>Tenue</h2>
      <div className="choices">
        {outfitsOf(member.body).map((outfit) => (
          <button key={outfit} className={outfit === member.outfit ? 'is-on' : ''} onClick={() => cast.change({ outfit })}>
            {OUTFIT_LABELS[outfit]}
          </button>
        ))}
      </div>

      <h2>Teint et taille</h2>
      {TRAITS.map((trait) => (
        <TwoWaySlider
          key={trait}
          label={TRAIT_LABELS[trait]}
          low={LOWEST_AVATAR[trait]}
          value={member.avatar[trait]}
          preview={(value) => cast.preview({ avatar: { ...member.avatar, [trait]: value } })}
          settle={cast.settle}
        />
      ))}
      <p className="hint">Hauteur : {height.toFixed(2)} m. La taille reste dans celle de l’âge.</p>

      <h2>Corps</h2>
      {BODY_FORMS.map(form)}
      <h2>Visage</h2>
      {hasFace ? FACE_FORMS.map(form) : <p className="hint">Seuls les visages d’adultes se règlent pour l’instant.</p>}
      <div className="choices">
        <button onClick={() => cast.change({ avatar: PLAIN_AVATAR, shape: PLAIN_SHAPE })}>Revenir au corps d’origine</button>
        <button disabled={FOUNDERS.includes(member.id)} onClick={cast.remove}>
          Retirer
        </button>
      </div>
    </aside>
  );
}

type SliderProps = {
  label: { name: string; low: string; high: string };
  low: number;
  value: number;
  preview: (value: number) => void;
  settle: () => void;
};

function TwoWaySlider({ label, low, value, preview, settle }: SliderProps) {
  return (
    <label className="slider">
      <span>
        {label.name} <output>{value.toFixed(2)}</output>
      </span>
      <input
        type="range"
        min={low}
        max={1}
        step={0.01}
        value={value}
        onChange={(event) => preview(Number(event.target.value))}
        onPointerUp={settle}
        onKeyUp={settle}
        onBlur={settle}
      />
      <small>
        <span>{label.low}</span>
        <span>{label.high}</span>
      </small>
    </label>
  );
}
