// input.js — one keyboard, two fighters. Player 1 plays on WASD + F/G/H,
// Player 2 on the arrows + K/L/period. Keys are tracked as held / just-pressed
// so a tap and a hold mean different things (tap to attack, hold to block).

export const P1_KEYS = {
  left: 'KeyA', right: 'KeyD', jump: 'KeyW', down: 'KeyS',
  light: 'KeyF', heavy: 'KeyG', special: 'KeyH', uppercut: 'KeyG',
};
export const P2_KEYS = {
  left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', down: 'ArrowDown',
  light: 'KeyK', heavy: 'KeyL', special: 'Period', uppercut: 'KeyL',
};

export function createInput() {
  const input = {
    held: new Set(),
    pressed: new Set(), // codes pressed since the last consume
    lastTap: {}, // code -> frame of last press, for double-tap dash
    prevTap: {}, // code -> frame of the tap before that
    frame: 0,
  };
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    if (!e.repeat) {
      // Keep the previous tap so a quick second tap reads as a dash.
      if (input.lastTap[e.code] !== undefined) input.prevTap[e.code] = input.lastTap[e.code];
      input.pressed.add(e.code);
      input.lastTap[e.code] = input.frame;
    }
    input.held.add(e.code);
  });
  window.addEventListener('keyup', (e) => input.held.delete(e.code));
  window.addEventListener('blur', () => { input.held.clear(); input.pressed.clear(); });
  return input;
}

/** Per-player intent for this frame: movement plus edge-triggered buttons. */
export function readPlayerInput(input, keys) {
  const wasPressed = (code) => input.pressed.has(code);
  const intent = {
    left: input.held.has(keys.left),
    right: input.held.has(keys.right),
    jump: wasPressed(keys.jump),
    down: input.held.has(keys.down),
    block: input.held.has(keys.down),
    light: wasPressed(keys.light),
    heavy: wasPressed(keys.heavy),
    special: wasPressed(keys.special),
    // Hold Up and press Heavy for the rising uppercut.
    uppercut: wasPressed(keys.heavy) && input.held.has(keys.jump),
    // Double-tap a direction within 16 frames to dash.
    dashLeft: wasPressed(keys.left) && input.frame - (input.prevTap[keys.left] ?? -999) < 16,
    dashRight: wasPressed(keys.right) && input.frame - (input.prevTap[keys.right] ?? -999) < 16,
  };
  return intent;
}

/** True once, then cleared — call after every frame's input has been read. */
export function consumePressed(input) {
  input.pressed.clear();
  input.frame++;
}

export function anyKeyPressed(input) {
  return input.pressed.size > 0;
}

export function pressedCode(input, code) {
  return input.pressed.has(code);
}
