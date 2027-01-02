import type { AnimalKind } from '../model/animals';
import type { IllnessKind } from '../model/illness';
import type { AgeClass } from '../model/inhabitants';
import type { KnowledgeId } from '../model/knowledge';
import type { ResourceNodeKind } from '../model/resourceNodes';
import type { ResourceId } from '../model/resources';

/** Why a stock moved: what a day gave, and what it took. */
export type StockReason = 'harvest' | 'hunt' | 'workshop' | 'fire' | 'meal' | 'drink' | 'spoil' | 'build' | 'wear' | 'return' | 'share';

export type VegetationChange = 'sprouted' | 'died' | 'fell' | 'froze';

/** Ce qui a manqué à un couple pour avoir un enfant, ou l’absence de couple. */
export type BirthLack = 'couple' | 'place' | 'food';

/** Le compte de l’objectif commence, retombe, ou est tenu. */
export type MilestoneChange = 'started' | 'lost' | 'reached';

export type DomainEvent =
  | { type: 'stockMoved'; resource: ResourceId; amount: number; reason: StockReason; day: number }
  | { type: 'huntEnded'; animal: AnimalKind; hit: boolean; meat: number; day: number; hour: number }
  | { type: 'personBorn'; personId: string; day: number }
  | { type: 'personArrived'; personId: string; day: number }
  | { type: 'seedsReceived'; day: number }
  | { type: 'personClothed'; personId: string; day: number }
  | { type: 'outfitThin'; personId: string; day: number }
  | { type: 'outfitWornOut'; personId: string; day: number }
  | { type: 'outfitReturned'; personId: string; day: number }
  | { type: 'birthMissed'; parents: readonly string[]; lack: BirthLack; rations: number; day: number }
  | { type: 'knowledgeOpened'; id: KnowledgeId; day: number }
  | { type: 'workshopGiven'; structureId: string; kind: string; from: KnowledgeId; day: number }
  | { type: 'milestoneMoved'; change: MilestoneChange; day: number }
  | { type: 'eraEnded'; day: number }
  | { type: 'personGrew'; personId: string; age: AgeClass; day: number }
  | { type: 'personFellIll'; personId: string; illness: IllnessKind; day: number }
  | { type: 'personRecovered'; personId: string; day: number }
  | { type: 'personThinksOfLeaving'; personId: string; day: number }
  | { type: 'personStays'; personId: string; day: number }
  | { type: 'personLeft'; personId: string; day: number }
  | { type: 'personDied'; personId: string; day: number; hour: number }
  /** Le coup de froid de demain ne pose pas sa question : le bois risque de manquer. */
  | { type: 'coldComing'; day: number }
  | { type: 'bankFelled'; trees: number; wood: number; day: number }
  | { type: 'commonHutRaised'; structureId: string; day: number }
  | { type: 'dilemmaAnnounced'; eventId: string; day: number }
  | { type: 'buildingCompleted'; kind: string; day: number; hour: number }
  | { type: 'vegetationChanged'; kind: ResourceNodeKind; change: VegetationChange; count: number; day: number }
  | { type: 'daySettled'; day: number };

export type EventSink = {
  emit: (event: DomainEvent) => void;
};

export function createEventQueue(): { events: DomainEvent[]; emit: (event: DomainEvent) => void } {
  const events: DomainEvent[] = [];
  return {
    events,
    emit(event) {
      events.push(event);
    },
  };
}
