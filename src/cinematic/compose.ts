import type { Sequence, SetProp, Vec3 } from './sequence';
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

/**
 * Un modèle déplacé depuis le début du geste. S’il suit le terrain, il garde sa hauteur au-dessus du sol,
 * qu’il monte ou descende la pente. Sinon il garde son altitude, comme sur un plan horizontal.
 */
export function movedBy(
  prop: SetProp,
  [dx, dy, dz]: Vec3,
  options: { ground: (x: number, z: number) => number; reach: number; follow: boolean }
): PropPatch {
  const within = (value: number): number => Math.min(options.reach, Math.max(-options.reach, value));
  const x = within(prop.x + dx);
  const z = within(prop.z + dz);
  const slope = options.follow ? 0 : options.ground(prop.x, prop.z) - options.ground(x, z);
  return { x, z, lift: prop.lift + dy + slope };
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
