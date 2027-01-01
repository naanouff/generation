import { describe, expect, it } from 'vitest';
import { CHILD_SCALE } from '../../src/mocup/blockout/inhabitantModels';
import type { PersonView } from '../../src/gameView/colonyView';
import {
  ADULT_MARK_HEIGHT,
  agentActionCopy,
  agentMarkHeadOffset,
  selectAgentMarks,
  type AgentMarkPerson,
} from '../../src/gameView/agentMarks';

function person(
  id: string,
  name: string,
  view: Partial<PersonView> & Pick<PersonView, 'activity' | 'intent'>,
  shown = true
): AgentMarkPerson {
  return {
    id,
    name,
    shown,
    view: {
      id,
      body: 'corps-f-adulte',
      visible: shown,
      job: view.activity === 'idle' || view.activity === 'ill' || view.activity === 'sleep' || view.activity === 'hidden' ? null : view.activity,
      hutIndex: null,
      hutSlot: 0,
      health: 100,
      dress: 'everyday',
      loaded: false,
      ...view,
    },
  };
}

describe('agent marks', () => {
  it('shows a chip for a visible worker, and hides chips for a hidden, dead, or hut-sheltered person', () => {
    const marks = selectAgentMarks(
      [
        person('awa', 'Awa', { activity: 'gathering', intent: { kind: 'node', id: 'berry:0' }, job: 'gathering' }),
        person('lio', 'Lio', { activity: 'hidden', intent: { kind: 'fire' }, visible: false }, false),
        person('nia', 'Nia', { activity: 'sleep', intent: { kind: 'hut', hutIndex: 0 } }, false),
      ],
      null,
      null
    );
    expect(marks.map((mark) => mark.id)).toEqual(['awa']);
    expect(marks[0]?.icon).toBe('leaf');
    expect(marks[0]?.open).toBe(false);
  });

  it('opens a name-and-action card on hover of a visible idle person without a permanent chip', () => {
    const idle = person('sami', 'Sami', { activity: 'idle', intent: { kind: 'wander' } });
    expect(selectAgentMarks([idle], null, null)).toEqual([]);
    const hovered = selectAgentMarks([idle], { kind: 'agent', id: 'sami' }, null);
    expect(hovered).toHaveLength(1);
    expect(hovered[0]?.icon).toBeNull();
    expect(hovered[0]?.open).toBe(true);
    expect(hovered[0]?.name).toBe('Sami');
    expect(hovered[0]?.action).toBe('Camp');
    expect(hovered[0]?.detail).toBe('au camp');
  });

  it('keeps a single mini-card, and prefers a selected inhabitant over a different hovered one', () => {
    const people = [
      person('awa', 'Awa', { activity: 'wood', intent: { kind: 'node', id: 'tree:0' }, job: 'wood' }),
      person('tor', 'Tor', { activity: 'hunting', intent: { kind: 'post', job: 'hunting', place: { x: 0, z: 0 } }, job: 'hunting' }),
    ];
    const marks = selectAgentMarks(people, { kind: 'agent', id: 'tor' }, { kind: 'agent', id: 'awa' });
    expect(marks.filter((mark) => mark.open).map((mark) => mark.id)).toEqual(['awa']);
    expect(marks.find((mark) => mark.id === 'tor')?.open).toBe(false);
    expect(marks.find((mark) => mark.id === 'tor')?.icon).toBe('crosshair');
  });

  it('reads gathering, wood, or stone toward a node; building toward a site; hunting or drying at the post; idle at camp; night sleep on the ground without a hut', () => {
    expect(agentActionCopy({ activity: 'gathering', intent: { kind: 'node', id: 'berry:0' } })).toEqual({
      action: 'Cueillette',
      detail: 'vers le gisement',
    });
    expect(agentActionCopy({ activity: 'wood', intent: { kind: 'node', id: 'tree:0' } })).toEqual({
      action: 'Bois',
      detail: 'vers le gisement',
    });
    expect(agentActionCopy({ activity: 'stone', intent: { kind: 'node', id: 'rock:0' } })).toEqual({
      action: 'Pierre',
      detail: 'vers le gisement',
    });
    expect(agentActionCopy({ activity: 'building', intent: { kind: 'site' } })).toEqual({
      action: 'Construction',
      detail: 'vers le chantier',
    });
    expect(agentActionCopy({ activity: 'hunting', intent: { kind: 'post', job: 'hunting', place: { x: 0, z: 0 } } })).toEqual({
      action: 'Chasse',
      detail: 'au poste',
    });
    expect(agentActionCopy({ activity: 'drying', intent: { kind: 'post', job: 'drying', place: { x: 0, z: 0 } } })).toEqual({
      action: 'Séchoir',
      detail: 'au poste',
    });
    expect(agentActionCopy({ activity: 'idle', intent: { kind: 'wander' } })).toEqual({
      action: 'Camp',
      detail: 'au camp',
    });
    expect(agentActionCopy({ activity: 'sleep', intent: { kind: 'fire' } })).toEqual({
      action: 'Nuit',
      detail: 'à même le sol',
    });
    expect(agentActionCopy({ activity: 'sleep', intent: { kind: 'hut', hutIndex: 0 } }).detail).toBe('vers la hutte');
  });

  it('places a child mark lower than an adult mark', () => {
    expect(agentMarkHeadOffset(1)).toBe(ADULT_MARK_HEIGHT);
    expect(agentMarkHeadOffset(CHILD_SCALE)).toBeLessThan(agentMarkHeadOffset(1));
  });
});
