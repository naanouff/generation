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
} from '../blockout/materials';
import {
  loadConstructionGhostGraph,
  loadParticleGraph,
  loadPbrGraph,
  loadValleyFoliageGraph,
  loadValleyGrassGraph,
  loadValleyGroundGraph,
  loadValleyLilyGraph,
  loadValleyPuddleGraph,
  loadValleyWaterGraph,
} from '../blockout/pbrGraph';
import { registerValleyGroundFunctions } from '../blockout/valleyGroundFunctions';
import { registerValleyPuddleFunctions } from '../blockout/valleyPuddleFunctions';
import { registerValleyWaterFunctions } from '../blockout/valleyWaterFunctions';

export async function loadValleyShaderGraphs(engine: Engine): Promise<ShaderGraph> {
  await registerValleyGroundFunctions(engine);
  await registerValleyWaterFunctions(engine);
  await registerValleyPuddleFunctions(engine);
  setPbrGraph(await loadPbrGraph());
  setConstructionGhostGraph(await loadConstructionGhostGraph());
  setValleyGroundGraph(await loadValleyGroundGraph());
  setValleyGrassGraph(await loadValleyGrassGraph());
  setValleyFoliageGraph(await loadValleyFoliageGraph());
  setValleyWaterGraph(await loadValleyWaterGraph());
  setValleyLilyGraph(await loadValleyLilyGraph());
  setValleyPuddleGraph(await loadValleyPuddleGraph());
  return loadParticleGraph();
}
