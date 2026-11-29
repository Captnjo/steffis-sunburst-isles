/**
 * Native Fullscreen Landscape Touch Controls for Stefi's Sunburst Isles:
 * - Left half of screen: Invisible dynamic Floating Round Analog Thumbstick
 *   - Spawns centered wherever the left thumb touches down; stays strictly stationary while held; disappears on lift
 *   - Gentle tilt = precise walk; outer-ring push = automatic sprint (Outer-Ring Sprint)
 *   - Push downward = crouch (no separate crouch button clutter)
 * - Right side overlay: Ultra-light translucent Ghost Radial Thumb-Arc
 *   - Primary Jump anchor + Spin & Context Run/Carry/Solar-Fire arranged along the natural thumb sweep
 *   - Large forgiving invisible hit-boxes (> visible pixel outlines)
 *   - Very light idle opacity (0.34 default, customizable 0.15..0.85) brightening crisply on press
 * - Direct canvas taps still handle Reserve Box drop, Overworld navigation, and Pause/Title screens.
 */

import { VIEWPORT } from './constants.js';

const TOUCH_PREFS_KEY = 'steffis_sunburst_isles_touch_v4';

function detectCoarsePointer() {
  return (
    typeof window !== 'undefined' &&
    Boolean(
      window.matchMedia?.('(pointer: coarse)')?.matches ||
        'ontouchstart' in window ||
        (navigator?.maxTouchPoints ?? 0) > 0,
    )
  );
}

function createDefaultPrefs(isTouchDevice) {
  return {
    mode: 'auto', // 'auto' | 'on' | 'off'
    scale: 1,
    opacity: 0.54,
    autoRun: Boolean(isTouchDevice),
    rightX: 0,
    rightY: 0,
  };
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function loadTouchPrefs(isTouchDevice) {
  const defaults = createDefaultPrefs(isTouchDevice);
  try {
    const raw = window.localStorage.getItem(TOUCH_PREFS_KEY);
    if (!raw) return defaults;
    const p = JSON.parse(raw);
    const mode = p?.mode === 'on' || p?.mode === 'off' || p?.mode === 'auto' ? p.mode : 'auto';
    return {
      mode,
      scale: clamp(Number(p?.scale) || 1, 0.75, 1.35),
      opacity: clamp(Number(p?.opacity) || 0.54, 0.15, 0.9),
      autoRun: p?.autoRun !== undefined ? Boolean(p.autoRun) : defaults.autoRun,
      rightX: clamp(Number(p?.rightX) || 0, -140, 140),
      rightY: clamp(Number(p?.rightY) || 0, -180, 80),
    };
  } catch {
    return defaults;
  }
}

function saveTouchPrefs(prefs) {
  try {
    window.localStorage.setItem(TOUCH_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage errors
  }
}

export function createTouchControls({
  input,
  canvas,
  onFirstInteraction,
  onPauseIfPlaying,
  getGameState,
  isModalOpen,
  onPauseOptionTap,
  onOverworldTap,
  onModeChange,
}) {
  const root = document.getElementById('touch-controls');
  const moveZone = document.getElementById('touch-move-zone');
  const stickBase = document.getElementById('touch-stick-base');
  const stickKnob = document.getElementById('touch-stick-knob');
  const rightCluster = document.getElementById('touch-right-cluster');
  const editorEl = document.getElementById('touch-editor');
  const sizeRange = document.getElementById('pad-size-range');
  const opacityRange = document.getElementById('pad-opacity-range');
  const autoRunToggle = document.getElementById('pad-autorun-toggle');
  const resetBtn = document.getElementById('pad-reset-btn');
  const doneBtn = document.getElementById('pad-done-btn');
  const runBtnEl = root?.querySelector('[data-action="run"]');
  const rotateHint = document.getElementById('rotate-hint');
  const rotateDismiss = document.getElementById('rotate-hint-dismiss');

  const isCoarsePointer = detectCoarsePointer();

  if (!root || !input) {
    return {
      isVisible: () => false,
      getMode: () => 'auto',
      setMode: () => {},
      setVisible: () => {},
      openEditor: () => {},
      closeEditor: () => {},
      isEditing: () => false,
      syncVisibility: () => {},
      destroy: () => {},
    };
  }

  let prefs = loadTouchPrefs(isCoarsePointer);
  let editing = false;
  let rotateDismissed = false;
  try {
    rotateDismissed = window.sessionStorage?.getItem('kip_rotate_dismissed') === '1';
  } catch {
    rotateDismissed = false;
  }

  // Dynamic floating analog stick state
  let stickPointerId = null;
  let stickOriginX = 0;
  let stickOriginY = 0;
  let activeMoveDir = null; // 'left' | 'right' | null
  let stickDownHeld = false;
  let stickSprintActive = false;

  // Multi-touch right radial arc state
  const actionPointers = new Map(); // pointerId -> { action, el }
  let dragState = null;

  function computeShouldShow() {
    if (editing) return true;
    if (isModalOpen?.()) return false;
    const st = getGameState?.();
    // Only overlay touch controls during active gameplay (Overworld/menus use direct taps!)
    if (st && st !== 'playing') {
      return false;
    }
    if (prefs.mode === 'on') return true;
    if (prefs.mode === 'off') return false;
    return Boolean(isCoarsePointer);
  }

  let visible = computeShouldShow();

  function syncRotateHint() {
    if (!rotateHint) return;
    const isPortrait = window.innerHeight > window.innerWidth;
    const show =
      Boolean(isCoarsePointer) &&
      isPortrait &&
      !rotateDismissed &&
      !editing &&
      !isModalOpen?.();
    rotateHint.hidden = !show;
  }

  function applyPrefsToDom() {
    const docStyle = document.documentElement.style;
    docStyle.setProperty('--pad-scale', String(prefs.scale));
    docStyle.setProperty('--pad-opacity', String(prefs.opacity));
    docStyle.setProperty('--right-x', `${Math.round(prefs.rightX)}px`);
    docStyle.setProperty('--right-y', `${Math.round(prefs.rightY)}px`);

    if (sizeRange) sizeRange.value = String(prefs.scale);
    if (opacityRange) opacityRange.value = String(prefs.opacity);
    if (autoRunToggle) autoRunToggle.checked = prefs.autoRun;
    if (runBtnEl) {
      runBtnEl.classList.toggle('is-autorun', prefs.autoRun);
      runBtnEl.setAttribute('aria-pressed', String(prefs.autoRun));
    }
  }

  function syncRunState() {
    if (!visible) return;
    const manuallyHeld = Array.from(actionPointers.values()).some((e) => e.action === 'run');
    if (manuallyHeld || (prefs.autoRun && stickSprintActive && activeMoveDir !== null)) {
      input.press('run');
    } else {
      input.release('run');
    }
  }

  function setMoveDir(nextDir) {
    if (nextDir === activeMoveDir) return;
    if (activeMoveDir) {
      input.release(activeMoveDir);
    }
    activeMoveDir = nextDir;
    if (activeMoveDir) {
      input.press(activeMoveDir);
    }
  }

  function setStickDown(nextDown) {
    if (nextDown === stickDownHeld) return;
    stickDownHeld = nextDown;
    if (stickDownHeld) {
      input.press('down');
    } else {
      input.release('down');
    }
  }

  function updateStickVisual(knobX, knobY) {
    if (!stickBase || !stickKnob) return;
    stickBase.style.left = `${Math.round(stickOriginX)}px`;
    stickBase.style.top = `${Math.round(stickOriginY)}px`;
    stickKnob.style.transform = `translate(${Math.round(knobX)}px, ${Math.round(knobY)}px)`;
    stickBase.classList.toggle('dir-left', activeMoveDir === 'left');
    stickBase.classList.toggle('dir-right', activeMoveDir === 'right');
    stickBase.classList.toggle('dir-down', stickDownHeld);
    stickBase.classList.toggle('is-sprinting', Boolean(prefs.autoRun && stickSprintActive && activeMoveDir));
  }

  function resetStick() {
    stickPointerId = null;
    stickSprintActive = false;
    setMoveDir(null);
    setStickDown(false);
    syncRunState();
    if (stickBase) {
      stickBase.classList.remove('is-visible', 'dir-left', 'dir-right', 'dir-down', 'is-sprinting');
    }
    if (stickKnob) {
      stickKnob.style.transform = 'translate(0px, 0px)';
    }
  }

  function processStickPoint(clientX, clientY) {
    const outerR = 46 * prefs.scale;
    const knobMaxR = 30 * prefs.scale;
    const deadR = 10 * prefs.scale;

    // Base stays strictly stationary at its touchdown anchor while held;
    // only the thumb knob moves freely (clamped cleanly inside the round ring).
    const dx = clientX - stickOriginX;
    const dy = clientY - stickOriginY;
    const dist = Math.hypot(dx, dy);

    const clampedDist = Math.min(dist, knobMaxR);
    const knobX = dist > 0.001 ? (dx / dist) * clampedDist : 0;
    const knobY = dist > 0.001 ? (dy / dist) * clampedDist : 0;

    const absDx = Math.abs(dx);
    const nextDir = absDx > deadR ? (dx < 0 ? 'left' : 'right') : null;
    const horizRatio = Math.min(1, absDx / Math.max(1, outerR));
    stickSprintActive = Boolean(nextDir && horizRatio >= 0.54);

    // Downward push triggers crouch when clearly aimed down
    const crouchThreshold = Math.max(24 * prefs.scale, absDx * 1.15);
    const nextDown = dy > crouchThreshold;

    setMoveDir(nextDir);
    setStickDown(nextDown);
    syncRunState();
    updateStickVisual(knobX, knobY);
  }

  function releaseActionPointer(pointerId) {
    const entry = actionPointers.get(pointerId);
    if (!entry) return;
    actionPointers.delete(pointerId);
    entry.el.classList.remove('is-active');

    let stillHeld = false;
    for (const other of actionPointers.values()) {
      if (other.action === entry.action) {
        stillHeld = true;
        break;
      }
    }
    if (!stillHeld) {
      if (entry.action === 'run') {
        syncRunState();
        input.release('fire');
      } else {
        input.release(entry.action);
      }
      if (entry.action === 'jump') {
        input.release('confirm');
      }
    }
  }

  function releaseAllInputs() {
    resetStick();
    for (const pid of Array.from(actionPointers.keys())) {
      releaseActionPointer(pid);
    }
    input.release('run');
    input.release('fire');
    input.release('down');
  }

  function syncBodyClass() {
    const nextVisible = computeShouldShow();
    if (visible && !nextVisible) {
      releaseAllInputs();
    }
    visible = nextVisible;
    document.body.classList.toggle('has-touch-pad', visible);
    document.body.classList.toggle('is-editing-pad', editing && visible);
    root.hidden = !visible;
    if (editorEl) editorEl.hidden = !editing;
    if (editing && stickBase) {
      // Show a preview ghost stick on the lower-left while customizing layout
      stickOriginX = Math.max(84, window.innerWidth * 0.16);
      stickOriginY = Math.max(110, window.innerHeight - 92);
      stickBase.style.left = `${Math.round(stickOriginX)}px`;
      stickBase.style.top = `${Math.round(stickOriginY)}px`;
      stickBase.classList.add('is-visible');
    } else if (!editing && stickPointerId === null && stickBase) {
      stickBase.classList.remove('is-visible');
    }
    syncRotateHint();
  }

  // Dynamic Floating Analog Stick events across entire left half of viewport
  function onStickDown(e) {
    if (editing) return;
    e.preventDefault();
    onFirstInteraction?.();
    if (stickPointerId !== null) return;
    stickPointerId = e.pointerId;
    moveZone.setPointerCapture?.(e.pointerId);

    const pad = 48 * prefs.scale;
    stickOriginX = clamp(e.clientX, pad, Math.max(pad + 10, window.innerWidth * 0.52));
    stickOriginY = clamp(e.clientY, 56, Math.max(66, window.innerHeight - pad));

    if (stickBase) {
      stickBase.classList.add('is-visible');
    }
    processStickPoint(e.clientX, e.clientY);
  }

  function onStickMove(e) {
    if (editing || e.pointerId !== stickPointerId) return;
    e.preventDefault();
    processStickPoint(e.clientX, e.clientY);
  }

  function onStickUp(e) {
    if (e.pointerId !== stickPointerId) return;
    e.preventDefault();
    resetStick();
  }

  if (moveZone) {
    moveZone.addEventListener('pointerdown', onStickDown);
    moveZone.addEventListener('pointermove', onStickMove);
    moveZone.addEventListener('pointerup', onStickUp);
    moveZone.addEventListener('pointercancel', onStickUp);
    moveZone.addEventListener('lostpointercapture', onStickUp);
  }

  // Independent multi-touch right-side ghost radial arc buttons (Jump, Spin, Run/Carry/Fire)
  const actionButtons = Array.from(root.querySelectorAll('[data-action]'));

  for (const btn of actionButtons) {
    const action = btn.getAttribute('data-action');
    btn.addEventListener('pointerdown', (e) => {
      if (editing) return;
      e.preventDefault();
      onFirstInteraction?.();
      btn.setPointerCapture?.(e.pointerId);
      btn.classList.add('is-active');

      actionPointers.set(e.pointerId, { action, el: btn });
      input.press(action);
      if (action === 'run') {
        input.press('fire');
      }
      if (action === 'jump') {
        const st = getGameState?.();
        if (st && st !== 'playing') {
          input.press('confirm');
        }
      }
    });

    const onEnd = (e) => {
      if (editing) return;
      e.preventDefault();
      releaseActionPointer(e.pointerId);
    };
    btn.addEventListener('pointerup', onEnd);
    btn.addEventListener('pointercancel', onEnd);
    btn.addEventListener('lostpointercapture', onEnd);
  }

  // Drag-to-reposition for Right Action Arc while in Customize Layout mode
  if (rightCluster) {
    rightCluster.addEventListener('pointerdown', (e) => {
      if (!editing) return;
      e.preventDefault();
      e.stopPropagation();
      rightCluster.setPointerCapture?.(e.pointerId);
      dragState = {
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        origX: prefs.rightX,
        origY: prefs.rightY,
      };
    });
    rightCluster.addEventListener('pointermove', (e) => {
      if (!editing || !dragState || dragState.pointerId !== e.pointerId) return;
      e.preventDefault();
      prefs.rightX = clamp(dragState.origX + (e.clientX - dragState.startX), -140, 140);
      prefs.rightY = clamp(dragState.origY + (e.clientY - dragState.startY), -180, 80);
      applyPrefsToDom();
    });
    const finishDrag = (e) => {
      if (!dragState || dragState.pointerId !== e.pointerId) return;
      dragState = null;
      saveTouchPrefs(prefs);
    };
    rightCluster.addEventListener('pointerup', finishDrag);
    rightCluster.addEventListener('pointercancel', finishDrag);
  }

  function setEditing(next) {
    editing = Boolean(next);
    if (editing) {
      if (prefs.mode === 'off') {
        prefs.mode = 'on';
        saveTouchPrefs(prefs);
        onModeChange?.(prefs.mode);
      }
      releaseAllInputs();
      onPauseIfPlaying?.();
    } else {
      saveTouchPrefs(prefs);
    }
    syncBodyClass();
  }

  doneBtn?.addEventListener('click', () => {
    setEditing(false);
    doneBtn.blur();
  });

  resetBtn?.addEventListener('click', () => {
    const keepMode = prefs.mode;
    prefs = { ...createDefaultPrefs(isCoarsePointer), mode: keepMode };
    applyPrefsToDom();
    saveTouchPrefs(prefs);
    resetBtn.blur();
  });

  sizeRange?.addEventListener('input', () => {
    prefs.scale = clamp(Number(sizeRange.value) || 1, 0.75, 1.35);
    applyPrefsToDom();
    saveTouchPrefs(prefs);
  });

  opacityRange?.addEventListener('input', () => {
    prefs.opacity = clamp(Number(opacityRange.value) || 0.54, 0.15, 0.9);
    applyPrefsToDom();
    saveTouchPrefs(prefs);
  });

  autoRunToggle?.addEventListener('change', () => {
    prefs.autoRun = Boolean(autoRunToggle.checked);
    applyPrefsToDom();
    saveTouchPrefs(prefs);
    syncRunState();
  });

  rotateDismiss?.addEventListener('click', () => {
    rotateDismissed = true;
    try {
      window.sessionStorage?.setItem('kip_rotate_dismissed', '1');
    } catch {
      // Ignore
    }
    syncRotateHint();
  });

  // Direct Canvas Taps:
  // - Playing: tap top-center Reserve Item Box (within ±22px of center, gy 2..36) to drop Reserve Item!
  // - Overworld: tap stage nodes, world arrows, world dots, or play banner!
  // - Paused: tap pause menu rows!
  // - Title / Clear / GameOver / Victory: tap anywhere to advance!
  function onCanvasPointerDown(e) {
    if (editing || isModalOpen?.()) return;
    onFirstInteraction?.();
    const st = getGameState?.();
    if (!st || !canvas) return;

    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const gx = ((e.clientX - rect.left) / rect.width) * VIEWPORT.width;
    const gy = ((e.clientY - rect.top) / rect.height) * VIEWPORT.height;

    if (st === 'playing') {
      if (Math.abs(gx - VIEWPORT.width / 2) <= 22 && gy >= 2 && gy <= 36) {
        e.preventDefault();
        input.press('reserve');
        setTimeout(() => input.release('reserve'), 40);
      }
      return;
    }

    if (st === 'overworld') {
      e.preventDefault();
      onOverworldTap?.(gx, gy);
      return;
    }

    if (st === 'paused' && onPauseOptionTap) {
      if (Math.abs(gx - VIEWPORT.width / 2) <= 112) {
        const row = Math.floor((gy - (VIEWPORT.height / 2 - 32)) / 20);
        if (row >= 0 && row <= 3) {
          e.preventDefault();
          onPauseOptionTap(row);
        }
      }
      return;
    }

    if (st === 'title' || st === 'level_clear' || st === 'game_over' || st === 'victory') {
      e.preventDefault();
      input.press('confirm');
      setTimeout(() => input.release('confirm'), 40);
    }
  }

  if (canvas) {
    canvas.addEventListener('pointerdown', onCanvasPointerDown);
  }

  root.addEventListener('contextmenu', (e) => e.preventDefault());
  window.addEventListener('blur', releaseAllInputs);
  window.addEventListener('resize', syncRotateHint);
  window.addEventListener('orientationchange', syncRotateHint);

  applyPrefsToDom();
  syncBodyClass();

  return {
    isVisible: () => visible,
    getMode: () => prefs.mode,
    setMode(nextMode) {
      if (nextMode !== 'auto' && nextMode !== 'on' && nextMode !== 'off') return;
      prefs.mode = nextMode;
      if (nextMode === 'off') {
        editing = false;
      }
      saveTouchPrefs(prefs);
      syncBodyClass();
      onModeChange?.(prefs.mode);
    },
    setVisible(next) {
      this.setMode(next ? 'on' : 'off');
    },
    openEditor() {
      setEditing(true);
    },
    closeEditor() {
      setEditing(false);
    },
    isEditing: () => editing,
    syncVisibility() {
      syncBodyClass();
    },
    destroy() {
      releaseAllInputs();
      if (canvas) canvas.removeEventListener('pointerdown', onCanvasPointerDown);
      window.removeEventListener('blur', releaseAllInputs);
      window.removeEventListener('resize', syncRotateHint);
      window.removeEventListener('orientationchange', syncRotateHint);
    },
  };
}
