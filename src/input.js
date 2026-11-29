import { PHYSICS } from './constants.js';

const KEY_BINDINGS = {
  left: ['ArrowLeft', 'KeyA'],
  right: ['ArrowRight', 'KeyD'],
  up: ['ArrowUp', 'KeyW'],
  down: ['ArrowDown', 'KeyS'],
  jump: ['Space', 'KeyZ', 'KeyK'],
  run: ['ShiftLeft', 'ShiftRight', 'KeyX', 'KeyJ'],
  fire: ['KeyF', 'KeyX', 'KeyJ', 'ShiftLeft', 'ShiftRight'],
  spin: ['KeyC', 'KeyL'],
  reserve: ['Tab', 'Enter'],
  confirm: ['Enter', 'Space', 'KeyZ'],
  pause: ['KeyP', 'Escape'],
  mute: ['KeyM'],
  quit: ['KeyQ'],
  restart: ['KeyR'],
  speedDown: ['BracketLeft', 'Minus'],
  speedUp: ['BracketRight', 'Equal'],
};

const PREVENT_DEFAULT_CODES = new Set([
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'Space',
  'Tab',
]);

export function createInput(target = typeof window !== 'undefined' ? window : null) {
  const actions = Object.keys(KEY_BINDINGS);
  const codeToActions = new Map();

  for (const action of actions) {
    for (const code of KEY_BINDINGS[action]) {
      if (!codeToActions.has(code)) {
        codeToActions.set(code, []);
      }
      codeToActions.get(code).push(action);
    }
  }

  const heldCodes = new Set();
  const held = {};
  const justPressed = {};
  for (const action of actions) {
    held[action] = false;
    justPressed[action] = false;
  }

  const input = {
    held,
    justPressed,
    jumpBuffer: 0,
    spinBuffer: 0,
    anyKeyPressed: false,

    consumeJumpBuffer() {
      this.jumpBuffer = 0;
    },

    consumeSpinBuffer() {
      this.spinBuffer = 0;
    },

    press(action) {
      if (!(action in held)) return;
      if (!held[action]) {
        justPressed[action] = true;
        if (action === 'jump') {
          this.jumpBuffer = PHYSICS.JUMP_BUFFER;
        }
        if (action === 'spin') {
          this.spinBuffer = PHYSICS.JUMP_BUFFER;
        }
      }
      held[action] = true;
      this.anyKeyPressed = true;
    },

    release(action) {
      if (!(action in held)) return;
      held[action] = false;
    },

    update(dt = 1 / 60) {
      for (const action of actions) {
        justPressed[action] = false;
      }
      this.anyKeyPressed = false;
      if (this.jumpBuffer > 0) {
        this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);
      }
      if (this.spinBuffer > 0) {
        this.spinBuffer = Math.max(0, this.spinBuffer - dt);
      }
    },

    reset() {
      heldCodes.clear();
      for (const action of actions) {
        held[action] = false;
        justPressed[action] = false;
      }
      this.jumpBuffer = 0;
      this.spinBuffer = 0;
      this.anyKeyPressed = false;
    },

    destroy() {
      if (!target || typeof target.removeEventListener !== 'function') return;
      target.removeEventListener('keydown', onKeyDown);
      target.removeEventListener('keyup', onKeyUp);
      target.removeEventListener('blur', onBlur);
    },
  };

  function recomputeHeld(action) {
    const codes = KEY_BINDINGS[action];
    for (let i = 0; i < codes.length; i++) {
      if (heldCodes.has(codes[i])) {
        held[action] = true;
        return;
      }
    }
    held[action] = false;
  }

  function onKeyDown(e) {
    const code = e.code;
    if (PREVENT_DEFAULT_CODES.has(code)) {
      e.preventDefault();
    }
    if (e.repeat) return;

    heldCodes.add(code);
    input.anyKeyPressed = true;

    const mapped = codeToActions.get(code);
    if (!mapped) return;

    for (let i = 0; i < mapped.length; i++) {
      const action = mapped[i];
      if (!held[action]) {
        justPressed[action] = true;
        if (action === 'jump') {
          input.jumpBuffer = PHYSICS.JUMP_BUFFER;
        }
        if (action === 'spin') {
          input.spinBuffer = PHYSICS.JUMP_BUFFER;
        }
      }
      held[action] = true;
    }
  }

  function onKeyUp(e) {
    const code = e.code;
    heldCodes.delete(code);

    const mapped = codeToActions.get(code);
    if (!mapped) return;
    for (let i = 0; i < mapped.length; i++) {
      recomputeHeld(mapped[i]);
    }
  }

  function onBlur() {
    input.reset();
  }

  if (target && typeof target.addEventListener === 'function') {
    target.addEventListener('keydown', onKeyDown);
    target.addEventListener('keyup', onKeyUp);
    target.addEventListener('blur', onBlur);
  }

  return input;
}
