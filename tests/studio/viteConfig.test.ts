import { describe, expect, it } from 'vitest';
import config from '../../vite.config';

describe('vite config', () => {
  it('builds only the game page', () => {
    const input = config.build?.rollupOptions?.input;
    expect(input).toEqual({ main: expect.stringMatching(/index\.html$/) });
  });

  it('serves the studio sequence store in dev only', () => {
    const plugins = (config.plugins ?? []).flat() as Array<{ name?: string; apply?: unknown }>;
    const store = plugins.find((plugin) => plugin?.name === 'tison-studio-sequences');
    expect(store?.apply).toBe('serve');
  });
});
