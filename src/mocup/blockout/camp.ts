import { CAMP } from '../layout';
import { sampleValleyHeight, type ValleyHeightfield } from './valleyHeight';

export function buildCamp(field: ValleyHeightfield): { fireY: number } {
  const ground = sampleValleyHeight(field, CAMP.fire.x, CAMP.fire.z);
  return { fireY: ground + 0.48 };
}
