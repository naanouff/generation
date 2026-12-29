import type { AnimalKind } from '../model/animals';
import type { AgeClass } from '../model/inhabitants';
import type { ResourceNodeKind } from '../model/resourceNodes';
import type { ResourceId } from '../model/resources';

/** Why a stock moved: what a day gave, and what it took. */
export type StockReason = 'harvest' | 'hunt' | 'workshop' | 'fire' | 'meal' | 'drink' | 'spoil' | 'build';

export type VegetationChange = 'sprouted' | 'died' | 'fell' | 'froze';

export type DomainEvent =
  | { type: 'stockMoved'; resource: ResourceId; amount: number; reason: StockReason; day: number }
  | { type: 'huntEnded'; animal: AnimalKind; hit: boolean; meat: number; day: number; hour: number }
  | { type: 'personBorn'; personId: string; day: number }
  | { type: 'personGrew'; personId: string; age: AgeClass; day: number }
  | { type: 'personDied'; personId: string; day: number; hour: number }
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
