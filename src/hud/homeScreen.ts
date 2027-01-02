import type { AudioStore } from '../audioSettings';
import { livingPeople } from '../game/colony';
import type { Highlight } from '../gameView/highlights';
import type { SaveRead } from '../gameView/savedGame';
import { seasonAndYear } from '../gameView/seasonLabels';
import { mountAudioControls } from './audioControls';
import type { HomeSound } from './homeSound';
import { mountHomeTitle } from './homeTitle';
import { iconMarkup, paintIcons } from './icons';
import { mountReleaseNews } from './releaseNews';

export type HomeAnswer = 'resume' | 'new';

export type Home = {
  /** Le menu, tout de suite. `blocked` : pourquoi le jeu ne peut pas s’ouvrir ici. */
  show: (read: SaveRead, blocked?: string) => void;
  /** Le feu prend, puis le menu paraît. */
  light: (read: SaveRead, onOpen: () => void) => void;
};

type Choice = { label: string; run: () => void };

/** Le temps que l’image paraisse et que le titre rejoigne la barre : un travail lourd les ferait saccader. */
const OPENING_MS = 1600;

/** Au-delà, l’histoire se relit dans le journal de la partie. */
const MOST_HIGHLIGHTS = 30;

const NOT_KEPT = 'Ce navigateur bloque le stockage : la partie ne sera pas gardée.';

/** Ce que le joueur lit avant de choisir. */
export function runText(read: SaveRead): string {
  if (read.status === 'none') return 'Awa, Tor, et une braise à garder.';
  if (read.status === 'unreadable') return 'La partie enregistrée ne peut pas être relue par cette version du jeu.';
  const count = livingPeople(read.colony).length;
  return `${seasonAndYear(read.colony.day)} · ${count} habitant${count > 1 ? 's' : ''}`;
}

/** Les derniers moments forts, le plus récent en haut. */
export function latestHighlights(read: SaveRead): Highlight[] {
  return read.status === 'ready' ? read.journal.highlights.slice(-MOST_HIGHLIGHTS).reverse() : [];
}

export function mountHome(sound: HomeSound, audio: AudioStore, onAnswer: (answer: HomeAnswer) => void, lasting = true): Home {
  const root = required('#home');
  const text = required('#home-run');
  const buttons = [required('#home-first'), required('#home-second')] as const;
  const events = required('#home-events');
  const list = required('#home-events-list');
  const title = mountHomeTitle(required('#home-title') as HTMLCanvasElement, required('#home-logo'));
  const tabs = mountTabs(root);
  mountReleaseNews(root);
  mountSoundSwitch(audio);
  mountFullscreenSwitch();
  paintIcons(root);

  const answer = (choice: HomeAnswer): void => {
    root.hidden = true;
    sound.leave();
    onAnswer(choice);
  };
  /** Le premier choix est celui qui ne fait rien perdre : il prend le clavier. */
  const ask = (line: string, choices: readonly Choice[]): void => {
    text.textContent = lasting ? line : `${line} ${NOT_KEPT}`;
    buttons.forEach((button, index) => {
      const choice = choices[index];
      button.hidden = !choice;
      button.textContent = choice?.label ?? '';
      button.onclick = choice?.run ?? null;
    });
    buttons[0].focus();
  };
  const fill = (read: SaveRead, blocked?: string): void => {
    tabs.open('play');
    fillHighlights(events, list, read);
    if (blocked) return ask(blocked, []);
    const startNew: Choice = { label: 'Nouvelle partie', run: () => answer('new') };
    if (read.status === 'none') return ask(runText(read), [startNew]);
    const confirmNew = (): void =>
      ask('Commencer une nouvelle partie efface celle-ci.', [
        { label: 'Garder ma partie', run: () => fill(read) },
        { label: 'Effacer et commencer', run: startNew.run },
      ]);
    if (read.status === 'unreadable') return ask(runText(read), [{ ...startNew, run: confirmNew }]);
    ask(runText(read), [
      { label: 'Reprendre', run: () => answer('resume') },
      { label: 'Nouvelle partie', run: confirmNew },
    ]);
  };

  return {
    show(read, blocked) {
      root.hidden = false;
      root.dataset.state = 'open';
      fill(read, blocked);
    },
    light(read, onOpen) {
      root.hidden = false;
      root.dataset.state = 'lighting';
      title.light(() => {
        root.dataset.state = 'open';
        fill(read);
        setTimeout(onOpen, OPENING_MS);
      });
    },
  };
}

function fillHighlights(panel: HTMLElement, list: HTMLElement, read: SaveRead): void {
  panel.hidden = read.status !== 'ready';
  const told = latestHighlights(read);
  list.replaceChildren(
    ...told.map(({ day, icon, title, text }) => {
      const item = document.createElement('li');
      item.innerHTML = `<span class="home-round">${iconMarkup(icon, 'size-full')}</span><div><b></b><p></p></div><span class="home-when"></span>`;
      item.querySelector('b')!.textContent = title;
      item.querySelector('p')!.textContent = text;
      item.querySelector('.home-when')!.textContent = seasonAndYear(day);
      return item;
    })
  );
  required('#home-events-none').hidden = told.length > 0;
  list.hidden = told.length === 0;
  list.scrollTop = 0;
  paintIcons(list);
}

/** Jouer, Réglages, Crédits. */
function mountTabs(root: HTMLElement): { open: (name: string) => void } {
  const tabs = [...root.querySelectorAll<HTMLButtonElement>('[data-home-tab]')];
  const pages = [...root.querySelectorAll<HTMLElement>('[data-home-page]')];
  const open = (name: string): void => {
    for (const tab of tabs) {
      if (tab.dataset.homeTab === name) tab.setAttribute('aria-current', 'page');
      else tab.removeAttribute('aria-current');
    }
    for (const page of pages) page.hidden = page.dataset.homePage !== name;
  };
  for (const tab of tabs) tab.onclick = () => open(tab.dataset.homeTab!);
  return { open };
}

/** Le bouton du bas et les réglages disent la même chose. */
function mountSoundSwitch(audio: AudioStore): void {
  const button = required('#home-sound');
  const paint = ({ muted }: { muted: boolean }): void => {
    button.setAttribute('aria-label', muted ? 'Remettre le son' : 'Couper le son');
    button.innerHTML = iconMarkup(muted ? 'volume-x' : 'volume-2', 'size-full');
    paintIcons(button);
  };
  button.onclick = () => audio.change({ muted: !audio.get().muted });
  audio.onChange(paint);
  paint(audio.get());
  mountAudioControls(required('#home-audio'), audio);
}

function mountFullscreenSwitch(): void {
  const button = required('#home-fullscreen');
  const check = required('#home-fullscreen-check') as HTMLInputElement;
  const toggle = async (): Promise<void> => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      // Le navigateur refuse : la page reste comme elle est.
    }
    paint();
  };
  const paint = (): void => {
    const full = document.fullscreenElement !== null;
    check.checked = full;
    button.setAttribute('aria-label', full ? 'Quitter le plein écran' : 'Plein écran');
  };
  button.onclick = () => void toggle();
  check.onchange = () => void toggle();
  document.addEventListener('fullscreenchange', paint);
}

function required(selector: string): HTMLElement {
  const node = document.querySelector<HTMLElement>(selector);
  if (!node) throw new Error(`Accueil incomplet : ${selector}`);
  return node;
}
