import { BODY_FORMS, FACE_FORMS, PLAIN_SHAPE, type Form } from '../../avatar/shape';
import { LOWEST_AVATAR, PLAIN_AVATAR, TRAITS } from '../../avatar/traits';
import { Section } from '../../studio/panels/fields';
import { Slider } from '../fields';
import { FORM_LABELS, TRAIT_LABELS } from '../labels';
import { useAvatarStudio } from '../useAvatarStudio';

/** Le teint, la taille et les formes du personnage choisi. */
export function ShapePanel() {
  const { cast, height, hasFace } = useAvatarStudio();
  const { member } = cast;
  if (!member) return <div className="studio-panel" />;
  const form = (name: Form) => {
    const shaped = (value: number) => ({ shape: { ...member.shape, [name]: value } });
    return (
      <Slider
        key={name}
        label={FORM_LABELS[name]}
        min={-1}
        value={member.shape[name]}
        preview={(value) => cast.preview(shaped(value))}
        commit={(value) => cast.change(shaped(value))}
      />
    );
  };
  return (
    <div className="studio-panel avatar-panel">
      <Section title="Teint et taille">
        {TRAITS.map((trait) => {
          const drawn = (value: number) => ({ avatar: { ...member.avatar, [trait]: value } });
          return (
            <Slider
              key={trait}
              label={TRAIT_LABELS[trait]}
              min={LOWEST_AVATAR[trait]}
              value={member.avatar[trait]}
              preview={(value) => cast.preview(drawn(value))}
              commit={(value) => cast.change(drawn(value))}
            />
          );
        })}
        <p className="studio-hint">Hauteur : {height.toFixed(2)} m. La taille reste dans celle de l’âge.</p>
      </Section>
      <Section title="Corps">{BODY_FORMS.map(form)}</Section>
      <Section title="Visage">
        {hasFace ? FACE_FORMS.map(form) : <p className="studio-hint">Seuls les visages d’adultes se règlent pour l’instant.</p>}
      </Section>
      <button type="button" onClick={() => cast.change({ avatar: PLAIN_AVATAR, shape: PLAIN_SHAPE })}>
        Revenir au corps d’origine
      </button>
    </div>
  );
}
