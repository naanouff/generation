import { describe, expect, it } from 'vitest';
import { evaluateSequence, sequenceDuration, shotStart } from '../../src/cinematic/evaluate';
import { cameraKey, sequenceFixture, shotFixture } from './sequenceFixture';

describe('evaluate sequence', () => {
  it('adds up the shot durations', () => {
    expect(sequenceDuration(sequenceFixture())).toBe(10);
    expect(shotStart(sequenceFixture(), 1)).toBe(4);
  });

  it('finds the shot under the playhead with its local time', () => {
    const frame = evaluateSequence(sequenceFixture(), 5);
    expect(frame.shotIndex).toBe(1);
    expect(frame.local).toBeCloseTo(1);
  });

  it('holds the last shot on its final frame past the end', () => {
    const frame = evaluateSequence(sequenceFixture(), 99);
    expect(frame.shotIndex).toBe(1);
    expect(frame.local).toBe(6);
  });

  it('interpolates the camera between two linear keys', () => {
    const frame = evaluateSequence(sequenceFixture(), 2);
    expect(frame.camera?.eye[0]).toBeCloseTo(4);
  });

  it('never interpolates across a cut', () => {
    const before = evaluateSequence(sequenceFixture(), 3.999);
    const after = evaluateSequence(sequenceFixture(), 4);
    expect(before.camera?.eye[0]).toBeCloseTo(8, 2);
    expect(after.camera?.eye[0]).toBe(100);
  });

  it('holds the last key after the final camera key', () => {
    const sequence = sequenceFixture();
    const shots = [shotFixture('a', { camera: [cameraKey(0, 0), cameraKey(2, 8)] })];
    const frame = evaluateSequence({ ...sequence, shots }, 3);
    expect(frame.camera?.eye[0]).toBe(8);
  });

  it('eases a smooth key slower at its ends than in its middle', () => {
    const sequence = sequenceFixture();
    const shots = [shotFixture('a', { camera: [cameraKey(0, 0, 'smooth'), cameraKey(4, 8)] })];
    const early = evaluateSequence({ ...sequence, shots }, 0.4).camera!.eye[0];
    const middle = evaluateSequence({ ...sequence, shots }, 2).camera!.eye[0];
    expect(early).toBeLessThan(0.8);
    expect(middle).toBeCloseTo(4);
  });

  it('passes a spline camera through every key', () => {
    const sequence = sequenceFixture();
    const keys = [cameraKey(0, 0, 'spline'), cameraKey(2, 2, 'spline'), cameraKey(4, 8, 'spline')];
    const frame = evaluateSequence({ ...sequence, shots: [shotFixture('a', { camera: keys })] }, 2);
    expect(frame.camera?.eye[0]).toBeCloseTo(2);
  });

  it('shows no camera for a shot without keys', () => {
    const sequence = sequenceFixture();
    const frame = evaluateSequence({ ...sequence, shots: [shotFixture('a', { camera: [] })] }, 1);
    expect(frame.camera).toBeNull();
  });

  it('walks an actor that moves between two keys', () => {
    const awa = evaluateSequence(sequenceFixture(), 5).actors.awa;
    expect(awa?.x).toBeCloseTo(2);
    expect(awa?.walking).toBe(true);
    expect(awa?.speed).toBeCloseTo(2);
    expect(awa?.carry).toBe('basket');
  });

  it('plays the key clip once the actor stands still', () => {
    const awa = evaluateSequence(sequenceFixture(), 7).actors.awa;
    expect(awa?.walking).toBe(false);
    expect(awa?.clip).toBe('Idle');
    expect(awa?.x).toBe(4);
  });

  it('turns an actor by the shortest way', () => {
    const sequence = sequenceFixture();
    const keys = [
      { t: 0, x: 0, z: 0, yaw: 3, clip: 'Idle', carry: 'none' as const, ease: 'linear' as const },
      { t: 2, x: 0, z: 0, yaw: -3, clip: 'Idle', carry: 'none' as const, ease: 'linear' as const },
    ];
    const shots = [shotFixture('a', { actors: { awa: keys, tor: [] } })];
    const yaw = evaluateSequence({ ...sequence, shots }, 1).actors.awa!.yaw;
    expect(Math.abs(yaw)).toBeGreaterThan(3);
  });

  it('leaves out an actor without keys in the shot', () => {
    expect(evaluateSequence(sequenceFixture(), 1).actors.awa).toBeNull();
  });
});
