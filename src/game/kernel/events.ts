export type DomainEvent =
  | { type: 'personDied'; personId: string; day: number; hour: number }
  | { type: 'dilemmaAnnounced'; eventId: string; day: number }
  | { type: 'buildingCompleted'; kind: string; day: number; hour: number }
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
