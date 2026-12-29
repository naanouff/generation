import { describe, expect, it } from 'vitest';
import { CAMP_AGENT_RADIUS } from '../src/mocup/blockout/valleyNavMesh';
import {
  AGENT_SEPARATION,
  separateInhabitantPositions,
} from '../src/mocup/blockout/inhabitantSeparation';

describe('inhabitant separation', () => {
  it('pushes two overlapping agents apart to a body diameter', () => {
    const separated = separateInhabitantPositions([
      { x: 0, z: 0 },
      { x: 0.3, z: 0 },
    ]);

    expect(AGENT_SEPARATION).toBeCloseTo(CAMP_AGENT_RADIUS * 2, 5);
    expect(Math.hypot(separated[1]!.x - separated[0]!.x, separated[1]!.z - separated[0]!.z)).toBeGreaterThanOrEqual(
      AGENT_SEPARATION - 1e-4
    );
  });

  it('leaves two agents apart when their bodies already clear', () => {
    const separated = separateInhabitantPositions([
      { x: 0, z: 0 },
      { x: 2.4, z: -1.1 },
    ]);

    expect(separated[0]).toEqual({ x: 0, z: 0 });
    expect(separated[1]).toEqual({ x: 2.4, z: -1.1 });
  });

  it('separates a walker from a standing neighbour instead of letting them cross', () => {
    const separated = separateInhabitantPositions([
      { x: 1.0, z: 0.2 },
      { x: 1.2, z: 0.2 },
    ]);

    expect(Math.hypot(separated[1]!.x - separated[0]!.x, separated[1]!.z - separated[0]!.z)).toBeGreaterThanOrEqual(
      AGENT_SEPARATION - 1e-4
    );
  });

  it('keeps both agents apart when one side of the push would leave the walkable area', () => {
    const separated = separateInhabitantPositions(
      [
        { x: 0.05, z: 0 },
        { x: 0.25, z: 0 },
      ],
      AGENT_SEPARATION,
      (x) => x >= 0
    );

    expect(separated[0]!.x).toBeGreaterThanOrEqual(0);
    expect(separated[1]!.x).toBeGreaterThanOrEqual(0);
    expect(Math.hypot(separated[1]!.x - separated[0]!.x, separated[1]!.z - separated[0]!.z)).toBeGreaterThanOrEqual(
      AGENT_SEPARATION - 1e-4
    );
  });

  it('slides two agents apart along a narrow corridor when they cannot stand side by side', () => {
    const separated = separateInhabitantPositions(
      [
        { x: 0.2, z: 0 },
        { x: 0.25, z: 0.05 },
      ],
      AGENT_SEPARATION,
      (x) => x >= 0 && x <= 0.4
    );

    expect(separated[0]!.x).toBeGreaterThanOrEqual(0);
    expect(separated[0]!.x).toBeLessThanOrEqual(0.4);
    expect(separated[1]!.x).toBeGreaterThanOrEqual(0);
    expect(separated[1]!.x).toBeLessThanOrEqual(0.4);
    expect(Math.hypot(separated[1]!.x - separated[0]!.x, separated[1]!.z - separated[0]!.z)).toBeGreaterThanOrEqual(
      AGENT_SEPARATION - 1e-4
    );
  });
});
