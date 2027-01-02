import { INHABITANT_BODIES, type InhabitantBody } from '../mocup/layout';
import { BEARDS, HAIRCUTS, mayGrowBeard, usualHairdo, type Hairdo } from './hairdo';
import { OUTFITS, type Outfit } from './outfit';
import { FORMS, PLAIN_SHAPE, type Shape } from './shape';
import { LOWEST_AVATAR, TRAITS, type Avatar } from './traits';

export const CAST_VERSION = 1;

/** Un personnage important : son visage est choisi, pas tiré au sort. */
export type CastMember = { id: string; name: string; body: InhabitantBody; avatar: Avatar; shape: Shape; outfit: Outfit; hairdo: Hairdo };
export type Cast = readonly CastMember[];
export type CastResult = { ok: true; cast: Cast } | { ok: false; error: string };

/** Ces deux-là ouvrent la partie : le jeu les cherche par leur nom. */
export const FOUNDERS: readonly string[] = ['awa', 'tor'];

const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function parseCast(value: unknown): CastResult {
  const raw = value as { version?: unknown; people?: unknown } | null;
  if (typeof raw !== 'object' || raw === null || raw.version !== CAST_VERSION) return refuse('version inconnue');
  if (!Array.isArray(raw.people)) return refuse('liste de personnages attendue');
  const cast: CastMember[] = [];
  for (const [index, person] of (raw.people as Record<string, unknown>[]).entries()) {
    const where = `personnage ${index + 1}`;
    const { id, name, body, avatar, shape = {}, outfit = 'bare', hairdo } = person ?? {};
    if (typeof id !== 'string' || !ID.test(id)) return refuse(`${where} : identifiant invalide`);
    if (cast.some((other) => other.id === id)) return refuse(`${where} : ${id} existe déjà`);
    if (typeof name !== 'string' || name.trim() === '') return refuse(`${where} : nom attendu`);
    if (!INHABITANT_BODIES.includes(body as InhabitantBody)) return refuse(`${where} : corps inconnu`);
    // Une fiche d’avant la couleur des yeux reste bonne : ce sont ceux du modèle.
    const traits = { eyes: 0, ...(avatar as Avatar | undefined) } as Avatar;
    const wrong = TRAITS.find((trait) => !(Number(traits[trait]) >= LOWEST_AVATAR[trait] && Number(traits[trait]) <= 1));
    if (wrong) return refuse(`${where} : ${wrong} hors limites`);
    const kept = Object.fromEntries(TRAITS.map((trait) => [trait, Number(traits[trait])])) as Avatar;
    // Une fiche d’avant la morphologie reste bonne : ce qui manque est neutre.
    const forms = { ...PLAIN_SHAPE, ...(shape as Partial<Shape>) };
    const bent = FORMS.find((form) => !(Math.abs(Number(forms[form])) <= 1));
    if (bent) return refuse(`${where} : ${bent} hors limites`);
    if (!OUTFITS.includes(outfit as Outfit)) return refuse(`${where} : tenue inconnue`);
    // Une fiche d’avant les coiffures reste bonne : elle prend la plus courante.
    const hair: Hairdo = { ...usualHairdo(body as InhabitantBody), ...(hairdo as Partial<Hairdo> | undefined) };
    if (hair.cut !== null && !HAIRCUTS.includes(hair.cut)) return refuse(`${where} : coupe inconnue`);
    if (hair.beard !== null && !BEARDS.includes(hair.beard)) return refuse(`${where} : barbe inconnue`);
    if (!(hair.stubble >= 0 && hair.stubble <= 1)) return refuse(`${where} : barbe de trois jours hors limites`);
    if ((hair.beard || hair.stubble) && !mayGrowBeard(body as InhabitantBody)) return refuse(`${where} : barbe réservée aux hommes`);
    cast.push({
      id,
      name: name.trim(),
      body: body as InhabitantBody,
      avatar: kept,
      shape: Object.fromEntries(FORMS.map((form) => [form, Number(forms[form])])) as Shape,
      outfit: outfit as Outfit,
      hairdo: { cut: hair.cut, beard: hair.beard, stubble: hair.stubble },
    });
  }
  const missing = FOUNDERS.find((id) => !cast.some((person) => person.id === id));
  return missing ? refuse(`${missing} manque`) : { ok: true, cast };
}

export function serializeCast(cast: Cast): string {
  return `${JSON.stringify({ version: CAST_VERSION, people: cast }, null, 2)}\n`;
}

/** Un identifiant libre, tiré du nom. */
export function castId(name: string, cast: Cast): string {
  const slug = name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const base = slug || 'personnage';
  for (let index = 1; ; index += 1) {
    const id = index === 1 ? base : `${base}-${index}`;
    if (!cast.some((person) => person.id === id)) return id;
  }
}

function refuse(error: string): CastResult {
  return { ok: false, error: `Distribution refusée : ${error}` };
}
