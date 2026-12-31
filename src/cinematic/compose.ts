import type { Sequence, SetProp } from './sequence';
import { setProps } from './sets';

export type PropPatch = Partial<Omit<SetProp, 'id'>>;

const SMALLEST = 0.02;

/** Ajoute un modèle au décor. Au premier changement, le décor d’origine entre dans la séquence. */
export function addProp(sequence: Sequence, setName: string, prop: Omit<SetProp, 'id'>): { sequence: Sequence; id: string } {
  const props = setProps(sequence.sets, setName);
  const id = freeId(props);
  return { sequence: withProps(sequence, setName, [...props, tidy({ ...prop, id })]), id };
}

export function updateProp(sequence: Sequence, setName: string, id: string, patch: PropPatch): Sequence {
  return withProps(
    sequence,
    setName,
    setProps(sequence.sets, setName).map((prop) => (prop.id === id ? tidy({ ...prop, ...patch }) : prop))
  );
}

export function removeProp(sequence: Sequence, setName: string, id: string): Sequence {
  return withProps(sequence, setName, setProps(sequence.sets, setName).filter((prop) => prop.id !== id));
}

/** Rend au décor ses modèles d’origine. */
export function resetSet(sequence: Sequence, setName: string): Sequence {
  const { [setName]: _dropped, ...sets } = sequence.sets;
  return { ...sequence, sets };
}

function withProps(sequence: Sequence, setName: string, props: SetProp[]): Sequence {
  return { ...sequence, sets: { ...sequence.sets, [setName]: props } };
}

function freeId(props: readonly SetProp[]): string {
  const used = props.map(({ id }) => Number(/^p-(\d+)$/.exec(id)?.[1] ?? 0));
  return `p-${Math.max(0, ...used) + 1}`;
}

/** Au millimètre : le fichier reste lisible, et ses différences aussi. */
function tidy({ shot, ...prop }: SetProp): SetProp {
  const round = (value: number): number => Math.round(value * 1000) / 1000;
  return {
    ...prop,
    x: round(prop.x),
    z: round(prop.z),
    yaw: round(prop.yaw),
    height: Math.max(SMALLEST, round(prop.height)),
    lift: round(prop.lift),
    ...(shot === undefined ? {} : { shot }),
  };
}
