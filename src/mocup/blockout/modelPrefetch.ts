const cache = new Map<string, Promise<ArrayBuffer>>();

const CAMP_MODEL_URLS = [
  '/models/r8-h2-hutte-fond.glb',
  '/models/r8-h4-grande-hutte.glb',
  '/models/r8-f1-foyer.glb',
  '/models/r8-s5-sechoir.glb',
  '/models/r8-s10-reserves.glb',
  '/models/r8-s11-cadre-peaux.glb',
  '/models/r8-s22-cadre-peaux-vide.glb',
  '/models/r8-s12-atelier-couture.glb',
  '/models/r8-s16-poste-peche.glb',
  '/models/r8-s35-nasse.glb',
  '/models/r8-s36-bobine.glb',
  '/models/r8-s19-polissoir.glb',
  '/models/r8-s8-entrepot.glb',
  '/models/r8-s13-grenier.glb',
  '/models/r8-s14-sac-graines.glb',
  '/models/r8-s34-puits-camp.glb',
  '/models/r8-v9-buisson-baies.glb',
  '/models/r8-v10-champignons.glb',
  '/models/r8-v11-carotte-sauvage.glb',
  '/models/r8-v12-arbre-hiver.glb',
  '/models/r8-v13-nid.glb',
  '/models/r8-v14-nid-vide.glb',
  '/models/animal-lievre.glb',
  '/models/animal-canard.glb',
  '/models/animal-cane.glb',
  '/models/animal-biche.glb',
  '/models/animal-sanglier.glb',
  '/models/animal-truite.glb',
  '/models/r8-v1-arbre.glb',
  '/models/r8-v15-souche.glb',
  '/models/r8-v16-jeune-arbre.glb',
  '/models/r8-v17-pousse.glb',
  '/models/r8-v8-sapin.glb',
  '/models/r8-r1-gros-bloc.glb',
  '/models/r8-r2-cailloux.glb',
  '/models/r8-l3-rocher-rive.glb',
  '/models/r8-v2-buisson.glb',
  '/models/r8-v4-fleurs.glb',
  '/models/r8-v5-iris-berge.glb',
  '/models/r8-v6-nenuphar.glb',
  '/models/r8-v7-jonc-berge.glb',
  '/models/r8-l4-source-jardin.glb',
  '/models/r8-l5-fin-grotte.glb',
  '/models/corps-h-adulte.glb',
  '/models/corps-h-nu.glb',
  '/models/corps-f-nu.glb',
  '/models/coiffures-h-adulte.glb',
  '/models/coiffures-f-adulte.glb',
  '/models/corps-h-adolescent.glb',
  '/models/corps-f-adolescente.glb',
  '/models/corps-h-enfant.glb',
  '/models/corps-f-enfant.glb',
  '/models/corps-h-ancien.glb',
  '/models/corps-f-ancienne.glb',
  '/models/corps-awa.glb',
  '/models/corps-tor.glb',
  '/models/tenue-peau-h-adulte.glb',
  '/models/tenue-peau-f-adulte.glb',
  '/models/tenue-peau-h-adolescent.glb',
  '/models/tenue-peau-f-adolescente.glb',
  '/models/tenue-peau-h-enfant.glb',
  '/models/tenue-peau-f-enfant.glb',
  '/models/tenue-ete-h-adulte.glb',
  '/models/tenue-ete-f-adulte.glb',
  '/models/tenue-ete-h-adolescent.glb',
  '/models/tenue-ete-f-adolescente.glb',
  '/models/tenue-voyage-h-adulte.glb',
  '/models/tenue-voyage-f-adulte.glb',
  '/models/anim-banque.glb',
  '/models/anim-metiers.glb',
  '/models/anim-scenes.glb',
  '/models/anim-mixamo.glb',
  '/models/r8-o2-hache-polie.glb',
  '/models/r8-o3-grattoir.glb',
  '/models/r8-o4-canne-peche.glb',
  '/models/r8-o5-hache-pierre.glb',
  '/models/r8-o6-pic.glb',
  '/models/r8-o7-maillet.glb',
  '/models/r8-o8-arc.glb',
  '/models/r8-o9-panier.glb',
  '/models/r8-o10-jarre-eau.glb',
  '/models/r8-o11-aiguille-os.glb',
  '/models/r8-o12-hotte.glb',
  '/models/r8-o13-baton.glb',
  '/models/r8-o14-sac-voyage.glb',
] as const;

export function campModelUrls(): string[] {
  return [...CAMP_MODEL_URLS];
}

export function resetModelCache(): void {
  cache.clear();
}

/** Une scène de passage lit ses propres fichiers. Rend de quoi lâcher ceux lus depuis cet appel : le jeu ne s’en sert pas. */
export function keepModelsSince(): () => void {
  const known = new Set(cache.keys());
  return () => {
    for (const url of [...cache.keys()]) if (!known.has(url)) cache.delete(url);
  };
}

/** `onProgress` reçoit la part des modèles déjà arrivés. */
export async function prefetchCampModels(onProgress?: (share: number) => void): Promise<void> {
  const urls = campModelUrls();
  let arrived = 0;
  await Promise.all(
    urls.map(async (url) => {
      await fetchModelBuffer(url);
      arrived += 1;
      onProgress?.(arrived / urls.length);
    })
  );
}

export function fetchModelBuffer(url: string): Promise<ArrayBuffer> {
  const cached = cache.get(url);
  if (cached) return cached;
  const pending = loadModelBuffer(url);
  cache.set(url, pending);
  return pending;
}

async function loadModelBuffer(url: string): Promise<ArrayBuffer> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Le modèle ${url} est introuvable.`);
  }
  return unpacked(await response.arrayBuffer());
}

/** Le jeu publié sert ses modèles compressés ; le serveur de dev, tels quels. */
export async function unpacked(buffer: ArrayBuffer): Promise<ArrayBuffer> {
  const [first, second] = new Uint8Array(buffer, 0, Math.min(2, buffer.byteLength));
  if (first !== 0x1f || second !== 0x8b) return buffer;
  return new Response(new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}
