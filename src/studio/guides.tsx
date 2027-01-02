export const GUIDES = [
  { value: 'none', label: 'Aucun' },
  { value: 'thirds', label: 'Tiers' },
  { value: 'golden', label: 'Nombre d’or' },
  { value: 'diagonals', label: 'Diagonales' },
  { value: 'centre', label: 'Centre' },
  { value: 'safe', label: 'Marges de sécurité' },
];
export type Guide = 'none' | 'thirds' | 'golden' | 'diagonals' | 'centre' | 'safe';

const SCREEN = 16 / 9;
const grid = (at: number): string => [at, 100 - at].map((p) => `M${p} 0V100M0 ${p}H100`).join('');

const PATHS: Record<Exclude<Guide, 'none'>, string> = {
  thirds: grid(100 / 3),
  golden: grid(38.2),
  diagonals: 'M0 0L100 100M100 0L0 100M50 0V100M0 50H100',
  centre: 'M50 0V100M0 50H100',
  /** Rien d’important hors du premier cadre, aucun texte hors du second. */
  safe: 'M5 5H95V95H5ZM10 10H90V90H10Z',
};

/** Les lignes de composition, dans le cadre du plan et entre ses bandes noires. Elles ne sont jamais enregistrées. */
export function GuideOverlay({ guide, bars }: { guide: Guide; bars: string }) {
  if (guide === 'none') return null;
  const height = bars === 'none' ? 100 : (SCREEN / Number(bars)) * 100;
  return (
    <div className="studio-guides">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" style={{ height: `${height}%` }}>
        <path d={PATHS[guide]} />
      </svg>
    </div>
  );
}
