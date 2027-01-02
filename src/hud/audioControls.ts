import type { AudioSettings, AudioStore } from '../audioSettings';

type VolumeName = { [Name in keyof AudioSettings]: AudioSettings[Name] extends number ? Name : never }[keyof AudioSettings];

const VOLUMES: readonly (readonly [VolumeName, string])[] = [
  ['master', 'Général'],
  ['music', 'Musique'],
  ['noise', 'Bruits'],
  ['voice', 'Voix'],
];

/** Les mêmes commandes dans l’accueil et dans la partie : ce qui change dans l’une se voit dans l’autre. */
export function mountAudioControls(host: HTMLElement, audio: AudioStore): void {
  host.classList.add('audio-controls');
  const heard = field('Son', 'checkbox', 'hud-check');
  const written = field('Sous-titres', 'checkbox', 'hud-check');
  const volumes = VOLUMES.map(([name, label]) => {
    const row = field(label, 'range', 'hud-range');
    Object.assign(row.input, { min: '0', max: '100', step: '5' });
    const readout = Object.assign(document.createElement('output'), { className: 'tabular-nums' });
    row.label.insertBefore(readout, row.input);
    row.input.addEventListener('input', () => audio.change({ [name]: Number(row.input.value) / 100 }));
    return { name, readout, ...row };
  });
  host.replaceChildren(heard.label, ...volumes.map(({ label }) => label), written.label);
  heard.input.addEventListener('change', () => audio.change({ muted: !heard.input.checked }));
  written.input.addEventListener('change', () => audio.change({ subtitles: written.input.checked }));

  const paint = (settings: AudioSettings): void => {
    heard.input.checked = !settings.muted;
    written.input.checked = settings.subtitles;
    for (const { name, input, readout } of volumes) {
      const percent = Math.round(settings[name] * 100);
      input.value = String(percent);
      input.disabled = settings.muted;
      readout.textContent = `${percent} %`;
    }
  };
  audio.onChange(paint);
  paint(audio.get());
}

function field(text: string, type: string, className: string): { label: HTMLLabelElement; input: HTMLInputElement } {
  const label = document.createElement('label');
  const input = Object.assign(document.createElement('input'), { type, className });
  label.append(Object.assign(document.createElement('span'), { textContent: text }), input);
  return { label, input };
}
