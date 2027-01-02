import { afterEach, describe, expect, it } from 'vitest';
import { bindCameraKeys } from '../src/mocup/scene/valleyCamera';
import { wakeGameKeys } from '../src/typing';

/** Appuie sur une touche dans un élément, et dit ce que la caméra en a fait. */
function press(code: string, tagName: string): { stopped: boolean; moves: boolean } {
  const page = new EventTarget();
  const keys = bindCameraKeys(page as Window);
  const event = Object.assign(new Event('keydown', { cancelable: true }), { code });
  Object.defineProperty(event, 'target', { value: { tagName } });
  page.dispatchEvent(event);
  const { ahead, side, turn } = keys();
  return { stopped: event.defaultPrevented, moves: [ahead, side, turn].some((share) => share !== 0) };
}

describe('the keys of the camera', () => {
  afterEach(() => wakeGameKeys(true));

  it('leaves every letter to the field one is writing in', () => {
    for (const field of ['TEXTAREA', 'INPUT', 'SELECT'])
      for (const code of ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'ArrowLeft', 'Home']) expect(press(code, field), `${field} ${code}`).toEqual({ stopped: false, moves: false });
  });

  it('moves the view from anywhere else', () => {
    expect(press('KeyE', 'BODY')).toEqual({ stopped: true, moves: true });
  });

  it('leaves the arrows to the menu while the game is not on screen', () => {
    wakeGameKeys(false);
    expect(press('ArrowDown', 'BUTTON')).toEqual({ stopped: false, moves: false });
  });
});
