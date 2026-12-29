import { seasonForDay } from '../game/clock';
import { livingPeople } from '../game/colony';
import { clockLabel } from '../gameView/journal';
import type { SaveRead } from '../gameView/savedGame';
import { SEASON_LABELS } from '../gameView/seasonLabels';

export type ResumeAnswer = 'resume' | 'new';

/** Ce que le joueur lit avant de choisir, ou null s’il n’a rien à choisir. */
export function resumeText(read: SaveRead): string | null {
  if (read.status === 'none') return null;
  if (read.status === 'unreadable') return 'La partie enregistrée ne peut pas être relue par cette version du jeu.';
  const { colony } = read;
  const count = livingPeople(colony).length;
  const season = SEASON_LABELS[seasonForDay(colony.day)].toLowerCase();
  return `Partie en cours : ${season}, jour ${colony.day}, ${clockLabel(colony.hour)}. ${count} habitant${count > 1 ? 's' : ''}.`;
}

/** Une nouvelle partie efface l’ancienne : elle se demande deux fois. */
export function askResume(read: SaveRead, onAnswer: (answer: ResumeAnswer) => void): void {
  const root = required('#resume');
  const waiting = required('#loading-text');
  const text = required('#resume-text');
  const first = required('#resume-first');
  const second = required('#resume-second');
  const sentence = resumeText(read);
  if (sentence === null) return;

  const answer = (choice: ResumeAnswer): void => {
    root.hidden = true;
    waiting.hidden = false;
    onAnswer(choice);
  };
  const show = (line: string, buttons: [string, () => void][]): void => {
    text.textContent = line;
    [first, second].forEach((button, index) => {
      const [label, run] = buttons[index] ?? ['', () => undefined];
      button.hidden = label === '';
      button.textContent = label;
      button.onclick = run;
    });
    first.focus();
  };
  const confirmNew = (): void =>
    show('Commencer une nouvelle partie efface celle-ci.', [
      ['Garder ma partie', ask],
      ['Effacer et commencer', () => answer('new')],
    ]);
  const ask = (): void =>
    show(
      sentence,
      read.status === 'ready'
        ? [
            ['Reprendre', () => answer('resume')],
            ['Nouvelle partie', confirmNew],
          ]
        : [['Nouvelle partie', () => answer('new')]]
    );
  root.hidden = false;
  // C’est le joueur qu’on attend, pas la vallée.
  waiting.hidden = true;
  ask();
}

function required(selector: string): HTMLElement {
  const node = document.querySelector<HTMLElement>(selector);
  if (!node) throw new Error(`Écran de reprise incomplet : ${selector}`);
  return node;
}
