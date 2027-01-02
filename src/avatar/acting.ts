import { faceWeights, type Expression } from './face';

export const EXPRESSION_SECONDS = 0.5;
const BLINK_SECONDS = 0.16;
/** Des écarts inégaux : un battement régulier fait automate. */
const BLINK_GAPS = [3.1, 4.6, 2.4, 5.2];
const BLINK_ROUND = BLINK_GAPS.reduce((sum, gap) => sum + gap, 0);

/** La paupière à cet instant : 0 ouverte, 1 fermée. Le même instant donne toujours la même image. */
export function blinkAt(seconds: number): number {
  let left = seconds % BLINK_ROUND;
  for (const gap of BLINK_GAPS) {
    if (left < gap) return Math.max(0, 1 - Math.abs((gap - left) / (BLINK_SECONDS / 2) - 1));
    left -= gap;
  }
  return 0;
}

/** Le visage pendant le passage d’une expression à la suivante. */
export function weightsBetween(
  from: readonly number[],
  to: { expression: Expression; strength: number },
  sinceSeconds: number
): number[] {
  const share = Math.min(1, Math.max(0, sinceSeconds / EXPRESSION_SECONDS));
  const eased = share * share * (3 - 2 * share);
  return faceWeights({ mood: { [to.expression]: to.strength }, blink: 0 }).map(
    (weight, index) => from[index]! + (weight - from[index]!) * eased
  );
}
