import { evaluateSequence, type SequenceFrame } from '../evaluate';
import { advancePlayhead, elapsedFrame } from '../playback';
import type { Sequence } from '../sequence';
import { soundSpans, type SoundSpan } from '../sounds';
import type { SoundPlayer } from './soundPlayer';

export type PlayEnd = 'ended' | 'skipped' | 'failed';

export type PlayerParts = {
  sequence: Sequence;
  show: (frame: SequenceFrame, time: number) => void;
  sounds: Pick<SoundPlayer, 'follow' | 'sounding' | 'hush'>;
  nextFrame?: (draw: (now: number) => void) => void;
};

/** Joue une séquence d’un bout à l’autre, image et son ensemble. Une panne l’arrête : elle ne remonte jamais. */
export class SequencePlayer {
  private readonly spans: readonly SoundSpan[];
  private time = 0;
  /** L’heure de l’image précédente ; aucune au départ et au retour d’une pause. */
  private last: number | null = null;
  private held = false;
  private finish: ((end: PlayEnd) => void) | null = null;

  public constructor(private readonly parts: PlayerParts) {
    this.spans = soundSpans(parts.sequence);
  }

  public play(): Promise<PlayEnd> {
    return new Promise((resolve) => {
      this.finish = resolve;
      this.ask();
    });
  }

  public skip(): void {
    this.end('skipped');
  }

  /** Image et son s’arrêtent et repartent ensemble. */
  public pause(held: boolean): void {
    this.held = held;
    this.last = null;
    if (held) this.parts.sounds.hush();
  }

  private ask(): void {
    (this.parts.nextFrame ?? requestAnimationFrame)((now) => this.draw(now));
  }

  private draw(now: number): void {
    if (!this.finish) return;
    const { sequence, show, sounds } = this.parts;
    try {
      let playing = true;
      if (!this.held) {
        const elapsed = this.last === null ? 0 : elapsedFrame(this.last, now, sounds.sounding());
        this.last = now;
        ({ time: this.time, playing } = advancePlayhead(sequence, this.time, elapsed, false));
      }
      sounds.follow(this.spans, this.time, playing && !this.held);
      show(evaluateSequence(sequence, this.time), this.time);
      if (!playing) return this.end('ended');
    } catch (error) {
      console.error(error);
      return this.end('failed');
    }
    this.ask();
  }

  private end(how: PlayEnd): void {
    const { finish } = this;
    if (!finish) return;
    this.finish = null;
    this.parts.sounds.hush();
    finish(how);
  }
}
