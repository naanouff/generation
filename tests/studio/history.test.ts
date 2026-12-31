import { describe, expect, it } from 'vitest';
import { createHistory, pushHistory, redoHistory, undoHistory } from '../../src/cinematic/history';

describe('edit history', () => {
  it('undoes then redoes a change', () => {
    const edited = pushHistory(createHistory('a'), 'b');
    const undone = undoHistory(edited);
    expect(undone.present).toBe('a');
    expect(redoHistory(undone).present).toBe('b');
  });

  it('forgets the redo branch after a new change', () => {
    const undone = undoHistory(pushHistory(createHistory('a'), 'b'));
    const branched = pushHistory(undone, 'c');
    expect(redoHistory(branched).present).toBe('c');
  });

  it('stays put when there is nothing to undo', () => {
    const history = createHistory('a');
    expect(undoHistory(history)).toBe(history);
  });

  it('keeps at most a hundred past states', () => {
    let history = createHistory(0);
    for (let step = 1; step <= 150; step += 1) history = pushHistory(history, step);
    expect(history.past).toHaveLength(100);
  });

  it('marks the saved state', () => {
    const history = pushHistory(createHistory('a'), 'b');
    expect(history.present === history.saved).toBe(false);
    expect(createHistory('a').saved).toBe('a');
  });
});
