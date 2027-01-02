import { ShaderLoader } from '@naanouff/w3dts-core';
import { VALLEY, type ValleyDescription } from '../../game/model/valley';
import { riverBends } from './riverCourse';

/** La vallée telle que les shaders la lisent. Aucun d’eux n’en garde de copie. */
export function valleyShaderConstants(valley: ValleyDescription): string {
  const { river, ford, size } = valley;
  const course = river.course;
  const slopes = course.map((_, index) => {
    const before = course[Math.max(0, index - 1)]!;
    const after = course[Math.min(course.length - 1, index + 1)]!;
    return (after.x - before.x) / (after.z - before.z);
  });
  const bends = riverBends(course);
  return [
    `const VALLEY_SIZE: f32 = ${f32(size)};`,
    `const VALLEY_RIVER_POINTS: i32 = ${course.length};`,
    `const VALLEY_RIVER_START: f32 = ${f32(course[0]!.z)};`,
    `const VALLEY_RIVER_END: f32 = ${f32(course[course.length - 1]!.z)};`,
    constant('VALLEY_RIVER_Z', 'f32', course.map(({ z }) => f32(z))),
    constant('VALLEY_RIVER_X', 'f32', course.map(({ x }) => f32(x))),
    constant('VALLEY_RIVER_SLOPE', 'f32', slopes.map(f32)),
    `const VALLEY_WATER_UPSTREAM: f32 = ${f32(river.waterUpstream)};`,
    `const VALLEY_WATER_DOWNSTREAM: f32 = ${f32(river.waterDownstream)};`,
    `const VALLEY_FORD: vec2<f32> = ${vector(ford.x, ford.z)};`,
    `const VALLEY_BENDS: i32 = ${bends.length};`,
    '// x, z, height of the stone.',
    constant('VALLEY_BEND_STONES', 'vec3<f32>', bends.map(({ x, z, height }) => vector(x, z, height))),
    constant('VALLEY_BEND_FLOWS', 'vec2<f32>', bends.map(({ flow }) => vector(flow.x, flow.z))),
    '',
  ].join('\n');
}

/** Un shader de la vallée, précédé de sa description. */
export async function loadValleyShader(url: string): Promise<string> {
  return `${valleyShaderConstants(VALLEY)}\n${await ShaderLoader.load(url)}`;
}

function constant(name: string, type: string, values: string[]): string {
  return `const ${name} = array<${type}, ${values.length}>(${values.join(', ')});`;
}

function vector(...values: number[]): string {
  return `vec${values.length}<f32>(${values.map(f32).join(', ')})`;
}

function f32(value: number): string {
  return value.toFixed(6);
}
