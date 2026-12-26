import { describe, expect, it } from 'vitest';
import { CAMP_AGENT_RADIUS } from '../src/mocup/blockout/valleyNavMesh';
import {
  NAV_DEBUG_LIFT,
  NAV_VISION_HALF_FOV_DEG,
  NAV_VISION_RANGE,
  agentFootprintSegments,
  navMeshEdgeSegments,
  remainingWaypointPoints,
  visionConeLines,
} from '../src/mocup/navDebug';

describe('nav debug overlays', () => {
  it('keeps the remaining waypoints from the agent toward the destination', () => {
    const points = remainingWaypointPoints({
      position: [0, 1, 0],
      path: [
        [1, 1, 0],
        [2, 1, 1],
        [3, 1, 1],
      ],
      pathIndex: 1,
    });

    expect(points).toEqual([
      [0, 1, 0],
      [2, 1, 1],
      [3, 1, 1],
    ]);
  });

  it('draws no waypoint line after the agent has arrived', () => {
    expect(
      remainingWaypointPoints({
        position: [3, 1, 1],
        path: [
          [1, 1, 0],
          [3, 1, 1],
        ],
        pathIndex: 2,
      })
    ).toEqual([]);
  });

  it('opens a vision cone of the debug range in front of the agent', () => {
    const lines = visionConeLines({
      origin: [0, 1.4, 0],
      yaw: 0,
      range: NAV_VISION_RANGE,
      halfFovDeg: NAV_VISION_HALF_FOV_DEG,
    });

    expect(NAV_VISION_RANGE).toBeGreaterThan(0);
    expect(lines.length).toBeGreaterThanOrEqual(3);
    const center = lines[0]!;
    expect(center[0]).toEqual([0, 1.4, 0]);
    expect(center[1][0]).toBeCloseTo(0, 5);
    expect(center[1][2]).toBeCloseTo(NAV_VISION_RANGE, 5);

    const left = lines[1]!;
    const right = lines[2]!;
    expect(left[1][0]).toBeLessThan(0);
    expect(right[1][0]).toBeGreaterThan(0);
    expect(Math.hypot(left[1][0], left[1][2])).toBeCloseTo(NAV_VISION_RANGE, 5);
    expect(Math.hypot(right[1][0], right[1][2])).toBeCloseTo(NAV_VISION_RANGE, 5);
  });

  it('draws a ground circle of the agent body radius', () => {
    const segments = agentFootprintSegments({
      position: [1.5, 0.4, -2],
      radius: CAMP_AGENT_RADIUS,
    });

    expect(segments.length).toBeGreaterThanOrEqual(12);
    for (const [start, end] of segments) {
      expect(Math.hypot(start[0] - 1.5, start[2] + 2)).toBeCloseTo(CAMP_AGENT_RADIUS, 5);
      expect(Math.hypot(end[0] - 1.5, end[2] + 2)).toBeCloseTo(CAMP_AGENT_RADIUS, 5);
      expect(start[1]).toBeCloseTo(0.4 + NAV_DEBUG_LIFT, 5);
      expect(end[1]).toBeCloseTo(0.4 + NAV_DEBUG_LIFT, 5);
    }
  });

  it('lifts each unique navmesh edge above the walkable triangles', () => {
    const vertices = new Float32Array([0, 1, 0, 1, 1, 0, 0, 1, 1]);
    const indices = new Uint32Array([0, 1, 2]);
    const edges = navMeshEdgeSegments(vertices, indices);

    expect(edges).toHaveLength(3);
    expect(edges[0]![0][1]).toBeCloseTo(1 + NAV_DEBUG_LIFT, 5);
    expect(edges[0]![1][1]).toBeCloseTo(1 + NAV_DEBUG_LIFT, 5);
  });
});
