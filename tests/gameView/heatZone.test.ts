import { describe, expect, it } from 'vitest';
import type { ShaderGraph } from '@naanouff/w3dts-core';
import valleyGrassGraph from '../../public/shader-graphs/ValleyGrassPBR.json';
import valleyGroundGraph from '../../public/shader-graphs/ValleyGroundPBR.json';
import type { Colony } from '../../src/game/colony';
import { BALANCE } from '../../src/game/balance';
import { createGame } from '../../src/game/step';
import { easeHeatReveal, heatZoneOf, heatZoneUniform } from '../../src/gameView/heatZone';

function colonyWithFire(lit: boolean, state: 'standing' | 'site' = 'standing'): Colony {
  const colony = createGame(7);
  return {
    ...colony,
    structures: [
      ...colony.structures,
      { id: 'campfire:0', kind: 'campfire', position: { x: 3, z: -2 }, state, lit },
    ],
  };
}

const FIRE = { kind: 'building', id: 'campfire:0' } as const;

describe('heat zone', () => {
  it('covers the warmth radius of the selected lit fire', () => {
    expect(heatZoneOf(colonyWithFire(true), FIRE)).toEqual({
      x: 3,
      z: -2,
      radiusM: BALANCE.fireWarmthRadiusM,
      lit: true,
    });
  });

  it('stays hidden without selection, on a site, or a building that gives no heat', () => {
    expect(heatZoneOf(colonyWithFire(true), null)).toBeNull();
    expect(heatZoneOf(colonyWithFire(true, 'site'), FIRE)).toBeNull();
    expect(heatZoneOf(colonyWithFire(true), { kind: 'building', id: 'storage:wood' })).toBeNull();
  });

  it('eases in and out, then settles exactly so the ground stops updating', () => {
    let reveal = easeHeatReveal(0, true, 0.05);
    expect(reveal).toBeGreaterThan(0);
    expect(reveal).toBeLessThan(1);
    for (let step = 0; step < 60; step += 1) reveal = easeHeatReveal(reveal, true, 0.05);
    expect(reveal).toBe(1);
    for (let step = 0; step < 60; step += 1) reveal = easeHeatReveal(reveal, false, 0.05);
    expect(reveal).toBe(0);
  });

  it('packs the zone for the ground shader at its true radius once shown', () => {
    const zone = { x: 3, z: -2, radiusM: 20, lit: true };
    expect(heatZoneUniform(zone, 1)).toEqual([3, -2, 20, 1]);
    expect(heatZoneUniform({ ...zone, lit: false }, 1)).toEqual([3, -2, -20, 1]);
    expect(heatZoneUniform(zone, 0)).toEqual([0, 0, 0, 0]);
    expect(heatZoneUniform(null, 1)).toEqual([0, 0, 0, 0]);
  });

  it('paints the zone through the ground and grass graphs so it follows the relief', () => {
    for (const graph of [valleyGroundGraph, valleyGrassGraph] as unknown as ShaderGraph[]) {
      expect(graph.properties?.heatZone?.type).toBe('vec4f');
      const into = (socket: string) =>
        graph.connections.find((edge) => edge.toNodeId === 'master' && edge.toSocketId === socket)
          ?.fromNodeId;
      const functionOf = (id: string | undefined) =>
        graph.nodes.find((node) => node.id === id)?.data?.functionName;
      expect(functionOf(into('albedo'))).toBe('valley_heat_albedo');
      expect(functionOf(into('emission'))).toBe('valley_heat_glow');
    }
  });
});
