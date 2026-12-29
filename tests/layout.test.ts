import { describe, expect, it } from 'vitest';
import { CAMP } from '../src/mocup/layout';

describe('camp budget', () => {
  it('keeps two or three shelter spots and starts with a woman and a man', () => {
    expect(CAMP.shelters.length).toBeGreaterThanOrEqual(2);
    expect(CAMP.shelters.length).toBeLessThanOrEqual(3);
    expect(CAMP.inhabitants.map((person) => person.body)).toEqual(['corps-f-adulte', 'corps-h-adulte']);
  });
});
