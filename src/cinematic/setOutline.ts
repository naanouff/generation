import type { CatalogModel } from './modelCatalog';
import type { SetProp } from './sequence';

export type OutlineItem = { id: string; label: string; shot?: string };
export type OutlineGroup = { group: string; items: OutlineItem[] };

/** Sans accents ni majuscules : « hutte » trouve « Hutte », « epee » trouve « Épée ». */
export function matchesSearch(text: string, search: string): boolean {
  const plain = (value: string): string => value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
  return plain(text).includes(plain(search.trim()));
}

/** Les modèles d’un décor rangés par catégorie. Ceux qui se répètent sont numérotés, recherche ou non. */
export function setOutline(props: readonly SetProp[], catalog: readonly CatalogModel[], search = ''): OutlineGroup[] {
  const known = new Map(catalog.map((entry) => [entry.model, entry]));
  const total = new Map<string, number>();
  for (const { model } of props) total.set(model, (total.get(model) ?? 0) + 1);
  const seen = new Map<string, number>();
  const groups = new Map<string, OutlineItem[]>();
  for (const { id, model, shot } of props) {
    const rank = (seen.get(model) ?? 0) + 1;
    seen.set(model, rank);
    const name = known.get(model)?.label ?? model;
    const label = total.get(model)! > 1 ? `${name} · ${rank}` : name;
    if (!matchesSearch(`${label} ${model}`, search)) continue;
    const group = known.get(model)?.group ?? 'Autres';
    groups.set(group, [...(groups.get(group) ?? []), { id, label, ...(shot === undefined ? {} : { shot }) }]);
  }
  return [...groups].map(([group, items]) => ({ group, items }));
}
