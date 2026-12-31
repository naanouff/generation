/** La cuisse, le tibia, le pied et les orteils. */
export type LegBones = readonly [thigh: number, shin: number, foot: number, toes: number];

/** Les os qui portent le corps, pour poser ses pieds par-dessus un geste. */
export class LegBonesComponent {
  public static readonly componentName = 'LegBonesComponent';

  public constructor(
    public readonly hips: number,
    public readonly left: LegBones,
    public readonly right: LegBones
  ) {}
}
