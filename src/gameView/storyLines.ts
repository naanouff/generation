import type { MilestoneChange } from '../game/kernel/events';
import type { KnowledgeId } from '../game/model/knowledge';

/** Les lignes de récit du chapitre, écrites dans `documentation/gdd/scenario.md`. Elles précèdent la règle, sans la remplacer. */
export const KNOWLEDGE_STORIES: Record<KnowledgeId, string> = {
  polishedStone:
    'Après avoir cassé sa dernière hache, Tor décide de créer une nouvelle hache, plus robuste, plus légère et plus efficace.',
  hides:
    'Dans la montagne, les anciens cousaient les tuniques. Awa et Tor n’ont jamais appris. Ils apprennent seuls à gratter et à coudre les peaux, pour se vêtir avant l’hiver.',
  fishing:
    'Les torrents de la montagne n’avaient pas de poisson. La rivière de la Combe en a. Tor taille un hameçon dans un os pour les pêcher.',
};

export const MILESTONE_STORIES: Record<MilestoneChange, string> = {
  started: 'Le camp compte quatre personnes. Il doit tenir ainsi une année.',
  lost: 'Le camp est retombé sous quatre personnes. Le compte de l’année repart de zéro.',
  reached: 'Le camp a tenu une année à quatre. Il peut maintenant survivre à la perte d’une personne.',
};

/** Pourquoi l’ère demande son objectif : dit tant que le compte n’a pas commencé. */
export const GOAL_STORY =
  'Le groupe de la montagne est mort en un seul hiver. Pour que cela n’arrive pas ici, le camp doit compter au moins quatre personnes pendant une année entière.';

/** Dit quand la terre et les graines sont réunies, dans l’ordre où elles viennent. */
export const FIRST_FIELD_STORY =
  'Les inconnus ont laissé un sac de graines et montré comment les semer. Le camp défriche une terre pour faire un premier champ.';
export const SOWN_STORY = 'Le champ est semé. Il ne donnera rien cette année : le camp ne sait pas encore moissonner.';
export const GRANARY_STORY = 'Le grenier est construit. Il garde plus de vivres, et plus longtemps.';
export const ERA_STORY = 'Le camp a quatre habitants, un champ et un grenier. Il devient un lieu où l’on vit toute l’année.';
