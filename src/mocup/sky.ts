import { dayAmountForHour, lightingForHour } from './lighting';

type SkyStop = { offset: number; color: [number, number, number] };

const OVERCAST_DAY = [0.52, 0.56, 0.6] as const;
const OVERCAST_NIGHT = [0.05, 0.06, 0.09] as const;

/** Dégradé de l’heure, terni par le temps couvert ; la nuit couverte reste sombre. */
export function skyGradientFor(hour: number, mute: number): SkyStop[] {
  const day = dayAmountForHour(hour);
  const dulled = (color: readonly number[], channel: number): number => {
    const overcast = OVERCAST_NIGHT[channel]! + (OVERCAST_DAY[channel]! - OVERCAST_NIGHT[channel]!) * day;
    return color[channel]! + (overcast - color[channel]!) * mute;
  };
  return lightingForHour(hour).skyGradient.map((stop) => ({
    offset: stop.offset,
    color: [dulled(stop.color, 0), dulled(stop.color, 1), dulled(stop.color, 2)],
  }));
}

/** Largeur de la rampe de ciel créée par w3dts. */
const RAMP_TEXELS = 256;

/**
 * Le même dégradé, une couleur par texel, déjà exacte en flottant 16 bits.
 * La conversion de w3dts perd sa retenue juste sous une puissance de deux : un canal
 * tombe alors de moitié, et une bande violette barre le ciel au crépuscule.
 */
export function rampStops(stops: readonly SkyStop[]): SkyStop[] {
  return Array.from({ length: RAMP_TEXELS }, (_, texel) => {
    const offset = texel / (RAMP_TEXELS - 1);
    const next = Math.max(1, stops.findIndex((stop) => stop.offset >= offset));
    const [from, to] = [stops[next - 1]!, stops[next]!];
    const share = (offset - from.offset) / (to.offset - from.offset);
    const channel = (index: 0 | 1 | 2): number =>
      roundToHalf(from.color[index] + (to.color[index] - from.color[index]) * share);
    return { offset, color: [channel(0), channel(1), channel(2)] };
  });
}

function roundToHalf(value: number): number {
  if (value <= 0) return 0;
  const step = 2 ** (Math.floor(Math.log2(value)) - 10);
  return Math.round(value / step) * step;
}
