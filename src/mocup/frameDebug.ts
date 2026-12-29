export function formatFps(fps: number): string {
  return `${Math.round(fps)} FPS`;
}

export function formatFrameMs(frameMs: number): string {
  return `${frameMs.toFixed(1)} ms`;
}

export function formatDrawCalls(drawCalls: number): string {
  return `${Math.round(drawCalls)} draws`;
}

export function formatMemory(name: string, bytes: number): string {
  return `${name} ${Math.round(bytes / (1024 * 1024))} Mo`;
}

export type FrameSource = {
  getFPS: () => number;
  getFrameTime: () => number;
  getDrawCalls: () => number;
  /** Mémoire du jeu en octets. Seuls les navigateurs Chromium la donnent. */
  scriptBytes: () => number | null;
  gpuBytes: () => number;
};

export function readFrameDebug(source: FrameSource): string {
  const script = source.scriptBytes();
  return [
    formatFps(source.getFPS()),
    formatFrameMs(source.getFrameTime()),
    formatDrawCalls(source.getDrawCalls()),
    ...(script === null ? [] : [formatMemory('RAM', script)]),
    formatMemory('VRAM', source.gpuBytes()),
  ].join(' · ');
}

export function scriptMemory(): number | null {
  const { memory } = performance as Performance & { memory?: { usedJSHeapSize: number } };
  return memory?.usedJSHeapSize ?? null;
}
