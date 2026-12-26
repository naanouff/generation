import { VALLEY_ORIGIN, VALLEY_WORLD_SIZE } from './blockout/valleyGraph';

export const VALLEY_LIT_GRAPH_PATH = '/graphs/ValleyLitGraph.json';

export const HBAO_PARAMS_ON = [2.0, 1.5, 0.1, 4.0] as const;
export const HBAO_PARAMS_OFF = [2.0, 0, 0.1, 4.0] as const;

export const VALLEY_SHADOW_VOLUME = {
  min: [VALLEY_ORIGIN, -1, VALLEY_ORIGIN] as [number, number, number],
  max: [VALLEY_ORIGIN + VALLEY_WORLD_SIZE, 8, VALLEY_ORIGIN + VALLEY_WORLD_SIZE] as [
    number,
    number,
    number,
  ],
};
