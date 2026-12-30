import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/game/balance';
import { assignJob, withDryerBuilt, withStandingHuts } from '../../src/game/colony';
import { applyCommand } from '../../src/game/step';
import { setPlacementTerrain } from '../../src/game/systems/placement';
import { inspectLines } from '../../src/hud/inspectHud';
import {
  isTargetSelectable,
  selectInspectView,
  selectableTargets,
  targetId,
} from '../../src/gameView/selection';
import { createSettledColony } from '../support/settledCamp';

const hutPose = { x: -7.5, z: -8.5, yaw: 0 };

describe('valley selection targets', () => {
  it('maps a living visible inhabitant, a standing hut, a job post, and a resource node, and ignores a dead inhabitant', () => {
    const colony = createSettledColony(1);
    const targets = selectableTargets({ ...colony, hour: 10 });
    const ids = targets.map(targetId);
    const nodeId = colony.resourceNodes[0]!.id;

    expect(ids).toContain('agent:awa');
    expect(ids).toContain('hut:0');
    expect(ids).toContain(nodeId);
    expect(ids).toContain('campfire:0');
    expect(ids).toContain('post:gathering');
    expect(ids).toContain('post:drying');
    expect(ids).toContain('post:stone');
    expect(ids).not.toContain('hut:2');
    expect(ids).not.toContain('dryer');
    expect(ids).not.toContain('site');

    const dead = {
      ...colony,
      hour: 10,
      people: colony.people.map((person) =>
        person.id === 'awa' ? { ...person, alive: false, health: 0 } : person
      ),
    };
    expect(selectableTargets(dead).map(targetId)).not.toContain('agent:awa');
    expect(isTargetSelectable(dead, { kind: 'agent', id: 'awa' })).toBe(false);
  });

  it('a housed inhabitant hidden at night is not a pick target, and the hut remains selectable', () => {
    const colony = { ...createSettledColony(1), hour: 21 };
    const ids = selectableTargets(colony).map(targetId);

    expect(ids).not.toContain('agent:awa');
    expect(ids).toContain('hut:0');
    expect(isTargetSelectable(colony, { kind: 'agent', id: 'awa' })).toBe(false);
    expect(isTargetSelectable(colony, { kind: 'hut', index: 0 })).toBe(true);
  });

  it('keeps an unhoused night inhabitant selectable at the fire', () => {
    const colony = { ...withStandingHuts(createSettledColony(1), 1), hour: 21 };
    expect(selectableTargets(colony).map(targetId)).toContain('agent:lina');
  });

  it('selects the open site after a hut is placed on free ground', () => {
    setPlacementTerrain({
      heightAt: () => 1,
      riverDistance: () => 20,
      onCampBank: () => true,
    });
    const colony = applyCommand(createSettledColony(1), { type: 'build', kind: 'hut', ...hutPose });
    const ids = selectableTargets({ ...colony, hour: 10 }).map(targetId);

    expect(ids).toContain('hut:2');
    expect(ids).not.toContain('site');
  });

  it('selects every standing dryer, warehouse and open site by structure id', () => {
    setPlacementTerrain({
      heightAt: () => 1,
      riverDistance: () => 20,
      onCampBank: () => true,
    });
    const colony = {
      ...createSettledColony(1),
      hour: 10,
      structures: [
        ...createSettledColony(1).structures,
        {
          id: 'dryer:0',
          kind: 'dryer',
          position: { x: -9.2, z: 8.4 },
          yaw: 0,
          state: 'standing' as const,
        },
        {
          id: 'dryer:1',
          kind: 'dryer',
          position: { x: 8.2, z: 7.6 },
          yaw: 0,
          state: 'standing' as const,
        },
        {
          id: 'warehouse:0',
          kind: 'warehouse',
          position: { x: -6.5, z: -9 },
          yaw: 0,
          state: 'standing' as const,
        },
        {
          id: 'warehouse:1',
          kind: 'warehouse',
          position: { x: 7.4, z: -8.8 },
          yaw: 0,
          state: 'standing' as const,
        },
        {
          id: 'hut:2',
          kind: 'hut',
          position: { x: -7.5, z: -8.5 },
          yaw: 0,
          state: 'site' as const,
          buildPoints: 0,
        },
        {
          id: 'hut:3',
          kind: 'hut',
          position: { x: 6.8, z: -10.4 },
          yaw: 0,
          state: 'site' as const,
          buildPoints: 0,
        },
      ],
    };
    const ids = selectableTargets(colony).map(targetId);

    expect(ids).toContain('dryer:0');
    expect(ids).toContain('dryer:1');
    expect(ids).toContain('warehouse:0');
    expect(ids).toContain('warehouse:1');
    expect(ids).toContain('hut:2');
    expect(ids).toContain('hut:3');
    expect(isTargetSelectable(colony, { kind: 'building', id: 'dryer:1' })).toBe(true);
    expect(isTargetSelectable(colony, { kind: 'site', id: 'hut:3' })).toBe(true);
  });
});

describe('inspect view projection', () => {
  it('projects agent gauges, building places or site progress, node remaining, and post assignment without a DOM', () => {
    let colony = assignJob(createSettledColony(2), 'gathering', 1);
    colony = { ...colony, hour: 10 };
    const agent = selectInspectView(colony, { kind: 'agent', id: 'awa' });
    expect(agent?.kind).toBe('agent');
    if (agent?.kind === 'agent') {
      expect(agent.name).toBe('Awa');
      expect(agent.health).toBe(100);
      expect(agent.job).toBe('gathering');
      expect(agent.openPost).toBe('gathering');
    }

    const hut = selectInspectView(colony, { kind: 'hut', index: 0 });
    expect(hut?.kind).toBe('hut');
    if (hut?.kind === 'hut') {
      expect(hut.standing).toBe(true);
      expect(hut.places).toBe(BALANCE.hutPlaces);
      expect(hut.occupants).toContain('Awa');
      expect(hut.warmthC).toBe(BALANCE.hutWarmthC);
    }

    const node = colony.resourceNodes.find((entry) => entry.kind === 'broadleaf_tree')!;
    const inspectNode = selectInspectView(colony, { kind: 'node', id: node.id });
    expect(inspectNode?.kind).toBe('node');
    if (inspectNode?.kind === 'node') {
      expect(inspectNode.remaining).toBe(15);
      expect(inspectNode.maxAmount).toBe(15);
      expect(inspectNode.canPrioritize).toBe(true);
    }

    const fire = selectInspectView(colony, { kind: 'building', id: 'campfire:0' });
    expect(fire?.kind).toBe('building');
    if (fire?.kind === 'building') {
      expect(fire.heat?.lit).toBe(true);
      expect(fire.heat?.radiusM).toBe(BALANCE.fireWarmthRadiusM);
      expect(fire.heat?.woodCost).toBe(BALANCE.fireWoodSummer);
    }

    const post = selectInspectView(colony, { kind: 'post', job: 'gathering' });
    expect(post?.kind).toBe('post');
    if (post?.kind === 'post') {
      expect(post.assigned).toBe(1);
      expect(post.estimatedGain).toBeGreaterThan(0);
      expect(post.canIncrement).toBe(true);
    }

    setPlacementTerrain({
      heightAt: () => 1,
      riverDistance: () => 20,
      onCampBank: () => true,
    });
    const building = applyCommand(colony, { type: 'build', kind: 'hut', ...hutPose });
    const site = selectInspectView(building, { kind: 'site', id: 'hut:2' });
    expect(site?.kind).toBe('site');
    if (site?.kind === 'site') {
      expect(site.building).toBe('hut');
      expect(site.progress).toBe(0);
      expect(site.woodReserved).toBe(BALANCE.hutWood);
      expect(site.stoneReserved).toBe(0);
      expect(site.siteId).toBe(building.structures.find((structure) => structure.state === 'site')?.id);
      expect(site.canCancel).toBe(true);
    }
  });

  it('inspect actions reuse assign and build, and a locked or blocked drying post cannot increment', () => {
    const locked = selectInspectView(createSettledColony(3), { kind: 'post', job: 'drying' });
    expect(locked?.kind).toBe('post');
    if (locked?.kind === 'post') {
      expect(locked.locked).toBe(true);
      expect(locked.canIncrement).toBe(false);
    }

    const dryingOpen = selectInspectView(
      withDryerBuilt(createSettledColony(3)),
      { kind: 'post', job: 'drying' }
    );
    expect(dryingOpen?.kind).toBe('post');
    if (dryingOpen?.kind === 'post') {
      expect(dryingOpen.locked).toBe(false);
    }

    const colony = createSettledColony(4);
    const blockedColony = {
      ...colony,
      day: colony.coldSnap.startDay,
      coldSnap: { ...colony.coldSnap, announced: true, choice: 'hold' as const },
      events: {
        coldSnap: {
          startDay: colony.coldSnap.startDay,
          announced: true,
          choice: 'hold' as const,
        },
      },
    };
    const blocked = selectInspectView(blockedColony, { kind: 'post', job: 'hunting' });
    expect(blocked?.kind).toBe('post');
    if (blocked?.kind === 'post') {
      expect(blocked.blocked).toBe(true);
      expect(blocked.canIncrement).toBe(false);
    }

    const dryer = selectInspectView(withDryerBuilt(createSettledColony(3)), { kind: 'building', id: 'dryer' });
    expect(dryer).toMatchObject({ kind: 'building', building: 'dryer', staffing: { job: 'drying', assigned: 0, canIncrement: true, canDecrement: false } });
  });

  it('reads what a warehouse keeps, the largest stock first', () => {
    const colony = createSettledColony(3);
    const stored = { wood: 12, stone: 30, meat: 0.01, vegetable: 4 };
    const warehouse = { id: 'warehouse:0', kind: 'warehouse', position: { x: 9, z: 0 }, state: 'standing' as const, stored };
    const view = selectInspectView({ ...colony, structures: [...colony.structures, warehouse] }, { kind: 'building', id: 'warehouse:0' });
    expect(view).toMatchObject({
      storage: {
        capacity: BALANCE.warehouseCapacity,
        kept: [{ resource: 'stone', amount: 30 }, { resource: 'wood', amount: 12 }, { resource: 'vegetable', amount: 4 }],
      },
    });
  });

  it('selects an animal until its remains are gone, and tells what it does, what it gives and whether it is hunted', () => {
    const colony = { ...createSettledColony(1), day: 1, hour: 12 };
    const animal = colony.animals.find((entry) => entry.kind === 'deer')!;
    const target = { kind: 'animal', id: animal.id } as const;
    const calm = selectInspectView(colony, target);
    expect(calm).toMatchObject({ kind: 'animal', label: 'Biche', meat: 4, trackedShare: null });

    const hunted = selectInspectView({ ...colony, hunt: { animalId: animal.id, progress: 0.4 } }, target);
    expect(hunted && inspectLines(hunted)).toContain('Suivi par la chasse, approche 40 %');

    const downed = {
      ...colony,
      animals: colony.animals.map((entry) =>
        entry.id === animal.id ? { ...entry, downed: { x: 0, z: 0, day: 1, hour: 11 } } : entry
      ),
    };
    const remains = selectInspectView(downed, target);
    expect(remains && inspectLines(remains)).toEqual(['Abattu', 'Donne 4 de viande et une peau']);
    expect(isTargetSelectable({ ...downed, hour: 18 }, target)).toBe(false);
  });
});
