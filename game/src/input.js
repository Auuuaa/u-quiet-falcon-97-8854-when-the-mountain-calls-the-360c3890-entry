// Keyboard input, one action per keypress. A turn-based game: each key is one
// turn, so the queue holds a single pending action at a time.

export const ACTION = {
  UP: 'up', DOWN: 'down', LEFT: 'left', RIGHT: 'right',
  WAIT: 'wait', REST: 'rest', TORCH: 'torch', EAT: 'eat',
  BANDAGE: 'bandage', PICKAXE: 'pickaxe', CONFIRM: 'confirm', NEW: 'new',
};

const KEYMAP = {
  ArrowUp: ACTION.UP, KeyW: ACTION.UP,
  ArrowDown: ACTION.DOWN, KeyS: ACTION.DOWN,
  ArrowLeft: ACTION.LEFT, KeyA: ACTION.LEFT,
  ArrowRight: ACTION.RIGHT, KeyD: ACTION.RIGHT,
  Period: ACTION.WAIT, Space: ACTION.WAIT,
  KeyR: ACTION.REST,
  KeyT: ACTION.TORCH,
  KeyE: ACTION.EAT,
  KeyB: ACTION.BANDAGE,
  KeyU: ACTION.PICKAXE,
  Enter: ACTION.CONFIRM, NumpadEnter: ACTION.CONFIRM,
  KeyN: ACTION.NEW,
};

export function createInput() {
  const queue = [];
  window.addEventListener('keydown', (event) => {
    const action = KEYMAP[event.code];
    if (!action) return;
    event.preventDefault();
    if (queue.length < 4) queue.push(action);
  });
  return {
    take() {
      return queue.shift() ?? null;
    },
  };
}
