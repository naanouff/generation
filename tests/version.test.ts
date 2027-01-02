import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { formatBuild, formatVersion } from '../src/version';

describe('game version', () => {
  it('numbers a build by its commit count, followed by the commit', () => {
    expect(formatBuild({ count: '65', commit: 'd8d1cb6', modified: false })).toBe('65.d8d1cb6');
  });

  it('marks a build made with uncommitted changes, which its commit cannot reproduce', () => {
    expect(formatBuild({ count: '65', commit: 'd8d1cb6', modified: true })).toBe('65.d8d1cb6+');
  });

  it('reads as one line for the player', () => {
    expect(formatVersion('0.2.0', '65.d8d1cb6')).toBe('Version 0.2.0 · build 65.d8d1cb6');
  });

  it('leaves out the build when git is missing', () => {
    expect(formatVersion('0.2.0', '')).toBe('Version 0.2.0');
  });

  it('shows while loading, on the home screen and in the settings', () => {
    const page = readFileSync('index.html', 'utf8');
    expect(page.match(/data-version/g)).toHaveLength(3);
  });
});
