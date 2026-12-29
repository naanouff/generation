import {
  PARTICLE_GRAPH_KNOWN_NODE_TYPES,
  defaultParticleNodeTemplateLibrary,
  type ParticleGraphNode,
} from '@naanouff/w3dts-particles';

export const FIRE_LIFE_NODE = 'FireLife';

/**
 * The stock nodes can neither grow a particle nor tell the shader its age.
 * This one eases the size from `startSize` to `endSize` and writes age and seed in the instance color.
 */
export function registerFireLifeNode(): void {
  (PARTICLE_GRAPH_KNOWN_NODE_TYPES as Set<string>).add(FIRE_LIFE_NODE);
  defaultParticleNodeTemplateLibrary.register(FIRE_LIFE_NODE, {
    generateUpdate: (node, { stateVar: p, indexVar }) => `
  // FireLife
  if (${p}.life > 0.0 && ${p}.age < ${p}.life) {
    let life_t = clamp(${p}.age / ${p}.life, 0.0, 1.0);
    let life_seed = fract(sin(f32(${indexVar}) * 12.9898) * 43758.5453);
    ${p}.size = mix(${wgslFloat(node, 'startSize')}, ${wgslFloat(node, 'endSize')}, sqrt(life_t)) * (0.75 + life_seed * 0.5);
    ${p}.color = vec4<f32>(life_t, life_seed, 0.0, 1.0);
  }`,
  });
}

function wgslFloat(node: ParticleGraphNode, name: string): string {
  const value = node.properties?.[name];
  return (typeof value === 'number' ? value : 0).toFixed(4);
}
