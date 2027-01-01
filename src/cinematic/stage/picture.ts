import type { Engine, FullscreenPassConfig, GraphPassConfig, RenderGraph } from '@naanouff/w3dts-core';
import { fireSpan } from '../fireTrack';
import { NEUTRAL_LOOK, toneShift, type Look } from '../look';
import type { Vec3 } from '../sequence';
import type { EmberSpot } from './sceneryStage';

/** Ce qui, dans un décor, change l’air : son sol, son feu et le jour qui y entre. */
export type AirPlaces = { floor: number; /** La hauteur de l’eau claire où le décor se reflète. */ mirror?: number; fire?: { at: Vec3; size: number }; beam?: { from: Vec3; to: Vec3; radius: number } };

/** L’image à rendre. En vue libre, seules la lumière et les couleurs s’appliquent : le reste gênerait le travail. */
export type Picture = { look: Look; mode: 'shot' | 'free'; focus: number; /** Secondes : le grain bouge avec le plan. */ time: number; /** Rayon de la couleur retrouvée, en mètres. */ front: number; /** La force du tison, de 0 à 1. */ fire: number; /** Vers où est le soleil. */ sun: Vec3 };

/** Deux braises au plus dans un décor : le foyer et le panier. */
export const EMBERS = 2;

/** La lueur d’une braise, en part de la largeur de ce qui la porte : elle couvre son halo. */
const AIR_GLOW = 1;
const FXAA = '07_FXAA';
const MIRROR = '04f_CinematicMirror';
/** Le reflet : sa force, et jusqu’où un rayon va chercher, en mètres. `bend` : combien les rides le brisent, de près puis au loin. */
const REFLECTION = { strength: 1, reach: 90, bend: [0.3, 0.05] } as const;
const MIST = '08_CinematicMist';
const GRADE = '08_CinematicGrade';
/** Rayon du plus grand flou, en part de la hauteur de l’image. */
const WIDEST_BLUR = 0.022;
/** Part de la distance qui reste nette, de l’ouverture la plus petite à la plus grande. */
const SHARP_SHARE = { small: 0.3, wide: 0.13 };
/** Le grain change au rythme du cinéma, pas à celui de l’écran. */
const GRAIN_RATE = 24;

/**
 * Ajoute l’image des cut scenes à un graphe déjà en marche, sans image perdue entre les deux.
 * Rend de quoi la retirer : le graphe, ses réglages et ses passes éteintes redeviennent ceux d’avant.
 */
export function swapPicturePasses(engine: Engine): () => void {
  const graph = engine.renderGraph;
  const before = structuredClone(graph.toJSON());
  const active = engine.getActivePassNames();
  const open = (names: readonly string[]): void => {
    const { width, height } = graph.getCurrentDimensions();
    graph.compile();
    graph.resize(width, height);
    engine.setActivePasses([...names]);
  };
  addPicturePasses(graph);
  const known = new Set(before.passes.map(({ name }) => name));
  open([...active, ...graph.getPasses().flatMap(({ name }) => (known.has(name) ? [] : [name]))]);
  return () => {
    graph.clearResourceDefinitions();
    graph.clearPasses();
    for (const resource of before.resources) graph.registerResource(resource);
    for (const pass of before.passes) graph.addPassConfig(pass);
    open(active);
  };
}

/** Ajoute au graphe de la vallée le halo et l’étalonnage. À appeler avant que le graphe soit compilé. */
export function addPicturePasses(graph: RenderGraph): void {
  const usage = GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING;
  const image = (name: string, format: GPUTextureFormat, size: number) =>
    graph.registerResource({ type: 'texture', name, format, sizeType: 'relative', width: size, height: size, usage });
  image('glowColor', 'rgba16float', 0.25);
  image('mistColor', 'rgba16float', 0.5);
  image('smoothLdr', 'rgba8unorm', 1);
  const fxaa = graph.getPass<FullscreenPassConfig>(FXAA)!;
  fxaa.outputs = ['smoothLdr'];
  fxaa.outputFormat = 'rgba8unorm';
  const add = (pass: FullscreenPassConfig): void => graph.addPassConfig(pass as GraphPassConfig);
  addMirror(graph, image);
  add({
    name: '08_CinematicGlow',
    type: 'fullscreen',
    inputs: ['lensColor'],
    outputs: ['glowColor'],
    outputFormat: 'rgba16float',
    shaderPath: '/shaders/post-processing/cinematic_glow.frag.wgsl',
  });
  const air = { type: 'struct' as const, value: airParams({ floor: 0 }, NEUTRAL_LOOK, 0) };
  // La brume est douce : la moitié de la résolution lui suffit.
  add({
    name: MIST,
    type: 'fullscreen',
    useFrameUniforms: true,
    inputs: ['sceneDepth'],
    outputs: ['mistColor'],
    outputFormat: 'rgba16float',
    shaderPath: '/shaders/post-processing/cinematic_mist.frag.wgsl',
    uniforms: { air },
  });
  add({
    name: GRADE,
    type: 'fullscreen',
    useFrameUniforms: true,
    inputs: ['smoothLdr', 'sceneDepth', 'glowColor', 'mistColor'],
    outputs: ['FINAL_OUTPUT'],
    shaderPath: '/shaders/post-processing/cinematic_grade.frag.wgsl',
    uniforms: { grade: { type: 'struct', value: gradeParams(NEUTRAL_LOOK, 'free', 0, [0, 1, 0]) }, embers: { type: 'struct', value: emberParams([], NEUTRAL_LOOK, 0, 1) }, air },
  });
}

/** Le reflet du décor dans l’eau claire, avant les flous de l’objectif. Éteint, le moteur rend l’image d’avant à ceux qui la lisent. */
function addMirror(graph: RenderGraph, image: (name: string, format: GPUTextureFormat, size: number) => void): void {
  image('mirrorColor', 'rgba16float', 1);
  const blurs = ['04g_DepthBlurScene', '04h_DepthBlurApply'].map((name) => graph.getPass<FullscreenPassConfig>(name)!);
  for (const blur of blurs) blur.inputs = blur.inputs.map((input) => (input === 'sceneColor' ? 'mirrorColor' : input));
  const passes = graph.getPasses();
  passes.splice(passes.indexOf(blurs[0] as GraphPassConfig), 0, {
    name: MIRROR,
    type: 'fullscreen',
    useFrameUniforms: true,
    inputs: ['sceneColor', 'sceneDepth'],
    outputs: ['mirrorColor'],
    outputFormat: 'rgba16float',
    shaderPath: '/shaders/post-processing/cinematic_mirror.frag.wgsl',
    uniforms: { mirror: { type: 'struct', value: mirrorParams(0) }, waves: { type: 'struct', value: [...REFLECTION.bend, 0, 0] } },
  } as FullscreenPassConfig as GraphPassConfig);
}

/** Dans l’ordre de `MirrorParams`. */
export function mirrorParams(level: number): number[] {
  return [level, REFLECTION.strength, REFLECTION.reach, 0];
}

/** Règle les passes sur l’image voulue. À appeler après que la vallée a réglé son propre flou. */
export function applyPicture(engine: Engine, { look, mode, focus, time, sun }: Picture): void {
  engine.setPassUniform('05_ToneMapping', 'exposure', 2 ** look.exposure);
  engine.setPassUniform(GRADE, 'grade', gradeParams(look, mode, time, sun));
  applyBlur(engine, { focus, blur: mode === 'shot' ? look.blur : 0 });
}

/** Le flou de l’objectif, de 0 à 1 : net à `focus` mètres. À appeler après que la vallée a réglé le sien. */
export function applyBlur(engine: Engine, { focus, blur }: { focus: number; blur: number }): void {
  const blurred = blur > 0;
  if (blurred) {
    const sharp = SHARP_SHARE.small + (SHARP_SHARE.wide - SHARP_SHARE.small) * blur;
    const lens = [focus, sharp, WIDEST_BLUR * blur, 0];
    engine.setPassUniform('04g_DepthBlur', 'lens', lens);
    engine.setPassUniform('04h_DepthBlurApply', 'lens', lens);
  }
  for (const pass of ['04g_DepthBlurScene', '04g_DepthBlur', '04h_DepthBlurApply']) engine.togglePass(pass, blurred);
}

/** Dit à l’étalonnage où sont les braises. À appeler une fois les corps en place : l’une est portée. */
export function applyEmbers(engine: Engine, spots: readonly EmberSpot[], { look, front, fire }: Picture): void {
  engine.setPassUniform(GRADE, 'embers', emberParams(spots, look, front, fire));
}

/** L’air du décor. Un feu qui faiblit chauffe moins. */
export function applyAir(engine: Engine, places: AirPlaces, { look, fire }: Picture): void {
  const air = airParams(places, look, fire);
  for (const pass of [MIST, GRADE]) engine.setPassUniform(pass, 'air', air);
  engine.togglePass(MIRROR, places.mirror !== undefined);
  if (places.mirror !== undefined) engine.setPassUniform(MIRROR, 'mirror', mirrorParams(places.mirror));
}

/** Dans l’ordre d’`AirParams`. Zéro : pas de feu, ou pas de rayon. */
export function airParams({ floor, fire, beam }: AirPlaces, look: Look, strength: number): number[] {
  return [
    ...(fire ? [...fire.at, fire.size] : [0, 0, 0, 0]),
    ...(beam ? [...beam.from, beam.radius, ...beam.to] : [0, 0, 0, 0, 0, 0, 0]),
    look.mist,
    look.heat * strength,
    floor,
    0,
    0,
  ];
}

/** Dans l’ordre d’`EmberParams` : une place par braise, avec la portée de sa lueur dans l’air. Zéro : pas de braise. */
export function emberParams(spots: readonly EmberSpot[], look: Look, front: number, fire: number): number[] {
  const span = fireSpan(fire);
  const places = Array.from({ length: EMBERS }, (_, index) => {
    const spot = spots[index];
    return spot ? [...spot.at, spot.width * AIR_GLOW * span] : [0, 0, 0, 0];
  });
  return [...places.flat(), look.ember * span, front, fire, 0];
}

/** Cinq `vec4`, dans l’ordre de `GradeParams`. */
export function gradeParams(look: Look, mode: Picture['mode'], time: number, sun: Vec3): number[] {
  const lens = mode === 'shot' ? 1 : 0;
  return [
    look.contrast,
    look.saturation,
    look.temperature,
    look.tint,
    ...toneShift(look.shadows),
    look.vignette * lens,
    ...toneShift(look.highlights),
    look.grain * lens,
    look.aberration * lens,
    look.glow,
    look.bars === 'none' ? 0 : Number(look.bars) * lens,
    Math.floor(time * GRAIN_RATE),
    ...sun,
    look.sunset,
  ];
}
