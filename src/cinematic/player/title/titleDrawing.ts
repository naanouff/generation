import { CORE, LETTERS, LOGO_SIZE, MIDDLE_FLAME, OUTER_FLAME, STONES, type Stone } from './logoShapes';
import { embersAt, fireAt, flameAt, haloAt, lettersAt, share, stoneAt } from './titleMotion';

/** Pixels par unité du logo : le titre est net sur un écran 4K. */
const SCALE = 3.6;
export const TITLE_PIXELS = { width: LOGO_SIZE.width * SCALE, height: LOGO_SIZE.height * SCALE };

const CREAM = '#fcf9f1';
const HEART = { x: 137, y: 140 };
/** Là où les flammes tiennent au sol. */
const ROOT = { x: 137, y: 199 };
const OUTER_MOTION = { start: 0.5, length: 1.6, sway: 0.026, period: 3 };
const MIDDLE_MOTION = { start: 0.8, length: 1.4, sway: -0.035, period: 2.4 };
const CORE_MOTION = { start: 1, length: 1.2, sway: 0, period: 1.8 };
/** Le reflet : sa largeur, et d’où à où il va. */
const GLEAM = { width: 110, from: 150, to: 680 };

type Context = CanvasRenderingContext2D;
type Stops = readonly (readonly [number, string])[];
/** Dessine le titre, et rend le flou et l’éclat à poser sur toute son image. */
type Painter = (into: number) => Glow;
/** Le flou est dans le repère du logo. */
type Glow = { blur: number; light: number };
/** Une part du logo déjà peinte, et sa place : x, y, largeur, hauteur. */
type Box = readonly [number, number, number, number];
type Sprite = { image: HTMLCanvasElement; box: Box };

const FIRE_BOX: Box = [30, 25, 215, 235];
const WORD_BOX: Box = [262, 90, 310, 105];
/** Un instant par effet : les dessiner une fois d’avance évite une saccade quand le titre paraît. */
const REHEARSED = [0.6, 1.8, 2.8, 3.8];

/** Le filtre d’une image du titre large de `wide` pixels. Vide quand elle est nette. */
export function glowFilter({ blur, light }: Glow, wide: number): string {
  return blur > 0.05 ? `blur(${((blur * wide) / LOGO_SIZE.width).toFixed(2)}px) brightness(${light.toFixed(2)})` : '';
}

/** Prépare les morceaux une fois ; chaque image ne fait ensuite que les poser. */
export function createTitlePainter(canvas: HTMLCanvasElement): Painter {
  Object.assign(canvas, TITLE_PIXELS);
  const context = canvas.getContext('2d')!;
  context.scale(SCALE, SCALE);
  const stones = STONES.map((stone) => sprite(FIRE_BOX, (to) => paintStone(to, stone)));
  const outer = sprite(FIRE_BOX, (to) => fill(to, OUTER_FLAME, blend(to, [131.6, 199, 139.9, 33], [[0, '#cc3c14'], [0.28, '#e35619'], [0.62, '#f17e23'], [1, '#f6a133']])));
  const middle = sprite(FIRE_BOX, (to) => fill(to, MIDDLE_FLAME, blend(to, [0, 199, 0, 102], [[0, '#f27e22'], [0.5, '#f9ab34'], [1, '#fdca4e']])));
  const core = sprite(FIRE_BOX, (to) => fill(to, CORE, CREAM));
  const word = sprite(WORD_BOX, (to) => LETTERS.forEach((letter) => fill(to, letter, CREAM)));
  const halo = sprite([-13, -10, 300, 300], (to) => paintGlow(to, { ...HEART, radius: 150 }, [[0, 'rgb(255 138 0 / 60%)'], [0.45, 'rgb(235 87 13 / 25%)'], [1, 'rgb(235 87 13 / 0%)']]));
  // Une ombre douce : les lettres se lisent sur toutes les images.
  const shade = sprite([0, 20, 600, 260], (to) => {
    to.translate(0, 87);
    to.scale(1, 0.42);
    paintGlow(to, { x: 310, y: 150, radius: 300 }, [[0, 'rgb(20 12 6 / 45%)'], [0.55, 'rgb(20 12 6 / 24%)'], [1, 'rgb(20 12 6 / 0%)']]);
  });
  const gleaming = sprite(WORD_BOX, () => undefined);
  const gleamer = gleaming.image.getContext('2d')!;
  const outlines = LETTERS.map((letter) => ({ path: new Path2D(letter), length: lengthOf(letter) }));

  const put = ({ image, box }: Sprite, alpha: number): void => {
    context.globalAlpha = alpha;
    context.drawImage(image, ...box);
  };
  /** Pose un morceau grandi et penché autour d’un point. */
  const putAbout = (piece: Sprite, at: { x: number; y: number }, { alpha, wide, tall, lean }: { alpha: number; wide: number; tall: number; lean: number }): void => {
    context.save();
    context.translate(at.x, at.y);
    context.transform(wide, 0, Math.tan(lean), tall, 0, 0);
    context.translate(-at.x, -at.y);
    put(piece, alpha);
    context.restore();
  };

  const paint: Painter = (into) => {
    context.clearRect(0, 0, LOGO_SIZE.width, LOGO_SIZE.height);
    put(shade, share(into, 0, 2));
    const glow = haloAt(into);
    putAbout(halo, HEART, { alpha: glow.alpha, wide: glow.scale, tall: glow.scale, lean: 0 });

    const fire = fireAt(into);
    context.save();
    context.translate(HEART.x, HEART.y);
    context.scale(fire.scale, fire.scale);
    context.translate(-HEART.x, -HEART.y);
    stones.forEach((stone, index) => {
      const { alpha, drop } = stoneAt(into, index);
      context.translate(0, drop);
      put(stone, alpha * fire.alpha);
      context.translate(0, -drop);
    });
    for (const [flame, motion] of [[outer, OUTER_MOTION], [middle, MIDDLE_MOTION], [core, CORE_MOTION]] as const) putAbout(flame, ROOT, flameAt(into, motion));
    context.restore();

    for (const { x, y, radius, alpha, colour } of embersAt(into)) {
      context.globalAlpha = alpha;
      context.fillStyle = colour;
      context.beginPath();
      context.arc(x, y, radius, 0, 2 * Math.PI);
      context.fill();
    }

    const letters = lettersAt(into);
    if (letters.traced > 0 && letters.outline > 0) {
      Object.assign(context, { globalAlpha: letters.outline, strokeStyle: CREAM, lineWidth: 1.6, lineJoin: 'round' });
      for (const { path, length } of outlines) {
        context.setLineDash([length * letters.traced, length]);
        context.stroke(path);
      }
    }
    if (letters.filled > 0) put(word, letters.filled);
    if (letters.gleam !== null) {
      const from = GLEAM.from + (GLEAM.to - GLEAM.from) * letters.gleam;
      gleamer.globalCompositeOperation = 'copy';
      gleamer.fillStyle = blend(gleamer, [from, 150, from + GLEAM.width, 190], [[0, 'rgb(242 114 25 / 0%)'], [0.5, 'rgb(247 160 46 / 95%)'], [1, 'rgb(242 114 25 / 0%)']]);
      gleamer.fillRect(0, 0, LOGO_SIZE.width, LOGO_SIZE.height);
      gleamer.globalCompositeOperation = 'destination-in';
      gleamer.drawImage(word.image, ...word.box);
      put(gleaming, 1);
    }
    // Les lettres ne sont pas encore là : le flou du feu peut prendre toute l’image.
    return { blur: fire.blur, light: fire.light };
  };
  REHEARSED.forEach(paint);
  return paint;
}

function paintStone(to: Context, { path, shade: [top, bottom], light }: Stone): void {
  to.clip(new Path2D(path));
  to.fillStyle = blend(to, [0, top, 0, bottom], [[0, '#65594f'], [1, '#584c43']]);
  to.fillRect(0, 0, LOGO_SIZE.width, LOGO_SIZE.height);
  if (!light) return;
  const [x, y, wide, tall, degrees] = light;
  to.fillStyle = blend(to, [0, y - tall, 0, y + tall], [[0, '#92867b'], [1, '#7d7167']]);
  to.beginPath();
  to.ellipse(x, y, wide, tall, (degrees * Math.PI) / 180, 0, 2 * Math.PI);
  to.fill();
}

function paintGlow(to: Context, { x, y, radius }: { x: number; y: number; radius: number }, stops: Stops): void {
  const gradient = to.createRadialGradient(x, y, 0, x, y, radius);
  for (const [at, colour] of stops) gradient.addColorStop(at, colour);
  to.fillStyle = gradient;
  to.fillRect(x - radius, y - radius, 2 * radius, 2 * radius);
}

function fill(to: Context, path: string, style: string | CanvasGradient): void {
  to.fillStyle = style;
  to.fill(new Path2D(path), 'evenodd');
}

function blend(to: Context, line: readonly [number, number, number, number], stops: Stops): CanvasGradient {
  const gradient = to.createLinearGradient(...line);
  for (const [at, colour] of stops) gradient.addColorStop(at, colour);
  return gradient;
}

function sprite(box: Box, paint: (to: Context) => void): Sprite {
  const [x, y, width, height] = box;
  const image = Object.assign(document.createElement('canvas'), { width: width * SCALE, height: height * SCALE });
  const context = image.getContext('2d')!;
  context.scale(SCALE, SCALE);
  context.translate(-x, -y);
  paint(context);
  return { image, box };
}

function lengthOf(path: string): number {
  const shape = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  shape.setAttribute('d', path);
  return shape.getTotalLength();
}
