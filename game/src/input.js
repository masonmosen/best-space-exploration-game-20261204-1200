// input.js — keyboard state for Starlight Salvage.
// Tracks which keys are held and fires one-shot presses (E, R) for the game loop.

const held = new Set();
const pressed = new Set();

const CODE_ALIASES = {
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  KeyE: 'interact',
  KeyR: 'restart',
  KeyM: 'mute',
};

export function initInput() {
  window.addEventListener('keydown', (event) => {
    const action = CODE_ALIASES[event.code];
    if (action === undefined) return;
    if (event.repeat) return;
    event.preventDefault();
    held.add(action);
    pressed.add(action);
  });
  window.addEventListener('keyup', (event) => {
    const action = CODE_ALIASES[event.code];
    if (action === undefined) return;
    held.delete(action);
  });
  window.addEventListener('blur', () => {
    held.clear();
  });
}

export function isHeld(action) {
  return held.has(action);
}

// True only on the frame the key went down; the game loop clears it each tick.
export function wasPressed(action) {
  return pressed.has(action);
}

export function endFrameInput() {
  pressed.clear();
}
