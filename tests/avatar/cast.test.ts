import { describe, expect, it } from 'vitest';
import { castId, FOUNDERS, parseCast, serializeCast, type Cast } from '../../src/avatar/cast';
import { CAST } from '../../src/avatar/avatar';
import { PLAIN_SHAPE } from '../../src/avatar/shape';
import { PLAIN_AVATAR } from '../../src/avatar/traits';
import { CAST_ROUTE, handleCastRequest } from '../../src/avatarStudio/castStore';
import config from '../../vite.config';

const cast: Cast = [...CAST.values()];
const file = (people: unknown) => ({ version: 1, people });
const refusal = (value: unknown) => {
  const parsed = parseCast(value);
  return parsed.ok ? '' : parsed.error;
};

describe('the cast', () => {
  it('ships with both founders', () => {
    expect(FOUNDERS.every((id) => CAST.has(id))).toBe(true);
  });

  it('reads back what it writes', () => {
    expect(parseCast(JSON.parse(serializeCast(cast)))).toEqual({ ok: true, cast });
  });

  it('refuses a file that would break the game', () => {
    expect(refusal({ version: 2, people: cast })).toContain('version');
    expect(refusal(file(cast.slice(1)))).toContain('awa');
    expect(refusal(file([...cast, cast[0]]))).toContain('existe déjà');
    expect(refusal(file([...cast, { ...cast[0], id: 'nia', body: 'corps-robot' }]))).toContain('corps');
    expect(refusal(file([...cast, { ...cast[0], id: 'nia', avatar: { ...PLAIN_AVATAR, stature: 4 } }]))).toContain('stature');
    expect(refusal(file([...cast, { ...cast[0], id: 'nia', avatar: undefined }]))).toContain('skin');
    expect(refusal(file([...cast, { ...cast[0], id: 'nia', shape: { nose: 3 } }]))).toContain('nose');
    expect(refusal(file([...cast, { ...cast[0], id: 'nia', outfit: 'armure' }]))).toContain('tenue');
    const woman = { ...cast[0], id: 'nia', body: 'corps-f-adulte' };
    expect(refusal(file([...cast, { ...woman, hairdo: { cut: 'iroquoise' } }]))).toContain('coupe');
    expect(refusal(file([...cast, { ...woman, body: 'corps-h-adulte', hairdo: { beard: 'tressée' } }]))).toContain('barbe');
    expect(refusal(file([...cast, { ...woman, hairdo: { beard: 'barbe-courte' } }]))).toContain('hommes');
    expect(refusal(file([...cast, { ...woman, body: 'corps-h-adulte', hairdo: { stubble: 2 } }]))).toContain('limites');
    expect(refusal(null)).not.toBe('');
  });

  it('still reads a sheet written before the shape and the outfit', () => {
    const { shape: _shape, outfit: _outfit, ...old } = cast[0]!;
    const parsed = parseCast(file([old, cast[1]]));
    expect(parsed.ok && parsed.cast[0]).toMatchObject({ shape: PLAIN_SHAPE, outfit: 'bare' });
  });

  it('keeps the hairdo of a sheet, and gives the usual one to an older sheet', () => {
    const man = { ...cast[1]!, id: 'oru', body: 'corps-h-adulte' as const };
    const chosen = { cut: null, beard: 'barbe-courte' as const, stubble: 0 };
    const read = (people: Cast) => {
      const parsed = parseCast(JSON.parse(serializeCast(people)));
      return parsed.ok && parsed.cast.at(-1)!.hairdo;
    };
    expect(read([...cast, { ...man, hairdo: chosen }])).toEqual(chosen);
    const { hairdo: _hairdo, ...old } = man;
    expect(read([...cast, old as typeof man])).toEqual({ cut: 'cheveux-bataille', beard: null, stubble: 0 });
  });

  it('finds a free identifier from the name', () => {
    expect(castId('Élan Gris', cast)).toBe('elan-gris');
    expect(castId('Awa', cast)).toBe('awa-2');
    expect(castId('…', cast)).toBe('personnage');
  });

  it('writes the file only when it is valid', async () => {
    const written: string[] = [];
    const disk = { read: async () => serializeCast(cast), write: async (text: string) => void written.push(text) };
    expect((await handleCastRequest(disk, 'GET', '')).body).toBe(serializeCast(cast));
    expect((await handleCastRequest(disk, 'PUT', '{')).status).toBe(422);
    expect((await handleCastRequest(disk, 'PUT', JSON.stringify(file([])))).status).toBe(422);
    expect((await handleCastRequest(disk, 'DELETE', '')).status).toBe(405);
    expect(written).toEqual([]);
    expect((await handleCastRequest(disk, 'PUT', serializeCast(cast))).status).toBe(200);
    expect(written).toEqual([serializeCast(cast)]);
  });

  it('is only writable from the dev server', () => {
    const plugins = (config.plugins ?? []).flat() as Array<{ name?: string; apply?: unknown }>;
    expect(CAST_ROUTE).toMatch(/^\/__studio\//);
    expect(plugins.find((plugin) => plugin?.name === 'tison-avatar-cast')?.apply).toBe('serve');
  });
});
