export function formatFps(fps: number): string {
  return `${Math.round(fps)} FPS`;
}

export function formatFrameMs(frameMs: number): string {
  return `${frameMs.toFixed(1)} ms`;
}

export function formatDrawCalls(drawCalls: number): string {
  return `${Math.round(drawCalls)} draws`;
}

export function readFrameDebug(monitor: {
  getFPS: () => number;
  getFrameTime: () => number;
  getDrawCalls: () => number;
}): { fps: string; frameMs: string; drawCalls: string } {
  return {
    fps: formatFps(monitor.getFPS()),
    frameMs: formatFrameMs(monitor.getFrameTime()),
    drawCalls: formatDrawCalls(monitor.getDrawCalls()),
  };
}
