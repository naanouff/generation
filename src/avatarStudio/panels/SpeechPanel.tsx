import { useEffect, useState } from 'react';
import { LiveInput } from '../../studio/panels/fields';
import { Slider } from '../fields';
import { VOICE_LABELS } from '../labels';
import { useAvatarStudio } from '../useAvatarStudio';

/** La syllabe dite à cet instant : le rang de son mot, puis le sien. */
function useSyllable(): string {
  const { elapsed, speech, playing } = useAvatarStudio().speaking;
  const [current, setCurrent] = useState('');
  useEffect(() => {
    if (!playing) return setCurrent('');
    let frame = 0;
    const follow = (): void => {
      const at = elapsed(performance.now() / 1000) ?? -1;
      let found = '';
      speech.words.forEach(({ syllables }, word) =>
        syllables.forEach(({ start, end }, place) => {
          if (at >= start && at < end) found = `${word}.${place}`;
        })
      );
      setCurrent(found);
      frame = requestAnimationFrame(follow);
    };
    follow();
    return () => cancelAnimationFrame(frame);
  }, [elapsed, speech, playing]);
  return current;
}

/** On écrit en français, le personnage le dit dans la langue de la montagne. */
export function SpeechPanel() {
  const { speaking, canSpeak } = useAvatarStudio();
  const { french, setFrench, said, speech, phonetics, playing, play, stop, loop, setLoop, strength, setStrength, voices, settings, tune, preparing } = speaking;
  const { voice, pitch, speed, dry } = settings;
  const current = useSyllable();
  return (
    <div className="studio-panel avatar-panel avatar-speech">
      <section>
        {!canSpeak && <p className="avatar-warning">Cette bouche ne s’ouvre pas : choisis Awa ou Tor, en gros plan.</p>}
        <label>
          En français
          <textarea rows={3} value={french} onChange={(event) => setFrench(event.target.value)} />
        </label>
        <div className="studio-row-buttons">
          <button type="button" className={playing ? 'is-on' : ''} disabled={!canSpeak || preparing || speech.words.length === 0} onClick={playing ? stop : play}>
            {playing ? '■ Arrêter' : preparing ? 'La voix se prépare…' : '▶ Faire parler'}
          </button>
          <label className="avatar-check">
            <input type="checkbox" checked={loop} onChange={(event) => setLoop(event.target.checked)} />
            En boucle
          </label>
        </div>
        <label>
          Voix
          <select value={voice} onChange={(event) => tune({ voice: event.target.value })}>
            <option value="">Sans voix</option>
            {voices.map((name) => (
              <option key={name} value={name}>
                {VOICE_LABELS[name] ?? name}
              </option>
            ))}
          </select>
        </label>
        {voices.length === 0 && <p>Aucune voix sur ce poste. L’installation est dans documentation/voix.md.</p>}
        <div className="avatar-slider">
          <span>Hauteur</span>
          <LiveInput type="range" value={String(pitch)} min={0.7} max={1.2} label="Hauteur de la voix" onPreview={(next) => tune({ pitch: Number(next) })} onCommit={(next) => tune({ pitch: Number(next) })} />
          <span>× {pitch.toFixed(2)}</span>
          <small>
            <span>grave</span>
            <span>aiguë</span>
          </small>
        </div>
        <Slider label={{ name: 'Écho retiré', low: 'aucun', high: 'voix sèche' }} min={0} value={dry} preview={(next) => tune({ dry: next })} commit={(next) => tune({ dry: next })} />
        <Slider label={{ name: 'Articulation', low: 'voix basse', high: 'voix forte' }} min={0.3} value={strength} preview={setStrength} commit={setStrength} />
        <div className="avatar-slider">
          <span>Vitesse</span>
          <LiveInput type="range" value={String(speed)} min={0.5} max={1.8} label="Vitesse" onPreview={(next) => tune({ speed: Number(next) })} onCommit={(next) => tune({ speed: Number(next) })} />
          <span>× {speed.toFixed(2)}</span>
        </div>
      </section>
      <section>
        <h3>Dans la langue</h3>
        <p className="avatar-said">{said.text}</p>
        <p className="avatar-gloss">
          {said.words.map(({ word, meaning, unknown }, at) => (
            <span key={at} className={unknown ? 'is-unknown' : ''}>
              <b>{word}</b>
              {meaning}
            </span>
          ))}
        </p>
        {said.unknown.length > 0 && <p className="avatar-warning">Pas au vocabulaire, prononcé à la façon de la montagne : {said.unknown.join(', ')}.</p>}
        <h3>Syllabes</h3>
        <p className="avatar-syllables">
          {speech.words.map(({ syllables }, word) => (
            <span key={word}>
              {syllables.map(({ text, stressed }, place) => (
                <span key={place} className={`${stressed ? 'is-stressed' : ''} ${current === `${word}.${place}` ? 'is-now' : ''}`}>
                  {text}
                </span>
              ))}
            </span>
          ))}
        </p>
        <p className="avatar-phonetics">{phonetics}</p>
      </section>
    </div>
  );
}
