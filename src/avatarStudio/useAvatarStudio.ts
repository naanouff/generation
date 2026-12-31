import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { blinkAt, weightsBetween } from '../avatar/acting';
import { FACE_SHAPES, faceWeights, GAZE_AHEAD, type Expression, type Gaze } from '../avatar/face';
import { FREE_HANDS, holdAt, type HandHold, type Hands, type HandSide } from '../avatar/hands';
import { AvatarProject, type AvatarView, type Pulled } from '../avatar/stage/AvatarProject';
import type { Vec3 } from '../cinematic/sequence';
import { bootProject } from '../studio/bootProject';
import { useCast } from './useCast';

const BLINK = FACE_SHAPES.indexOf('blink');

export type Acting = {
  expression: Expression;
  strength: number;
  /** Les huit formes réglées à la main, ou null quand l’expression commande. */
  manual: number[] | null;
  gaze: Gaze;
  /** Le point à regarder dans la vue, ou null quand les yeux suivent `gaze`. */
  target: Vec3 | null;
  /** Ce qui tient chaque main, ou null quand elle suit le geste. */
  hands: Hands;
  /** La cible que tire le trident. */
  pulled: Pulled | null;
  blinking: boolean;
  breathing: boolean;
};

export type AvatarStudio = ReturnType<typeof useAvatarStudioState>;
export const AvatarStudioContext = createContext<AvatarStudio | null>(null);

export function useAvatarStudio(): AvatarStudio {
  const studio = useContext(AvatarStudioContext);
  if (!studio) throw new Error('Panneau hors du studio d’avatar.');
  return studio;
}

function handWith(hands: Hands, side: HandSide, patch: Partial<HandHold>): Hands {
  const hold = hands[side];
  return hold ? { ...hands, [side]: { ...hold, ...patch } } : hands;
}

/** La cible que tient le trident va là. */
function pullTo(acting: Acting, at: Vec3): Acting {
  if (!acting.pulled) return acting;
  if (acting.pulled === 'gaze') return { ...acting, target: at };
  return { ...acting, hands: handWith(acting.hands, acting.pulled, { at }) };
}

/** Tout ce que partagent les panneaux du studio, et l’image montrée à chaque instant. */
export function useAvatarStudioState() {
  // Les panneaux se démontent quand on les range : le canvas du moteur, lui, reste le même.
  const canvas = useMemo(() => document.createElement('canvas'), []);
  const [stage, setStage] = useState<AvatarProject | null>(null);
  const [status, setStatus] = useState('Chargement…');
  const [view, setView] = useState<AvatarView>('face');
  const [close, setClose] = useState(true);
  const [hour, setHour] = useState(11);
  const [height, setHeight] = useState(0);
  const [acting, setActing] = useState<Acting>({
    expression: 'neutral',
    strength: 1,
    manual: null,
    gaze: GAZE_AHEAD,
    target: null,
    hands: FREE_HANDS,
    pulled: null,
    blinking: true,
    breathing: false,
  });
  const cast = useCast(setStatus);
  const { member } = cast;
  const body = member?.body;
  /** Le visage montré à la dernière image, et le départ du passage en cours. */
  const face = useRef({ shown: faceWeights({ mood: {}, blink: 0 }), from: faceWeights({ mood: {}, blink: 0 }), since: 0 });

  const change = useCallback((patch: Partial<Acting>) => {
    if (patch.expression || patch.strength !== undefined) {
      face.current.from = face.current.shown;
      // Un curseur qu’on tire répond tout de suite ; une expression choisie s’installe.
      face.current.since = patch.expression ? performance.now() / 1000 : -Infinity;
    }
    setActing((held) => ({ ...held, ...patch }));
  }, []);

  useEffect(() => {
    let mounted = true;
    bootProject(canvas, (share) => mounted && setStatus(`Chargement… ${Math.round(share * 100)} %`), new AvatarProject()).then(
      (project) => {
        if (!mounted) return;
        project.openStage();
        project.followTarget((at) => setActing((held) => pullTo(held, at)));
        setStage(project);
        setStatus('');
      },
      (error: Error) => setStatus(error.message)
    );
    return () => {
      mounted = false;
    };
  }, [canvas]);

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
      const { gaze, target, hands, pulled, breathing } = acting;
      stage.show({ member, weights, gaze, target, hands, pulled, breathing, close }, seconds);
      frame = requestAnimationFrame(draw);
    };
    draw();
    setHeight(stage.heightOf(member, close));
    return () => cancelAnimationFrame(frame);
  }, [stage, member, acting, close]);

  return {
    canvas,
    cast,
    status,
    view,
    /** Reprendre la même vue la recadre. */
    look: (next: AvatarView): void => {
      setView(next);
      if (body) stage?.frame(next, body);
    },
    close,
    setClose,
    hour,
    setHour,
    height,
    acting,
    change,
    weights: acting.manual ?? faceWeights({ mood: { [acting.expression]: acting.strength }, blink: 0 }),
    canAct: !stage || !body || stage.canAct(body, close),
    hasFace: !stage || !body || stage.hasFaceForms(body),
    toggleTarget: (): void => {
      if (!stage || !body) return;
      if (acting.target) change({ target: null, pulled: acting.pulled === 'gaze' ? null : acting.pulled });
      else change({ target: stage.targetStart(body), pulled: 'gaze' });
    },
    /** Pose une cible sur la main là où elle est, ou la rend à son geste. */
    toggleHand: (side: HandSide): void => {
      const at = acting.hands[side] || !stage || !member ? null : stage.handStart(member, close, side);
      change({ hands: { ...acting.hands, [side]: at && holdAt(at) }, pulled: at ? side : acting.pulled === side ? null : acting.pulled });
    },
    setHand: (side: HandSide, patch: Partial<HandHold>): void => change({ hands: handWith(acting.hands, side, patch) }),
  };
}
