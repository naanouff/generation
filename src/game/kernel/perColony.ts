import type { Colony } from '../colony';

/** Une colonie ne change jamais : ce qu’on en déduit se calcule une fois, puis sert à tous les systèmes du pas. */
export function perColony<Value>(compute: (colony: Colony) => Value): (colony: Colony) => Value {
  const known = new WeakMap<Colony, { value: Value }>();
  return (colony) => {
    let entry = known.get(colony);
    if (!entry) known.set(colony, (entry = { value: compute(colony) }));
    return entry.value;
  };
}
