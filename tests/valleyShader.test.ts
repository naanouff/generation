import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { VALLEY } from '../src/game/model/valley';
import { RIVER_COURSE } from '../src/mocup/blockout/riverCourse';
import { VALLEY_SHADER_FUNCTIONS, VALLEY_SITE_MODULES } from '../src/mocup/blockout/shaderFunctions';
import { valleyShaderConstants } from '../src/mocup/blockout/valleyShader';

const constants = valleyShaderConstants(VALLEY);

function values(name: string, source = constants): number[] {
  const list = source.match(new RegExp(`const ${name} = array<f32, \\d+>\\(([^)]*)\\)`));
  return list![1]!.split(',').map(Number);
}

describe('valley description for the shaders', () => {
  it('gives the shaders the curve of the river bed', () => {
    const at = values('VALLEY_RIVER_Z');
    const x = values('VALLEY_RIVER_X');
    const slope = values('VALLEY_RIVER_SLOPE');
    for (const point of RIVER_COURSE) {
      const i = at.slice(1, -1).filter((z) => point.z >= z).length;
      const h = at[i + 1]! - at[i]!;
      const t = (point.z - at[i]!) / h;
      const drawn =
        (2 * t ** 3 - 3 * t ** 2 + 1) * x[i]! + (t ** 3 - 2 * t ** 2 + t) * h * slope[i]! +
        (3 * t ** 2 - 2 * t ** 3) * x[i + 1]! + (t ** 3 - t ** 2) * h * slope[i + 1]!;
      expect(Math.abs(drawn - point.x)).toBeLessThan(0.12);
    }
  });

  it('follows another valley without touching a shader', () => {
    const course = VALLEY.river.course.map(({ x, z }) => ({ x: x - 2, z }));
    const moved = valleyShaderConstants({ ...VALLEY, ford: { ...VALLEY.ford, x: -11.8 }, river: { ...VALLEY.river, course } });
    expect(values('VALLEY_RIVER_X', moved)).toEqual(values('VALLEY_RIVER_X').map((x) => x - 2));
    expect(moved).toContain('VALLEY_FORD: vec2<f32> = vec2<f32>(-11.800000, -4.000000)');
  });

  it('defines every valley constant the shaders read, and only once', () => {
    const files = ['shared', 'compute'].flatMap((folder) =>
      readdirSync(`public/shaders/${folder}`)
        .filter((file) => file.startsWith('valley_'))
        .map((file) => `${folder}/${file}`)
    );
    const sources = files.map((file) => readFileSync(`public/shaders/${file}`, 'utf8').replace(/\/\/.*$/gm, ''));
    const known = [constants, ...sources].flatMap((source) => [...source.matchAll(/const (VALLEY_\w+)/g)].map((match) => match[1]!));
    const read = new Set(sources.flatMap((source) => source.match(/VALLEY_\w+/g) ?? []));
    expect(new Set(known).size).toBe(known.length);
    expect(read.size).toBeGreaterThan(8);
    expect([...read].filter((name) => !known.includes(name))).toEqual([]);
  });

  it('never puts two modules that carry the description in one material', () => {
    const calls = (file: string) => readFileSync(`public/shader-graphs/${file}`, 'utf8');
    for (const file of readdirSync('public/shader-graphs').filter((name) => name.endsWith('.json'))) {
      const used = VALLEY_SITE_MODULES.filter((name) =>
        VALLEY_SHADER_FUNCTIONS[name]!.some((fn) => calls(file).includes(`"${fn}"`))
      );
      expect(used.length, file).toBeLessThan(2);
    }
  });
});
