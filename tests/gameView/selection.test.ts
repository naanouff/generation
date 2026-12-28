import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/game/balance';
import { assignJob, createColony, withDryerBuilt, withStandingHuts } from '../../src/game/colony';
import { applyCommand } from '../../src/game/step';
import { setPlacementTerrain } from '../../src/game/systems/placement';
import {
  isTargetSelectable,
  selectInspectView,
  selectableTargets,
  targetId,
} from '../../src/gameView/selection';

const hutPose = { x: -7.5, z: -8.5, yaw: 0 };

describe('valley selection targets', () => {
  it('maps a living visible inhabitant, a standing hut, a job post, and a resource node, and ignores a dead inhabitant', () => {
    const colony = createColony(1);
    const targets = selectableTargets({ ...colony, hour: 10 });
    const ids = targets.map(targetId);
    const nodeId = colony.resourceNodes[0]!.id;

    expect(ids).toContain('agent:awa');
    expect(ids).toContain('hut:0');
    expect(ids).toContain(nodeId);
    expect(ids).toContain('fire');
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
    const colony = { ...createColony(1), hour: 21 };
    const ids = selectableTargets(colony).map(targetId);

    expect(ids).not.toContain('agent:awa');
    expect(ids).toContain('hut:0');
    expect(isTargetSelectable(colony, { kind: 'agent', id: 'awa' })).toBe(false);
    expect(isTargetSelectable(colony, { kind: 'hut', index: 0 })).toBe(true);
  });

  it('keeps an unhoused night inhabitant selectable at the fire', () => {
    const colony = { ...withStandingHuts(createColony(1), 1), hour: 21 };
    expect(selectableTargets(colony).map(targetId)).toContain('agent:lina');
  });

  it('selects the open site after a hut is placed on free ground', () => {
    setPlacementTerrain({
      heightAt: () => 1,
      riverDistance: () => 20,
      onCampBank: () => true,
    });
    const colony = applyCommand(createColony(1), { type: 'build', kind: 'hut', ...hutPose });
    const ids = selectableTargets({ ...colony, hour: 10 }).map(targetId);

    expect(ids).toContain('site');
    expect(ids).not.toContain('hut:2');
  });
});

describe('inspect view projection', () => {
  it('projects agent gauges, building places or site progress, node remaining, and post assignment without a DOM', () => {
    let colony = assignJob(createColony(2), 'gathering', 1);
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

    const fire = selectInspectView(colony, { kind: 'fire' });
    expect(fire?.kind).toBe('fire');
    if (fire?.kind === 'fire') {
      expect(fire.radiusM).toBe(BALANCE.fireWarmthRadiusM);
      expect(fire.woodCost).toBe(BALANCE.fireWoodSummer);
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
    const site = selectInspectView(building, { kind: 'site' });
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
    const locked = selectInspectView(createColony(3), { kind: 'post', job: 'drying' });
    expect(locked?.kind).toBe('post');
    if (locked?.kind === 'post') {
      expect(locked.locked).toBe(true);
      expect(locked.canIncrement).toBe(false);
    }

    const dryingOpen = selectInspectView(
      withDryerBuilt(createColony(3)),
      { kind: 'post', job: 'drying' }
    );
    expect(dryingOpen?.kind).toBe('post');
    if (dryingOpen?.kind === 'post') {
      expect(dryingOpen.locked).toBe(false);
    }

    const colony = createColony(4);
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

    const dryer = selectInspectView(withDryerBuilt(createColony(3)), { kind: 'dryer' });
    expect(dryer?.kind).toBe('dryer');
    if (dryer?.kind === 'dryer') {
      expect(dryer.standing).toBe(true);
    }
  });
});
