import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { campModelUrls } from '../src/mocup/blockout/modelPrefetch';
import { parseHutGlb } from '../src/mocup/blockout/hutGlb';
import { parseSkinnedGlb } from '../src/mocup/blockout/skinnedGlb';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const RUNTIME_DIR = join(ROOT, 'public', 'models');
const SOURCE_DIR = join(ROOT, 'documentation', 'mocup', 'models');

const TIER_1024 = [
  'r8-h1-hutte-gauche.glb',
  'r8-h2-hutte-fond.glb',
  'r8-h3-hutte-droite.glb',
  'r8-f1-foyer.glb',
  'r8-v1-arbre.glb',
  'r8-v8-sapin.glb',
  'r8-s5-sechoir.glb',
  'r8-s8-entrepot.glb',
  'r8-s34-puits-camp.glb',
  'r8-s10-reserves.glb',
  'r8-s11-cadre-peaux.glb',
  'r8-s12-atelier-couture.glb',
  'r8-s22-cadre-peaux-vide.glb',
  'r8-s13-grenier.glb',
  'r8-h4-grande-hutte.glb',
  'r8-s16-poste-peche.glb',
  'r8-v12-arbre-hiver.glb',
  'r8-l4-source-jardin.glb',
  'r8-l5-fin-grotte.glb',
  'corps-h-adulte.glb',
  'corps-f-adulte.glb',
  'corps-h-adolescent.glb',
  'corps-f-adolescente.glb',
  'corps-h-enfant.glb',
  'corps-f-enfant.glb',
  'corps-h-ancien.glb',
  'corps-f-ancienne.glb',
  'corps-awa.glb',
  'corps-tor.glb',
  'corps-h-nu.glb',
  'corps-f-nu.glb',
  'coiffures-h-adulte.glb',
  'coiffures-f-adulte.glb',
  'tenue-peau-f-adulte.glb',
  'tenue-peau-h-adulte.glb',
  'tenue-peau-h-adolescent.glb',
  'tenue-peau-f-adolescente.glb',
  'tenue-peau-h-enfant.glb',
  'tenue-peau-f-enfant.glb',
  'tenue-ete-h-adulte.glb',
  'tenue-ete-f-adulte.glb',
  'tenue-ete-h-adolescent.glb',
  'tenue-ete-f-adolescente.glb',
  'tenue-voyage-h-adulte.glb',
  'tenue-voyage-f-adulte.glb',
  'r8-h5-hutte-effondree.glb',
  'r8-h6-interieur-hutte.glb',
  'r8-r3-falaise.glb',
  'r8-o15-panier-tison.glb',
  'r8-o16-fagot.glb',
  'r8-o17-tunique-sol-femme.glb',
  'r8-o18-tunique-sol-homme.glb',
  'r8-o19-peau-aurochs.glb',
  'r8-o20-peau-cerf.glb',
  'r8-o21-peau-mouton.glb',
] as const;

const TIER_512 = [
  'r8-r1-gros-bloc.glb',
  'r8-r2-cailloux.glb',
  'r8-l3-rocher-rive.glb',
  'r8-v2-buisson.glb',
  'r8-v4-fleurs.glb',
  'r8-v5-iris-berge.glb',
  'r8-v6-nenuphar.glb',
  'r8-v7-jonc-berge.glb',
  'r8-v9-buisson-baies.glb',
  'r8-v10-champignons.glb',
  'r8-v11-carotte-sauvage.glb',
  'r8-v13-nid.glb',
  'r8-v14-nid-vide.glb',
  'animal-lievre.glb',
  'animal-canard.glb',
  'animal-biche.glb',
  'animal-cane.glb',
  'animal-faon.glb',
  'animal-chiot.glb',
  'animal-truite.glb',
  'animal-sanglier.glb',
  'animal-mouton.glb',
  'animal-loup.glb',
  'animal-poisson.glb',
  'animal-poule.glb',
  'animal-aurochs.glb',
  'animal-vache.glb',
  'animal-chien.glb',
  'animal-chat.glb',
  'animal-cheval.glb',
  'animal-chevre.glb',
  'r8-s14-sac-graines.glb',
  'r8-s15-jarre-graines.glb',
  'r8-s17-tas-peaux.glb',
  'r8-s18-tas-os.glb',
  'r8-v15-souche.glb',
  'r8-v16-jeune-arbre.glb',
  'r8-v17-pousse.glb',
  'r8-s35-nasse.glb',
  'r8-s36-bobine.glb',
  'r8-o11-aiguille-os.glb',
  'r8-s19-polissoir.glb',
  'r8-o2-hache-polie.glb',
  'r8-o3-grattoir.glb',
  'r8-o4-canne-peche.glb',
  'r8-o5-hache-pierre.glb',
  'r8-o6-pic.glb',
  'r8-o7-maillet.glb',
  'r8-o8-arc.glb',
  'r8-o9-panier.glb',
  'r8-o10-jarre-eau.glb',
  'r8-o12-hotte.glb',
  'r8-o13-baton.glb',
  'r8-o14-sac-voyage.glb',
  'r8-s20-tombe.glb',
  'r8-s21-couche-chien.glb',
] as const;

/** Réservés aux cut scenes, qui les filment de très près. Le jeu ne les charge jamais. */
const CLOSE_UP_2048 = ['tenue-usee-f-adulte.glb', 'tenue-usee-h-adulte.glb'] as const;

const RUNTIME_MODELS = [...CLOSE_UP_2048, ...TIER_1024, ...TIER_512];
const SKINNED_MODELS = RUNTIME_MODELS.filter((name) => name.startsWith('corps-'));
const ADULT_MALE = 'corps-h-adulte.glb';

/** Pied ramené à l’origine par `scripts/fix-winter-tree.py` : seule la taille reste celle de la source. */
const RECENTRED_MODELS = new Set(['r8-v12-arbre-hiver.glb']);

type Corner = [number, number, number];

function sizeOf({ min, max }: { min: Corner; max: Corner }): Corner {
  return [max[0] - min[0], max[1] - min[1], max[2] - min[2]];
}

describe('runtime model budget', () => {
  it('watches every runtime model, so none slips in with a heavy texture', () => {
    const shipped = readdirSync(RUNTIME_DIR).filter((name) => name.endsWith('.glb') && !name.startsWith('anim-'));
    expect(shipped.sort()).toEqual([...RUNTIME_MODELS].sort());
  });

  it('keeps each runtime texture within its tier, as WebP', () => {
    for (const name of CLOSE_UP_2048) {
      const texture = readAlbedo(join(RUNTIME_DIR, name));
      expect(texture.mimeType, name).toBe('image/webp');
      expect(Math.max(texture.width, texture.height), name).toBeLessThanOrEqual(2048);
      expect(campModelUrls(), name).not.toContain(`/models/${name}`);
    }
    for (const name of TIER_1024) {
      const texture = readAlbedo(join(RUNTIME_DIR, name));
      expect(texture.mimeType, name).toBe('image/webp');
      expect(Math.max(texture.width, texture.height), name).toBeLessThanOrEqual(1024);
    }
    for (const name of TIER_512) {
      const texture = readAlbedo(join(RUNTIME_DIR, name));
      expect(texture.mimeType, name).toBe('image/webp');
      expect(Math.max(texture.width, texture.height), name).toBeLessThanOrEqual(512);
    }
  });

  it('keeps the triangle count and bounds of each source model', () => {
    for (const name of RUNTIME_MODELS) {
      const source = readGlb(join(SOURCE_DIR, name));
      const runtime = readGlb(join(RUNTIME_DIR, name));
      expect(runtime.triangles, name).toBe(source.triangles);
      if (RECENTRED_MODELS.has(name)) {
        expectBoundsClose(sizeOf(runtime), sizeOf(source), name);
        continue;
      }
      expectBoundsClose(runtime.min, source.min, name);
      expectBoundsClose(runtime.max, source.max, name);
    }
  });

  it('keeps Walking and the breathe clip on the adult male', () => {
    const clips = clipNames(join(RUNTIME_DIR, ADULT_MALE));
    expect(clips).toEqual(expect.arrayContaining(['Walking', 'Short_Breathe_and_Look_Around']));
  });

  it('keeps only Walking on the other bodies', () => {
    for (const name of SKINNED_MODELS) {
      if (name === ADULT_MALE) continue;
      expect(clipNames(join(RUNTIME_DIR, name)), name).toEqual(['Walking']);
    }
  });
});

function expectBoundsClose(
  actual: [number, number, number],
  expected: [number, number, number],
  name: string
): void {
  for (let axis = 0; axis < 3; axis += 1) {
    expect(actual[axis], `${name} axis ${axis}`).toBeCloseTo(expected[axis]!, 4);
  }
}

function readAlbedo(path: string): { mimeType: string; width: number; height: number } {
  const { json, bin } = splitGlb(readGlbBytes(path));
  const textureIndex = json.materials?.[0]?.pbrMetallicRoughness?.baseColorTexture?.index;
  const texture = textureIndex === undefined ? undefined : json.textures?.[textureIndex];
  const imageIndex = texture?.extensions?.EXT_texture_webp?.source ?? texture?.source;
  const image = imageIndex === undefined ? undefined : json.images?.[imageIndex];
  const view = image?.bufferView === undefined ? undefined : json.bufferViews?.[image.bufferView];
  if (!image || !view) {
    throw new Error(`${path} has no albedo texture.`);
  }
  const bytes = bin.subarray(view.byteOffset ?? 0, (view.byteOffset ?? 0) + view.byteLength);
  const size = imageSize(bytes, image.mimeType ?? '');
  return { mimeType: image.mimeType ?? '', width: size.width, height: size.height };
}

function readGlb(path: string): {
  triangles: number;
  min: [number, number, number];
  max: [number, number, number];
} {
  const bytes = readGlbBytes(path);
  const arrayBuffer = bytes.buffer.slice(
    bytes.byteOffset,
    bytes.byteOffset + bytes.byteLength
  ) as ArrayBuffer;
  if (/(corps|animal)-/.test(path)) {
    const parsed = parseSkinnedGlb(arrayBuffer);
    return { triangles: parsed.indexCount / 3, min: parsed.min, max: parsed.max };
  }
  const parsed = parseHutGlb(arrayBuffer);
  return { triangles: parsed.indexCount / 3, min: parsed.min, max: parsed.max };
}

function clipNames(path: string): string[] {
  const { json } = splitGlb(readGlbBytes(path));
  return (json.animations ?? []).map((animation) => animation.name ?? '');
}

type GltfJson = {
  accessors?: Array<{ min?: number[]; max?: number[] }>;
  bufferViews?: Array<{ byteOffset?: number; byteLength: number }>;
  images?: Array<{ bufferView?: number; mimeType?: string }>;
  textures?: Array<{
    source?: number;
    extensions?: { EXT_texture_webp?: { source?: number } };
  }>;
  materials?: Array<{
    pbrMetallicRoughness?: { baseColorTexture?: { index: number } };
  }>;
  animations?: Array<{ name?: string }>;
};

function readGlbBytes(path: string): Uint8Array {
  return new Uint8Array(readFileSync(path));
}

function splitGlb(bytes: Uint8Array): { json: GltfJson; bin: Uint8Array } {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (view.getUint32(0, true) !== 0x46546c67) {
    throw new Error('Expected a GLB.');
  }
  const jsonLength = view.getUint32(12, true);
  const json = JSON.parse(new TextDecoder().decode(bytes.subarray(20, 20 + jsonLength))) as GltfJson;
  const binHeader = 20 + jsonLength;
  const binLength = view.getUint32(binHeader, true);
  return { json, bin: bytes.subarray(binHeader + 8, binHeader + 8 + binLength) };
}

function imageSize(bytes: Uint8Array, mimeType: string): { width: number; height: number } {
  if (mimeType === 'image/png') {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    return { width: view.getUint32(16), height: view.getUint32(20) };
  }
  if (mimeType === 'image/webp') {
    return webpSize(bytes);
  }
  throw new Error(`Unsupported image type ${mimeType}.`);
}

function webpSize(bytes: Uint8Array): { width: number; height: number } {
  const fourcc = String.fromCharCode(bytes[12]!, bytes[13]!, bytes[14]!, bytes[15]!);
  if (fourcc === 'VP8X') {
    const width = 1 + bytes[24]! + (bytes[25]! << 8) + (bytes[26]! << 16);
    const height = 1 + bytes[27]! + (bytes[28]! << 8) + (bytes[29]! << 16);
    return { width, height };
  }
  if (fourcc === 'VP8 ') {
    const width = bytes[26]! | ((bytes[27]! & 0x3f) << 8);
    const height = bytes[28]! | ((bytes[29]! & 0x3f) << 8);
    return { width, height };
  }
  if (fourcc === 'VP8L') {
    const bits = bytes[21]! | (bytes[22]! << 8) | (bytes[23]! << 16) | (bytes[24]! << 24);
    return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
  }
  throw new Error('Unreadable WebP header.');
}
