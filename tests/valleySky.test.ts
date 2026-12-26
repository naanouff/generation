import { describe, expect, it } from 'vitest';
import valleyLitGraph from '../public/graphs/ValleyLitGraph.json';
import skyShader from '../public/shaders/skybox/procedural_skybox_realtime.wgsl?raw';
import { skyClouds } from '../src/mocup/sky';

describe('valley skybox', () => {
  it('keeps the painted sky free of clouds', () => {
    const sky = valleyLitGraph.passes.find((pass) => pass.name === '03_Skybox');

    expect(skyClouds().density).toBe(0);
    expect(sky?.skyboxParams?.clouds?.density).toBe(0);
  });

  it('keeps night stars still so the sky stays clean', () => {
    expect(skyShader).not.toContain('frame.totalTime * 1.0 + starNoise');
    expect(skyShader).toContain('let flicker = 1.0;');
  });
});
