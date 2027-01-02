import { locateShot } from '../evaluate';
import { subtitleAt } from '../lines';
import type { Sequence } from '../sequence';
import { shotToKeep, titleAt, veilAt } from '../transitions';
import { createTitlePainter, glowFilter } from './title/titleDrawing';
import './pictureOverlay.css';

/** Ce qui se pose sur l’image du plan : les passages d’un plan à l’autre, le titre et les sous-titres. Le jeu et le studio s’en servent. */
export type PictureOverlay = {
  draw: (sequence: Sequence, time: number) => void;
  /** À chaque image dessinée, tant que le canvas peut encore se copier. */
  keep: (sequence: Sequence, time: number, image: HTMLCanvasElement) => void;
  remove: () => void;
};

export function mountPictureOverlay(host: HTMLElement, { subtitles = true }: { subtitles?: boolean } = {}): PictureOverlay {
  const root = part('div', 'picture-overlay');
  const kept = part('canvas', 'picture-veil');
  const veil = part('div', 'picture-veil');
  const title = part('canvas', 'picture-title');
  title.setAttribute('role', 'img');
  title.setAttribute('aria-label', 'Tison');
  const subtitle = part('p', 'picture-subtitle');
  const spoken = document.createElement('i');
  const french = document.createElement('span');
  subtitle.append(spoken, french);
  root.append(kept, veil, title, subtitle);
  host.append(root);

  const paintTitle = createTitlePainter(title);
  /** Le plan dont la dernière image est gardée, et la séquence où il se trouve. */
  let keptOf: { sequence: Sequence; shot: number } | null = null;

  return {
    draw(sequence, time) {
      if (keptOf?.sequence !== sequence) keptOf = null;
      const over = veilAt(sequence, time);
      fade(veil, over && over.kind !== 'dissolve' ? over.amount : 0);
      if (over) veil.dataset.kind = over.kind;
      // Sans lecture juste avant, il n’y a pas d’image gardée : le plan se montre seul.
      fade(kept, over?.kind === 'dissolve' && over.from === keptOf?.shot ? over.amount : 0);

      const { shotIndex, local } = locateShot(sequence, time);
      const written = titleAt(sequence.shots[shotIndex]!, local);
      fade(title, written?.amount ?? 0);
      if (written) title.style.filter = glowFilter(paintTitle(written.into), title.clientWidth);

      const line = subtitles ? subtitleAt(sequence, time) : null;
      subtitle.hidden = !line;
      if (!line || spoken.textContent === line.text) return;
      spoken.textContent = line.text;
      french.textContent = line.french;
    },
    keep(sequence, time, image) {
      const shot = shotToKeep(sequence, time);
      if (shot === null) return;
      if (kept.width !== image.width || kept.height !== image.height) Object.assign(kept, { width: image.width, height: image.height });
      kept.getContext('2d')!.drawImage(image, 0, 0);
      keptOf = { sequence, shot };
    },
    remove: () => root.remove(),
  };
}

function part<Tag extends keyof HTMLElementTagNameMap>(tag: Tag, className: string): HTMLElementTagNameMap[Tag] {
  return Object.assign(document.createElement(tag), { className });
}

function fade(element: HTMLElement, amount: number): void {
  element.style.opacity = String(amount);
  element.style.visibility = amount > 0 ? 'visible' : 'hidden';
}
