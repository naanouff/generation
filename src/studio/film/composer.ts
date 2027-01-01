import { locateShot } from '../../cinematic/evaluate';
import { subtitleAt } from '../../cinematic/lines';
import type { Sequence } from '../../cinematic/sequence';
import { shotToKeep, titleAt, veilAt } from '../../cinematic/transitions';
import { createTitlePainter, glowFilter } from '../../cinematic/player/title/titleDrawing';
import { LOGO_SIZE } from '../../cinematic/player/title/logoShapes';

/** Les mêmes places que dans `studio.css` : le film montre ce que montre la vue du plan. */
const TITLE = { left: 0.22, top: 0.07, width: 0.56 };
const SUBTITLE = { bottom: 0.07, side: 0.1, byWidth: 0.021, byHeight: 0.038, line: 1.35, small: 0.75, faint: 0.85 };

/** Pose sur l’image de la scène les passages d’un plan à l’autre, le titre et les sous-titres. */
export class Composer {
  public readonly canvas: HTMLCanvasElement;
  private readonly context: CanvasRenderingContext2D;
  private readonly kept: HTMLCanvasElement;
  private keptOf: number | null = null;
  private readonly title = document.createElement('canvas');
  private readonly paintTitle = createTitlePainter(this.title);

  constructor(
    private readonly sequence: Sequence,
    private readonly size: { width: number; height: number },
    private readonly options: { text: boolean; font: string }
  ) {
    this.canvas = Object.assign(document.createElement('canvas'), size);
    this.context = this.canvas.getContext('2d', { alpha: false })!;
    this.kept = Object.assign(document.createElement('canvas'), size);
  }

  /** Garde la dernière image d’un plan, pour le fondu qui suit. */
  public keep(scene: HTMLCanvasElement, shot: number): void {
    this.kept.getContext('2d')!.drawImage(scene, 0, 0, this.size.width, this.size.height);
    this.keptOf = shot;
  }

  public compose(scene: HTMLCanvasElement, time: number): void {
    const { context, sequence } = this;
    const { width, height } = this.size;
    const next = shotToKeep(sequence, time);
    if (next !== null) this.keep(scene, next);
    context.globalAlpha = 1;
    context.drawImage(scene, 0, 0, width, height);
    const veil = veilAt(sequence, time);
    if (veil?.kind === 'dissolve') {
      context.globalAlpha = veil.from === this.keptOf ? veil.amount : 0;
      context.drawImage(this.kept, 0, 0);
    } else if (veil) {
      context.globalAlpha = veil.amount;
      context.fillStyle = veil.kind === 'black' ? '#000' : '#fff';
      context.fillRect(0, 0, width, height);
    }
    if (this.options.text) this.write(time);
    context.globalAlpha = 1;
  }

  private write(time: number): void {
    const { context, sequence } = this;
    const { width, height } = this.size;
    const { shotIndex, local } = locateShot(sequence, time);
    const title = titleAt(sequence.shots[shotIndex]!, local);
    if (title && title.amount > 0) {
      const wide = width * TITLE.width;
      context.globalAlpha = title.amount;
      context.filter = glowFilter(this.paintTitle(title.into), wide) || 'none';
      context.drawImage(this.title, width * TITLE.left, height * TITLE.top, wide, (wide * LOGO_SIZE.height) / LOGO_SIZE.width);
      context.filter = 'none';
    }
    const line = subtitleAt(sequence, time);
    if (!line) return;
    const size = Math.min(width * SUBTITLE.byWidth, height * SUBTITLE.byHeight);
    const room = width * (1 - 2 * SUBTITLE.side);
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillStyle = '#fff';
    context.shadowColor = '#000';
    context.shadowBlur = size / 6;
    let bottom = height * (1 - SUBTITLE.bottom);
    const put = (said: string, font: string, tall: number, alpha: number): void => {
      context.font = font;
      context.globalAlpha = alpha;
      for (const part of wrap(said, room, (words) => context.measureText(words).width).reverse()) {
        // Deux fois : l’ombre seule serait trop légère sur la neige.
        for (let pass = 0; pass < 2; pass += 1) context.fillText(part, width / 2, bottom - tall / 2);
        bottom -= tall;
      }
    };
    put(line.french, `${size}px ${this.options.font}`, size * SUBTITLE.line, 1);
    put(line.text, `italic ${size * SUBTITLE.small}px ${this.options.font}`, size * SUBTITLE.small * SUBTITLE.line, SUBTITLE.faint);
    context.shadowBlur = 0;
    context.shadowColor = 'transparent';
  }
}

/** Coupe une phrase en lignes qui tiennent dans `room`. */
export function wrap(said: string, room: number, widthOf: (words: string) => number): string[] {
  const lines: string[] = [];
  for (const word of said.split(' ')) {
    const last = lines.at(-1);
    if (last !== undefined && widthOf(`${last} ${word}`) <= room) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  return lines;
}
