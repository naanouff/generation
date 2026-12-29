export type SiteGhostPose = {
  ghostVisible: boolean;
  fill: number;
};

export function siteGhostPose(progress: number | null): SiteGhostPose {
  if (progress === null) return { ghostVisible: false, fill: 0 };
  return {
    ghostVisible: true,
    fill: Math.min(1, Math.max(0.08, progress)),
  };
}

export function constructionFillHeight(minY: number, maxY: number, fill: number): number {
  const clamped = Math.min(1, Math.max(0, fill));
  return minY + (maxY - minY) * clamped;
}
