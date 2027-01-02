import {
  evaluateRotationTrack,
  evaluateTranslationTrack,
  type AnimationPoseTarget,
  type AnimationSource,
  type GltfAnimationClip,
} from '@naanouff/w3dts-animation';
import { quat, vec3 } from 'gl-matrix';
import { isStrideClip, strideClipShare, type PoseLayer } from './locomotionPlayback';

/** Part du clip à lire après tant de foulées, ou null si ce clip suit le temps. */
export type StrideReader = (clip: string, strides: number) => number | null;

const inhabitantStrides: StrideReader = (clip, strides) =>
  isStrideClip(clip) ? strideClipShare(clip, strides) : null;

type PoseSample = {
  translation: Map<number, vec3>;
  rotation: Map<number, quat>;
};

export type MixerPose = {
  poseId: number;
  transition: number;
  layers: readonly PoseLayer[];
  rate: number;
  /** Foulées par seconde de jeu. */
  strideRate: number;
};

/** Un clip à un instant précis : le montage d’une cut scene ne dépend pas de ce qui a été joué avant. */
export type HeldLayer = { clip: string; weight: number; time: number; strides: number };

/**
 * Lit les clips d’un habitant. Les clips de marche et de course avancent sur une foulée commune, donc
 * se mélangent sans croiser les jambes. À chaque nouvelle pose, l’écart avec la dernière image
 * affichée se résorbe en douceur pendant que le nouveau clip joue déjà : rien ne saute ni ne se fige.
 */
export class PoseMixer implements AnimationSource {
  public speed = 1;
  private pose: MixerPose | null = null;
  private time = 0;
  private strides = 0;
  private ended = false;
  private shown: PoseSample | null = null;
  private offset: PoseSample | null = null;
  private offsetPending = false;
  private transitionTime = 0;
  private held: readonly HeldLayer[] | null = null;
  /** Première image de l’attente : la pose des os qu’un clip n’anime pas (doigts, bassin des pivots). */
  private readonly rest: PoseSample;
  private readonly clips: ReadonlyMap<string, GltfAnimationClip>;
  /** Mesurée au premier emploi : la lire calcule le clip (`lazyClip`). */
  private readonly durations = new Map<string, number>();

  public constructor(
    clips: readonly GltfAnimationClip[],
    private readonly strideShare: StrideReader = inhabitantStrides
  ) {
    this.clips = new Map(clips.map((clip) => [clip.name, clip]));
    this.rest = clips[0] ? sampleTracks(clips[0], 0) : { translation: new Map(), rotation: new Map() };
  }

  /** Une pose est demandée, mais rien n’a encore été montré : le corps a toujours les bras en croix. */
  public get awaitsFirstPose(): boolean {
    return this.pose !== null && this.shown === null;
  }

  /** Le clip qui mène la pose, et où il en est. */
  public get playing(): { clip: string; time: number; duration: number } | null {
    const clip = this.held ? undefined : this.pose?.layers[0]?.clip;
    return clip === undefined ? null : { clip, time: this.time, duration: this.durationOf(clip) };
  }

  /** Vrai une seule fois par tour de clip. */
  public takeClipEnded(): boolean {
    const ended = this.ended;
    this.ended = false;
    return ended;
  }

  public setPose(pose: MixerPose): void {
    if (this.pose && this.pose.poseId !== pose.poseId) {
      this.time = 0;
      this.ended = false;
      this.offsetPending = true;
      this.transitionTime = 0;
    }
    this.pose = pose;
  }

  /** Montre exactement ces clips à ces instants, sans fondu ni horloge propre. */
  public hold(layers: readonly HeldLayer[]): void {
    this.held = layers;
  }

  public advance(deltaSeconds: number): void {
    if (this.held || !this.pose) return;
    const dt = deltaSeconds * this.speed;
    this.transitionTime += dt;
    this.strides += dt * this.pose.strideRate;
    this.time += dt * this.pose.rate;
    const duration = this.durationOf(this.pose.layers[0]?.clip ?? '');
    if (duration > 0 && this.time >= duration - 1e-3) {
      this.ended = true;
      this.time %= duration;
    }
  }

  public apply(params: AnimationPoseTarget): void {
    if (this.held) {
      this.show(params, this.sampleLayers(this.held));
      return;
    }
    if (!this.pose) return;
    const target = this.sampleLayers(this.pose.layers);
    if (this.offsetPending && this.shown) this.offset = poseOffset(this.shown, target);
    this.offsetPending = false;

    const left = 1 - smootherstep(this.transitionTime / Math.max(this.pose.transition, 1e-4));
    if (this.offset && left > 0) addOffset(target, this.offset, left);
    else this.offset = null;

    this.show(params, target);
  }

  private durationOf(name: string): number {
    const known = this.durations.get(name);
    if (known !== undefined) return known;
    const clip = this.clips.get(name);
    const duration = clip ? clipDuration(clip) : 0;
    this.durations.set(name, duration);
    return duration;
  }

  private show(params: AnimationPoseTarget, target: PoseSample): void {
    this.shown = target;
    for (const [node, value] of target.translation) params.setTranslation(node, value);
    for (const [node, value] of target.rotation) params.setRotation(node, value);
  }

  private sampleLayers(layers: readonly (PoseLayer & Partial<HeldLayer>)[]): PoseSample {
    let mixed: PoseSample | null = null;
    let total = 0;
    for (const layer of layers) {
      const sample = this.sampleClip(layer.clip, layer.time ?? this.time, layer.strides ?? this.strides);
      total += layer.weight;
      if (mixed) blendInto(mixed, sample, layer.weight / total);
      else mixed = sample;
    }
    return mixed ?? { translation: new Map(), rotation: new Map() };
  }

  private sampleClip(name: string, time: number, strides: number): PoseSample {
    const clip = this.clips.get(name);
    if (!clip) throw new Error(`Le clip ${name} est absent du personnage.`);
    const duration = this.durationOf(name);
    const share = this.strideShare(name, strides);
    const sample = sampleTracks(clip, share === null ? time % Math.max(duration, 1e-4) : share * duration);
    for (const [node, value] of this.rest.translation) {
      if (!sample.translation.has(node)) sample.translation.set(node, vec3.clone(value));
    }
    for (const [node, value] of this.rest.rotation) {
      if (!sample.rotation.has(node)) sample.rotation.set(node, quat.clone(value));
    }
    return sample;
  }
}

function sampleTracks(clip: GltfAnimationClip, time: number): PoseSample {
  const sample: PoseSample = { translation: new Map(), rotation: new Map() };
  for (const channel of clip.channels) {
    const sampler = clip.samplers[channel.samplerIndex];
    if (!sampler) continue;
    if (channel.path === 'translation') {
      const out = vec3.create();
      evaluateTranslationTrack(sampler.input, sampler.output, sampler.interpolation, time, out);
      sample.translation.set(channel.targetNodeIndex, out);
    } else if (channel.path === 'rotation') {
      const out = quat.create();
      evaluateRotationTrack(sampler.input, sampler.output, sampler.interpolation, time, out);
      sample.rotation.set(channel.targetNodeIndex, out);
    }
  }
  return sample;
}

function blendInto(into: PoseSample, from: PoseSample, weight: number): void {
  for (const [node, value] of from.translation) {
    const base = into.translation.get(node);
    if (base) vec3.lerp(base, base, value, weight);
    else into.translation.set(node, value);
  }
  for (const [node, value] of from.rotation) {
    const base = into.rotation.get(node);
    if (base) quat.slerp(base, base, value, weight);
    else into.rotation.set(node, value);
  }
}

function poseOffset(shown: PoseSample, target: PoseSample): PoseSample {
  const offset: PoseSample = { translation: new Map(), rotation: new Map() };
  for (const [node, value] of target.translation) {
    const from = shown.translation.get(node);
    if (from) offset.translation.set(node, vec3.subtract(vec3.create(), from, value));
  }
  for (const [node, value] of target.rotation) {
    const from = shown.rotation.get(node);
    if (!from) continue;
    const delta = quat.multiply(quat.create(), from, quat.conjugate(quat.create(), value));
    offset.rotation.set(node, quat.normalize(delta, delta));
  }
  return offset;
}

const IDENTITY = quat.create();
const partial = quat.create();

function addOffset(target: PoseSample, offset: PoseSample, share: number): void {
  for (const [node, value] of offset.translation) {
    const base = target.translation.get(node);
    if (base) vec3.scaleAndAdd(base, base, value, share);
  }
  for (const [node, value] of offset.rotation) {
    const base = target.rotation.get(node);
    if (base) quat.multiply(base, quat.slerp(partial, IDENTITY, value, share), base);
  }
}

function smootherstep(value: number): number {
  const t = Math.min(1, Math.max(0, value));
  return t * t * t * (t * (t * 6 - 15) + 10);
}

function clipDuration(clip: GltfAnimationClip): number {
  let duration = 0;
  for (const sampler of clip.samplers) {
    duration = Math.max(duration, sampler.input[sampler.input.length - 1] ?? 0);
  }
  return duration;
}
