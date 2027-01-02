import { CloudFog, CloudLightning, CloudRain, Snowflake, Sun, Wind, type LucideIcon } from 'lucide-react';
import { clockLabel } from '../../cinematic/ambiance';
import type { Season } from '../../cinematic/sequence';
import { cinematicSet } from '../../cinematic/sets';
import type { WeatherMode } from '../../mocup/weather';
import { useStudio } from '../useStudioState';
import { LiveInput, Section } from './fields';

const HOURS: readonly [string, number][] = [
  ['Aube', 6],
  ['Matin', 9],
  ['Midi', 12],
  ['Fin de jour', 17.5],
  ['Crépuscule', 19],
  ['Nuit', 23],
];
const WEATHERS: Readonly<Record<WeatherMode, readonly [string, LucideIcon]>> = {
  clear: ['Clair', Sun],
  fog: ['Brume', CloudFog],
  rain: ['Pluie', CloudRain],
  rainstorm: ['Tempête de pluie', CloudLightning],
  snow: ['Neige', Snowflake],
  snowstorm: ['Tempête de neige', Wind],
};
const SEASONS: Readonly<Record<Season, string>> = { spring: 'Printemps', summer: 'Été', autumn: 'Automne', winter: 'Hiver' };

/** L’heure, la météo et la saison du plan courant. */
export function WeatherPanel() {
  const { frame, previewAmbiance, commitAmbiance } = useStudio();
  if (!frame) return <div className="studio-panel">Chargement de la séquence…</div>;
  const { shot } = frame;
  const { hour, weather, season } = shot.ambiance;
  return (
    <div className="studio-panel studio-inspector studio-photo">
      <strong>Plan {shot.id}</strong>
      <Section title="Heure">
        <div className="studio-dial">
          <span>{clockLabel(hour)}</span>
          <LiveInput
            type="range"
            value={String(hour)}
            min={0}
            max={23.75}
            step={0.25}
            label="Heure"
            onPreview={(value) => previewAmbiance({ hour: Number(value) })}
            onCommit={(value) => commitAmbiance({ hour: Number(value) })}
          />
        </div>
        <div className="studio-row-buttons">
          {HOURS.map(([label, value]) => (
            <button key={label} type="button" className={hour === value ? 'is-on' : ''} aria-pressed={hour === value} onClick={() => commitAmbiance({ hour: value })}>
              {label}
            </button>
          ))}
        </div>
      </Section>
      <Section title="Météo">
        <div className="studio-row-buttons">
          {(Object.entries(WEATHERS) as [WeatherMode, readonly [string, LucideIcon]][]).map(([mode, [label, Icon]]) => (
            <button key={mode} type="button" className={weather === mode ? 'is-on' : ''} aria-pressed={weather === mode} onClick={() => commitAmbiance({ weather: mode })}>
              <Icon size={13} /> {label}
            </button>
          ))}
        </div>
        {cinematicSet(shot.set)?.sheltered && <p>Ce décor est à l’abri : la pluie et la neige n’y tombent pas.</p>}
      </Section>
      <Section title="Saison">
        <div className="studio-row-buttons">
          {(Object.entries(SEASONS) as [Season, string][]).map(([name, label]) => (
            <button key={name} type="button" className={season === name ? 'is-on' : ''} aria-pressed={season === name} onClick={() => commitAmbiance({ season: name })}>
              {label}
            </button>
          ))}
        </div>
      </Section>
    </div>
  );
}
