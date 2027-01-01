/**
 * L’heure de la lecture, à chaque image. Le studio ne la range pas dans son état : tous ses panneaux se redessineraient soixante fois par seconde.
 * Seuls la vue, le curseur et le chrono la suivent ; les panneaux l’apprennent au changement de plan, à l’arrêt et avant chaque geste de l’auteur.
 */
export class PlayClock {
  private readonly followers = new Set<() => void>();
  private shown = 0;

  public readonly now = (): number => this.shown;

  public move(time: number): void {
    if (time === this.shown) return;
    this.shown = time;
    for (const follower of this.followers) follower();
  }

  public readonly follow = (follower: () => void): (() => void) => {
    this.followers.add(follower);
    return () => this.followers.delete(follower);
  };
}
