import type { Engine, ShaderGraph } from '@naanouff/w3dts-core';
import {
  setConstructionGhostGraph,
  setPbrGraph,
  setValleyFoliageGraph,
  setValleyGrassGraph,
  setValleyGroundGraph,
  setValleyLilyGraph,
  setValleyPuddleGraph,
  setValleyWaterGraph,
  setUnlitGraph,
} from '../blockout/materials';
import {
  loadConstructionGhostGraph,
  loadParticleGraph,
  loadPbrGraph,
  loadUnlitGraph,
  loadValleyFoliageGraph,
  loadValleyGrassGraph,
  loadValleyGroundGraph,
  loadValleyLilyGraph,
  loadValleyPuddleGraph,
  loadValleyWaterGraph,
} from '../blockout/pbrGraph';
import { registerValleyShaderFunctions } from '../blockout/shaderFunctions';

export async function loadValleyShaderGraphs(engine: Engine): Promise<ShaderGraph> {
  await registerValleyShaderFunctions(engine);
  setPbrGraph(await loadPbrGraph());
  setUnlitGraph(await loadUnlitGraph());
  setConstructionGhostGraph(await loadConstructionGhostGraph());
  setValleyGroundGraph(await loadValleyGroundGraph());
  setValleyGrassGraph(await loadValleyGrassGraph());
  setValleyFoliageGraph(await loadValleyFoliageGraph());
  setValleyWaterGraph(await loadValleyWaterGraph());
  setValleyLilyGraph(await loadValleyLilyGraph());
  setValleyPuddleGraph(await loadValleyPuddleGraph());
  return loadParticleGraph();
}
