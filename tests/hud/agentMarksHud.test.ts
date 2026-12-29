import { describe, expect, it } from 'vitest';
import type { AgentMark } from '../../src/gameView/agentMarks';
import { agentMarkPaint, AGENT_MARK_LAYER_CLASS } from '../../src/hud/agentMarksHud';

const worker: AgentMark = {
  id: 'awa',
  name: 'Awa',
  icon: 'leaf',
  color: [0.42, 0.72, 0.28],
  open: false,
  action: 'Cueillette',
  detail: 'vers le gisement',
};

describe('agent marks hud', () => {
  it('lets pointer events pass through the chip layer', () => {
    expect(AGENT_MARK_LAYER_CLASS).toContain('pointer-events-none');
    expect(agentMarkPaint(worker, { x: 120, y: 80 }).className).toContain('pointer-events-none');
  });

  it('paints a job icon chip, then a name-and-action card when the mark is open', () => {
    const chip = agentMarkPaint(worker, { x: 120, y: 80 });
    expect(chip.hidden).toBe(false);
    expect(chip.mode).toBe('chip');
    expect(chip.icon).toBe('leaf');
    expect(chip.left).toBe(120);
    expect(chip.top).toBe(80);

    const card = agentMarkPaint({ ...worker, open: true }, { x: 120, y: 80 });
    expect(card.mode).toBe('card');
    expect(card.name).toBe('Awa');
    expect(card.action).toBe('Cueillette');
    expect(card.detail).toBe('vers le gisement');
  });

  it('hides a mark without a screen anchor, and keeps a single open card', () => {
    expect(agentMarkPaint(worker, null).hidden).toBe(true);
    const idleCard = agentMarkPaint(
      {
        id: 'sami',
        name: 'Sami',
        icon: null,
        color: null,
        open: true,
        action: 'Camp',
        detail: 'au camp',
      },
      { x: 40, y: 50 }
    );
    expect(idleCard.mode).toBe('card');
    expect(idleCard.icon).toBeNull();
  });
});
