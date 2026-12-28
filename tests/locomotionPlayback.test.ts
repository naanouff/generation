import { describe, expect, it } from 'vitest';
import {
  authoredLocomotionSpeed,
  locomotionPlaybackRate,
} from '../src/mocup/blockout/locomotionPlayback';
import { locomotionChannelRates } from '../src/mocup/blockout/inhabitantPose';

describe('locomotion playback sync', () => {
  it('plays a walk clip so authored stride times rate matches ground speed', () => {
    const groundSpeed = 1.3;
    const rate = locomotionPlaybackRate({
      groundSpeed,
      clip: 'Walking',
      bodyScale: 1,
    });

    expect(rate * authoredLocomotionSpeed('Walking') * 1).toBeCloseTo(groundSpeed, 5);
  });

  it('plays Casual_Walk faster than Walking at the same ground speed, because its stride is slower', () => {
    const walking = locomotionPlaybackRate({ groundSpeed: 1.3, clip: 'Walking', bodyScale: 1 });
    const casual = locomotionPlaybackRate({ groundSpeed: 1.3, clip: 'Casual_Walk', bodyScale: 1 });

    expect(casual).toBeGreaterThan(walking);
    expect(casual * authoredLocomotionSpeed('Casual_Walk')).toBeCloseTo(1.3, 5);
  });

  it('speeds a smaller body up so the scaled stride still matches the same ground speed', () => {
    const adult = locomotionPlaybackRate({ groundSpeed: 1.3, clip: 'Walking', bodyScale: 1 });
    const child = locomotionPlaybackRate({ groundSpeed: 1.3, clip: 'Walking', bodyScale: 0.72 });

    expect(child).toBeGreaterThan(adult);
    expect(child * authoredLocomotionSpeed('Walking') * 0.72).toBeCloseTo(1.3, 5);
  });

  it('keeps idle and work clips at rate 1, and matches each locomotion channel to the ground', () => {
    expect(
      locomotionChannelRates({
        groundSpeed: 0,
        clip: 'Idle_3',
        locomoting: false,
        bodyScale: 1,
      })
    ).toEqual({ idle: 1, walk: 1, run: 1 });

    const walk = locomotionChannelRates({
      groundSpeed: 1.3,
      clip: 'Casual_Walk',
      locomoting: true,
      bodyScale: 1,
    });
    expect(walk.idle).toBe(1);
    expect(walk.walk * authoredLocomotionSpeed('Casual_Walk')).toBeCloseTo(1.3, 5);
    expect(walk.run * authoredLocomotionSpeed('Running')).toBeCloseTo(1.3, 5);

    const run = locomotionChannelRates({
      groundSpeed: 5.2,
      clip: 'Run_02',
      locomoting: true,
      bodyScale: 1,
    });
    expect(run.walk * authoredLocomotionSpeed('Walking')).toBeCloseTo(5.2, 5);
    expect(run.run * authoredLocomotionSpeed('Run_02')).toBeCloseTo(5.2, 5);
  });
});
