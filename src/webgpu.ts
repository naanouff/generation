export const WEBGPU_MISSING_MESSAGE =
  'WebGPU est requis pour afficher la maquette. Ouvre la page dans un navigateur compatible.';

export function isWebGpuAvailable(nav: Navigator = navigator): boolean {
  return Boolean(nav.gpu);
}
