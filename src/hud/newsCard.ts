import type { News } from '../gameView/news';
import { iconMarkup, paintIcons } from './icons';
import { inspectLine } from './inspectHud';

export type NewsCard = {
  tell: (news: readonly News[]) => void;
  clear: () => void;
};

/** Une nouvelle à la fois. Elle attend le joueur, sans arrêter le temps. */
export function mountNewsCard(lookAt: (place: NonNullable<News['place']>) => void): NewsCard {
  const card = required<HTMLElement>('#hud-news');
  const title = required<HTMLElement>('#hud-news-title');
  const text = required<HTMLElement>('#hud-news-text');
  const see = required<HTMLButtonElement>('#hud-news-see');
  const close = required<HTMLButtonElement>('#hud-news-close');
  let waiting: News[] = [];

  const paint = (): void => {
    const [news] = waiting;
    card.hidden = !news;
    if (!news) return;
    title.innerHTML = `${iconMarkup(news.icon)}<span></span>`;
    title.querySelector('span')!.textContent = news.title;
    see.hidden = !news.place;
    text.replaceChildren(...(news.story ? [storyLine(news.story)] : []), ...news.lines.map((line) => inspectLine(line)));
    paintIcons(title);
  };

  see.addEventListener('click', () => {
    const place = waiting[0]?.place;
    if (place) lookAt(place);
    see.blur();
  });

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

function storyLine(story: string): HTMLElement {
  const line = document.createElement('p');
  line.className = 'hud-story';
  line.textContent = story;
  return line;
}

function required<T extends HTMLElement>(selector: string): T {
  const node = document.querySelector<T>(selector);
  if (!node) throw new Error(`HUD incomplet : ${selector}`);
  return node;
}
