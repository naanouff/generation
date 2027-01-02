import { useEffect, useRef } from 'react';
import type { AvatarView } from '../../avatar/stage/AvatarProject';
import { useAvatarStudio } from '../useAvatarStudio';

const VIEWS: Record<AvatarView, string> = { face: 'Visage', profile: 'Profil', body: 'En pied' };
const VERSIONS = [
  { isClose: true, label: 'Gros plan' },
  { isClose: false, label: 'Version du jeu' },
];

export function ViewportPanel() {
  const { canvas, view, look, close, setClose, hour, setHour } = useAvatarStudio();
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    element.appendChild(canvas);
    // Le moteur relit la taille du canvas quand la fenêtre change : un panneau redimensionné doit faire de même.
    const observer = new ResizeObserver(() => window.dispatchEvent(new Event('resize')));
    observer.observe(element);
    return () => observer.disconnect();
  }, [canvas]);

  return (
    <div className="studio-viewport">
      <div ref={host} className="studio-frame" />
      <div className="studio-overlay avatar-bar">
        {(Object.keys(VIEWS) as AvatarView[]).map((name) => (
          <button key={name} type="button" className={view === name ? 'is-on' : ''} onClick={() => look(name)}>
            {VIEWS[name]}
          </button>
        ))}
        <span className="avatar-split" />
        {VERSIONS.map(({ isClose, label }) => (
          <button key={label} type="button" className={close === isClose ? 'is-on' : ''} onClick={() => setClose(isClose)}>
            {label}
          </button>
        ))}
        <label className="avatar-hour">
          Heure {hour} h
          <input type="range" min={0} max={23} value={hour} onChange={(event) => setHour(Number(event.target.value))} />
        </label>
      </div>
    </div>
  );
}
