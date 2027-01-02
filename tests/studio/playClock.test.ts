import { describe, expect, it, vi } from 'vitest';
import { PlayClock } from '../../src/cinematic/player/playClock';

describe('play clock', () => {
  it('tells its followers the new time, and stays quiet when nothing moves', () => {
    const clock = new PlayClock();
    const follower = vi.fn();
    const leave = clock.follow(follower);
    clock.move(2);
    clock.move(2);
    expect(clock.now()).toBe(2);
    expect(follower).toHaveBeenCalledTimes(1);
    leave();
    clock.move(3);
    expect(follower).toHaveBeenCalledTimes(1);
  });
});
