import { releaseLabel, RELEASE_NOTES } from '../releaseNotes';

/** Les notes de version, une par page. « Lire la suite » ouvre la note entière. */
export function mountReleaseNews(root: HTMLElement): void {
  const find = <Found extends HTMLElement>(selector: string): Found => root.querySelector<Found>(selector)!;
  const [newer, older] = [find<HTMLButtonElement>('#home-news-newer'), find<HTMLButtonElement>('#home-news-older')];
  const dialog = find<HTMLDialogElement>('#home-note');
  const dots = RELEASE_NOTES.map(() => document.createElement('i'));
  find('#home-news-dots').replaceChildren(...dots);
  let page = 0;

  const turn = (to: number): void => {
    page = to;
    const note = RELEASE_NOTES[page]!;
    find('#home-news-version').textContent = releaseLabel(note, __APP_VERSION__);
    find('#home-news-title').textContent = note.title;
    find('#home-news-lines').replaceChildren(...note.summary.map(line));
    newer.disabled = page === 0;
    older.disabled = page === RELEASE_NOTES.length - 1;
    dots.forEach((dot, index) => dot.toggleAttribute('data-here', index === page));
  };
  newer.onclick = () => turn(page - 1);
  older.onclick = () => turn(page + 1);
  find('#home-news-more').onclick = () => {
    const note = RELEASE_NOTES[page]!;
    find('#home-note-version').textContent = releaseLabel(note, __APP_VERSION__);
    find('#home-note-title').textContent = note.title;
    find('#home-note-body').replaceChildren(
      ...note.details.flatMap(({ title, lines }) => {
        const list = document.createElement('ul');
        list.append(...lines.map(line));
        return [Object.assign(document.createElement('h3'), { textContent: title }), list];
      })
    );
    dialog.showModal();
  };
  find('#home-note-close').onclick = () => dialog.close();
  turn(0);
}

function line(text: string): HTMLLIElement {
  return Object.assign(document.createElement('li'), { textContent: text });
}
