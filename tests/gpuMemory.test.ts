import { describe, expect, it } from 'vitest';
import { textureBytes, trackGpuMemory } from '../src/mocup/gpuMemory';

const MEGABYTE = 1024 * 1024;

function fakeDevice() {
  return {
    createBuffer: (descriptor: { size: number }) => ({ size: descriptor.size, destroy() {} }),
    createTexture: (descriptor: object) => ({
      width: 1024,
      height: 1024,
      depthOrArrayLayers: 1,
      mipLevelCount: 1,
      sampleCount: 1,
      format: 'rgba8unorm',
      ...descriptor,
      destroy() {},
    }),
  };
}

describe('gpu memory counter', () => {
  it('weighs a texture by its format, layers and mip levels', () => {
    const base = { width: 1024, height: 1024, depthOrArrayLayers: 1, mipLevelCount: 1, sampleCount: 1 };
    expect(textureBytes({ ...base, format: 'rgba8unorm' })).toBe(4 * MEGABYTE);
    expect(textureBytes({ ...base, format: 'rgba16float' })).toBe(8 * MEGABYTE);
    expect(textureBytes({ ...base, format: 'r8unorm' })).toBe(MEGABYTE);
    expect(textureBytes({ ...base, format: 'depth32float', depthOrArrayLayers: 3 })).toBe(12 * MEGABYTE);
    expect(textureBytes({ ...base, format: 'rgba8unorm', mipLevelCount: 2 })).toBe(5 * MEGABYTE);
  });

  it('follows what is created and gives back what is destroyed, once', () => {
    const device = fakeDevice();
    const memory = trackGpuMemory(device as unknown as GPUDevice);
    const buffer = device.createBuffer({ size: 2 * MEGABYTE });
    const texture = device.createTexture({});
    expect(memory.bytes()).toBe(6 * MEGABYTE);
    buffer.destroy();
    buffer.destroy();
    expect(memory.bytes()).toBe(4 * MEGABYTE);
    texture.destroy();
    expect(memory.bytes()).toBe(0);
  });
});
