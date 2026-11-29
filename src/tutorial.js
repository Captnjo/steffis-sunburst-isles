/**
 * Standalone First-Time Interactive Tutorial for Stefi's Sunburst Isles.
 *
 * Zero dependencies, 100% ES module, headless/Node-safe.
 * Guides new players through 5 hands-on gameplay steps with separate touch and
 * keyboard hints, persisting completion in localStorage under
 * `TUTORIAL_STORAGE_KEY`.
 */

export const TUTORIAL_STORAGE_KEY = 'stefi_tutorial_done_v1';

const CELEBRATION_DURATION = 0.45;
const STYLE_ID = 'stefi-tutorial-styles';

function finiteOrZero(value) {
  const num = Number(value);
  return Number.isFinite(num) ? num : 0;
}

function getWorldItemCount(world) {
  return Array.isArray(world?.items) ? world.items.length : 0;
}

function resolveStorage(explicitStorage) {
  if (explicitStorage) return explicitStorage;
  try {
    if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
      return globalThis.localStorage;
    }
  } catch {
    // Ignore restricted/private storage access errors
  }
  return null;
}

function readCompletedFlag(storage) {
  if (!storage || typeof storage.getItem !== 'function') return false;
  try {
    const raw = storage.getItem(TUTORIAL_STORAGE_KEY);
    return raw === '1' || raw === 'true';
  } catch {
    return false;
  }
}

function writeCompletedFlag(storage, completed) {
  if (!storage) return;
  try {
    if (completed) {
      if (typeof storage.setItem === 'function') {
        storage.setItem(TUTORIAL_STORAGE_KEY, '1');
      }
    } else if (typeof storage.removeItem === 'function') {
      storage.removeItem(TUTORIAL_STORAGE_KEY);
    } else if (typeof storage.setItem === 'function') {
      storage.setItem(TUTORIAL_STORAGE_KEY, '0');
    }
  } catch {
    // Ignore quota or private-mode errors
  }
}

export const TUTORIAL_STEPS = Object.freeze([
  Object.freeze({
    id: 'move',
    title: 'MOVE & SPRINT',
    touchHint: 'Touch left side to spawn the round stick — push the outer ring to sprint!',
    keyboardHint: 'Press ← → or A D to walk — hold X or Shift to sprint!',
  }),
  Object.freeze({
    id: 'jump',
    title: 'JUMP HIGHER',
    touchHint: 'Tap the big Jump button — hold longer to leap higher!',
    keyboardHint: 'Press Z or Space — hold longer for a higher jump!',
  }),
  Object.freeze({
    id: 'blocks',
    title: 'COINS & POWER-UPS',
    touchHint: 'Grab Sun Coins and bump ? Blocks from below for Power-Ups!',
    keyboardHint: 'Grab Sun Coins and bump ? Blocks from below for Power-Ups!',
  }),
  Object.freeze({
    id: 'action',
    title: 'STOMP OR SPIN JUMP',
    touchHint: 'Stomp foes from above, or tap ↻ Spin Jump to crush spiky ones!',
    keyboardHint: 'Stomp foes from above, or press C to Spin Jump spiky ones!',
  }),
  Object.freeze({
    id: 'goal',
    title: 'REACH THE SHRINE',
    touchHint: 'Light the Lantern checkpoint & leap through the golden Torii Shrine!',
    keyboardHint: 'Light the Lantern checkpoint & leap through the golden Torii Shrine!',
  }),
]);

function isStepComplete(stepId, player, world, baseline) {
  switch (stepId) {
    case 'move':
      return Math.abs(finiteOrZero(player.x) - baseline.startX) >= 48;
    case 'jump':
      return !player.onGround && finiteOrZero(player.vy) < -110;
    case 'blocks':
      return (
        finiteOrZero(player.coins) > baseline.startCoins ||
        finiteOrZero(player.power) > baseline.startPower ||
        getWorldItemCount(world) > baseline.startItems
      );
    case 'action':
      return (
        Boolean(player.spinning) ||
        finiteOrZero(player.score) >= baseline.startScore + 100
      );
    case 'goal':
      return (
        Boolean(world?.checkpointReached || world?.goalReached) ||
        Math.abs(finiteOrZero(player.x) - baseline.startX) >= 420
      );
    default:
      return false;
  }
}

export function createTutorialController({ isTouchDevice = false, storage } = {}) {
  const backingStorage = resolveStorage(storage);
  let touchMode = Boolean(isTouchDevice);
  let completed = readCompletedFlag(backingStorage);
  let active = false;
  let stepIndex = completed ? TUTORIAL_STEPS.length : 0;
  let baseline = null;
  let celebrateTimer = 0;

  function latchBaseline(player, world) {
    baseline = {
      startX: finiteOrZero(player.x),
      startCoins: finiteOrZero(player.coins),
      startPower: finiteOrZero(player.power),
      startScore: finiteOrZero(player.score),
      startItems: getWorldItemCount(world),
    };
  }

  function isActive() {
    return active && !completed && stepIndex < TUTORIAL_STEPS.length;
  }

  function isCompleted() {
    return completed;
  }

  function start({ force = false } = {}) {
    if (completed && !force) {
      return false;
    }
    if (force) {
      completed = false;
      stepIndex = 0;
      baseline = null;
      celebrateTimer = 0;
      active = true;
      return true;
    }
    if (!active) {
      stepIndex = 0;
      baseline = null;
      celebrateTimer = 0;
      active = true;
    }
    return true;
  }

  function skip() {
    active = false;
    completed = true;
    baseline = null;
    celebrateTimer = 0;
    writeCompletedFlag(backingStorage, true);
    return true;
  }

  function finish() {
    active = false;
    completed = true;
    stepIndex = TUTORIAL_STEPS.length;
    baseline = null;
    celebrateTimer = 0;
    writeCompletedFlag(backingStorage, true);
    return true;
  }

  function reset() {
    active = false;
    completed = false;
    stepIndex = 0;
    baseline = null;
    celebrateTimer = 0;
    writeCompletedFlag(backingStorage, false);
    return true;
  }

  function getCurrentStep() {
    if (!isActive()) return null;
    return TUTORIAL_STEPS[stepIndex] || null;
  }

  function getStepIndex() {
    return stepIndex;
  }

  function getStepCount() {
    return TUTORIAL_STEPS.length;
  }

  function getHintText(touchOverride) {
    const step = getCurrentStep();
    if (!step) return '';
    const useTouch = typeof touchOverride === 'boolean' ? touchOverride : touchMode;
    return useTouch ? step.touchHint : step.keyboardHint;
  }

  function setTouchDevice(nextTouch) {
    touchMode = Boolean(nextTouch);
  }

  function getTouchDevice() {
    return touchMode;
  }

  function isCelebrating() {
    return celebrateTimer > 0;
  }

  function update(player, world, dt = 0) {
    const safeDt = Number.isFinite(dt) && dt > 0 ? dt : 0;
    if (celebrateTimer > 0) {
      celebrateTimer = Math.max(0, celebrateTimer - safeDt);
    }

    if (!isActive()) {
      return { stepped: false, completed, stepId: null };
    }

    const step = TUTORIAL_STEPS[stepIndex];
    if (!step) {
      active = false;
      completed = true;
      writeCompletedFlag(backingStorage, true);
      return { stepped: false, completed: true, stepId: null };
    }

    if (!player) {
      return { stepped: false, completed: false, stepId: step.id };
    }

    if (!baseline) {
      latchBaseline(player, world);
    }

    if (isStepComplete(step.id, player, world, baseline)) {
      const clearedStepId = step.id;
      stepIndex += 1;
      baseline = null;
      celebrateTimer = CELEBRATION_DURATION;

      if (stepIndex >= TUTORIAL_STEPS.length) {
        active = false;
        completed = true;
        writeCompletedFlag(backingStorage, true);
      }

      return {
        stepped: true,
        completed,
        stepId: clearedStepId,
      };
    }

    return {
      stepped: false,
      completed: false,
      stepId: step.id,
    };
  }

  return {
    isActive,
    isCompleted,
    start,
    skip,
    finish,
    reset,
    getCurrentStep,
    getStepIndex,
    getStepCount,
    getHintText,
    setTouchDevice,
    isTouchDevice: getTouchDevice,
    isCelebrating,
    update,
  };
}

const TUTORIAL_CSS = `
.stefi-tutorial-overlay {
  position: fixed;
  top: calc(52px + env(safe-area-inset-top, 0px));
  left: 50%;
  transform: translateX(-50%);
  z-index: 38;
  width: min(468px, calc(100vw - 24px));
  pointer-events: none;
  font-family: ui-monospace, 'SFMono-Regular', 'Menlo', 'Consolas', 'Liberation Mono', monospace;
  color: #f4f6ff;
  opacity: 0;
  transition: opacity 160ms ease, transform 160ms ease;
}

.stefi-tutorial-overlay.is-visible {
  opacity: 1;
}

.stefi-tutorial-overlay[hidden] {
  display: none !important;
}

.stefi-tutorial-banner {
  position: relative;
  pointer-events: none;
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 8px 11px 9px;
  background: rgba(25, 19, 52, 0.9);
  border: 2px solid #f7be2b;
  border-radius: 0;
  box-shadow:
    0 0 0 2px #0e091c,
    0 4px 0 2px #0e091c,
    inset 0 2px 0 rgba(255, 245, 163, 0.45);
  transition: border-color 140ms ease, background-color 140ms ease, box-shadow 140ms ease;
}

.stefi-tutorial-banner.is-step-clear {
  background: rgba(18, 52, 42, 0.94);
  border-color: #58e897;
  box-shadow:
    0 0 0 2px #0e091c,
    0 4px 0 2px #0e091c,
    0 0 18px rgba(88, 232, 151, 0.55),
    inset 0 2px 0 rgba(208, 255, 224, 0.7);
}

.stefi-tutorial-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 22px;
}

.stefi-tutorial-heading {
  display: flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
}

.stefi-tutorial-kicker {
  flex-shrink: 0;
  padding: 2px 5px;
  background: #261d4e;
  border: 1px solid #6fe8ff;
  color: #6fe8ff;
  font-size: 9px;
  font-weight: 800;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  line-height: 1;
}

.stefi-tutorial-title {
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.08em;
  color: #ffe04d;
  text-shadow: 0 2px 0 #0e091c;
  text-transform: uppercase;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.stefi-tutorial-banner.is-step-clear .stefi-tutorial-title {
  color: #9effc4;
}

.stefi-tutorial-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.stefi-tutorial-progress {
  display: flex;
  align-items: center;
  gap: 5px;
}

.stefi-tutorial-pips {
  display: inline-flex;
  align-items: center;
  gap: 3px;
}

.stefi-tutorial-pip {
  width: 7px;
  height: 7px;
  background: #352b5e;
  border: 1px solid #0e091c;
  display: inline-block;
}

.stefi-tutorial-pip.is-done {
  background: #58e897;
  box-shadow: 0 0 6px rgba(88, 232, 151, 0.5);
}

.stefi-tutorial-pip.is-current {
  background: #ffe04d;
  box-shadow: 0 0 6px rgba(255, 224, 77, 0.65);
}

.stefi-tutorial-count {
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.06em;
  color: #a9b2d8;
  font-variant-numeric: tabular-nums;
}

.stefi-tutorial-clear-tag {
  display: none;
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.1em;
  color: #58e897;
  text-shadow: 0 1px 0 #0e091c;
}

.stefi-tutorial-banner.is-step-clear .stefi-tutorial-clear-tag {
  display: inline;
}

.stefi-tutorial-actions {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.stefi-tutorial-btn {
  pointer-events: auto;
  appearance: none;
  cursor: pointer;
  padding: 3px 8px;
  font-family: inherit;
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  border-radius: 0;
  line-height: 1.2;
  transition: transform 80ms ease, background-color 100ms ease, border-color 100ms ease;
}

.stefi-tutorial-btn[hidden] {
  display: none !important;
}

.stefi-tutorial-btn:active {
  transform: translateY(1px);
}

.stefi-tutorial-skip {
  background: rgba(33, 26, 66, 0.95);
  color: #cfd6f4;
  border: 1px solid #6b5fa1;
  box-shadow: 0 2px 0 #0e091c;
}

.stefi-tutorial-skip:hover,
.stefi-tutorial-skip:focus-visible {
  background: #332866;
  border-color: #f7be2b;
  color: #fff5a3;
  outline: none;
}

.stefi-tutorial-finish {
  background: #2f9c63;
  color: #ffffff;
  border: 1px solid #9effc4;
  box-shadow: 0 2px 0 #0e091c;
}

.stefi-tutorial-finish:hover,
.stefi-tutorial-finish:focus-visible {
  background: #3cbd79;
  border-color: #ffffff;
  outline: none;
}

.stefi-tutorial-hint {
  margin: 0;
  font-size: 11px;
  line-height: 1.38;
  color: #e9efff;
  text-shadow: 0 1px 0 #0e091c;
}

@media (max-width: 520px) {
  .stefi-tutorial-overlay {
    width: calc(100vw - 18px);
  }

  .stefi-tutorial-banner {
    padding: 7px 9px 8px;
    gap: 5px;
  }

  .stefi-tutorial-kicker {
    display: none;
  }

  .stefi-tutorial-title {
    font-size: 11px;
  }

  .stefi-tutorial-hint {
    font-size: 10.5px;
  }
}
`;

function injectTutorialStyles() {
  if (typeof document === 'undefined' || !document.head) return;
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = TUTORIAL_CSS;
  document.head.appendChild(style);
}

export function createTutorialOverlay({ onSkip, onFinish } = {}) {
  const hasDom =
    typeof document !== 'undefined' &&
    typeof document.createElement === 'function' &&
    Boolean(document.body);

  if (!hasDom) {
    return {
      element: null,
      sync() {},
      flashStepComplete() {},
      hide() {},
      destroy() {},
    };
  }

  injectTutorialStyles();

  const root = document.createElement('aside');
  root.className = 'stefi-tutorial-overlay';
  root.setAttribute('role', 'status');
  root.setAttribute('aria-live', 'polite');
  root.setAttribute('aria-label', "Stefi's interactive tutorial");
  root.hidden = true;

  const banner = document.createElement('div');
  banner.className = 'stefi-tutorial-banner';

  const header = document.createElement('div');
  header.className = 'stefi-tutorial-header';

  const heading = document.createElement('div');
  heading.className = 'stefi-tutorial-heading';

  const kicker = document.createElement('span');
  kicker.className = 'stefi-tutorial-kicker';
  kicker.textContent = 'STEFI TIP';

  const titleEl = document.createElement('span');
  titleEl.className = 'stefi-tutorial-title';

  heading.appendChild(kicker);
  heading.appendChild(titleEl);

  const meta = document.createElement('div');
  meta.className = 'stefi-tutorial-meta';

  const clearTag = document.createElement('span');
  clearTag.className = 'stefi-tutorial-clear-tag';
  clearTag.textContent = '✓ NICE!';

  const progress = document.createElement('div');
  progress.className = 'stefi-tutorial-progress';

  const pipsWrap = document.createElement('span');
  pipsWrap.className = 'stefi-tutorial-pips';
  pipsWrap.setAttribute('aria-hidden', 'true');

  const pipEls = TUTORIAL_STEPS.map(() => {
    const pip = document.createElement('span');
    pip.className = 'stefi-tutorial-pip';
    pipsWrap.appendChild(pip);
    return pip;
  });

  const countEl = document.createElement('span');
  countEl.className = 'stefi-tutorial-count';

  progress.appendChild(pipsWrap);
  progress.appendChild(countEl);

  const actions = document.createElement('div');
  actions.className = 'stefi-tutorial-actions';

  const skipBtn = document.createElement('button');
  skipBtn.type = 'button';
  skipBtn.className = 'stefi-tutorial-btn stefi-tutorial-skip';
  skipBtn.textContent = 'SKIP';
  skipBtn.setAttribute('aria-label', 'Skip tutorial');

  const finishBtn = document.createElement('button');
  finishBtn.type = 'button';
  finishBtn.className = 'stefi-tutorial-btn stefi-tutorial-finish';
  finishBtn.textContent = 'GOT IT!';
  finishBtn.setAttribute('aria-label', 'Finish tutorial');
  finishBtn.hidden = true;

  actions.appendChild(skipBtn);
  actions.appendChild(finishBtn);

  meta.appendChild(clearTag);
  meta.appendChild(progress);
  meta.appendChild(actions);

  header.appendChild(heading);
  header.appendChild(meta);

  const hintEl = document.createElement('p');
  hintEl.className = 'stefi-tutorial-hint';

  banner.appendChild(header);
  banner.appendChild(hintEl);
  root.appendChild(banner);
  document.body.appendChild(root);

  let flashTimerId = null;
  let lastRenderKey = '';
  let destroyed = false;

  function handleSkipClick(event) {
    event?.stopPropagation?.();
    if (typeof onSkip === 'function') {
      onSkip();
    }
  }

  function handleFinishClick(event) {
    event?.stopPropagation?.();
    if (typeof onFinish === 'function') {
      onFinish();
    }
  }

  skipBtn.addEventListener('click', handleSkipClick);
  finishBtn.addEventListener('click', handleFinishClick);

  function hide() {
    if (destroyed) return;
    root.hidden = true;
    root.classList.remove('is-visible');
    lastRenderKey = '';
  }

  function flashStepComplete() {
    if (destroyed) return;
    if (flashTimerId !== null) {
      clearTimeout(flashTimerId);
      flashTimerId = null;
    }
    banner.classList.remove('is-step-clear');
    // Force reflow when running in a browser so consecutive flashes restart cleanly
    if (typeof banner.offsetWidth === 'number') {
      void banner.offsetWidth;
    }
    banner.classList.add('is-step-clear');
    flashTimerId = setTimeout(() => {
      flashTimerId = null;
      if (!destroyed) {
        banner.classList.remove('is-step-clear');
      }
    }, Math.round(CELEBRATION_DURATION * 1000));
  }

  function sync(controller) {
    if (destroyed) return;
    if (!controller || !controller.isActive()) {
      hide();
      return;
    }

    const step = controller.getCurrentStep();
    if (!step) {
      hide();
      return;
    }

    const index = controller.getStepIndex();
    const total = controller.getStepCount();
    const hint = controller.getHintText();
    const isLast = index >= total - 1;
    const renderKey = `${step.id}|${index}|${total}|${hint}|${isLast ? '1' : '0'}`;

    if (root.hidden || !root.classList.contains('is-visible')) {
      root.hidden = false;
      root.classList.add('is-visible');
    }

    if (renderKey === lastRenderKey) return;
    lastRenderKey = renderKey;

    titleEl.textContent = step.title;
    hintEl.textContent = hint;
    countEl.textContent = `${Math.min(index + 1, total)} / ${total}`;

    for (let i = 0; i < pipEls.length; i++) {
      pipEls[i].classList.toggle('is-done', i < index);
      pipEls[i].classList.toggle('is-current', i === index);
    }

    skipBtn.hidden = isLast;
    finishBtn.hidden = !isLast;
  }

  function destroy() {
    if (destroyed) return;
    destroyed = true;
    if (flashTimerId !== null) {
      clearTimeout(flashTimerId);
      flashTimerId = null;
    }
    skipBtn.removeEventListener('click', handleSkipClick);
    finishBtn.removeEventListener('click', handleFinishClick);
    if (root.parentNode) {
      root.parentNode.removeChild(root);
    }
  }

  return {
    element: root,
    sync,
    flashStepComplete,
    hide,
    destroy,
  };
}
