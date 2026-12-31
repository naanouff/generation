import { ThemedSelect } from '@naanouff/w3dts-editor-ui';
import { FOUNDERS } from '../../avatar/cast';
import { outfitsOf } from '../../avatar/outfit';
import { INHABITANT_BODIES, type InhabitantBody } from '../../mocup/layout';
import { Section } from '../../studio/panels/fields';
import { BODY_LABELS, OUTFIT_LABELS } from '../labels';
import { useAvatarStudio } from '../useAvatarStudio';

/** Les voyageurs ont le corps des adultes : leurs habits sont une tenue. */
const BODIES = INHABITANT_BODIES.filter((body) => !/passante?$/.test(body)).map((body) => ({ value: body, label: BODY_LABELS[body] }));

/** Qui est là, son corps et sa tenue. */
export function CastPanel() {
  const { cast } = useAvatarStudio();
  const { member } = cast;
  if (!member) return <div className="studio-panel">Chargement des personnages…</div>;
  const changeBody = (body: InhabitantBody): void =>
    cast.change({ body, outfit: outfitsOf(body).includes(member.outfit) ? member.outfit : 'bare' });
  return (
    <div className="studio-panel avatar-panel">
      <Section title="Personnages">
        <div className="studio-row-buttons">
          {cast.cast.map((person) => (
            <button key={person.id} type="button" className={person === member ? 'is-on' : ''} onClick={() => cast.choose(person.id)}>
              {person.name}
            </button>
          ))}
          <button type="button" onClick={cast.add}>
            + Ajouter
          </button>
        </div>
      </Section>
      <Section title="Fiche">
        <label className="studio-field">
          <span>Nom</span>
          <input
            value={member.name}
            onChange={(event) => cast.preview({ name: event.target.value })}
            onBlur={() => (member.name.trim() ? cast.settle() : cast.change({ name: member.id }))}
          />
        </label>
        <label className="studio-field">
          <span>Corps</span>
          <ThemedSelect aria-label="Corps" value={member.body} options={BODIES} onChange={(body) => changeBody(body as InhabitantBody)} />
        </label>
      </Section>
      <Section title="Tenue">
        <div className="studio-row-buttons">
          {outfitsOf(member.body).map((outfit) => (
            <button key={outfit} type="button" className={outfit === member.outfit ? 'is-on' : ''} onClick={() => cast.change({ outfit })}>
              {OUTFIT_LABELS[outfit]}
            </button>
          ))}
        </div>
      </Section>
      <button type="button" className="studio-danger" disabled={FOUNDERS.includes(member.id)} onClick={cast.remove}>
        Retirer ce personnage
      </button>
    </div>
  );
}
