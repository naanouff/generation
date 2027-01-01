import { BALANCE } from '../game/balance';
import { isWorkHour, yearOf } from '../game/clock';
import type { Colony, Person } from '../game/colony';
import { rallyPoint } from '../game/heat';
import { VALLEY } from '../game/model/valley';
import { eventRuntime } from '../game/systems/events';
import { visitDay, visitorsOf } from '../game/systems/visitors';

/** Quelqu’un sur le chemin : il vient vers le feu, ou s’en va par le bord de la vallée. */
export type Walker = { person: Person; way: 'coming' | 'leaving'; to: { x: number; z: number }; from: { x: number; z: number } };

/** Ceux qu’on voit marcher sans qu’ils soient du camp : des gens de passage, ou un habitant qui s’en va. */
export type RoadFolk = (colony: Colony) => Walker[];

/** Le groupe garde ses visages du matin jusqu’à la question, puis jusqu’à son départ. */
export function createRoadFolk(): RoadFolk {
  let kept = { key: '', people: [] as Person[] };
  return (colony) => {
    if (!isWorkHour(colony.hour) || colony.outcome !== 'playing') return [];
    const walkers = leavers(colony);
    if (colony.day !== visitDay(colony)) return walkers;
    const { announced, choice } = eventRuntime(colony, 'visitors');
    const asked = announced && colony.hour >= BALANCE.visitHour;
    const key = `${colony.seed}:${yearOf(colony.day)}:${asked ? 'asked' : 'coming'}`;
    // Le repas partagé change ce que le camp peut offrir, pas ceux qui repartent avec.
    if (key !== kept.key) kept = { key, people: visitorsOf(colony) };
    const strangers = kept.people.filter(({ id }) => !colony.people.some((person) => person.id === id));
    const leaving = choice === 'leave' || choice === 'share';
    const camp = rallyPoint(colony);
    return [
      ...walkers,
      ...strangers.map((person): Walker =>
        leaving
          ? { person, way: 'leaving', from: camp, to: VALLEY.road }
          : { person, way: 'coming', from: asked ? camp : VALLEY.road, to: camp }
      ),
    ];
  };
}

/** Qui a quitté le camp dans la nuit se met en route au matin. */
function leavers(colony: Colony): Walker[] {
  return colony.people
    .filter(({ leftOn }) => leftOn !== null && leftOn === colony.day - 1)
    .map((person) => ({ person: { ...person, alive: true }, way: 'leaving', from: rallyPoint(colony), to: VALLEY.road }));
}
