import { Crosshair } from 'lucide-react';
import { useState } from 'react';
import { EXPRESSIONS, type Expression } from '../../avatar/face';
import { EXPRESSION_LABELS } from '../../avatarStudio/labels';
import { faceKeyAt } from '../../cinematic/faceTrack';
import { ACTOR_IDS, type ActorId, type GazeTarget } from '../../cinematic/sequence';
import { faceOf, useStudio } from '../useStudioState';
import { LiveInput, Section } from './fields';

const NAMES: Readonly<Record<ActorId, string>> = { awa: 'Awa', tor: 'Tor' };
const GAZE_LABELS: Readonly<Record<Exclude<GazeTarget, 'point'>, string>> = { ahead: 'Droit devant', camera: 'La caméra', partner: 'L’autre' };

/** L’expression et le regard d’un acteur, à la tête de lecture. */
export function ActingPanel() {
  const { frame, selection, placing, setPlacing, previewFace, commitFace, playingHeads, setPlayingHeads } = useStudio();
  const [chosen, setChosen] = useState<ActorId>('awa');
  if (!frame) return <div className="studio-panel">Chargement de la séquence…</div>;
  const { shot, local } = frame;
  // Une clé de visage choisie dans la timeline désigne son acteur.
  const actor = (selection && faceOf(selection.track)) ?? chosen;
  const key = faceKeyAt(shot.faces[actor], local);
  const onKey = shot.faces[actor].some(({ t }) => Math.abs(t - local) < 1e-3);
  const present = frame.actors[actor] !== null;
  const aiming = placing !== null && 'gaze' in placing;
  return (
    <div className="studio-panel studio-inspector studio-photo">
      <ActorChoice actor={actor} choose={setChosen} />
      {!present && <p>{NAMES[actor]} n’est pas dans ce plan : poser d’abord une clé d’acteur.</p>}
      <p className="studio-hint">
        {onKey ? 'Un réglage change la clé sous la tête de lecture.' : 'Un réglage pose une clé à la tête de lecture.'}
      </p>
      <Section title="Expression">
        <div className="studio-row-buttons">
          {(Object.keys(EXPRESSIONS) as Expression[]).map((expression) => (
            <button key={expression} type="button" disabled={!present} className={key.expression === expression ? 'is-on' : ''} aria-pressed={key.expression === expression} onClick={() => commitFace(actor, { expression })}>
              {EXPRESSION_LABELS[expression]}
            </button>
          ))}
        </div>
        <Dial label="Force" value={key.strength} max={1} shown={`${Math.round(key.strength * 100)} %`} preview={(strength) => previewFace(actor, { strength })} commit={(strength) => commitFace(actor, { strength })} />
        <Dial label="Passage" value={key.fade} max={3} shown={`${key.fade.toFixed(1)} s`} preview={(fade) => previewFace(actor, { fade })} commit={(fade) => commitFace(actor, { fade })} />
      </Section>
      <Section title="Regard">
        <div className="studio-row-buttons">
          {(Object.entries(GAZE_LABELS) as [Exclude<GazeTarget, 'point'>, string][]).map(([gaze, label]) => (
            <button key={gaze} type="button" disabled={!present} className={key.gaze === gaze ? 'is-on' : ''} aria-pressed={key.gaze === gaze} onClick={() => commitFace(actor, { gaze })}>
              {label}
            </button>
          ))}
          <button type="button" disabled={!present} className={aiming || key.gaze === 'point' ? 'is-on' : ''} onClick={() => setPlacing(aiming ? null : { gaze: actor })} title="Un clic dans la vue choisit le point regardé (Échap pour arrêter)">
            <Crosshair size={13} /> {aiming ? 'Cliquer dans la vue…' : 'Viser dans la vue'}
          </button>
        </div>
        <p>La tête et les yeux se partagent le chemin. Pour regarder derrière, tourner d’abord l’acteur.</p>
      </Section>
      <Section title="Voir le visage bouger">
        <label>
          <input type="checkbox" checked={playingHeads} onChange={(event) => setPlayingHeads(event.target.checked)} /> Têtes d’essai, en tenue d’hiver
        </label>
        <p>Les tenues usées ont un visage peint : seule leur tête tourne. Ce choix ne s’enregistre pas.</p>
      </Section>
    </div>
  );
}

function ActorChoice({ actor, choose }: { actor: ActorId; choose: (actor: ActorId) => void }) {
  const { setSelection } = useStudio();
  return (
    <div className="studio-row-buttons">
      {ACTOR_IDS.map((id) => (
        <button
          key={id}
          type="button"
          className={id === actor ? 'is-on' : ''}
          aria-pressed={id === actor}
          onClick={() => {
            choose(id);
            setSelection(null);
          }}
        >
          {NAMES[id]}
        </button>
      ))}
    </div>
  );
}

function Dial({ label, value, max, shown, preview, commit }: { label: string; value: number; max: number; shown: string; preview: (value: number) => void; commit: (value: number) => void }) {
  return (
    <div className="studio-dial">
      <span>{label}</span>
      <LiveInput type="range" value={String(value)} min={0} max={max} step={0.05} label={label} onPreview={(next) => preview(Number(next))} onCommit={(next) => commit(Number(next))} />
      <output>{shown}</output>
    </div>
  );
}
