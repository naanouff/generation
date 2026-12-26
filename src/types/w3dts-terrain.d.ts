declare module '@naanouff/w3dts-terrain' {
  export type TerrainPipelineGraph = {
    id: string;
    name?: string;
    version?: number;
    outputNodeId: string;
    nodes: unknown[];
    connections: unknown[];
  };

  export type TerrainHeightfieldBake = {
    originX: number;
    originZ: number;
    worldSize: number;
    resolution: number;
    heights: Float32Array;
  };

  export class TerrainPipelineExecutor {
    constructor(graph: TerrainPipelineGraph, noise: unknown);
    run(
      originX: number,
      originZ: number,
      worldSize: number,
      resolution: number
    ): TerrainHeightfieldBake;
  }
}

declare module 'fastnoise-lite' {
  export default class FastNoiseLite {
    constructor(seed?: number);
    SetNoiseType(type: number): void;
    SetFractalType(type: number): void;
    SetFrequency(frequency: number): void;
    SetFractalOctaves(octaves: number): void;
    SetFractalGain(gain: number): void;
    GetNoise(x: number, y: number): number;
    static NoiseType: { OpenSimplex2: number };
    static FractalType: { FBm: number };
  }
}
