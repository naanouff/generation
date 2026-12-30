import type { Job } from '../game/colony';

export const JOB_LABELS: Record<Job, string> = {
  gathering: 'Cueillette',
  hunting: 'Chasse',
  wood: 'Bois',
  stone: 'Pierre',
  water: 'Eau',
  drying: 'Séchoir',
  scraping: 'Grattage',
  sewing: 'Couture',
  building: 'Construction',
};

export const JOB_ICONS: Record<Job, string> = {
  gathering: 'leaf',
  hunting: 'crosshair',
  wood: 'axe',
  stone: 'mountain',
  water: 'droplet',
  drying: 'wind',
  scraping: 'layers',
  sewing: 'spool',
  building: 'hammer',
};
