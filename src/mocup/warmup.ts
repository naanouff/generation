/** Une image plus longue trahit un shader ou une texture encore en préparation. */
const SMOOTH_FRAME_SECONDS = 0.12;
const SMOOTH_FRAMES = 15;
/** Une machine lente n’attend pas indéfiniment : au-delà, on lève le rideau. */
const LONGEST_WAIT_FRAMES = 150;

export type Warmup = { tick: (ready: boolean, seconds: number) => boolean };

/** Dit quand la scène, une fois complète, s’affiche sans à-coup. */
export function createWarmup(): Warmup {
  let smooth = 0;
  let waited = 0;
  return {
    tick(ready, seconds) {
      if (!ready) return false;
      waited += 1;
      smooth = seconds <= SMOOTH_FRAME_SECONDS ? smooth + 1 : 0;
      return smooth >= SMOOTH_FRAMES || waited >= LONGEST_WAIT_FRAMES;
    },
  };
}
