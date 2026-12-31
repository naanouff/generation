export type LibraryPrefs = { group: string | null; view: 'tiles' | 'list'; tile: 1 | 2 | 3 };

const KEY = 'tison.studio.library.v1';
const DEFAULTS: LibraryPrefs = { group: null, view: 'tiles', tile: 2 };

/** Ce que le panneau Ressources garde d’une ouverture à l’autre. */
export function loadLibraryPrefs(): LibraryPrefs {
  try {
    return { ...DEFAULTS, ...(JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<LibraryPrefs>) };
  } catch {
    return DEFAULTS;
  }
}

export function saveLibraryPrefs(prefs: LibraryPrefs): void {
  localStorage.setItem(KEY, JSON.stringify(prefs));
}
