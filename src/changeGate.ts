/** Ne laisse passer que ce qui a changé. La simulation est immuable : comparer les références suffit. */
export type ChangeGate = {
  /** Vrai si l’une des parts diffère de la dernière fois. */
  changed: (...parts: readonly unknown[]) => boolean;
  /** Quelqu’un d’autre a touché à l’affichage : tout est à refaire au prochain passage. */
  forget: () => void;
};

export function createChangeGate(): ChangeGate {
  let last: readonly unknown[] | null = null;
  return {
    changed(...parts) {
      const same = last !== null && last.length === parts.length && parts.every((part, index) => Object.is(part, last![index]));
      last = parts;
      return !same;
    },
    forget() {
      last = null;
    },
  };
}
