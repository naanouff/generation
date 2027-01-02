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
  const [particles] = await Promise.all([
    loadParticleGraph(),
    registerValleyShaderFunctions(engine),
    loadPbrGraph().then(setPbrGraph),
    loadUnlitGraph().then(setUnlitGraph),
    loadConstructionGhostGraph().then(setConstructionGhostGraph),
    loadValleyGroundGraph().then(setValleyGroundGraph),
    loadValleyGrassGraph().then(setValleyGrassGraph),
    loadValleyFoliageGraph().then(setValleyFoliageGraph),
    loadValleyWaterGraph().then(setValleyWaterGraph),
    loadValleyLilyGraph().then(setValleyLilyGraph),
    loadValleyPuddleGraph().then(setValleyPuddleGraph),
  ]);
  return particles;
}
