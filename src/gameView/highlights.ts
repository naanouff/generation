import type { Colony } from '../game/colony';
import type { DomainEvent } from '../game/kernel/events';
import { standingCount } from '../game/colonyState';
import { deathCause } from '../game/systems/needs';
import { leftNews } from './departureLabels';
import { eraNews } from './eraLabels';
import { KNOWLEDGE_LABELS } from './knowledgeLabels';
import { milestoneNews } from './milestoneLabels';
import { CAUSE_LABELS, parentsLabel } from './peopleLabels';
import { SEEDS_NEWS } from './seedLabels';
import { structureLabel } from './structureLabels';

/** Un moment fort de la partie, pour l’accueil. Les ordres et les bilans du jour n’en sont pas. */
export type Highlight = { day: number; icon: string; title: string; text: string };

const WORKS: Record<string, { title: string; text: string }> = {
  cleared_land: { title: 'Une terre défrichée', text: 'Plus rien n’y repousse.' },
  sown_field: { title: 'Le premier champ', text: 'La terre défrichée porte ses premières graines.' },
  granary: { title: 'Le premier grenier', text: 'Les réserves s’y gâtent moins vite.' },
};

/** Ce qu’un pas de jeu apporte de marquant. `past` évite de redire une première fois. */
export function highlightsOf(colony: Colony, events: readonly DomainEvent[], past: readonly Highlight[]): Highlight[] {
  const found: Highlight[] = [];
  const add = (icon: string, title: string, text: string): void => void found.push({ day: colony.day, icon, title, text });
  const addOnce = (icon: string, title: string, text: string): void => {
    if (![...past, ...found].some((known) => known.title === title)) add(icon, title, text);
  };
  const person = (id: string) => colony.people.find((entry) => entry.id === id)!;
  const arrived: string[] = [];
  for (const event of events) {
    switch (event.type) {
      case 'personBorn': {
        const child = person(event.personId);
        add('baby', 'Une naissance', `${[child.name, parentsLabel(colony.people, child)].filter(Boolean).join(', ')}.`);
        break;
      }
      case 'personArrived':
        arrived.push(person(event.personId).name);
        break;
      case 'personDied': {
        const dead = person(event.personId);
        const cause = deathCause(dead);
        add('flower-2', 'Un deuil', `${dead.name} est ${dead.sex === 'woman' ? 'morte' : 'mort'}${cause ? ` de ${CAUSE_LABELS[cause]}` : ''}.`);
        break;
      }
      case 'personLeft': {
        const { icon, title, lines } = leftNews(colony.people, event.personId);
        add(icon, title, lines[0]!);
        break;
      }
      case 'knowledgeOpened': {
        const { icon, name, earned } = KNOWLEDGE_LABELS[event.id];
        add(icon, `Nouveau savoir : ${name}`, `${earned}.`);
        break;
      }
      case 'seedsReceived':
        add(SEEDS_NEWS.icon, SEEDS_NEWS.title, SEEDS_NEWS.lines[0]!);
        break;
      case 'personClothed':
        addOnce('shirt', 'La première tenue de peau', `${person(event.personId).name} la porte.`);
        break;
      case 'buildingCompleted': {
        if (standingCount(colony, event.kind) > 1) break;
        const { name, icon } = structureLabel(event.kind);
        const { title, text } = WORKS[event.kind] ?? { title: `Bâti : ${name}`, text: 'Une première pour le camp.' };
        addOnce(icon, title, text);
        break;
      }
      case 'milestoneMoved': {
        if (event.change !== 'reached') break;
        const { icon, title, lines } = milestoneNews(colony, event.change);
        add(icon, title, lines[0]!);
        break;
      }
      case 'bankFelled':
        add('axe', 'Le feu qui baisse', 'Le camp a abattu la berge pour garder son feu. Elle est restée nue.');
        break;
      case 'commonHutRaised':
        add('house', 'Le feu qui baisse', 'Le camp s’est serré dans une seule hutte pour garder son feu. Elle est toujours là.');
        break;
      case 'eraEnded': {
        const { icon, title, lines } = eraNews(colony);
        add(icon, title, lines[0]!);
        break;
      }
    }
  }
  if (arrived.length === 1) add('users', 'Une personne accueillie', `${arrived[0]} vient vivre au camp.`);
  if (arrived.length > 1) add('users', `${arrived.length} personnes accueillies`, `${arrived.slice(0, -1).join(', ')} et ${arrived.at(-1)} viennent vivre au camp.`);
  return found;
}
