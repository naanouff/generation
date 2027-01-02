export type GameStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

/** `lasting` : faux quand tout s’efface à la fermeture de la page. */
export type SafeStorage = { storage: GameStorage; lasting: boolean };

/** Un navigateur peut interdire jusqu’au nom `localStorage` : le jeu s’ouvre quand même, en mémoire. */
export function safeStorage(open: () => GameStorage = () => localStorage): SafeStorage {
  try {
    const storage = open();
    storage.getItem('tison.save');
    return { storage, lasting: true };
  } catch {
    return { storage: memoryStorage(), lasting: false };
  }
}

function memoryStorage(): GameStorage {
  const cells = new Map<string, string>();
  return {
    getItem: (key) => cells.get(key) ?? null,
    setItem: (key, value) => void cells.set(key, value),
    removeItem: (key) => void cells.delete(key),
  };
}
