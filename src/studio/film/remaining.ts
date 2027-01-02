/** Le temps qu’il reste, dit simplement. Rien tant qu’on ne sait pas. */
export function remaining(done: number, spentMs: number): string {
  if (done < 0.01) return '';
  const seconds = ((spentMs / done) * (1 - done)) / 1000;
  return seconds < 60 ? `${Math.ceil(seconds)} s` : `${Math.ceil(seconds / 60)} min`;
}
