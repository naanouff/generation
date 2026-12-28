import {
  TransformComponent,
  type GltfAnimationPlayerComponent,
} from '@naanouff/w3dts-core';
import { NavAgentComponent } from '@naanouff/w3dts-ai-agents';
import {
  AnimationMixer,
  evaluateRotationTrack,
  evaluateTranslationTrack,
  type GltfAnimationClip,
} from '@naanouff/w3dts-animation';
import { quat, vec3 } from 'gl-matrix';
import { headingTowardPath } from './inhabitantGait';
import {
  createLocomotionMachine,
  type LocomotionBlend,
  type LocomotionOutput,
} from './inhabitantLocomotion';
import { locomotionPlaybackRate } from './locomotionPlayback';
import { wrapAngle } from './navPath';
import { NAV_ARRIVAL_RADIUS } from '../navPace';
import type { InhabitantDrive } from '../navRuntime';

type PoseSample = {
  translation: Map<number, vec3>;
  rotation: Map<number, quat>;
};

type Machine = ReturnType<typeof createLocomotionMachine>;

const machines = new Map<number, Machine>();
const mixers = new Map<number, LocomotionMixer>();

export function applyInhabitantLocomotion(input: {
  entity: number;
  transform: TransformComponent;
  player: GltfAnimationPlayerComponent;
  agent: NavAgentComponent | undefined;
  drive: InhabitantDrive | undefined;
  translating: boolean;
  deltaTime: number;
  pace?: number;
  bodyScale?: number;
}): LocomotionOutput {
  const body = input.drive?.body ?? 'corps-h-adulte';
  let machine = machines.get(input.entity);
  if (!machine) {
    machine = createLocomotionMachine({ seed: input.entity + 1, body });
    machines.set(input.entity, machine);
  }

  const yaw = yawFromRotation(input.transform.rotation);
  const path = input.agent?.path ?? [];
  const pathIndex = input.agent?.pathIndex ?? 0;
  const desired = headingTowardPath(
    [input.transform.position[0], input.transform.position[1], input.transform.position[2]],
    path,
    pathIndex
  );
  const headingError = desired === null ? 0 : wrapAngle(desired - yaw);
  const dest = input.drive?.destination;
  const arrived =
    !input.translating &&
    dest !== null &&
    dest !== undefined &&
    Math.hypot(input.transform.position[0] - dest[0], input.transform.position[2] - dest[2]) <=
      NAV_ARRIVAL_RADIUS * 4;
  const tripId = dest ? `${dest[0].toFixed(2)}:${dest[2].toFixed(2)}` : input.drive?.wander ? 'wander' : 'idle';

  let mixer = mixers.get(input.entity);
  if (!mixer) {
    mixer = new LocomotionMixer(input.player.clips);
    mixers.set(input.entity, mixer);
    input.player.mixer = mixer as unknown as AnimationMixer;
  }

  const pose = machine.step(
    {
      translating: input.translating,
      headingError,
      hasPath: path.length > 0 && pathIndex < path.length,
      arrived,
      workClip: input.drive?.workClip ?? null,
      speed: input.translating ? (input.agent?.speed ?? 0) : 0,
      health: input.drive?.health ?? 100,
      tripId,
      clipEnded: mixer.clipEnded(),
    },
    input.deltaTime
  );
  mixer.consumeClipEnded();
  const blend =
    pose.clip === 'Injured_Walk' && pose.state === 'Locomote'
      ? { idle: 0, walk: 1, run: 0 }
      : pose.blend;
  const locomoting = pose.state === 'Locomote';
  mixer.setPose(pose.clip, blend, pose.fade, locomoting);
  const pace = Math.max(1, input.pace ?? 1);
  const groundSpeed = input.translating ? (input.agent?.speed ?? 0) / pace : 0;
  mixer.setRates(
    locomotionChannelRates({
      groundSpeed,
      clip: pose.clip,
      locomoting,
      bodyScale: input.bodyScale ?? 1,
    })
  );
  return pose;
}

const RUN_CLIP_NAMES = new Set(['Running', 'Run_02', 'Run_03', 'run_fast_5_inplace']);

export function locomotionBlendClipNames(clip: string): { idle: string; walk: string; run: string } {
  const idle = 'Short_Breathe_and_Look_Around';
  if (RUN_CLIP_NAMES.has(clip)) {
    return { idle, walk: 'Walking', run: clip };
  }
  return { idle, walk: clip, run: 'Running' };
}

export function locomotionChannelRates(input: {
  groundSpeed: number;
  clip: string;
  locomoting: boolean;
  bodyScale: number;
}): { idle: number; walk: number; run: number } {
  if (!input.locomoting || input.groundSpeed <= 0) return { idle: 1, walk: 1, run: 1 };
  const names = locomotionBlendClipNames(input.clip);
  return {
    idle: 1,
    walk: locomotionPlaybackRate({
      groundSpeed: input.groundSpeed,
      clip: names.walk,
      bodyScale: input.bodyScale,
    }),
    run: locomotionPlaybackRate({
      groundSpeed: input.groundSpeed,
      clip: names.run,
      bodyScale: input.bodyScale,
    }),
  };
}

export class LocomotionMixer {
  public speed = 1;
  private idleRate = 1;
  private walkRate = 1;
  private runRate = 1;
  private idleTime = 0;
  private walkTime = 0;
  private runTime = 0;
  private fade = 1;
  private clip = '';
  private blend: LocomotionBlend = { idle: 1, walk: 0, run: 0 };
  private locomoting = false;
  private ended = false;
  private previous: PoseSample | null = null;
  private current: PoseSample | null = null;

  public constructor(private readonly clips: readonly GltfAnimationClip[]) {}

  public clipEnded(): boolean {
    return this.ended;
  }

  public consumeClipEnded(): void {
    this.ended = false;
  }

  public setPose(clip: string, blend: LocomotionBlend, fade: number, locomoting: boolean): void {
    if (clip !== this.clip) this.idleTime = 0;
    this.clip = clip;
    this.blend = blend;
    this.fade = fade;
    this.locomoting = locomoting;
  }

  public setRates(rates: { idle: number; walk: number; run: number }): void {
    this.idleRate = rates.idle;
    this.walkRate = rates.walk;
    this.runRate = rates.run;
  }

  public advance(deltaSeconds: number): void {
    const dt = deltaSeconds * this.speed;
    const clip = this.clipByName(this.clip);
    const duration = clip ? clipDuration(clip) : 0;
    this.idleTime += dt * this.idleRate;
    if (duration > 0 && this.idleTime >= duration - 1e-3) {
      this.ended = true;
      this.idleTime %= duration;
    }
    this.walkTime += dt * this.walkRate;
    this.runTime += dt * this.runRate;
  }

  public apply(params: {
    setTranslation: (nodeIndex: number, v: vec3) => void;
    setRotation: (nodeIndex: number, q: quat) => void;
    setScale: (nodeIndex: number, v: vec3) => void;
  }): void {
    const next = this.locomoting ? this.sampleBlend() : this.sampleClip(this.clip, this.idleTime);
    const pose =
      this.previous && this.fade < 1 ? blendSamples(this.previous, next, this.fade) : next;
    this.current = next;
    if (this.fade >= 1) this.previous = next;
    else this.previous = pose;
    for (const [node, value] of pose.translation) params.setTranslation(node, value);
    for (const [node, value] of pose.rotation) params.setRotation(node, value);
  }

  private sampleBlend(): PoseSample {
    const names = locomotionBlendClipNames(this.clip);
    const idle = this.sampleClip(names.idle, this.idleTime);
    const walk = this.sampleClip(names.walk, this.walkTime);
    const run = this.sampleClip(names.run, this.runTime);
    const walkPose = blendSamples(idle, walk, this.blend.walk + this.blend.run);
    return blendSamples(walkPose, run, this.blend.run);
  }

  private sampleClip(name: string, time: number): PoseSample {
    const clip = this.clipByName(name) ?? this.clips[0];
    const sample: PoseSample = { translation: new Map(), rotation: new Map() };
    if (!clip) return sample;
    const duration = Math.max(clipDuration(clip), 1e-4);
    const t = time % duration;
    for (const channel of clip.channels) {
      const sampler = clip.samplers[channel.samplerIndex];
      if (!sampler) continue;
      if (channel.path === 'translation') {
        const out = vec3.create();
        evaluateTranslationTrack(sampler.input, sampler.output, sampler.interpolation, t, out);
        sample.translation.set(channel.targetNodeIndex, out);
      } else if (channel.path === 'rotation') {
        const out = quat.create();
        evaluateRotationTrack(sampler.input, sampler.output, sampler.interpolation, t, out);
        sample.rotation.set(channel.targetNodeIndex, out);
      }
    }
    return sample;
  }

  private clipByName(name: string): GltfAnimationClip | undefined {
    return this.clips.find((clip) => clip.name === name);
  }
}

function blendSamples(from: PoseSample, to: PoseSample, weight: number): PoseSample {
  const translation = new Map<number, vec3>();
  const rotation = new Map<number, quat>();
  const nodes = new Set([...from.translation.keys(), ...to.translation.keys()]);
  for (const node of nodes) {
    const a = from.translation.get(node) ?? to.translation.get(node)!;
    const b = to.translation.get(node) ?? a;
    const out = vec3.create();
    vec3.lerp(out, a, b, weight);
    translation.set(node, out);
  }
  const bones = new Set([...from.rotation.keys(), ...to.rotation.keys()]);
  for (const node of bones) {
    const a = from.rotation.get(node) ?? to.rotation.get(node)!;
    const b = to.rotation.get(node) ?? a;
    const out = quat.create();
    quat.slerp(out, a, b, weight);
    rotation.set(node, out);
  }
  return { translation, rotation };
}

function clipDuration(clip: GltfAnimationClip): number {
  let duration = 0;
  for (const sampler of clip.samplers) {
    const last = sampler.input[sampler.input.length - 1] ?? 0;
    if (last > duration) duration = last;
  }
  return duration;
}

function yawFromRotation(rotation: ArrayLike<number>): number {
  const sine = 2 * (rotation[3]! * rotation[1]! + rotation[0]! * rotation[2]!);
  const cosine = 1 - 2 * (rotation[1]! * rotation[1]! + rotation[2]! * rotation[2]!);
  return Math.atan2(sine, cosine);
}
