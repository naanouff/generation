import type { ShaderGraph } from '@naanouff/w3dts-core';

export async function loadPbrGraph(): Promise<ShaderGraph> {
  return loadGraph('/shader-graphs/PBRGraph.json', 'Le graphe PBR w3dts est introuvable.');
}

export async function loadUnlitGraph(): Promise<ShaderGraph> {
  return loadGraph('/shader-graphs/UnlitGraph.json', 'Le graphe unlit w3dts est introuvable.');
}

export async function loadConstructionGhostGraph(): Promise<ShaderGraph> {
  return loadGraph(
    '/shader-graphs/ConstructionGhostPBR.json',
    'Le graphe de fantôme de chantier w3dts est introuvable.'
  );
}

export async function loadValleyGroundGraph(): Promise<ShaderGraph> {
  return loadGraph(
    '/shader-graphs/ValleyGroundPBR.json',
    'Le graphe de sol de vallée w3dts est introuvable.'
  );
}

export async function loadValleyGrassGraph(): Promise<ShaderGraph> {
  return loadGraph(
    '/shader-graphs/ValleyGrassPBR.json',
    'Le graphe d’herbe de vallée w3dts est introuvable.'
  );
}

export async function loadValleyFoliageGraph(): Promise<ShaderGraph> {
  return loadGraph(
    '/shader-graphs/ValleyFoliagePBR.json',
    'Le graphe de feuillage de vallée w3dts est introuvable.'
  );
}

export async function loadValleyLilyGraph(): Promise<ShaderGraph> {
  return loadGraph(
    '/shader-graphs/ValleyLilyPBR.json',
    'Le graphe de nénuphar w3dts est introuvable.'
  );
}

export async function loadValleyWaterGraph(): Promise<ShaderGraph> {
  return loadGraph(
    '/shader-graphs/ValleyWaterPBR.json',
    'Le graphe d’eau de vallée w3dts est introuvable.'
  );
}

export async function loadValleyPuddleGraph(): Promise<ShaderGraph> {
  return loadGraph(
    '/shader-graphs/ValleyPuddlePBR.json',
    'Le graphe de flaque w3dts est introuvable.'
  );
}

export async function loadParticleGraph(): Promise<ShaderGraph> {
  return loadGraph(
    '/shader-graphs/CampFireParticleGraph.json',
    'Le graphe de particules w3dts est introuvable.'
  );
}

async function loadGraph(url: string, missing: string): Promise<ShaderGraph> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(missing);
  }
  return (await response.json()) as ShaderGraph;
}
