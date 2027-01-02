export const CAMERA = {
  minDistance: 5,
  maxDistance: 42,
  defaultDistance: 24,
  minPolar: 0.72,
  maxPolar: 1.34,
  defaultPolar: 1.18,
  defaultAzimuth: 0.95,
  focus: [0, 5.0, 0] as const,
  /** Hauteur visée au-dessus du sol : un visage de près, le haut des huttes de loin. */
  minLift: 1.1,
  maxLift: 2,
  /** L’œil et son regard passent au-dessus du terrain. */
  clearance: 1.6,
} as const;

export type CameraPreset = 'management' | 'camp';

export type CameraPose = {
  distance: number;
  azimuth: number;
  polar: number;
  focus: readonly [number, number, number];
};

export function cameraPresetPose(preset: CameraPreset): CameraPose {
  return {
    distance: preset === 'camp' ? CAMERA.minDistance : CAMERA.defaultDistance,
    azimuth: CAMERA.defaultAzimuth,
    polar: CAMERA.defaultPolar,
    focus: CAMERA.focus,
  };
}

export function clampOrbitDistance(distance: number): number {
  return Math.min(CAMERA.maxDistance, Math.max(CAMERA.minDistance, distance));
}

export function clampPolar(polar: number): number {
  return Math.min(CAMERA.maxPolar, Math.max(CAMERA.minPolar, polar));
}

type Point = readonly [number, number, number];
type GroundHeight = (x: number, z: number) => number;

/** Le point visé, posé sur le sol de la vallée : la caméra glisse sur le terrain, elle n’y entre pas. */
export function groundedFocus(x: number, z: number, distance: number, height: GroundHeight, reach: number): [number, number, number] {
  const back = clampOrbitDistance(distance) - CAMERA.minDistance;
  // En prenant du recul, la vue revient vers le camp : au loin, elle montrerait le vide autour de la vallée.
  const allowed = reach * (1 - (0.7 * back) / (CAMERA.maxDistance - CAMERA.minDistance));
  const share = Math.min(1, allowed / Math.max(Math.hypot(x, z), 1e-5));
  const away = back / (CAMERA.defaultDistance - CAMERA.minDistance);
  const lift = CAMERA.minLift + (CAMERA.maxLift - CAMERA.minLift) * Math.min(1, away);
  return [x * share, height(x * share, z * share) + lift, z * share];
}

/**
 * Le moteur déplace le point visé dans le plan de l’écran. Le même geste, rendu au sol : monter à l’écran,
 * c’est avancer dans la vallée.
 */
export function moveAlongGround(moved: Point, azimuth: number, polar: number): { x: number; z: number } {
  const up = moved[1] / Math.sin(polar);
  const ahead = up / Math.max(0.3, Math.cos(polar)) - up * Math.cos(polar);
  return { x: moved[0] - ahead * Math.sin(azimuth), z: moved[2] - ahead * Math.cos(azimuth) };
}

/** L’inclinaison la plus basse, sans dépasser celle voulue, d’où le regard ne traverse aucun relief. */
export function clearPolar(focus: Point, distance: number, azimuth: number, polar: number, height: GroundHeight): number {
  const wanted = clampPolar(polar);
  if (seesFocus(focus, distance, azimuth, wanted, height)) return wanted;
  let low: number = CAMERA.minPolar;
  let high = wanted;
  for (let step = 0; step < 12; step += 1) {
    const middle = (low + high) / 2;
    if (seesFocus(focus, distance, azimuth, middle, height)) low = middle;
    else high = middle;
  }
  return low;
}

function seesFocus(focus: Point, distance: number, azimuth: number, polar: number, height: GroundHeight): boolean {
  const eye = orbitEyePosition(focus, distance, azimuth, polar);
  return [0.25, 0.5, 0.75, 1].every((share) => {
    const [x, y, z] = [0, 1, 2].map((axis) => focus[axis]! + (eye[axis]! - focus[axis]!) * share);
    return y! >= height(x!, z!) + CAMERA.clearance * share;
  });
}

export function isFirstPersonAllowed(): boolean {
  return false;
}

export function orbitEyePosition(
  focus: readonly [number, number, number],
  distance: number,
  azimuth: number,
  polar: number
): [number, number, number] {
  const radius = clampOrbitDistance(distance);
  const clampedPolar = clampPolar(polar);
  const sinPolar = Math.sin(clampedPolar);
  return [
    focus[0] + radius * sinPolar * Math.sin(azimuth),
    focus[1] + radius * Math.cos(clampedPolar),
    focus[2] + radius * sinPolar * Math.cos(azimuth),
  ];
}
