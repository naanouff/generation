export type Animal = 'aurochs' | 'horse' | 'doe' | 'fawn' | 'hare' | 'drake' | 'duck';

/** Une course brève : à quel instant du plan, pendant combien de secondes, et de combien de mètres en avant. */
type Dash = { t: number; seconds: number; ahead: number };

/** Une bête d’un plan. `yaw` : vers où elle va. `height` : du sol au plus haut de son corps, en mètres. `speed` : en m/s, pour qui marche ou nage. */
export type Beast = { animal: Animal; x: number; z: number; yaw: number; height: number; act: 'graze' | 'walk' | 'rest' | 'swim'; speed?: number; dashes?: readonly Dash[] };

/** `strides` : les cycles de pattes depuis le début du plan. */
export type BeastPose = { x: number; z: number; clip: 'Mange' | 'Marche' | 'Court' | 'Dort'; time: number; strides: number };

/** Ce qu’une bête avance pendant un cycle de pattes, pour un mètre de haut. */
const STRIDE = { walk: 0.3, run: 0.6 };
/** Un canard pédale sans hâte, quelle que soit sa vitesse. */
const PADDLES = 0.7;

/** Où est une bête à cet instant du plan : en pause ou en reculant, l’image reste la même. */
export function beastAt({ x, z, yaw, height, act, speed = 0, dashes = [] }: Beast, time: number): BeastPose {
  const own = Math.abs(x * 7.3 + z * 3.1);
  const run = dashes.reduce((sum, { t, seconds, ahead }) => sum + ahead * Math.min(1, Math.max(0, (time - t) / seconds)), 0);
  const running = dashes.some(({ t, seconds }) => time > t && time < t + seconds);
  const walked = speed * time;
  const place = { x: x + Math.sin(yaw) * (walked + run), z: z + Math.cos(yaw) * (walked + run), time: time + own };
  if (running) return { ...place, clip: 'Court', strides: run / (STRIDE.run * height) };
  if (act === 'swim') return { ...place, clip: 'Marche', strides: PADDLES * time + own };
  if (act === 'walk') return { ...place, clip: 'Marche', strides: walked / (STRIDE.walk * height) + own };
  return { ...place, clip: act === 'rest' ? 'Dort' : 'Mange', strides: 0 };
}
