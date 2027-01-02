import { describe, expect, it, vi } from 'vitest';
import { watchGpuLoss } from '../src/gpuLost';

const lost = (reason: GPUDeviceLostReason) => ({ lost: Promise.resolve({ reason, message: '' } as GPUDeviceLostInfo) });

describe('gpu loss', () => {
  it('tells the game when the device is lost, not when the page closes it', async () => {
    const onLost = vi.fn();
    watchGpuLoss(lost('destroyed'), onLost);
    await Promise.resolve();
    expect(onLost).not.toHaveBeenCalled();
    watchGpuLoss(lost('unknown'), onLost);
    await Promise.resolve();
    expect(onLost).toHaveBeenCalledOnce();
  });
});
