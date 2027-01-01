import type { CameraKey, Sequence, Shot } from '../../src/cinematic/sequence';

export function cameraKey(t: number, x: number, ease: CameraKey['ease'] = 'linear'): CameraKey {
  return { t, eye: [x, 2, 10], target: [x, 1, 0], fov: 40, focus: 10, ease };
}

export function shotFixture(id: string, overrides: Partial<Shot> = {}): Shot {
  return {
    id,
    duration: 4,
    set: 'combe',
    ambiance: { hour: 12, weather: 'clear', season: 'summer' },
    board: `${id}.jpg`,
    note: '',
    camera: [cameraKey(0, 0), cameraKey(4, 8)],
    actors: { awa: [], tor: [] },
    faces: { awa: [], tor: [] },
    fire: [],
    sounds: [],
    ...overrides,
  };
}

export function sequenceFixture(): Sequence {
  return {
    version: 1,
    id: 'intro',
    format: 'fullscreen',
    shots: [
      shotFixture('a'),
      shotFixture('b', {
        duration: 6,
        camera: [cameraKey(0, 100), cameraKey(6, 106)],
        actors: {
          awa: [
            { t: 0, x: 0, z: 0, yaw: 0, clip: 'Idle', carry: 'basket', ease: 'linear' },
            { t: 2, x: 4, z: 0, yaw: Math.PI / 2, clip: 'Idle', carry: 'basket', ease: 'linear' },
          ],
          tor: [],
        },
      }),
    ],
    sets: {},
  };
}
