import { useCallback, useEffect, useRef, useState } from 'react';
import { blinkAt, weightsBetween } from '../avatar/acting';
import { FACE_SHAPES, faceWeights, GAZE_AHEAD } from '../avatar/face';
import { AvatarProject, type AvatarView } from '../avatar/stage/AvatarProject';
import type { InhabitantDress } from '../mocup/layout';
import { bootProject } from '../studio/bootProject';
import { ActingPanel, type Acting } from './ActingPanel';
import { CastPanel } from './CastPanel';
import { DRESS_LABELS } from './labels';
import { useCast } from './useCast';

const VIEWS: Record<AvatarView, string> = { face: 'Visage', profile: 'Profil', body: 'En pied' };
const BLINK = FACE_SHAPES.indexOf('blink');

export function AvatarApp() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [stage, setStage] = useState<AvatarProject | null>(null);
  const [status, setStatus] = useState('Chargement…');
  const [view, setView] = useState<AvatarView>('face');
  const [dress, setDress] = useState<InhabitantDress>('everyday');
  const [hour, setHour] = useState(11);
  const [height, setHeight] = useState(0);
  const [acting, setActing] = useState<Acting>({
    expression: 'neutral',
    strength: 1,
    manual: null,
    gaze: GAZE_AHEAD,
    blinking: true,
    breathing: false,
  });
  const cast = useCast(setStatus);
  const { member, dirty, save, undo, redo } = cast;
  /** Le visage montré à la dernière image, et le départ du passage en cours. */
  const face = useRef({ shown: faceWeights({ mood: {}, blink: 0 }), from: faceWeights({ mood: {}, blink: 0 }), since: 0 });

  useEffect(() => {
    let mounted = true;
    bootProject(canvas.current!, (share) => mounted && setStatus(`Chargement… ${Math.round(share * 100)} %`), new AvatarProject()).then(
      (project) => {
        if (!mounted) return;
        project.openStage();
        setStage(project);
        setStatus('');
      },
      (error: Error) => setStatus(error.message)
    );
    return () => {
      mounted = false;
    };
  }, []);

  const change = useCallback((patch: Partial<Acting>) => {
    if (patch.expression || patch.strength !== undefined) {
      face.current.from = face.current.shown;
      // Un curseur qu’on tire répond tout de suite ; une expression choisie s’installe.
      face.current.since = patch.expression ? performance.now() / 1000 : -Infinity;
    }
    setActing((held) => ({ ...held, ...patch }));
  }, []);

  const body = member?.body;
  useEffect(() => {
    if (stage && body) stage.frame(view, body);
  }, [stage, view, body]);

  useEffect(() => stage?.setSkyHour(hour), [stage, hour]);

  useEffect(() => {
    if (!stage || !member) return;
    let frame = 0;
    const draw = (): void => {
      const seconds = performance.now() / 1000;
      const held = acting.manual ?? weightsBetween(face.current.from, acting, seconds - face.current.since);
      face.current.shown = held;
      const lid = acting.blinking ? blinkAt(seconds) : 0;
      const weights = held.map((weight, index) => (index === BLINK ? weight + (1 - weight) * lid : weight));
      stage.show({ body: member.body, avatar: member.avatar, dress, weights, gaze: acting.gaze, breathing: acting.breathing }, seconds);
      frame = requestAnimationFrame(draw);
    };
    draw();
    setHeight(stage.heightOf(member.body));
    return () => cancelAnimationFrame(frame);
  }, [stage, member, acting, dress]);

  useEffect(() => {
    const press = (event: KeyboardEvent): void => {
      if (!event.ctrlKey && !event.metaKey) return;
      const act = { s: () => void save(), z: event.shiftKey ? redo : undo, y: redo }[event.key.toLowerCase()];
      if (!act) return;
      event.preventDefault();
      act();
    };
    window.addEventListener('keydown', press);
    return () => window.removeEventListener('keydown', press);
  }, [save, undo, redo]);

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent): void => {
      if (dirty) event.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const target = acting.manual ?? faceWeights({ mood: { [acting.expression]: acting.strength }, blink: 0 });
  return (
    <>
      <header>
        <strong>Studio d’avatar</strong>
        <button onClick={undo}>Annuler</button>
        <button onClick={redo}>Rétablir</button>
        <button className={dirty ? 'is-on' : ''} disabled={!dirty} onClick={() => void save()}>
          Enregistrer
        </button>
        <span className="status" role="status">
          {status || (dirty ? 'Modifié, pas encore enregistré' : '')}
        </span>
      </header>
      <main>
        <CastPanel cast={cast} height={height} />
        <section className="stage">
          <canvas ref={canvas} />
          <div className="bar">
            {(Object.keys(VIEWS) as AvatarView[]).map((name) => (
              <button
                key={name}
                className={view === name ? 'is-on' : ''}
                onClick={() => {
                  setView(name);
                  if (body) stage?.frame(name, body);
                }}
              >
                {VIEWS[name]}
              </button>
            ))}
            <select aria-label="Tenue" value={dress} onChange={(event) => setDress(event.target.value as InhabitantDress)}>
              {(Object.keys(DRESS_LABELS) as InhabitantDress[]).map((name) => (
                <option key={name} value={name}>
                  {DRESS_LABELS[name]}
                </option>
              ))}
            </select>
            <label>
              Heure {hour} h
              <input type="range" min={0} max={23} value={hour} onChange={(event) => setHour(Number(event.target.value))} />
            </label>
          </div>
        </section>
        <ActingPanel acting={acting} weights={target} canAct={!stage || !body || stage.canAct(body)} change={change} />
      </main>
    </>
  );
}
