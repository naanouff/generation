import { ThemedSelect } from '@naanouff/w3dts-editor-ui';
import { FOUNDERS } from '../../avatar/cast';
import { mayGrowBeard, usualHairdo, type Beard, type Haircut } from '../../avatar/hairdo';
import { outfitsOf } from '../../avatar/outfit';
import { INHABITANT_BODIES, type InhabitantBody } from '../../mocup/layout';
import { Section } from '../../studio/panels/fields';
import { BEARD_LABELS, BODY_LABELS, HAIRCUT_LABELS, OUTFIT_LABELS } from '../labels';
import { useAvatarStudio } from '../useAvatarStudio';

/** Les voyageurs ont le corps des adultes : leurs habits sont une tenue. */
const BODIES = INHABITANT_BODIES.filter((body) => !/passante?$/.test(body)).map((body) => ({ value: body, label: BODY_LABELS[body] }));

const optionsOf = (labels: Readonly<Record<string, string>>) => Object.entries(labels).map(([value, label]) => ({ value, label }));
const CUTS = optionsOf(HAIRCUT_LABELS);
const CHINS = optionsOf(BEARD_LABELS);
/** Assez pour se voir de loin, sans noircir la mâchoire. */
const STUBBLE = 0.8;

/** Qui est là, son corps, sa coiffure et sa tenue. */
export function CastPanel() {
  const { cast, takesHairdo } = useAvatarStudio();
  const { member } = cast;
  if (!member) return <div className="studio-panel">Chargement des personnages…</div>;
  const changeBody = (body: InhabitantBody): void =>
    cast.change({
      body,
      outfit: outfitsOf(body).includes(member.outfit) ? member.outfit : 'bare',
      hairdo: mayGrowBeard(body) === mayGrowBeard(member.body) ? member.hairdo : usualHairdo(body),
    });
  const { hairdo } = member;
  const changeBeard = (chin: string): void =>
    cast.change({
      hairdo: { ...hairdo, beard: chin === 'none' || chin === 'stubble' ? null : (chin as Beard), stubble: chin === 'stubble' ? STUBBLE : 0 },
    });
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
      <Section title="Coiffure">
        {takesHairdo ? (
          <>
            <label className="studio-field">
              <span>Coupe</span>
              <ThemedSelect
                aria-label="Coupe"
                value={hairdo.cut ?? 'shaved'}
                options={CUTS}
                onChange={(cut) => cast.change({ hairdo: { ...hairdo, cut: cut === 'shaved' ? null : (cut as Haircut) } })}
              />
            </label>
            {mayGrowBeard(member.body) && (
              <label className="studio-field">
                <span>Barbe</span>
                <ThemedSelect aria-label="Barbe" value={hairdo.beard ?? (hairdo.stubble > 0 ? 'stubble' : 'none')} options={CHINS} onChange={changeBeard} />
              </label>
            )}
          </>
        ) : (
          <p className="studio-hint">Ce corps a ses cheveux dans son modèle.</p>
        )}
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
