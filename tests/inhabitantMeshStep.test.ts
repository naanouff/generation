import { TriangleNavMesh } from '@naanouff/w3dts-navmesh';
import { describe, expect, it } from 'vitest';
import { avoidInhabitantStep } from '../src/mocup/blockout/inhabitantAvoidance';
import { stepInhabitantGait } from '../src/mocup/blockout/inhabitantGait';
import { BODY_TURN_RATE } from '../src/mocup/blockout/inhabitantLook';
import { AGENT_SEPARATION, type InhabitantWalkable } from '../src/mocup/blockout/inhabitantSeparation';
import { bakeValley } from '../src/mocup/blockout/valleyHeight';
import { bakeCampNavMesh } from '../src/mocup/blockout/valleyNavMesh';
import { createSettledColony } from './support/settledCamp';

const WALK_SPEED = 1.3;
const ARRIVAL_RADIUS = 0.18;
const STEP = 1 / 60;

const frozenPath: Array<[number, number, number]> = [
  [-1.472628116607666, 3, 0.8001024127006531],
  [-1.121016025543213, 3, 1.5517127513885498],
  [-1.0589689016342163, 3, 1.7049860954284668],
  [-1.0166689157485962, 3, 1.85732901096344],
  [-0.9941160082817078, 3, 2.008741617202759],
  [-0.9913102388381958, 3, 2.159224033355713],
  [-1.008251667022705, 3, 2.3087759017944336],
  [-1.0449401140213013, 3, 2.4573974609375],
  [-1.101375699043274, 3, 2.605088472366333],
  [-1.177558422088623, 3, 2.751849412918091],
  [-1.2916666269302368, 3, 2.945833206176758],
  [-1.3768270015716553, 3, 3.0860862731933594],
  [-1.4656412601470947, 3, 3.2235116958618164],
  [-1.5581096410751343, 3, 3.358109712600708],
  [-1.6542320251464844, 3, 3.489880084991455],
  [-1.7540082931518555, 3, 3.6188230514526367],
  [-1.8574386835098267, 3, 3.744938611984253],
  [-1.9645230770111084, 3, 3.8682267665863037],
  [-2.075261354446411, 3, 3.98868727684021],
  [-2.1896538734436035, 3, 4.106320381164551],
  [-3.9166667461395264, 3, 5.833333492279053],
  [-3.6666667461395264, 3, 7.583333492279053],
  [0.9166666865348816, 3, 13.666666984558105],
];

describe('inhabitant mesh step', () => {
  it('keeps walking when the straight step to the next waypoint leaves the camp mesh', () => {
    const mesh = campMesh();
    const walkable: InhabitantWalkable = (x, z) => mesh.findTriangleContainingXZ(x, z) >= 0;
    const walker = {
      x: -1.1099274158477783,
      z: 1.9978276491165161,
      yaw: -0.3,
      pathIndex: 6,
    };

    expect(walkable(walker.x, walker.z)).toBe(true);
    expect(walkable(frozenPath[6]![0], frozenPath[6]![2])).toBe(true);

    const start = { x: walker.x, z: walker.z };
    for (let step = 0; step < 180; step += 1) {
      const gait = stepInhabitantGait({
        position: [walker.x, 3, walker.z],
        yaw: walker.yaw,
        path: frozenPath,
        pathIndex: walker.pathIndex,
        speed: WALK_SPEED,
        arrivalRadius: ARRIVAL_RADIUS,
        deltaTime: STEP,
        turnRate: BODY_TURN_RATE,
      });
      const avoided = avoidInhabitantStep(
        { x: walker.x, z: walker.z },
        { x: gait.position[0], z: gait.position[2] },
        [],
        AGENT_SEPARATION,
        walkable
      );
      walker.x = avoided.x;
      walker.z = avoided.z;
      walker.yaw = gait.yaw;
      walker.pathIndex = gait.pathIndex;
    }

    expect(walkable(walker.x, walker.z)).toBe(true);
    expect(walker.pathIndex).toBeGreaterThan(6);
    expect(Math.hypot(walker.x - start.x, walker.z - start.z)).toBeGreaterThan(0.4);
  });
});

function campMesh(): TriangleNavMesh {
  const baked = bakeCampNavMesh(bakeValley(), createSettledColony(1));
  return new TriangleNavMesh(baked.vertices, baked.indices);
}
