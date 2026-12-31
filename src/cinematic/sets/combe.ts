import { blend, MODELS, roughNoise, scatter, smoothstep, type CinematicSet, type Rgb } from './kit';

const MEADOW: Rgb = [0.36, 0.55, 0.27];
const MEADOW_LIGHT: Rgb = [0.5, 0.66, 0.36];
const HAZE: Rgb = [0.6, 0.72, 0.72];

/** La vallée jouable s’arrête là. */
const EDGE = 40;

/** Le grand bois de l’autre rive, et le reste du pays autour. */
function wooded(x: number, z: number): boolean {
  const outside = Math.max(Math.abs(x), Math.abs(z));
  if (outside < EDGE + 1.5) return false;
  const dense = x < -EDGE || z < -EDGE || (z > EDGE && x < 14);
  return roughNoise(x * 0.045 + 5, z * 0.045) > (dense ? 0.3 : 0.58);
}

export const COMBE: CinematicSet = {
  name: 'combe',
  label: 'La Combe',
  origin: { x: 0, z: 0 },
  island: null,
  clearings: [
    // La grève où Tor s’accroupit.
    { shot: 'intro-08', x: -7.7, z: 10.4, radius: 1.9, bare: true },
    { shot: 'intro-08', x: -6.6, z: 8.2, radius: 2, bare: true },
    { shot: 'intro-08', x: -5.4, z: 9.2, radius: 1.5, bare: true },
    { shot: 'intro-08', x: -7.9, z: 12.8, radius: 1.5, bare: true },
    // L’herbe ne couvre pas la braise.
    { shot: 'intro-09', x: 2.05, z: 5.78, radius: 0.45 },
    { shot: 'intro-10', x: 2.05, z: 5.78, radius: 0.45 },
  ],
  surround: {
    size: 300,
    height: (x, z) => {
      const away = Math.hypot(x, z);
      const hill = 17 * Math.exp(-((x + 95) ** 2 + (z + 78) ** 2) / 1500);
      return 3.4 + 7 * smoothstep(48, 140, away) * (0.4 + roughNoise(x * 0.025, z * 0.025)) + hill;
    },
    paint: (x, z) => blend(blend(MEADOW, MEADOW_LIGHT, smoothstep(0.35, 0.6, roughNoise(x * 0.12, z * 0.12))), HAZE, smoothstep(60, 150, Math.hypot(x, z)) * 0.75),
  },
  scenery: {
    glowing: [MODELS.emberBasket],
    forest: [
      ...scatter(51, 280, 'tree', { x: [-112, 70], z: [-112, 70] }, [4.6, 7.4], wooded),
      ...scatter(52, 70, 'fir', { x: [-112, 70], z: [-112, 70] }, [5, 8.5], wooded),
    ],
  },
};
