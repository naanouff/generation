export const VALLEY_LIT_GRAPH_PATH = '/graphs/ValleyLitGraph.json';

export const HBAO_PARAMS_ON = [2.0, 1.5, 0.1, 4.0] as const;
export const HBAO_PARAMS_OFF = [2.0, 0, 0.1, 0] as const;

/** Passes sans effet la plupart du temps, donc à ne payer que si elles montrent quelque chose. */
export function optionalValleyPasses(shown: { fog: boolean; outline: boolean }): Record<string, boolean> {
  return {
    '04e_Fog': shown.fog,
    '04f_FogApply': shown.fog,
    '06_HoverMask': shown.outline,
    '06_SelectionMask': shown.outline,
    '06b_HoverHighlight': shown.outline,
    '06c_HoverOutline': shown.outline,
    '06d_SelectionOutline': shown.outline,
    '06e_ComposeOutline': shown.outline,
  };
}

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
