export const VALLEY_LIT_GRAPH_PATH = '/graphs/ValleyLitGraph.json';

export const HBAO_PARAMS_ON = [2.0, 1.5, 0.1, 4.0] as const;
export const HBAO_PARAMS_OFF = [2.0, 0, 0.1, 4.0] as const;

export const VALLEY_CSM = {
  fit: 'frustum',
  cascadeCount: 3,
  cascadeSplits: [30, 56, 104, 160],
} as const;

export type ValleyShadowRenderer = {
  csmFit: 'extent' | 'frustum';
  csmCascadeCount: 1 | 2 | 3 | 4;
  csmCascadeSplits: [number, number, number, number] | null;
  csmIncludeAabb: {
    min: [number, number, number];
    max: [number, number, number];
  } | null;
};

export function applyValleyShadowCascades(renderer: ValleyShadowRenderer): void {
  renderer.csmFit = VALLEY_CSM.fit;
  renderer.csmCascadeCount = VALLEY_CSM.cascadeCount;
  renderer.csmCascadeSplits = [...VALLEY_CSM.cascadeSplits];
  renderer.csmIncludeAabb = null;
}
