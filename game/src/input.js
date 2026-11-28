// Keyboard and mouse input, reduced to a small set of actions the game loop
// consumes once per frame. Keys held down are tracked so a held jump still
// works; clicks and taps count as a jump too.

export const ACTION_JUMP = 1;
export const ACTION_HIDE = 2;
export const ACTION_CONFIRM = 4;
export const ACTION_PAUSE = 8;
export const ACTION_MUTE = 16;
export const ACTION_DASH = 32;

const JUMP_KEYS = new Set(['Space', 'ArrowUp', 'KeyW']);
const HIDE_KEYS = new Set(['ArrowDown', 'KeyS']);
const DASH_KEYS = new Set(['ShiftLeft', 'ShiftRight', 'KeyD']);

export function createInput(canvas) {
  const held = new Set();
  let queued = 0;

  function press(action) {
    queued |= action;
  }

  function onKeyDown(event) {
    if (event.repeat) return;
    if (JUMP_KEYS.has(event.code)) {
      held.add('jump');
      press(ACTION_JUMP);
      event.preventDefault();
    } else if (HIDE_KEYS.has(event.code)) {
      held.add('hide');
      press(ACTION_HIDE);
      event.preventDefault();
    } else if (DASH_KEYS.has(event.code)) {
      press(ACTION_DASH);
      event.preventDefault();
    } else if (event.code === 'Enter' || event.code === 'Space') {
      press(ACTION_CONFIRM);
    } else if (event.code === 'KeyP' || event.code === 'Escape') {
      press(ACTION_PAUSE);
    } else if (event.code === 'KeyM') {
      press(ACTION_MUTE);
    } else if (event.code === 'KeyR') {
      press(ACTION_CONFIRM);
    }
  }

  function onKeyUp(event) {
    if (JUMP_KEYS.has(event.code)) held.delete('jump');
    if (HIDE_KEYS.has(event.code)) held.delete('hide');
  }

  function onPointerDown(event) {
    event.preventDefault();
    press(ACTION_JUMP | ACTION_CONFIRM);
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);

  return {
    /** Actions queued since the last call; calling this clears the queue. */
    takeActions() {
      const actions = queued;
      queued = 0;
      return actions;
    },
    isHiding() {
      return held.has('hide');
    },
    isJumpHeld() {
      return held.has('jump');
    },
  };
}
