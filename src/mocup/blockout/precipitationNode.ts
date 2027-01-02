import {
  PARTICLE_GRAPH_KNOWN_NODE_TYPES,
  defaultParticleNodeTemplateLibrary,
  type ParticleGraphNode,
} from '@naanouff/w3dts-particles';

export const PRECIPITATION_NODE = 'Precipitation';

export type PrecipitationFall = {
  /** Hauteur de la colonne d’air, en mètres. */
  height: number;
  /** Demi-côté de la zone couverte. */
  spread: number;
  /** Vitesse de chute, en m/s ; chaque goutte s’en écarte un peu. */
  speed: number;
  /** Dérive due au vent, en mètres sur toute la chute : ce qui sort d’un côté de la zone rentre par l’autre. */
  wind: number;
  /** Balancement latéral, en mètres. */
  sway: number;
  width: number;
  length: number;
  /** Taille maximale à l’écran, en pixels : plus près de la caméra, la goutte s’efface. */
  closest: number;
  /** Penché par le vent, en part de la largeur : 0, bien droit. */
  slant: number;
  /** Part de la largeur que la trace occupe : 1, toute. */
  slim: number;
  opacity: number;
};

/**
 * Le nœud d’émission fourni fait naître les particules à hauteur fixe, toutes pour la même durée : elles
 * retombent par vagues. Ici, chaque goutte a sa place dans la colonne d’air et y tourne sans fin. Elle
 * change d’endroit à chaque tour, et la densité reste la même partout, dès la première image.
 */
export function registerPrecipitationNode(): void {
  (PARTICLE_GRAPH_KNOWN_NODE_TYPES as Set<string>).add(PRECIPITATION_NODE);
  defaultParticleNodeTemplateLibrary.register(PRECIPITATION_NODE, {
    generateUpdate: (node, { indexVar: i }) => {
      const value = (name: keyof PrecipitationFall): string => wgslFloat(node, name);
      return `
  // Precipitation
  {
    let own = fract(vec3<f32>(0.7548777, 0.5698403, 0.4301597) * (f32(${i}) + 0.5));
    let pace = ${value('speed')} * (0.8 + 0.4 * own.y);
    let turns = sim.time * pace / ${value('height')} + own.x;
    let fallen = fract(turns);

    var bits = (${i} + 1u) * 747796405u + u32(floor(turns)) * 2891336453u;
    bits = ((bits >> ((bits >> 28u) + 4u)) ^ bits) * 277803737u;
    bits = (bits >> 22u) ^ bits;
    let spot = vec2<f32>(f32(bits & 0xffffu), f32(bits >> 16u)) / 65535.0 * 2.0 - 1.0;

    let blown = fract(spot.x * 0.5 + 0.5 + ${value('wind')} / (2.0 * ${value('spread')}) * fallen) * 2.0 - 1.0;

    let swing = sim.time * (0.6 + own.z) + own.x * 6.2831853;
    let place = sim.emitter.xyz + vec3<f32>(
      blown * ${value('spread')} + sin(swing) * ${value('sway')},
      ${value('height')} * (1.0 - fallen),
      spot.y * ${value('spread')} + cos(swing * 0.8) * ${value('sway')}
    );
    let grown = (0.7 + 0.6 * own.z) * smoothstep(0.0, 0.05, fallen);
    let modelMatrix = translation(place)
      * scaling(vec3<f32>(${value('width')} * grown + 0.0001, ${value('length')} * grown + 0.0001, 1.0));
    output_data[${i}].modelMatrix = modelMatrix;
    output_data[${i}].normalMatrix = transpose(matrix_inverse(modelMatrix));
    output_data[${i}].color = vec4<f32>(${value('closest')}, ${value('slant')}, ${value('slim')}, ${value('opacity')});
  }`;
    },
  });
}

function wgslFloat(node: ParticleGraphNode, name: string): string {
  const value = node.properties?.[name];
  if (typeof value !== 'number') throw new Error(`Précipitation : la propriété ${name} manque.`);
  return value.toFixed(4);
}
