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
import { registerCampFireFunctions } from '../blockout/campFireFunctions';
import { registerSeasonFunctions } from '../blockout/seasonMaterials';
import { registerValleyGroundFunctions } from '../blockout/valleyGroundFunctions';
import { registerValleyPuddleFunctions } from '../blockout/valleyPuddleFunctions';
import { registerValleyWaterFunctions } from '../blockout/valleyWaterFunctions';

export async function loadValleyShaderGraphs(engine: Engine): Promise<ShaderGraph> {
  await registerValleyGroundFunctions(engine);
  await registerValleyWaterFunctions(engine);
  await registerValleyPuddleFunctions(engine);
  await registerCampFireFunctions(engine);
  await registerSeasonFunctions(engine);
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
