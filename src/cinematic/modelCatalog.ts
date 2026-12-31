/** Un modèle qu’on peut poser dans un décor. */
export type CatalogModel = { model: string; label: string; group: string; /** Taille proposée à la pose, en mètres. */ height: number };

const entry = (group: string) => (model: string, label: string, height: number): CatalogModel => ({ model, label, group, height });
const building = entry('Bâtiments');
const plant = entry('Végétation');
const rock = entry('Roche et eau');
const tool = entry('Objets');

export const MODEL_CATALOG: readonly CatalogModel[] = [
  building('r8-h1-hutte-gauche', 'Hutte 1', 2.6),
  building('r8-h2-hutte-fond', 'Hutte 2', 2.6),
  building('r8-h3-hutte-droite', 'Hutte 3', 2.6),
  building('r8-h4-grande-hutte', 'Grande hutte', 3.4),
  building('r8-h5-hutte-effondree', 'Hutte effondrée', 2.6),
  building('r8-h6-interieur-hutte', 'Intérieur de hutte', 4.2),
  building('r8-f1-foyer', 'Foyer', 0.48),
  building('r8-s5-sechoir', 'Séchoir', 1.6),
  building('r8-s8-entrepot', 'Entrepôt', 2.8),
  building('r8-s13-grenier', 'Grenier', 3.8),
  building('r8-s11-cadre-peaux', 'Cadre à peaux', 1.7),
  building('r8-s22-cadre-peaux-vide', 'Cadre à peaux vide', 1.7),
  building('r8-s12-atelier-couture', 'Atelier de couture', 2.6),
  building('r8-s16-poste-peche', 'Poste de pêche', 2),
  building('r8-s19-polissoir', 'Polissoir', 0.5),
  building('r8-s34-puits-camp', 'Puits', 2.3),
  building('r8-s20-tombe', 'Tombe', 0.4),
  building('r8-s21-couche-chien', 'Couche du chien', 0.2),
  plant('r8-v8-sapin', 'Sapin', 4.5),
  plant('r8-v1-arbre', 'Arbre', 3.2),
  plant('r8-v12-arbre-hiver', 'Arbre d’hiver', 3.2),
  plant('r8-v16-jeune-arbre', 'Jeune arbre', 1.7),
  plant('r8-v17-pousse', 'Pousse', 0.2),
  plant('r8-v15-souche', 'Souche', 0.4),
  plant('r8-v2-buisson', 'Buisson', 0.74),
  plant('r8-v9-buisson-baies', 'Buisson à baies', 0.74),
  plant('r8-v4-fleurs', 'Fleurs', 0.2),
  plant('r8-v5-iris-berge', 'Iris', 0.6),
  plant('r8-v7-jonc-berge', 'Joncs', 0.9),
  plant('r8-v6-nenuphar', 'Nénuphar', 0.08),
  plant('r8-v10-champignons', 'Champignons', 0.32),
  plant('r8-v11-carotte-sauvage', 'Carotte sauvage', 0.35),
  plant('r8-v13-nid', 'Nid avec œufs', 0.2),
  plant('r8-v14-nid-vide', 'Nid vide', 0.2),
  rock('r8-r1-gros-bloc', 'Gros bloc', 0.9),
  rock('r8-r3-falaise', 'Paroi de falaise', 12),
  rock('r8-l3-rocher-rive', 'Rocher de rive', 0.45),
  rock('r8-r2-cailloux', 'Cailloux', 0.12),
  rock('r8-l4-source-jardin', 'Source (sans son eau)', 1.2),
  rock('r8-l5-fin-grotte', 'Entrée de grotte', 2),
  tool('r8-s17-tas-peaux', 'Tas de peaux', 0.5),
  tool('r8-s18-tas-os', 'Tas d’os', 0.35),
  tool('r8-s14-sac-graines', 'Sac de graines', 0.5),
  tool('r8-s15-jarre-graines', 'Jarre de graines', 0.5),
  tool('r8-s35-nasse', 'Nasse', 0.4),
  tool('r8-s36-bobine', 'Bobine', 0.2),
  tool('r8-o9-panier', 'Panier', 0.39),
  tool('r8-o15-panier-tison', 'Panier du tison', 0.18),
  tool('r8-o16-fagot', 'Fagot', 0.23),
  tool('r8-o17-tunique-sol-femme', 'Tunique d’Awa au sol', 0.14),
  tool('r8-o18-tunique-sol-homme', 'Tunique de Tor au sol', 0.15),
  tool('r8-o19-peau-aurochs', 'Peau d’aurochs étendue', 0.14),
  tool('r8-o20-peau-cerf', 'Peau de cerf étendue', 0.095),
  tool('r8-o21-peau-mouton', 'Peau de mouton étendue', 0.087),
  tool('r8-o10-jarre-eau', 'Jarre d’eau', 0.44),
  tool('r8-o12-hotte', 'Hotte', 0.68),
  tool('r8-o14-sac-voyage', 'Sac de voyage', 0.83),
  tool('r8-o13-baton', 'Bâton', 1.5),
  tool('r8-o5-hache-pierre', 'Hache de pierre', 0.76),
  tool('r8-o2-hache-polie', 'Hache polie', 0.76),
  tool('r8-o6-pic', 'Pic', 0.95),
  tool('r8-o7-maillet', 'Maillet', 0.71),
  tool('r8-o8-arc', 'Arc', 1.2),
  tool('r8-o4-canne-peche', 'Canne à pêche', 2.2),
  tool('r8-o3-grattoir', 'Grattoir', 0.28),
  tool('r8-o11-aiguille-os', 'Aiguille en os', 0.16),
];

/** Des corps animés, des animations, et un fichier qui range seize piles à la fois : rien qu’on pose tel quel. */
const NOT_A_PROP = /^(corps|anim|animal|tenue)-|^r8-s10-reserves$/;
const OTHER_HEIGHT = 1;

/** Le catalogue, plus les fichiers du dossier qu’il ne connaît pas encore. */
export function catalogWith(files: readonly string[]): CatalogModel[] {
  const known = new Set(MODEL_CATALOG.map(({ model }) => model));
  const others = files
    .filter((file) => file.endsWith('.glb'))
    .map((file) => file.slice(0, -'.glb'.length))
    .filter((model) => isPropName(model) && !known.has(model));
  return [...MODEL_CATALOG, ...others.map((model) => entry('Autres')(model, model, OTHER_HEIGHT))];
}

/** Le nom de fichier d’un modèle importé : minuscules, chiffres et tirets. */
export function modelNameOf(fileName: string): string {
  return fileName
    .replace(/\.glb$/i, '')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Un nom que la bibliothèque montrera : ni vide, ni réservé aux corps et aux animations. */
export function isPropName(model: string): boolean {
  return /^[a-z0-9-]+$/.test(model) && !NOT_A_PROP.test(model);
}

export function modelLabel(model: string): string {
  return MODEL_CATALOG.find((known) => known.model === model)?.label ?? model;
}
