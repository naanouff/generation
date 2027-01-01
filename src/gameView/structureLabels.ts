type StructureLabel = { name: string; icon: string; height: number };

const STRUCTURE_LABELS: Record<string, StructureLabel> = {
  hut: { name: 'Hutte', icon: 'house', height: 2.8 },
  common_hut: { name: 'Grande hutte', icon: 'house', height: 3.6 },
  campfire: { name: 'Feu de camp', icon: 'flame-kindling', height: 0.9 },
  well: { name: 'Puits', icon: 'droplets', height: 2.4 },
  dryer: { name: 'Séchoir', icon: 'wind', height: 2 },
  hide_frame: { name: 'Cadre à peaux', icon: 'layers', height: 2 },
  sewing_shelter: { name: 'Atelier de couture', icon: 'spool', height: 2.5 },
  fishing_stand: { name: 'Poste de pêche', icon: 'fish', height: 1.9 },
  polisher: { name: 'Polissoir', icon: 'axe', height: 0.9 },
  cleared_land: { name: 'Terre défrichée', icon: 'shovel', height: 0.6 },
  sown_field: { name: 'Champ', icon: 'sprout', height: 0.6 },
  granary: { name: 'Grenier', icon: 'wheat', height: 3.8 },
  warehouse: { name: 'Entrepôt', icon: 'warehouse', height: 3.1 },
};

export function structureLabel(kind: string): StructureLabel {
  return STRUCTURE_LABELS[kind] ?? { name: kind, icon: 'hammer', height: 2.6 };
}
