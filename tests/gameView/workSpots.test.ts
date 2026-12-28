import { TransformComponent, World } from '@naanouff/w3dts-core';
import { describe, expect, it } from 'vitest';
import { changeAssignment, type Job } from '../../src/game/colony';
import {
  applyValleyPresentation,
  type ValleyPresentationHandles,
} from '../../src/gameView/applyValleyPresentation';
import { colonyView } from '../../src/gameView/colonyView';
import { AGENT_SEPARATION } from '../../src/mocup/blockout/inhabitantSeparation';
import { bakeValley } from '../../src/mocup/blockout/valleyHeight';
import { createGame } from '../../src/game/step';

describe('work spots', () => {
  it.each(['wood', 'gathering', 'hunting'] as Job[])('gives two %s workers their own place, facing the work', (job) => {
    let colony = { ...createGame(3), hour: 9 };
    colony = changeAssignment(colony, job, 2);
    const world = new World();
    const entities = colony.people.map(() => {
      const entity = world.createEntity();
      world.addComponent(entity, new TransformComponent());
      return entity;
    });
    const prop = { node: { entityId: world.createEntity() }, scale: 1 } as never;
    const handles: ValleyPresentationHandles = {
      world,
      field: bakeValley(),
      inhabitantEntities: entities,
      wood: prop,
      food: prop,
      ghost: { setSites: () => undefined, setDraft: () => undefined },
      indoor: new Map(),
      nodePoint: (id) => colony.resourceNodes.find((node) => node.id === id)?.position ?? null,
    };
    const { drives } = applyValleyPresentation(handles, colonyView(colony));
    const workers = [...drives.values()].filter((drive) => drive.job === job);
    expect(workers).toHaveLength(2);
    const [left, right] = workers.map((drive) => drive.destination!);
    expect(Math.hypot(left![0] - right![0], left![2] - right![2])).toBeGreaterThanOrEqual(AGENT_SEPARATION - 1e-6);
    expect(workers[0]!.lookAt).toEqual(workers[1]!.lookAt);
    expect(workers[0]!.lookAt).toBeDefined();
  });
});
