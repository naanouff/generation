export const HUT_WORLD_HEIGHT = 2.6;
export const HUT_GROUND_SINK = 0.08;

export type HutModelRef = {
  id: 'r8-h1' | 'r8-h2' | 'r8-h3';
  url: string;
};

const HUT_MODELS: readonly HutModelRef[] = [
  { id: 'r8-h1', url: '/models/r8-h1-hutte-gauche.glb' },
  { id: 'r8-h3', url: '/models/r8-h3-hutte-droite.glb' },
  { id: 'r8-h2', url: '/models/r8-h2-hutte-fond.glb' },
];

export function hutModelForShelter(index: number): HutModelRef {
  const model = HUT_MODELS[index];
  if (!model) {
    throw new Error('Aucun modèle de hutte pour cet abri.');
  }
  return model;
}

export function hutPlacement(input: {
  groundY: number;
  minY: number;
  maxY: number;
  x: number;
  z: number;
  yaw: number;
}): { x: number; y: number; z: number; yaw: number; scale: number } {
  const height = Math.max(input.maxY - input.minY, 1e-5);
  const scale = HUT_WORLD_HEIGHT / height;
  return {
    x: input.x,
    y: input.groundY - input.minY * scale - HUT_GROUND_SINK,
    z: input.z,
    yaw: input.yaw,
    scale,
  };
}
