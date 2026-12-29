import { describe, expect, it } from 'vitest';
import { WEBGPU_MISSING_MESSAGE, isWebGpuAvailable } from '../src/webgpu';

describe('webgpu gate', () => {
  it('reports missing WebGPU with a clear message', () => {
    expect(isWebGpuAvailable({} as Navigator)).toBe(false);
    expect(isWebGpuAvailable({ gpu: {} } as Navigator)).toBe(true);
    expect(WEBGPU_MISSING_MESSAGE.length).toBeGreaterThan(20);
    expect(WEBGPU_MISSING_MESSAGE.toLowerCase()).toContain('webgpu');
  });
});
