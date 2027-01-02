import { describe, expect, it } from 'vitest';
import { version } from '../package.json';
import { releaseLabel, RELEASE_NOTES } from '../src/releaseNotes';

describe('release notes', () => {
  it('has a note for the published version', () => {
    expect(RELEASE_NOTES.map((note) => note.version)).toContain(version);
  });

  it('goes from the latest version to the oldest, each told in three lines at most', () => {
    const versions = RELEASE_NOTES.map((note) => note.version);
    expect(versions).toEqual([...versions].sort((left, right) => right.localeCompare(left, 'en', { numeric: true })));
    for (const { summary } of RELEASE_NOTES) expect(summary.length).toBeLessThanOrEqual(3);
  });

  it('never presents a version as published before it is', () => {
    const note = { ...RELEASE_NOTES[0]!, version: '0.10.0' };
    expect(releaseLabel(note, '0.9.0')).toBe('Prochaine version');
    expect(releaseLabel(note, '0.10.0')).toBe('Version 0.10.0');
  });
});
