const ADULT_LOCOMOTION_SPEED: Record<string, number> = {
  Walking: 1.517,
  Casual_Walk: 0.862,
  Confident_Strut: 1.14,
  Proud_Strut: 0.788,
  Walking_Woman: 1.399,
  Skip_Forward: 1.178,
  Injured_Walk: 0.559,
  Running: 2.712,
  Run_02: 2.534,
  Run_03: 2.374,
  run_fast_5_inplace: 1.955,
};

export function authoredLocomotionSpeed(clip: string): number {
  return ADULT_LOCOMOTION_SPEED[clip] ?? ADULT_LOCOMOTION_SPEED.Walking!;
}

export function locomotionPlaybackRate(input: {
  groundSpeed: number;
  clip: string;
  bodyScale: number;
}): number {
  if (input.groundSpeed <= 0) return 1;
  const authored = authoredLocomotionSpeed(input.clip) * Math.max(input.bodyScale, 1e-4);
  return input.groundSpeed / authored;
}
