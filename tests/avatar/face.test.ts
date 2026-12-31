import { describe, expect, it } from 'vitest';
import { eyeGaze, EXPRESSIONS, EYE_YAW_MAX, FACE_CONTROLS, FACE_SHAPES, faceWeights, type Expression } from '../../src/avatar/face';

const weight = (weights: number[], shape: (typeof FACE_CONTROLS)[number]) => weights[FACE_CONTROLS.indexOf(shape)]!;

describe('faces', () => {
  it('fits the eight shapes the engine can blend on one mesh', () => {
    expect(FACE_SHAPES).toHaveLength(8);
  });

  it('gives each expression a face of its own', () => {
    const faces = (Object.keys(EXPRESSIONS) as Expression[]).map((name) => faceWeights({ mood: { [name]: 1 }, blink: 0 }).join());
    expect(new Set(faces).size).toBe(faces.length);
  });

  it('passes from one expression to the next by their shares', () => {
    const halfway = faceWeights({ mood: { sad: 0.5, relieved: 0.5 }, blink: 0 });
    expect(weight(halfway, 'smile')).toBeCloseTo(0.2);
    expect(weight(halfway, 'frown')).toBeCloseTo(0.3);
  });

  it('closes the eyes fully on a blink, even from tired lids', () => {
    expect(weight(faceWeights({ mood: { weary: 1 }, blink: 1 }), 'blink')).toBe(1);
    expect(weight(faceWeights({ mood: { weary: 1 }, blink: 0 }), 'blink')).toBeCloseTo(0.35);
  });

  it('stops the eyes at the edge of their sockets', () => {
    expect(eyeGaze({ yaw: 3, pitch: 0.1 })).toEqual({ yaw: EYE_YAW_MAX, pitch: 0.1 });
  });
});
