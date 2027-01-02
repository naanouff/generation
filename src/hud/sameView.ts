/** Deux vues de données simples disent-elles la même chose ? S’arrête à la première différence, sans rien écrire. */
export function sameView(left: unknown, right: unknown): boolean {
  if (Object.is(left, right)) return true;
  if (typeof left !== 'object' || typeof right !== 'object' || left === null || right === null) return false;
  const names = Object.keys(left);
  if (names.length !== Object.keys(right).length) return false;
  return names.every((name) => sameView((left as Record<string, unknown>)[name], (right as Record<string, unknown>)[name]));
}
