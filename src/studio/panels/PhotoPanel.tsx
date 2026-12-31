import { ThemedSelect } from '@naanouff/w3dts-editor-ui';
import { Copy, Eye, Focus, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { PLACES, SHOT_SIZES, type Place } from '../../cinematic/framing';
import { LOOK_PRESETS, LOOK_RANGES, lookOf, NEUTRAL_LOOK, presetLook, trimLook, type Look, type LookAmount, type LookTone } from '../../cinematic/look';
import type { ActorId } from '../../cinematic/sequence';
import { GUIDES, type Guide } from '../guides';
import { useStudio } from '../useStudioState';
import { LiveInput, Section } from './fields';

const LIGHT: readonly [LookAmount, string][] = [
  ['exposure', 'Exposition'],
  ['contrast', 'Contraste'],
];
const COLOUR: readonly [LookAmount, string][] = [
  ['temperature', 'Température'],
  ['tint', 'Teinte'],
  ['saturation', 'Saturation'],
];
const TONES: readonly [LookTone, string][] = [
  ['shadows', 'Ombres'],
  ['highlights', 'Lumières'],
];
const TISON: readonly [LookAmount, string][] = [
  ['ember', 'Portée (m)'],
  ['spread', 'Propagation (s)'],
  ['sunset', 'Couleur du soleil'],
];
const AIR: readonly [LookAmount, string][] = [
  ['mist', 'Brume froide'],
  ['heat', 'Chaleur du feu'],
];
const EFFECTS: readonly [LookAmount, string][] = [
  ['glow', 'Halo'],
  ['vignette', 'Vignettage'],
  ['grain', 'Grain'],
  ['aberration', 'Aberration'],
];
const BARS = [
  { value: 'none', label: '16:9, sans bandes' },
  { value: '1.85', label: '1,85:1, cinéma' },
  { value: '2.39', label: '2,39:1, large' },
];
const FOCUS_ON = [
  { value: 'keys', label: 'Distance des clés' },
  { value: 'awa', label: 'Suivre Awa' },
  { value: 'tor', label: 'Suivre Tor' },
];
const ACTORS: readonly [ActorId, string][] = [
  ['awa', 'Awa'],
  ['tor', 'Tor'],
];

/** Le directeur photo : la lumière, la couleur, la profondeur et le cadre du plan courant. */
export function PhotoPanel() {
  const studio = useStudio();
  const { frame, project } = studio;
  const [actor, setActor] = useState<ActorId>('awa');
  const [place, setPlace] = useState<Place>('centre');
  if (!frame) return <div className="studio-panel">Chargement de la séquence…</div>;

  const { shot } = frame;
  const look = lookOf(shot);
  const patched = (patch: Partial<Look>): Partial<Look> => ({ ...shot.look, ...patch });
  const commit = (patch: Partial<Look>): void => studio.commitLook(patched(patch));
  const amount = ([key, label]: readonly [LookAmount, string]) => {
    const [min, max] = LOOK_RANGES[key];
    return (
      <div key={key} className="studio-dial">
        <span>{label}</span>
        <LiveInput
          type="range"
          value={String(look[key])}
          min={min}
          max={max}
          label={label}
          onPreview={(value) => studio.previewLook(patched({ [key]: Number(value) }))}
          onCommit={(value) => commit({ [key]: Number(value) })}
        />
        <output>{look[key].toFixed(2)}</output>
        <button type="button" disabled={look[key] === NEUTRAL_LOOK[key]} onClick={() => commit({ [key]: NEUTRAL_LOOK[key] })} title={`${label} : remettre à zéro`} aria-label={`${label} : remettre à zéro`}>
          <RotateCcw size={11} />
        </button>
      </div>
    );
  };
  const tone = ([key, label]: readonly [LookTone, string]) => (
    <div key={key} className="studio-dial">
      <span>{label}</span>
      <LiveInput type="color" value={look[key]} label={label} onPreview={(value) => studio.previewLook(patched({ [key]: value }))} onCommit={(value) => commit({ [key]: value })} />
      <output>{look[key] === NEUTRAL_LOOK[key] ? 'neutre' : ''}</output>
      <button type="button" disabled={look[key] === NEUTRAL_LOOK[key]} onClick={() => commit({ [key]: NEUTRAL_LOOK[key] })} title={`${label} : ne plus teinter`} aria-label={`${label} : ne plus teinter`}>
        <RotateCcw size={11} />
      </button>
    </div>
  );
  const onFireKey = shot.fire.some(({ t }) => Math.abs(t - frame.local) < 1e-3);
  const picking = studio.placing !== null && 'focus' in studio.placing;
  const focus = project && frame.camera ? project.focusOf(frame, frame.camera) : null;

  return (
    <div className="studio-panel studio-inspector studio-photo">
      <div className="studio-row-buttons">
        <strong>Plan {shot.id}</strong>
        <span className="studio-spacer" />
        <button type="button" className={studio.raw ? 'is-on' : ''} aria-pressed={studio.raw} onClick={() => studio.setRaw(!studio.raw)} title="Montrer l’image sans réglages, pour comparer (B)">
          <Eye size={13} /> Brut
        </button>
        <button type="button" onClick={studio.shareShotLook} title="Donner l’image de ce plan à toute la séquence. Annulable avec Ctrl+Z">
          <Copy size={13} /> À tous les plans
        </button>
      </div>

      <Section title="Composition">
        <div className="studio-field">
          <span>Guide</span>
          <ThemedSelect value={studio.guide} options={GUIDES} onChange={(guide) => studio.setGuide(guide as Guide)} />
        </div>
        <div className="studio-field">
          <span>Format</span>
          <ThemedSelect value={look.bars} options={BARS} onChange={(bars) => commit({ bars: bars as Look['bars'] })} />
        </div>
        <div className="studio-field">
          <span>Sujet</span>
          <div className="studio-row-buttons">
            {ACTORS.map(([id, name]) => (
              <button key={id} type="button" className={actor === id ? 'is-on' : ''} disabled={!frame.actors[id]} onClick={() => setActor(id)}>
                {name}
              </button>
            ))}
          </div>
        </div>
        <div className="studio-field">
          <span>Place</span>
          <div className="studio-row-buttons">
            {PLACES.map(({ id, label }) => (
              <button key={id} type="button" className={place === id ? 'is-on' : ''} onClick={() => setPlace(id)}>
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="studio-row-buttons">
          {SHOT_SIZES.map(({ id, label }) => (
            <button key={id} type="button" disabled={!project || !frame.actors[actor]} onClick={() => studio.frameActor(actor, id, place)} title="Pose une clé de caméra ici. L’axe et la focale ne changent pas">
              {label}
            </button>
          ))}
        </div>
        {!frame.actors[actor] && <p className="studio-hint">{actor === 'awa' ? 'Awa' : 'Tor'} n’est pas dans ce plan : rien à cadrer.</p>}
      </Section>

      <Section title="Profondeur">
        {amount(['blur', 'Ouverture'])}
        <div className="studio-field">
          <span>Net sur</span>
          <ThemedSelect value={look.focusOn} options={FOCUS_ON} onChange={(focusOn) => commit({ focusOn: focusOn as Look['focusOn'] })} />
        </div>
        <div className="studio-row-buttons">
          <button type="button" className={picking ? 'is-on' : ''} disabled={!frame.camera} onClick={() => studio.setPlacing(picking ? null : { focus: true })} title="Cliquer dans la vue ce qui doit être net">
            <Focus size={13} /> Viser dans la vue
          </button>
          {focus !== null && <span className="studio-hint">net à {focus.toFixed(1)} m</span>}
        </div>
        {look.blur === 0 && <p className="studio-hint">À zéro, tout est net. Le flou se voit dans la vue du plan.</p>}
      </Section>

      <Section title="Lumière">{LIGHT.map(amount)}</Section>
      <Section title="Couleur">
        <div className="studio-row-buttons">
          {LOOK_PRESETS.map(({ label, look: preset }) => (
            <button key={label} type="button" onClick={() => studio.commitLook(presetLook(shot.look, preset))}>
              {label}
            </button>
          ))}
        </div>
        {COLOUR.map(amount)}
        {TONES.map(tone)}
      </Section>
      <Section title="Tison">
        <div className="studio-dial">
          <span>Force</span>
          <LiveInput type="range" value={String(frame.fire)} min={0} max={1} label="Force du tison" onPreview={(value) => studio.previewFire(Number(value))} onCommit={(value) => studio.commitFire(Number(value))} />
          <output>{frame.fire.toFixed(2)}</output>
        </div>
        <p className="studio-hint">{onFireKey ? 'Une clé de force est ici.' : 'Changer la force pose une clé ici.'} Elle passe en douceur d’une clé à la suivante.</p>
        {TISON.map(amount)}
        <p className="studio-hint">Sans saturation, seule sa lumière garde sa couleur. La propagation rend la couleur à toute l’image, jusqu’à la fin du plan.</p>
      </Section>
      <Section title="Air">
        {AIR.map(amount)}
        <p className="studio-hint">La brume traîne au sol et fuit le feu. La chaleur ne se voit qu’au-dessus d’un feu qui brûle.</p>
      </Section>
      <Section title="Effets">{EFFECTS.map(amount)}</Section>
      <button type="button" className="studio-danger" disabled={!trimLook(look)} onClick={() => studio.commitLook({})}>
        <RotateCcw size={13} /> Image d’origine
      </button>
    </div>
  );
}
