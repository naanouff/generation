import { describe, expect, it } from 'vitest';
import { parseSequence, serializeSequence, type Sequence } from '../../src/cinematic/sequence';
import { sequenceFixture } from './sequenceFixture';

describe('sequence file', () => {
  it('reads back what it writes', () => {
    const sequence = sequenceFixture();
    const parsed = parseSequence(JSON.parse(serializeSequence(sequence)));
    expect(parsed).toEqual({ ok: true, sequence });
  });

  it('rejects an unknown version', () => {
    const parsed = parseSequence({ ...sequenceFixture(), version: 2 });
    expect(parsed.ok).toBe(false);
  });

  it('rejects a shot with a negative duration', () => {
    const sequence = sequenceFixture();
    const shots = [{ ...sequence.shots[0]!, duration: -1 }];
    expect(parseSequence({ ...sequence, shots }).ok).toBe(false);
  });

  it('rejects a key outside its shot', () => {
    const sequence = sequenceFixture();
    const shot = sequence.shots[0]!;
    const camera = [{ ...shot.camera[0]!, t: shot.duration + 1 }];
    expect(parseSequence({ ...sequence, shots: [{ ...shot, camera }] }).ok).toBe(false);
  });

  it('rejects an unknown set name format', () => {
    const sequence = sequenceFixture();
    const shots = [{ ...sequence.shots[0]!, set: '../etc' }];
    expect(parseSequence({ ...sequence, shots }).ok).toBe(false);
  });

  it('sorts keys by time when reading', () => {
    const sequence = sequenceFixture();
    const shot = sequence.shots[0]!;
    const camera = [...shot.camera].reverse();
    const parsed = parseSequence({ ...sequence, shots: [{ ...shot, camera }] });
    expect(parsed.ok && parsed.sequence.shots[0]!.camera.map((key) => key.t)).toEqual([0, 4]);
  });

  it('gives every actor a track even when the file omits it', () => {
    const sequence = sequenceFixture();
    const raw = JSON.parse(serializeSequence(sequence)) as { shots: Array<{ actors: Record<string, unknown> }> };
    delete raw.shots[1]!.actors.tor;
    const parsed = parseSequence(raw);
    expect(parsed.ok && (parsed.sequence as Sequence).shots[1]!.actors.tor).toEqual([]);
  });
});
