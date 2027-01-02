import type { SkinnedGlbClip } from './skinnedGlb';

/** Un clip qui se calcule au premier emploi, une seule fois. Son nom est connu tout de suite. */
export function lazyClip(name: string, make: () => SkinnedGlbClip): SkinnedGlbClip {
  let made: SkinnedGlbClip | null = null;
  const clip = (): SkinnedGlbClip => (made ??= make());
  return {
    name,
    get channels() {
      return clip().channels;
    },
    get samplers() {
      return clip().samplers;
    },
  };
}
