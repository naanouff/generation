import { readFileSync } from 'node:fs';
import { Material, World, type Engine, type ResourceManager, type ShaderGraph } from '@naanouff/w3dts-core';
import { mat4 } from 'gl-matrix';
import { beforeAll, describe, expect, it } from 'vitest';
import { BALANCE } from '../src/game/balance';
import type { Colony } from '../src/game/colony';
import { createGame, dispatchCommand, stepGame } from '../src/game/step';
import { heatZoneOf } from '../src/gameView/heatZone';
import { createJournal } from '../src/gameView/journal';
import { readGame, SAVE_KEY, writeGame } from '../src/gameView/savedGame';
import type { SelectionTarget } from '../src/gameView/selection';
import {
  createValleyGrassMaterialOptions,
  createValleyGroundMaterialOptions,
  setValleyHeatZone,
} from '../src/mocup/blockout/materials';
import { bakeValley, sampleValleyHeight } from '../src/mocup/blockout/valleyHeight';
import { createHeatZoneOverlay, syncHeatZoneOverlay } from '../src/mocup/scene/heatZoneOverlay';
import { pickValleyTarget, projectWorldToScreen } from '../src/mocup/scene/valleyPick';

const FIRE: SelectionTarget = { kind: 'building', id: 'campfire:0' };
const PLACE = { x: 0, z: 0 };
const RADIUS = BALANCE.fireWarmthRadiusM;

/** Toute la chaîne, du clic du joueur à la couleur du sol et de l’herbe. */
describe('selecting a fire shows its reach', () => {
  const painted = new Map<string, Material>();
  const uploads: string[] = [];
  const resourceManager = {
    updateMaterialUniforms: (material: Material) => uploads.push(material.name),
  } as unknown as ResourceManager;
  let built: Colony;

  beforeAll(() => {
    const graph = { id: 'test', nodes: [], connections: [] } as unknown as ShaderGraph;
    const store = (globalThis as unknown as Record<symbol, { cache: Map<string, Material> }>)[Symbol.for('tison.materialStore')]!;
    painted.set('ValleyGround', new Material(createValleyGroundMaterialOptions(graph)));
    painted.set('ValleyGrass', new Material(createValleyGrassMaterialOptions(graph)));
    for (const [name, material] of painted) store.cache.set(name, material);
    built = colonyWithBuiltFire();
  });

  const zonesPainted = (): unknown[] => [...painted.values()].map((material) => material.properties.get('heatZone'));
  const show = (colony: Colony, target: SelectionTarget | null, overlay = createHeatZoneOverlay()) => {
    for (let frame = 0; frame < 60; frame += 1) {
      syncHeatZoneOverlay(resourceManager, overlay, heatZoneOf(colony, target), 1000 + overlay.lastMs + 50);
    }
    return overlay;
  };

  it('turns a click on the flames into the zone on the ground and on the grass', () => {
    const target = clickOnFire(built);
    expect(target).toEqual(FIRE);

    uploads.length = 0;
    const overlay = show(built, target);
    expect(zonesPainted()).toEqual([
      [PLACE.x, PLACE.z, RADIUS, 1],
      [PLACE.x, PLACE.z, RADIUS, 1],
    ]);
    expect(new Set(uploads)).toEqual(new Set(['ValleyGround', 'ValleyGrass']));

    show(built, null, overlay);
    expect(zonesPainted()).toEqual([
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ]);
  });

  it('shows the reach whatever the season, the hour, and whether the fire burns', () => {
    for (const day of [1, 5, 8, 20, 27, 33]) {
      for (const hour of [3, 12, 21]) {
        for (const lit of [true, false]) {
          expect(heatZoneOf(withFire({ ...built, day, hour }, lit), FIRE)).toMatchObject({ radiusM: RADIUS, lit });
        }
      }
    }
  });

  it('paints a cold fire apart from a burning one', () => {
    show(withFire(built, false), FIRE);
    expect(zonesPainted()).toEqual([
      [PLACE.x, PLACE.z, -RADIUS, 1],
      [PLACE.x, PLACE.z, -RADIUS, 1],
    ]);
  });

  it('still shows the reach in a game opened again', () => {
    const storage = new Map<string, string>();
    const box = {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => void storage.set(key, value),
      removeItem: (key: string) => void storage.delete(key),
    };
    writeGame(box, built, createJournal(built), '');
    expect(storage.has(SAVE_KEY)).toBe(true);
    const saved = readGame(box);
    if (saved.status !== 'ready') throw new Error(saved.status);

    expect(clickOnFire(saved.colony)).toEqual(FIRE);
    expect(heatZoneOf(saved.colony, FIRE)).toEqual(heatZoneOf(built, FIRE));
  });

  it('keeps the zone wired to the selection and to both shaders', () => {
    const project = readFileSync('src/mocup/ValleyProject.ts', 'utf8');
    expect(project).toMatch(/syncHeatZoneOverlay\([^;]*heatZoneOf\(colony, this\.selected\)/);
    expect(readFileSync('src/main.ts', 'utf8')).toContain('project.setSelection(selected)');

    const shader = readFileSync('public/shaders/shared/valley_heat_functions.wgsl', 'utf8');
    expect(shader).toContain('let cold = zone.z < 0.0;');
    expect(shader).toContain('let radius = max(abs(zone.z), 0.001);');
  });

  it('leaves the materials alone once the zone stands still', () => {
    show(built, FIRE);
    uploads.length = 0;
    setValleyHeatZone(resourceManager, [PLACE.x, PLACE.z, RADIUS, 1]);
    expect(uploads).toEqual([]);
  });
});

function withFire(colony: Colony, lit: boolean): Colony {
  return {
    ...colony,
    structures: colony.structures.map((structure) => (structure.kind === 'campfire' ? { ...structure, lit } : structure)),
  };
}

/** Un feu bâti par les commandes du joueur, pas posé à la main dans l’état. */
function colonyWithBuiltFire(): Colony {
  let colony = createGame(1);
  colony = { ...colony, structures: colony.structures.filter(({ kind }) => kind !== 'campfire') };
  colony = dispatchCommand(colony, { type: 'build', kind: 'campfire', ...PLACE }).colony;
  colony = dispatchCommand(colony, { type: 'assign', job: 'building', delta: 2 }).colony;
  colony = dispatchCommand(colony, { type: 'speed', speed: 4 }).colony;
  const standing = (): boolean => colony.structures.some(({ kind, state }) => kind === 'campfire' && state === 'standing');
  for (let step = 0; step < 1200 && !standing(); step += 1) colony = stepGame(colony, 0.1).colony;
  if (!standing()) throw new Error('the fire was never built');
  return colony;
}

function clickOnFire(colony: Colony): SelectionTarget | null {
  const field = bakeValley();
  const viewMatrix = mat4.lookAt(mat4.create(), [0, 18, 28], [0, 0, 0], [0, 1, 0]);
  const projectionMatrix = mat4.perspectiveZO(mat4.create(), Math.PI / 4, 16 / 9, 0.1, 500);
  const camera = { component: { viewMatrix, projectionMatrix } };
  const engine = { getActiveCamera: () => null, getEditorCamera: () => camera } as unknown as Engine;
  const canvas = { clientWidth: 1600, clientHeight: 900 } as HTMLCanvasElement;
  const viewProjection = mat4.multiply(mat4.create(), projectionMatrix, viewMatrix);
  const flames = [PLACE.x, sampleValleyHeight(field, PLACE.x, PLACE.z) + 0.5, PLACE.z] as const;
  const click = projectWorldToScreen(viewProjection, flames, 1600, 900)!;
  return pickValleyTarget(engine, canvas, { world: new World(), field, inhabitantEntities: [] }, colony, click);
}
