import { World, type Engine } from '@naanouff/w3dts-core';
import { mat4 } from 'gl-matrix';
import { describe, expect, it } from 'vitest';
import { createGame } from '../../src/game/step';
import { startConstruction } from '../../src/game/construction';
import { bakeValley, sampleValleyHeight } from '../../src/mocup/blockout/valleyHeight';
import {
  isClickGesture,
  pickNearestProjected,
  pickValleyTarget,
  projectWorldToScreen,
  raycastHorizontalPlane,
  raycastValleyTerrain,
} from '../../src/mocup/scene/valleyPick';
import { projectAgentMarkAnchor } from '../../src/mocup/scene/agentMarkAnchor';
import { CHILD_SCALE } from '../../src/mocup/blockout/inhabitantModels';

describe('valley pick gestures', () => {
  it('treats a short pointer travel as a click, and a longer drag as an orbit', () => {
    expect(isClickGesture(2, 2)).toBe(true);
    expect(isClickGesture(12, 0)).toBe(false);
  });

  it('picks the nearest projected target inside the hit radius, and none on empty ground', () => {
    const hit = pickNearestProjected(
      { x: 100, y: 80 },
      [
        { id: 'hut:0', x: 104, y: 82 },
        { id: 'fire', x: 180, y: 90 },
      ],
      18
    );
    expect(hit).toBe('hut:0');
    expect(
      pickNearestProjected({ x: 10, y: 10 }, [{ id: 'fire', x: 180, y: 90 }], 18)
    ).toBeNull();
  });

  it('selects a hut when the click lands on its roof, beyond the old center radius', () => {
    const hit = pickNearestProjected(
      { x: 100, y: 40 },
      [
        {
          id: 'hut:0',
          x: 100,
          y: 80,
          box: { minX: 70, minY: 30, maxX: 130, maxY: 110 },
        },
        { id: 'fire', x: 180, y: 90 },
      ]
    );
    expect(hit).toBe('hut:0');
  });

  it('selects a resource node when the click lands on its body, beyond the old center radius', () => {
    const hit = pickNearestProjected(
      { x: 100, y: 40 },
      [
        {
          id: 'node:wild_carrot:0',
          x: 100,
          y: 80,
          box: { minX: 78, minY: 36, maxX: 122, maxY: 96 },
        },
        { id: 'fire', x: 180, y: 90 },
      ]
    );
    expect(hit).toBe('node:wild_carrot:0');
  });

  it('keeps an inhabitant selectable in front of a hut', () => {
    const hit = pickNearestProjected(
      { x: 108, y: 100 },
      [
        { id: 'agent:awa', x: 110, y: 102 },
        {
          id: 'hut:0',
          x: 100,
          y: 80,
          box: { minX: 70, minY: 30, maxX: 130, maxY: 110 },
        },
      ]
    );
    expect(hit).toBe('agent:awa');
  });

  it('raycasts the terrain within 5 cm of the projected ground point instead of overshooting along far rays', () => {
    const field = bakeValley();
    const viewMatrix = mat4.lookAt(mat4.create(), [0, 18, 28], [0, 0, 0], [0, 1, 0]);
    const projectionMatrix = mat4.perspectiveZO(mat4.create(), Math.PI / 4, 16 / 9, 0.1, 500);
    const vp = mat4.multiply(mat4.create(), projectionMatrix, viewMatrix);
    const engine = {
      getActiveCamera: () => ({ component: { viewMatrix, projectionMatrix } }),
      getEditorCamera: () => null,
    } as unknown as Engine;
    const canvas = { clientWidth: 1600, clientHeight: 900, width: 1600, height: 900 } as HTMLCanvasElement;

    const targetX = 8;
    const targetZ = -4;
    const screen = projectWorldToScreen(
      vp,
      [targetX, sampleValleyHeight(field, targetX, targetZ), targetZ],
      1600,
      900
    )!;
    const hit = raycastValleyTerrain(engine, canvas, field, screen);
    expect(hit).not.toBeNull();
    expect(hit!.x).toBeCloseTo(targetX, 1);
    expect(hit!.z).toBeCloseTo(targetZ, 1);
  });

  it('selects an active dryer construction site when clicking on the edge of its foundation', () => {
    const field = bakeValley();
    const viewMatrix = mat4.lookAt(mat4.create(), [0, 18, 28], [0, 0, 0], [0, 1, 0]);
    const projectionMatrix = mat4.perspectiveZO(mat4.create(), Math.PI / 4, 16 / 9, 0.1, 500);
    const vp = mat4.multiply(mat4.create(), projectionMatrix, viewMatrix);
    const engine = {
      getActiveCamera: () => ({ component: { viewMatrix, projectionMatrix } }),
      getEditorCamera: () => null,
    } as unknown as Engine;
    const canvas = { clientWidth: 1600, clientHeight: 900, width: 1600, height: 900 } as HTMLCanvasElement;

    const colony = startConstruction(createGame(1), 'dryer', { x: -9.2, z: 8.4, yaw: 0 });
    const edgeScreen = projectWorldToScreen(
      vp,
      [-9.2 + 1.4, sampleValleyHeight(field, -9.2 + 1.4, 8.4), 8.4],
      1600,
      900
    )!;
    const picked = pickValleyTarget(
      engine,
      canvas,
      { world: new World(), field, inhabitantEntities: [] },
      colony,
      edgeScreen
    );
    expect(picked).toEqual({ kind: 'site', id: 'dryer:0' });
  });

  it('hides an agent mark behind the camera or outside the canvas, and places a child lower than an adult', () => {
    const viewMatrix = mat4.lookAt(mat4.create(), [0, 18, 28], [0, 0, 0], [0, 1, 0]);
    const projectionMatrix = mat4.perspectiveZO(mat4.create(), Math.PI / 4, 16 / 9, 0.1, 500);
    const vp = mat4.multiply(mat4.create(), projectionMatrix, viewMatrix);
    const adult = projectAgentMarkAnchor(vp, [0, 0, 0], 1, 1600, 900);
    const child = projectAgentMarkAnchor(vp, [0, 0, 0], CHILD_SCALE, 1600, 900);
    expect(adult).not.toBeNull();
    expect(child).not.toBeNull();
    expect(child!.y).toBeGreaterThan(adult!.y);

    const behind = projectAgentMarkAnchor(vp, [0, 0, 80], 1, 1600, 900);
    expect(behind).toBeNull();

    const outside = projectAgentMarkAnchor(vp, [400, 0, 0], 1, 1600, 900);
    expect(outside).toBeNull();
  });

  it('raycasts an elevated draft helper plane without slope parallax', () => {
    const viewMatrix = mat4.lookAt(mat4.create(), [0, 18, 28], [0, 0, 0], [0, 1, 0]);
    const projectionMatrix = mat4.perspectiveZO(mat4.create(), Math.PI / 4, 16 / 9, 0.1, 500);
    const vp = mat4.multiply(mat4.create(), projectionMatrix, viewMatrix);
    const engine = {
      getActiveCamera: () => ({ component: { viewMatrix, projectionMatrix } }),
      getEditorCamera: () => null,
    } as unknown as Engine;
    const canvas = { clientWidth: 1600, clientHeight: 900, width: 1600, height: 900 } as HTMLCanvasElement;

    const planeY = 2.4;
    const ringX = 12;
    const ringZ = -6 + 2.95;
    const screen = projectWorldToScreen(vp, [ringX, planeY, ringZ], 1600, 900)!;
    const hit = raycastHorizontalPlane(engine, canvas, planeY, screen);
    expect(hit).not.toBeNull();
    expect(hit!.x).toBeCloseTo(ringX, 2);
    expect(hit!.z).toBeCloseTo(ringZ, 2);
  });
});
