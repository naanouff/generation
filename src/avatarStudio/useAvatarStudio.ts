import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { blinkAt, weightsBetween } from '../avatar/acting';
import { FACE_SHAPES, faceWeights, GAZE_AHEAD, type Expression, type Gaze } from '../avatar/face';
import { FREE_FEET, standAt, type Feet, type FootHold } from '../avatar/feet';
import { speakOver } from '../avatar/mouth';
import { FREE_HANDS, holdAt, type HandHold, type Hands } from '../avatar/hands';
import { SIDES, type Side } from '../avatar/sides';
import { AvatarProject, type AvatarView, type Pulled } from '../avatar/stage/AvatarProject';
import type { Vec3 } from '../cinematic/sequence';
import { bootProject } from '../studio/bootProject';
import { useCast } from './useCast';
import { useSpeech } from './useSpeech';

const BLINK = FACE_SHAPES.indexOf('blink');

export type Acting = {
  expression: Expression;
  strength: number;
  /** Les formes, la mâchoire et la langue réglées à la main, ou null quand l’expression commande. */
  manual: number[] | null;
  gaze: Gaze;
  /** Le point à regarder dans la vue, ou null quand les yeux suivent `gaze`. */
  target: Vec3 | null;
  /** Ce qui tient chaque main, ou null quand elle suit le geste. */
  hands: Hands;
  /** Ce qui tient chaque pied, ou null quand il suit le geste. */
  feet: Feet;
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

function limbWith<Hold>(holds: Readonly<Record<Side, Hold | null>>, side: Side, patch: Partial<Hold>): Readonly<Record<Side, Hold | null>> {
  const hold = holds[side];
  return hold ? { ...holds, [side]: { ...hold, ...patch } } : holds;
}

/** La cible que tient le trident va là. */
function pullTo(acting: Acting, at: Vec3): Acting {
  const { pulled, hands, feet } = acting;
  if (pulled === 'gaze') return { ...acting, target: at };
  for (const side of SIDES) {
    if (pulled === `${side}Hand`) return { ...acting, hands: limbWith(hands, side, { at }) };
    if (pulled === `${side}Foot`) return { ...acting, feet: limbWith(feet, side, { at }) };
  }
  return acting;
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
    feet: FREE_FEET,
    pulled: null,
    blinking: true,
    breathing: false,
  });
  const cast = useCast(setStatus);
  const { member } = cast;
  const speaking = useSpeech(setStatus, member);
  const { mouthNow, strength: voice } = speaking;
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
      const felt = held.map((weight, index) => (index === BLINK ? weight + (1 - weight) * lid : weight));
      const mouth = mouthNow(seconds);
      const weights = mouth ? speakOver(felt, mouth, voice) : felt;
      const { gaze, target, hands, feet, pulled, breathing } = acting;
      stage.show({ member, weights, gaze, target, hands, feet, pulled, breathing, close }, seconds);
      frame = requestAnimationFrame(draw);
    };
    draw();
    setHeight(stage.heightOf(member, close));
    return () => cancelAnimationFrame(frame);
  }, [stage, member, acting, close, mouthNow, voice]);

  const look = (next: AvatarView): void => {
    setView(next);
    if (body) stage?.frame(next, body);
  };
  /** Où poser la cible d’un membre : là où il est déjà. Rien s’il en a une, ou si la scène n’est pas prête. */
  const startOf = (limb: 'hands' | 'feet', side: Side): Vec3 | null =>
    acting[limb][side] || !stage || !member ? null : stage.limbStart(member, close, limb, side);
  /** Le trident passe à la cible posée, et lâche celle qu’on retire. */
  const pulledAfter = (name: Pulled, at: Vec3 | null): Pulled | null => (at ? name : acting.pulled === name ? null : acting.pulled);

  return {
    canvas,
    cast,
    status,
    view,
    /** Reprendre la même vue la recadre. */
    look,
    close,
    setClose,
    hour,
    setHour,
    height,
    acting,
    change,
    weights: acting.manual ?? faceWeights({ mood: { [acting.expression]: acting.strength }, blink: 0 }),
    canAct: !stage || !body || stage.canAct(body, close),
    /** La phrase à dire, et sa lecture. */
    speaking,
    canSpeak: !stage || !body || stage.canSpeak(body, close),
    hasFace: !stage || !body || stage.hasFaceForms(body),
    takesHairdo: !stage || !body || stage.takesHairdo(body),
    toggleTarget: (): void => {
      if (!stage || !body) return;
      if (acting.target) change({ target: null, pulled: acting.pulled === 'gaze' ? null : acting.pulled });
      else change({ target: stage.targetStart(body), pulled: 'gaze' });
    },
    /** Pose une cible sur la main là où elle est, ou la rend à son geste. */
    toggleHand: (side: Side): void => {
      const at = startOf('hands', side);
      change({ hands: { ...acting.hands, [side]: at && holdAt(at) }, pulled: pulledAfter(`${side}Hand`, at) });
    },
    setHand: (side: Side, patch: Partial<HandHold>): void => change({ hands: limbWith(acting.hands, side, patch) }),
    /** De même pour un pied. La vue recule : de près, on ne voit pas les jambes. */
    toggleFoot: (side: Side): void => {
      const at = startOf('feet', side);
      if (at && view !== 'body') look('body');
      change({ feet: { ...acting.feet, [side]: at && standAt(at) }, pulled: pulledAfter(`${side}Foot`, at) });
    },
    setFoot: (side: Side, patch: Partial<FootHold>): void => change({ feet: limbWith(acting.feet, side, patch) }),
  };
}
