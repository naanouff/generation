import { VALLEY_ORIGIN, VALLEY_WORLD_SIZE } from './blockout/valleyGraph';

export const VALLEY_LIT_GRAPH_PATH = '/graphs/ValleyLitGraph.json';

export const VALLEY_SHADOW_VOLUME = {
  min: [VALLEY_ORIGIN, -1, VALLEY_ORIGIN] as [number, number, number],
  max: [VALLEY_ORIGIN + VALLEY_WORLD_SIZE, 8, VALLEY_ORIGIN + VALLEY_WORLD_SIZE] as [
    number,
    number,
    number,
  ],
};
