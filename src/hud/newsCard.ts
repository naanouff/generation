import type { News } from '../gameView/news';
import { iconMarkup, paintIcons } from './icons';
import { inspectLine } from './inspectHud';

export type NewsCard = {
  tell: (news: readonly News[]) => void;
  clear: () => void;
};

/** Une nouvelle à la fois. Elle attend le joueur, sans arrêter le temps. */
export function mountNewsCard(): NewsCard {
  const card = required<HTMLElement>('#hud-news');
  const title = required<HTMLElement>('#hud-news-title');
  const text = required<HTMLElement>('#hud-news-text');
  const close = required<HTMLButtonElement>('#hud-news-close');
  let waiting: News[] = [];

  const paint = (): void => {
    const [news] = waiting;
    card.hidden = !news;
    if (!news) return;
    title.innerHTML = `${iconMarkup(news.icon)}<span></span>`;
    title.querySelector('span')!.textContent = news.title;
    text.replaceChildren(...news.lines.map((line) => inspectLine(line)));
    paintIcons(title);
  };

  close.addEventListener('click', () => {
    waiting = waiting.slice(1);
    close.blur();
    paint();
  });

  return {
    tell(news) {
      if (news.length === 0) return;
      const idle = waiting.length === 0;
      waiting = [...waiting, ...news];
      if (idle) paint();
    },
    clear() {
      waiting = [];
      paint();
    },
  };
}

function required<T extends HTMLElement>(selector: string): T {
  const node = document.querySelector<T>(selector);
  if (!node) throw new Error(`HUD incomplet : ${selector}`);
  return node;
}
