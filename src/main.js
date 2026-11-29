import {
  WIDTH,
  HEIGHT,
  VIEWPORT,
  setViewportSize,
  computeViewportForScreen,
  DT,
  TILES,
  GAME_STATES,
  POWER_STATES,
  DREAM_EFFECTS,
  SPEED_PRESETS,
  DEFAULT_SPEED_INDEX,
} from './constants.js';
import { LEVELS } from './levels/index.js';
import { audio } from './audio.js';
import { createWorld, updateWorld, setTile } from './world.js';
import { createPlayer, updatePlayer } from './player.js';
import { createEnemies, updateEnemies } from './enemies.js';
import { createRenderer } from './renderer.js';
import { renderHud } from './hud.js';
import { createOverworld } from './overworld.js';
import { createInput } from './input.js';
import { createTouchControls } from './touch.js';
import { createCamera } from './camera.js';
import { createSaveManager, DEFAULT_LIVES, SLOT_COUNT } from './save.js';
import { createAlmanacOverlay, scanGameplayEncounters } from './almanac.js';
import { createLeaderboardOverlay } from './leaderboard.js';
import { initMobileInstallGate } from './install-gate.js';
import { createColorblindController } from './colorblind.js';
import { createTutorialController, createTutorialOverlay } from './tutorial.js';
import { initAnalytics, trackEvent, getAnalyticsSnapshot } from './analytics.js';

function applySaveToOverworld(overworld, slot) {
  if (!overworld || !slot) return;
  overworld.unlockedCount = Math.max(1, slot.unlockedCount || 1);
  if (Array.isArray(overworld.cleared)) {
    for (let i = 0; i < overworld.cleared.length; i++) {
      overworld.cleared[i] = Boolean(slot.cleared?.[i]);
    }
  }
  if (Array.isArray(overworld.medallions)) {
    for (let i = 0; i < overworld.medallions.length; i++) {
      const val = Number(slot.medallions?.[i] ?? 0);
      const existing = overworld.medallions[i];
      if (typeof existing === 'number' || existing === undefined) {
        overworld.medallions[i] = val;
      } else if (Array.isArray(existing)) {
        for (let m = 0; m < existing.length; m++) {
          existing[m] = m < val;
        }
      }
    }
  }
}

function initGame() {
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {
        // Ignore SW registration failure on unsupported/non-HTTPS contexts
      });
    });
  }

  const installGate = initMobileInstallGate();
  if (installGate.gated) {
    return;
  }

  const canvas = document.getElementById('game-canvas');
  if (!canvas) return;
  const canvasStage = canvas.closest('.canvas-stage') || document.querySelector('.canvas-stage');

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  function syncCanvasViewport() {
    const vp = computeViewportForScreen(window.innerWidth, window.innerHeight);
    setViewportSize(vp.width, vp.height);
    if (canvas.width !== vp.width) canvas.width = vp.width;
    if (canvas.height !== vp.height) canvas.height = vp.height;
    ctx.imageSmoothingEnabled = false;
    document.documentElement.style.setProperty('--view-w', String(vp.width));
    document.documentElement.style.setProperty('--view-h', String(vp.height));
    canvasStage?.classList.toggle('is-fullbleed', Boolean(vp.fullBleed));
  }

  syncCanvasViewport();

  initAnalytics();
  trackEvent('session_start', { levels: LEVELS.length });

  const renderer = createRenderer(ctx);
  const input = createInput(window);
  const overworld = createOverworld(LEVELS);
  const saveManager = createSaveManager(LEVELS.length);
  let activeSlot = saveManager.getActiveSlot();
  applySaveToOverworld(overworld, activeSlot);

  let state = GAME_STATES.TITLE;
  let lastSyncedState = null;
  let stateTime = 0;
  let globalTime = 0;
  let gameplayTime = 0;
  let speedIndex = activeSlot.speedIndex ?? DEFAULT_SPEED_INDEX;
  const heroId = 'stefi';
  overworld.hero = heroId;
  let pauseMenuIndex = 0;
  let currentLevelIndex = 0;
  let currentLevel = null;
  let world = null;
  let player = null;
  let enemies = [];
  let camera = null;
  let checkpointActive = false;
  let levelMedallionIds = new Set();
  let bossDefeatTracked = false;
  let deathTimer = 0;
  let pendingDeath = false;
  let clearOverlayVisible = false;
  let clearOverlayTime = 0;
  let lastClearStats = null;
  let audioUnlocked = false;
  let trippyFxEnabled = true;
  let currentFps = 60;

  // Modal UI state
  let settingsOpen = false;
  let pausedBySettings = false;
  let pausedByAlmanac = false;
  let pausedByLeaderboard = false;
  let almanacOverlay = null;
  let leaderboardOverlay = null;
  let colorblind = null;
  let tutorial = null;
  let tutorialOverlay = null;
  let discoveredAlmanac = new Set(activeSlot.almanac || []);
  let savePickerOpen = false;
  let savePickerFocusIndex = saveManager.getActiveIndex();
  let saveEraseConfirmIndex = -1;

  const carryOver = {
    power: activeSlot.power ?? POWER_STATES.SMALL,
    reserveItem: activeSlot.reserveItem ?? null,
    lives: activeSlot.lives ?? DEFAULT_LIVES,
    score: activeSlot.score ?? 0,
    coins: activeSlot.coins ?? 0,
    dreamCycleIndex: 0,
  };

  function hydrateFromActiveSlot() {
    activeSlot = saveManager.getActiveSlot();
    carryOver.power = activeSlot.power ?? POWER_STATES.SMALL;
    carryOver.reserveItem = activeSlot.reserveItem ?? null;
    carryOver.lives = activeSlot.lives ?? DEFAULT_LIVES;
    carryOver.score = activeSlot.score ?? 0;
    carryOver.coins = activeSlot.coins ?? 0;
    speedIndex = activeSlot.speedIndex ?? DEFAULT_SPEED_INDEX;
    overworld.hero = heroId;
    if (world) world.hero = heroId;
    if (player) player.hero = heroId;
    discoveredAlmanac = new Set(activeSlot.almanac || []);
    almanacOverlay?.refresh?.();
    applySaveToOverworld(overworld, activeSlot);
    syncSettingsUi();
  }

  function autoSaveActiveSlot(extraPatch = {}) {
    activeSlot = saveManager.saveActiveSlot({
      unlockedCount: activeSlot.unlockedCount,
      cleared: activeSlot.cleared,
      medallions: activeSlot.medallions,
      score: carryOver.score,
      bestScore: Math.max(activeSlot.bestScore || 0, carryOver.score),
      lives: Math.max(1, carryOver.lives || DEFAULT_LIVES),
      coins: carryOver.coins,
      power: carryOver.power,
      reserveItem: carryOver.reserveItem,
      speedIndex,
      hero: heroId,
      almanac: Array.from(discoveredAlmanac),
      ...extraPatch,
    });
    return activeSlot;
  }

  function isAnyModalOpen() {
    return (
      settingsOpen ||
      savePickerOpen ||
      Boolean(almanacOverlay?.isOpen?.()) ||
      Boolean(leaderboardOverlay?.isOpen?.()) ||
      Boolean(colorblind?.isPromptOpen?.())
    );
  }

  function getMusicForCurrentState() {
    switch (state) {
      case GAME_STATES.TITLE:
        return 'title';
      case GAME_STATES.OVERWORLD:
        return 'overworld';
      case GAME_STATES.PLAYING:
      case GAME_STATES.PAUSED: {
        if (isBossActive()) return 'boss';
        return currentLevel?.theme || 'meadow';
      }
      case GAME_STATES.LEVEL_CLEAR:
        return 'clear';
      case GAME_STATES.GAME_OVER:
        return 'gameover';
      case GAME_STATES.VICTORY:
        return 'victory';
      default:
        return null;
    }
  }

  function isBossActive() {
    if (!enemies || !player) return false;
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      if (e && e.type === 'king_clackback' && e.alive !== false && !e.dead && (e.hp ?? 1) > 0) {
        const dx = Math.abs((e.x ?? 0) - player.x);
        if (dx < 420 || e.active || world?.bossArenaLocked) return true;
      }
    }
    return false;
  }

  function unlockAudioAndSyncMusic() {
    if (!audioUnlocked) {
      audioUnlocked = true;
      audio.unlock();
      const track = getMusicForCurrentState();
      if (track) audio.playMusic(track);
    }
  }

  // DOM References
  const leaderboardBtn = document.getElementById('leaderboard-btn');
  const almanacBtn = document.getElementById('almanac-btn');
  const settingsBtn = document.getElementById('settings-btn');
  const settingsModal = document.getElementById('settings-modal');
  const settingsClose = document.getElementById('settings-close');
  const settingsSlotBadge = document.getElementById('settings-slot-badge');
  const settingsPaceGroup = document.getElementById('settings-pace-group');
  const settingsColorblindGroup = document.getElementById('settings-colorblind-group');
  const settingsMuteBtn = document.getElementById('settings-mute-btn');
  const settingsTrippyBtn = document.getElementById('settings-trippy-btn');
  const settingsFullscreenBtn = document.getElementById('settings-fullscreen-btn');
  const settingsPadGroup = document.getElementById('settings-pad-group');
  const settingsCustomizePadBtn = document.getElementById('settings-customize-pad');
  const actionResumeBtn = document.getElementById('action-resume');
  const actionRestartBtn = document.getElementById('action-restart');
  const actionTutorialBtn = document.getElementById('action-tutorial');
  const actionMapBtn = document.getElementById('action-map');
  const actionSavesBtn = document.getElementById('action-saves');
  const touchRunBtn = document.querySelector('#touch-controls [data-action="run"]');

  const savePickerModal = document.getElementById('save-picker-modal');
  const savePickerClose = document.getElementById('save-picker-close');
  const saveSlotsList = document.getElementById('save-slots-list');

  let touchControls = null;

  let lastUiTheme = '';
  function syncUiTheme() {
    let nextTheme = 'meadow';
    if (state === GAME_STATES.PLAYING || state === GAME_STATES.PAUSED || state === GAME_STATES.LEVEL_CLEAR) {
      nextTheme = currentLevel?.theme || 'meadow';
    } else if (state === GAME_STATES.OVERWORLD) {
      const sel = LEVELS[overworld.selectedIndex || 0];
      nextTheme = sel?.theme || 'meadow';
    } else if (state === GAME_STATES.VICTORY) {
      nextTheme = 'vortex';
    }
    if (nextTheme !== lastUiTheme) {
      lastUiTheme = nextTheme;
      document.body.setAttribute('data-theme', nextTheme);
    }
    if (touchRunBtn) {
      const isSolar = state === GAME_STATES.PLAYING && player?.power === POWER_STATES.SOLAR;
      touchRunBtn.classList.toggle('is-solar-fire', isSolar);
    }
  }

  function getSpeedPreset() {
    return SPEED_PRESETS[speedIndex] || SPEED_PRESETS[DEFAULT_SPEED_INDEX];
  }

  function syncSettingsUi() {
    if (settingsSlotBadge) {
      settingsSlotBadge.textContent = `SLOT ${saveManager.getActiveIndex() + 1}`;
    }
    if (settingsBtn) {
      settingsBtn.setAttribute('aria-expanded', String(settingsOpen));
    }
    if (almanacBtn) {
      almanacBtn.setAttribute('aria-expanded', String(Boolean(almanacOverlay?.isOpen?.())));
    }
    if (leaderboardBtn) {
      leaderboardBtn.setAttribute('aria-expanded', String(Boolean(leaderboardOverlay?.isOpen?.())));
    }
    if (settingsPaceGroup) {
      settingsPaceGroup.querySelectorAll('[data-speed-index]').forEach((btn) => {
        const idx = Number(btn.getAttribute('data-speed-index'));
        btn.classList.toggle('is-selected', idx === speedIndex);
        btn.setAttribute('aria-pressed', String(idx === speedIndex));
      });
    }
    if (settingsColorblindGroup && colorblind) {
      const cbMode = colorblind.getMode();
      settingsColorblindGroup.querySelectorAll('[data-cb-mode]').forEach((btn) => {
        const mode = btn.getAttribute('data-cb-mode');
        btn.classList.toggle('is-selected', mode === cbMode);
        btn.setAttribute('aria-pressed', String(mode === cbMode));
      });
    }
    if (settingsMuteBtn) {
      const muted = audio.isMuted();
      settingsMuteBtn.textContent = muted ? 'SFX & MUSIC: MUTED' : 'SFX & MUSIC: ON';
      settingsMuteBtn.classList.toggle('is-muted', muted);
      settingsMuteBtn.classList.toggle('is-on', !muted);
      settingsMuteBtn.setAttribute('aria-pressed', String(!muted));
    }
    if (settingsTrippyBtn) {
      settingsTrippyBtn.textContent = trippyFxEnabled ? 'TRIPPY SCREEN FX: ON' : 'TRIPPY SCREEN FX: OFF';
      settingsTrippyBtn.classList.toggle('is-trippy', trippyFxEnabled);
      settingsTrippyBtn.setAttribute('aria-pressed', String(trippyFxEnabled));
    }
    if (settingsFullscreenBtn) {
      const canFs = Boolean(document.fullscreenEnabled || document.documentElement?.requestFullscreen);
      settingsFullscreenBtn.hidden = !canFs;
      const isFs = Boolean(document.fullscreenElement);
      settingsFullscreenBtn.textContent = isFs ? 'FULLSCREEN: ON' : 'FULLSCREEN LANDSCAPE';
      settingsFullscreenBtn.classList.toggle('is-on', isFs);
      settingsFullscreenBtn.setAttribute('aria-pressed', String(isFs));
    }
    if (settingsPadGroup && touchControls) {
      const mode = touchControls.getMode();
      settingsPadGroup.querySelectorAll('[data-pad-mode]').forEach((btn) => {
        const m = btn.getAttribute('data-pad-mode');
        btn.classList.toggle('is-selected', m === mode);
        btn.setAttribute('aria-pressed', String(m === mode));
      });
    }

    const inStage =
      state === GAME_STATES.PLAYING ||
      state === GAME_STATES.PAUSED ||
      state === GAME_STATES.LEVEL_CLEAR ||
      state === GAME_STATES.GAME_OVER;
    if (actionRestartBtn) actionRestartBtn.hidden = !inStage;
    if (actionMapBtn) actionMapBtn.hidden = !inStage;
  }

  function getCurrentLeaderboardStats() {
    const summary = saveManager.getSlotSummary(saveManager.getActiveIndex(), LEVELS);
    const liveScore = Math.max(carryOver.score || 0, summary.bestScore || 0, player?.score || 0);
    return {
      score: liveScore,
      medallions: summary.totalMedallions,
      maxMedallions: summary.maxMedallions,
      stageCode: summary.allCleared ? 'ALL' : summary.worldCode,
      allCleared: summary.allCleared,
      hero: heroId,
    };
  }

  function handleAlmanacClosed() {
    input.reset();
    if (
      pausedByAlmanac &&
      state === GAME_STATES.PAUSED &&
      !settingsOpen &&
      !savePickerOpen &&
      !leaderboardOverlay?.isOpen?.()
    ) {
      state = GAME_STATES.PLAYING;
      stateTime = 0;
      audio.playSfx('pause');
    }
    pausedByAlmanac = false;
    syncSettingsUi();
    touchControls?.syncVisibility?.();
  }

  function handleLeaderboardClosed() {
    input.reset();
    if (
      pausedByLeaderboard &&
      state === GAME_STATES.PAUSED &&
      !settingsOpen &&
      !savePickerOpen &&
      !almanacOverlay?.isOpen?.()
    ) {
      state = GAME_STATES.PLAYING;
      stateTime = 0;
      audio.playSfx('pause');
    }
    pausedByLeaderboard = false;
    syncSettingsUi();
    touchControls?.syncVisibility?.();
  }

  almanacOverlay = createAlmanacOverlay({
    getDiscovered: () => discoveredAlmanac,
    onClose: handleAlmanacClosed,
  });

  leaderboardOverlay = createLeaderboardOverlay({
    getCurrentRunStats: getCurrentLeaderboardStats,
    onClose: handleLeaderboardClosed,
  });

  colorblind = createColorblindController({
    onChange: (mode) => {
      if (world) world.colorblindMode = mode;
      syncSettingsUi();
    },
  });

  const isTouchPrimary = Boolean(
    window.matchMedia?.('(pointer: coarse)')?.matches ||
      'ontouchstart' in window ||
      (navigator?.maxTouchPoints ?? 0) > 0,
  );
  tutorial = createTutorialController({ isTouchDevice: isTouchPrimary });
  tutorialOverlay = createTutorialOverlay({
    onSkip: () => {
      tutorial.skip();
      tutorialOverlay.hide();
      audio.playSfx('select');
    },
    onFinish: () => {
      tutorial.finish();
      tutorialOverlay.hide();
      audio.playSfx('powerup');
    },
  });

  function syncTutorialVisibility() {
    if (!tutorial || !tutorialOverlay) return;
    if (state === GAME_STATES.PLAYING && tutorial.isActive() && !isAnyModalOpen() && !pendingDeath) {
      tutorialOverlay.sync(tutorial);
    } else {
      tutorialOverlay.hide();
    }
  }

  function openLeaderboard() {
    unlockAudioAndSyncMusic();
    if (savePickerOpen) closeSavePicker();
    if (touchControls?.isEditing?.()) touchControls.closeEditor();
    if (settingsOpen) {
      const inheritedPause = pausedBySettings;
      closeSettings({ resumeIfPausedBySettings: false });
      pausedByLeaderboard = inheritedPause;
    } else if (almanacOverlay?.isOpen?.()) {
      const inheritedPause = pausedByAlmanac;
      closeAlmanac({ resumeIfPausedByAlmanac: false });
      pausedByLeaderboard = inheritedPause;
    } else if (state === GAME_STATES.PLAYING) {
      pausedByLeaderboard = true;
      pauseMenuIndex = 0;
      state = GAME_STATES.PAUSED;
      stateTime = 0;
      audio.playSfx('pause');
    } else {
      pausedByLeaderboard = false;
    }
    input.reset();
    leaderboardOverlay.open();
    syncSettingsUi();
    touchControls?.syncVisibility?.();
  }

  function closeLeaderboard({ resumeIfPausedByLeaderboard = true } = {}) {
    if (!leaderboardOverlay?.isOpen?.()) return;
    if (!resumeIfPausedByLeaderboard) {
      pausedByLeaderboard = false;
    }
    leaderboardOverlay.close();
  }

  function openAlmanac() {
    unlockAudioAndSyncMusic();
    if (savePickerOpen) closeSavePicker();
    if (touchControls?.isEditing?.()) touchControls.closeEditor();
    if (settingsOpen) {
      const inheritedPause = pausedBySettings;
      closeSettings({ resumeIfPausedBySettings: false });
      pausedByAlmanac = inheritedPause;
    } else if (leaderboardOverlay?.isOpen?.()) {
      const inheritedPause = pausedByLeaderboard;
      closeLeaderboard({ resumeIfPausedByLeaderboard: false });
      pausedByAlmanac = inheritedPause;
    } else if (state === GAME_STATES.PLAYING) {
      pausedByAlmanac = true;
      pauseMenuIndex = 0;
      state = GAME_STATES.PAUSED;
      stateTime = 0;
      audio.playSfx('pause');
    } else {
      pausedByAlmanac = false;
    }
    input.reset();
    almanacOverlay.open();
    syncSettingsUi();
    touchControls?.syncVisibility?.();
  }

  function closeAlmanac({ resumeIfPausedByAlmanac = true } = {}) {
    if (!almanacOverlay?.isOpen?.()) return;
    if (!resumeIfPausedByAlmanac) {
      pausedByAlmanac = false;
    }
    almanacOverlay.close();
  }

  function openSettings() {
    unlockAudioAndSyncMusic();
    if (savePickerOpen) closeSavePicker();
    if (touchControls?.isEditing?.()) touchControls.closeEditor();
    if (almanacOverlay?.isOpen?.()) {
      const inheritedPause = pausedByAlmanac;
      closeAlmanac({ resumeIfPausedByAlmanac: false });
      pausedBySettings = inheritedPause;
    } else if (leaderboardOverlay?.isOpen?.()) {
      const inheritedPause = pausedByLeaderboard;
      closeLeaderboard({ resumeIfPausedByLeaderboard: false });
      pausedBySettings = inheritedPause;
    } else if (state === GAME_STATES.PLAYING) {
      pausedBySettings = true;
      pauseMenuIndex = 0;
      state = GAME_STATES.PAUSED;
      stateTime = 0;
      audio.playSfx('pause');
    } else {
      pausedBySettings = false;
    }

    settingsOpen = true;
    input.reset();
    if (settingsModal) settingsModal.hidden = false;
    syncSettingsUi();
    touchControls?.syncVisibility?.();
  }

  function closeSettings({ resumeIfPausedBySettings = true } = {}) {
    if (!settingsOpen) return;
    settingsOpen = false;
    if (settingsModal) settingsModal.hidden = true;
    input.reset();
    if (resumeIfPausedBySettings && pausedBySettings && state === GAME_STATES.PAUSED) {
      state = GAME_STATES.PLAYING;
      stateTime = 0;
      audio.playSfx('pause');
    }
    pausedBySettings = false;
    syncSettingsUi();
    touchControls?.syncVisibility?.();
  }

  function renderSaveSlotsList() {
    if (!saveSlotsList) return;
    saveSlotsList.innerHTML = '';

    for (let i = 0; i < SLOT_COUNT; i++) {
      const summary = saveManager.getSlotSummary(i, LEVELS);
      const card = document.createElement('div');
      card.className = 'save-slot-card';
      if (i === savePickerFocusIndex) card.classList.add('is-focused');
      card.setAttribute('role', 'option');
      card.setAttribute('aria-selected', String(i === savePickerFocusIndex));
      card.dataset.slotIndex = String(i);

      const top = document.createElement('div');
      top.className = 'save-card-top';

      const title = document.createElement('div');
      title.className = 'save-slot-title';
      const labelSpan = document.createElement('span');
      labelSpan.textContent = summary.label;
      title.appendChild(labelSpan);

      if (summary.exists) {
        const badge = document.createElement('span');
        badge.className = summary.allCleared ? 'save-world-tag is-clear' : 'save-world-tag';
        badge.textContent = summary.allCleared ? 'ALL CLEAR' : `WORLD ${summary.worldCode}`;
        title.appendChild(badge);
      }
      top.appendChild(title);

      // Erase button / inline confirm for existing slots
      if (summary.exists) {
        const eraseArea = document.createElement('div');
        eraseArea.className = 'save-erase-area';

        if (saveEraseConfirmIndex === i) {
          const yesBtn = document.createElement('button');
          yesBtn.type = 'button';
          yesBtn.className = 'save-erase-btn save-confirm-yes';
          yesBtn.textContent = 'ERASE? YES';
          yesBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            saveManager.eraseSlot(i);
            saveEraseConfirmIndex = -1;
            if (i === saveManager.getActiveIndex()) {
              hydrateFromActiveSlot();
            }
            audio.playSfx('select');
            renderSaveSlotsList();
          });

          const noBtn = document.createElement('button');
          noBtn.type = 'button';
          noBtn.className = 'save-erase-btn save-confirm-no';
          noBtn.textContent = 'NO';
          noBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            saveEraseConfirmIndex = -1;
            renderSaveSlotsList();
          });

          eraseArea.appendChild(yesBtn);
          eraseArea.appendChild(noBtn);
        } else {
          const eraseBtn = document.createElement('button');
          eraseBtn.type = 'button';
          eraseBtn.className = 'save-erase-btn';
          eraseBtn.textContent = 'ERASE';
          eraseBtn.setAttribute('aria-label', `Erase ${summary.label}`);
          eraseBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            saveEraseConfirmIndex = i;
            renderSaveSlotsList();
          });
          eraseArea.appendChild(eraseBtn);
        }

        top.appendChild(eraseArea);
      }

      card.appendChild(top);

      if (summary.exists) {
        const stats = document.createElement('div');
        stats.className = 'save-stats-row';

        const medEl = document.createElement('span');
        medEl.className = 'save-stat';
        medEl.innerHTML = `MEDALLIONS <strong>${summary.totalMedallions}/${summary.maxMedallions}</strong>`;

        const scoreEl = document.createElement('span');
        scoreEl.className = 'save-stat';
        scoreEl.innerHTML = `SCORE <strong>${String(summary.score).padStart(7, '0')}</strong>`;

        const livesEl = document.createElement('span');
        livesEl.className = 'save-stat';
        livesEl.innerHTML = `LIVES <strong>×${String(summary.lives).padStart(2, '0')}</strong>`;

        stats.appendChild(medEl);
        stats.appendChild(scoreEl);
        stats.appendChild(livesEl);
        card.appendChild(stats);
      } else {
        const newTitle = document.createElement('div');
        newTitle.className = 'save-new-label';
        newTitle.textContent = 'NEW GAME';
        const newSub = document.createElement('div');
        newSub.className = 'save-new-sub';
        newSub.textContent = 'Start a fresh 4-world Sunburst Isles adventure';
        card.appendChild(newTitle);
        card.appendChild(newSub);
      }

      card.addEventListener('click', () => {
        chooseSaveSlot(i);
      });

      saveSlotsList.appendChild(card);
    }
  }

  function openSavePicker() {
    unlockAudioAndSyncMusic();
    if (settingsOpen) closeSettings({ resumeIfPausedBySettings: false });
    savePickerFocusIndex = saveManager.getActiveIndex();
    saveEraseConfirmIndex = -1;
    savePickerOpen = true;
    input.reset();
    renderSaveSlotsList();
    if (savePickerModal) savePickerModal.hidden = false;
    touchControls?.syncVisibility?.();
  }

  function closeSavePicker() {
    if (!savePickerOpen) return;
    savePickerOpen = false;
    saveEraseConfirmIndex = -1;
    if (savePickerModal) savePickerModal.hidden = true;
    input.reset();
    touchControls?.syncVisibility?.();
  }

  function chooseSaveSlot(index) {
    unlockAudioAndSyncMusic();
    const prev = saveManager.getSlot(index);
    const isNew = !prev.exists;
    saveManager.selectSlot(index, { markExists: true });
    hydrateFromActiveSlot();
    closeSavePicker();
    audio.playSfx('select');
    trackEvent('save_slot_selected', { slot: index + 1, isNew });
    const startIdx = isNew
      ? 0
      : Math.max(0, Math.min(LEVELS.length - 1, (activeSlot.unlockedCount || 1) - 1));
    enterOverworld(startIdx);
  }

  function toggleMute() {
    unlockAudioAndSyncMusic();
    audio.toggleMute();
    syncSettingsUi();
  }

  function setSpeedIndex(nextIdx, { persist = true, playSfx = false } = {}) {
    const clamped = Math.max(0, Math.min(SPEED_PRESETS.length - 1, Math.floor(nextIdx)));
    const changed = clamped !== speedIndex;
    speedIndex = clamped;
    const preset = getSpeedPreset();
    if (world) {
      world.speedPreset = preset;
      world.speedScoreMult = preset.scoreMult;
    }
    if (persist) {
      activeSlot = saveManager.saveActiveSlot({
        speedIndex,
        exists: activeSlot.exists,
      });
    }
    syncSettingsUi();
    if (playSfx && changed) {
      audio.playSfx('select');
    }
  }

  function stepSpeed(delta) {
    setSpeedIndex(speedIndex + delta, { persist: true, playSfx: true });
  }

  function parseSpeedParam(raw) {
    if (raw === null || raw === undefined || raw === '') return null;
    const normalized = String(raw).toLowerCase().trim();
    const byId = SPEED_PRESETS.findIndex((p) => p.id === normalized);
    if (byId >= 0) return byId;
    const num = Number.parseInt(normalized, 10);
    if (Number.isInteger(num) && num >= 0 && num < SPEED_PRESETS.length) return num;
    return null;
  }

  function toggleTrippyFx() {
    trippyFxEnabled = !trippyFxEnabled;
    if (world) {
      world.trippyFxEnabled = trippyFxEnabled;
    }
    syncSettingsUi();
  }

  function syncAudioTrippyMode() {
    if (typeof audio.setTrippyMode !== 'function') return;
    if (state !== GAME_STATES.PLAYING || pendingDeath || !world || !player) {
      audio.setTrippyMode('none', 0);
      return;
    }
    const dizzy = player.dizzyTimer || 0;
    if (dizzy > 0) {
      audio.setTrippyMode('dizzy', Math.min(1, dizzy / 2));
    } else if (world.dreamEffect) {
      audio.setTrippyMode(world.dreamEffect, Math.min(1, (world.dreamTimer || 0) / 2));
    } else {
      audio.setTrippyMode('none', 0);
    }
  }

  function applyTripParam(tripValue) {
    if (!tripValue || !world || !player) return;
    const normalized = String(tripValue).toLowerCase().trim();
    if (
      normalized === DREAM_EFFECTS.MOONBOUNCE ||
      normalized === DREAM_EFFECTS.HYPER ||
      normalized === DREAM_EFFECTS.CHRONO
    ) {
      world.dreamEffect = normalized;
      world.dreamTimer = world.dreamDuration || 14;
    } else if (normalized === 'elastic') {
      world.dreamEffect = DREAM_EFFECTS.CHRONO;
      world.dreamTimer = world.dreamDuration || 14;
    } else if (normalized === 'dizzy') {
      player.dizzyTimer = 6;
    } else if (normalized === '1' || normalized === 'true') {
      world.dreamEffect = DREAM_EFFECTS.MOONBOUNCE;
      world.dreamTimer = world.dreamDuration || 14;
      player.dizzyTimer = 3;
    }
    syncAudioTrippyMode();
  }

  function syncCarryOverFromPlayer() {
    if (!player) return;
    carryOver.power = player.power ?? carryOver.power;
    carryOver.reserveItem = player.reserveItem ?? null;
    carryOver.lives = player.lives ?? carryOver.lives;
    carryOver.score = player.score ?? carryOver.score;
    carryOver.coins = player.coins ?? carryOver.coins;
    if (world && Number.isInteger(world.dreamCycleIndex)) {
      carryOver.dreamCycleIndex = world.dreamCycleIndex;
    }
    if (carryOver.score > (activeSlot.bestScore || 0)) {
      autoSaveActiveSlot({ bestScore: carryOver.score });
    }
  }

  function startLevel(index, { useCheckpoint = false } = {}) {
    const clampedIdx = Math.max(0, Math.min(LEVELS.length - 1, index));
    currentLevelIndex = clampedIdx;
    currentLevel = LEVELS[clampedIdx];
    if (!useCheckpoint) {
      checkpointActive = false;
      levelMedallionIds = new Set();
      trackEvent('stage_start', {
        levelIndex: clampedIdx,
        code: currentLevel?.code || `1-${clampedIdx + 1}`,
        world: currentLevel?.world ?? 1,
        stage: currentLevel?.stage ?? clampedIdx + 1,
        isBossStage: Boolean(currentLevel?.isBossStage),
      });
    }
    bossDefeatTracked = false;

    world = createWorld(currentLevel);
    world.hero = heroId;
    world.colorblindMode = colorblind?.getMode?.() || 'off';
    world.dreamCycleIndex = carryOver.dreamCycleIndex || 0;
    const activePreset = getSpeedPreset();
    world.speedPreset = activePreset;
    world.speedScoreMult = activePreset.scoreMult;
    world.trippyFxEnabled = trippyFxEnabled;
    gameplayTime = 0;
    if (useCheckpoint && checkpointActive) {
      world.checkpointReached = true;
    }
    if (levelMedallionIds.size > 0 && world.medallionsCollected instanceof Set) {
      for (const id of levelMedallionIds) {
        world.medallionsCollected.add(id);
        if (typeof id === 'string' && id.includes(',')) {
          const [colStr, rowStr] = id.split(',');
          const col = Number.parseInt(colStr, 10);
          const row = Number.parseInt(rowStr, 10);
          if (Number.isInteger(col) && Number.isInteger(row)) {
            setTile(world, col, row, TILES.EMPTY);
          }
        }
      }
    }

    const spawnPoint =
      useCheckpoint && checkpointActive && currentLevel.checkpoint
        ? { x: currentLevel.checkpoint.x, y: currentLevel.checkpoint.y - 32 }
        : { x: currentLevel.spawn.x, y: currentLevel.spawn.y };

    player = createPlayer(spawnPoint, {
      power: carryOver.power,
      reserveItem: carryOver.reserveItem,
      lives: carryOver.lives,
      score: carryOver.score,
      coins: carryOver.coins,
    });
    player.hero = heroId;
    enemies = createEnemies(currentLevel);
    camera = createCamera(world.widthPx, world.heightPx);
    camera.snapTo(player);

    pendingDeath = false;
    deathTimer = 0;
    pauseMenuIndex = 0;
    state = GAME_STATES.PLAYING;
    stateTime = 0;
    if (tutorial && !tutorial.isCompleted() && !useCheckpoint) {
      tutorial.start();
    }
    syncTutorialVisibility();
    syncSettingsUi();
    touchControls?.syncVisibility?.();

    if (audioUnlocked) {
      audio.playMusic(currentLevel.theme || 'meadow');
    }
  }

  function quitToOverworld() {
    closeSettings({ resumeIfPausedBySettings: false });
    pendingDeath = false;
    deathTimer = 0;
    checkpointActive = false;
    levelMedallionIds = new Set();
    pauseMenuIndex = 0;
    enterOverworld(currentLevelIndex);
  }

  function quitToTitle() {
    closeSettings({ resumeIfPausedBySettings: false });
    pendingDeath = false;
    deathTimer = 0;
    checkpointActive = false;
    levelMedallionIds = new Set();
    pauseMenuIndex = 0;
    state = GAME_STATES.TITLE;
    stateTime = 0;
    if (audioUnlocked) {
      audio.playMusic('title');
    }
    syncSettingsUi();
    touchControls?.syncVisibility?.();
  }

  function restartCurrentStage() {
    closeSettings({ resumeIfPausedBySettings: false });
    pauseMenuIndex = 0;
    checkpointActive = false;
    levelMedallionIds = new Set();
    startLevel(currentLevelIndex, { useCheckpoint: false });
  }

  function enterOverworld(selectIndex) {
    state = GAME_STATES.OVERWORLD;
    stateTime = 0;
    applySaveToOverworld(overworld, activeSlot);
    if (typeof selectIndex === 'number') {
      overworld.selectedIndex = Math.max(
        0,
        Math.min((overworld.unlockedCount || 1) - 1, selectIndex),
      );
    }
    syncSettingsUi();
    touchControls?.syncVisibility?.();
    if (audioUnlocked) {
      audio.playMusic('overworld');
    }
  }

  function handlePlayerDeath() {
    if (pendingDeath) return;
    pendingDeath = true;
    deathTimer = 0.85;
    if (world?.checkpointReached) {
      checkpointActive = true;
    }
    if (world?.medallionsCollected instanceof Set) {
      for (const id of world.medallionsCollected) {
        levelMedallionIds.add(id);
      }
    }
    syncCarryOverFromPlayer();
    carryOver.lives = Math.max(0, carryOver.lives - 1);
    carryOver.power = POWER_STATES.SMALL;
    if (player) {
      player.lives = carryOver.lives;
    }
  }

  function finishDeathSequence() {
    pendingDeath = false;
    if (carryOver.lives <= 0) {
      state = GAME_STATES.GAME_OVER;
      stateTime = 0;
      lastClearStats = {
        levelCode: currentLevel?.code || '1-1',
        levelName: currentLevel?.name || '',
        score: carryOver.score,
        bestScore: activeSlot.bestScore,
        coins: carryOver.coins,
        totalMedallions: activeSlot.medallions.reduce((sum, n) => sum + n, 0),
        maxMedallions: LEVELS.length * 3,
      };
      leaderboardOverlay?.submitRun?.(getCurrentLeaderboardStats());
      syncSettingsUi();
      touchControls?.syncVisibility?.();
      if (audioUnlocked) {
        audio.playMusic('gameover');
      }
      return;
    }
    startLevel(currentLevelIndex, { useCheckpoint: checkpointActive });
  }

  function handleLevelClear(goalBonus = 0) {
    const preset = getSpeedPreset();
    const timeBonus = Math.round(Math.max(0, Math.floor(world?.timeLeft || 0)) * 10 * preset.scoreMult);
    const totalBonus = Math.max(0, Math.floor(goalBonus)) + timeBonus;

    if (player) {
      player.score = (player.score || 0) + totalBonus;
    }
    syncCarryOverFromPlayer();

    const medallionsFound =
      world?.medallionsCollected instanceof Set
        ? world.medallionsCollected.size
        : Number(world?.medallionsCollected || 0);

    const nextCleared = activeSlot.cleared.slice();
    nextCleared[currentLevelIndex] = true;
    const nextMedallions = activeSlot.medallions.slice();
    nextMedallions[currentLevelIndex] = Math.max(
      nextMedallions[currentLevelIndex] || 0,
      Math.min(3, medallionsFound),
    );
    const nextUnlocked =
      currentLevelIndex + 1 < LEVELS.length
        ? Math.max(activeSlot.unlockedCount || 1, currentLevelIndex + 2)
        : activeSlot.unlockedCount || LEVELS.length;

    // Auto-save progress on every level completion
    autoSaveActiveSlot({
      cleared: nextCleared,
      medallions: nextMedallions,
      unlockedCount: nextUnlocked,
      bestScore: Math.max(activeSlot.bestScore || 0, carryOver.score),
    });
    applySaveToOverworld(overworld, activeSlot);

    trackEvent('stage_clear', {
      levelIndex: currentLevelIndex,
      code: currentLevel?.code || `1-${currentLevelIndex + 1}`,
      world: currentLevel?.world ?? 1,
      stage: currentLevel?.stage ?? currentLevelIndex + 1,
      score: carryOver.score,
      medallions: Math.min(3, medallionsFound),
      speed: preset.id,
    });

    lastClearStats = {
      levelIndex: currentLevelIndex,
      levelCode: currentLevel?.code || `1-${currentLevelIndex + 1}`,
      levelName: currentLevel?.name || '',
      hero: heroId,
      goalBonus: Math.max(0, Math.floor(goalBonus)),
      goalHitOrb: Boolean(world?.goalHitOrb),
      timeLeft: Math.max(0, Math.floor(world?.timeLeft || 0)),
      timeBonus,
      speedLabel: preset.label,
      speedMult: preset.scoreMult,
      score: carryOver.score,
      bestScore: activeSlot.bestScore,
      coins: carryOver.coins,
      lives: carryOver.lives,
      medallions: Math.min(3, medallionsFound),
      totalMedallions: activeSlot.medallions.reduce((sum, n) => sum + n, 0),
      maxMedallions: LEVELS.length * 3,
    };

    checkpointActive = false;
    levelMedallionIds = new Set();
    clearOverlayVisible = false;
    clearOverlayTime = 0;
    state = GAME_STATES.LEVEL_CLEAR;
    stateTime = 0;
    leaderboardOverlay?.submitRun?.(getCurrentLeaderboardStats());
    syncSettingsUi();
    touchControls?.syncVisibility?.();

    if (audioUnlocked) {
      audio.playMusic('clear');
    }
  }

  function stepFixed(dt) {
    globalTime += dt;
    stateTime += dt;

    // Keyboard shortcuts while Save Picker or Settings modal is open
    if (savePickerOpen) {
      if (input.justPressed.up || input.justPressed.left) {
        savePickerFocusIndex = (savePickerFocusIndex + SLOT_COUNT - 1) % SLOT_COUNT;
        saveEraseConfirmIndex = -1;
        audio.playSfx('select');
        renderSaveSlotsList();
      } else if (input.justPressed.down || input.justPressed.right) {
        savePickerFocusIndex = (savePickerFocusIndex + 1) % SLOT_COUNT;
        saveEraseConfirmIndex = -1;
        audio.playSfx('select');
        renderSaveSlotsList();
      } else if (input.justPressed.confirm) {
        chooseSaveSlot(savePickerFocusIndex);
      } else if (input.justPressed.pause) {
        audio.playSfx('select');
        closeSavePicker();
      }
      input.update(dt);
      return;
    }

    if (settingsOpen) {
      if (input.justPressed.mute) {
        toggleMute();
      } else if (input.justPressed.speedDown) {
        stepSpeed(-1);
      } else if (input.justPressed.speedUp) {
        stepSpeed(1);
      } else if (input.justPressed.pause) {
        closeSettings({ resumeIfPausedBySettings: true });
      }
      input.update(dt);
      return;
    }

    if (leaderboardOverlay?.isOpen?.() || almanacOverlay?.isOpen?.() || colorblind?.isPromptOpen?.()) {
      input.update(dt);
      return;
    }

    if (input.justPressed.mute) {
      toggleMute();
    }
    if (input.justPressed.speedDown) {
      stepSpeed(-1);
    }
    if (input.justPressed.speedUp) {
      stepSpeed(1);
    }

    switch (state) {
      case GAME_STATES.TITLE: {
        if (input.justPressed.confirm) {
          unlockAudioAndSyncMusic();
          audio.playSfx('select');
          openSavePicker();
        }
        break;
      }

      case GAME_STATES.OVERWORLD: {
        if (input.justPressed.pause || input.justPressed.quit) {
          audio.playSfx('select');
          quitToTitle();
          break;
        }
        const res = overworld.update(input, dt, audio);
        if (res && typeof res.startLevelIndex === 'number') {
          unlockAudioAndSyncMusic();
          startLevel(res.startLevelIndex, { useCheckpoint: false });
        }
        break;
      }

      case GAME_STATES.PLAYING: {
        if (input.justPressed.pause) {
          audio.playSfx('pause');
          pauseMenuIndex = 0;
          state = GAME_STATES.PAUSED;
          stateTime = 0;
          syncSettingsUi();
          touchControls?.syncVisibility?.();
          break;
        }

        if (pendingDeath) {
          deathTimer -= dt;
          syncAudioTrippyMode();
          updateWorld(world, dt, player, enemies, audio, dt);
          updatePlayer(player, null, world, enemies, audio, dt);
          camera.update(player, dt, world);
          if (deathTimer <= 0) {
            finishDeathSequence();
          }
          break;
        }

        if (world.hitStopTimer > 0) {
          world.hitStopTimer = Math.max(0, world.hitStopTimer - dt);
          camera.update(null, dt, world);
          syncAudioTrippyMode();
          break;
        }

        const simDt = dt * getSpeedPreset().timeScale;
        gameplayTime += simDt;
        const worldResult = updateWorld(world, simDt, player, enemies, audio, dt);
        const enemyResult = updateEnemies(enemies, world, player, audio, simDt);
        const playerResult = updatePlayer(player, input, world, enemies, audio, simDt);
        world.trippyFxEnabled = trippyFxEnabled;
        world.colorblindMode = colorblind?.getMode?.() || 'off';

        if (tutorial?.isActive?.()) {
          const tutRes = tutorial.update(player, world, simDt);
          if (tutRes?.stepped) {
            tutorialOverlay?.flashStepComplete?.();
            audio.playSfx(tutRes.completed ? 'powerup' : 'coin');
          }
          syncTutorialVisibility();
        }

        if ((world.tick ?? 0) % 6 === 0) {
          const newlyDiscovered = scanGameplayEncounters(world, enemies, player, discoveredAlmanac);
          if (newlyDiscovered.length > 0) {
            autoSaveActiveSlot();
          }
        }

        if (world.bossDefeated && !bossDefeatTracked) {
          bossDefeatTracked = true;
          trackEvent('boss_defeat', {
            levelIndex: currentLevelIndex,
            code: currentLevel?.code || `1-${currentLevelIndex + 1}`,
            world: currentLevel?.world ?? 1,
            prism: Boolean(currentLevel?.world === 4),
          });
        }

        if (world.checkpointReached) {
          checkpointActive = true;
        }
        if (world.medallionsCollected instanceof Set) {
          for (const id of world.medallionsCollected) {
            levelMedallionIds.add(id);
          }
        }

        const shakeMag = Math.max(
          playerResult?.cameraShake || 0,
          enemyResult?.cameraShake || 0,
          worldResult?.cameraShake || 0,
          world.cameraShake || 0,
        );
        if (shakeMag > 0) {
          camera.shake(shakeMag, 0.22);
          if (world.cameraShake) world.cameraShake = 0;
        }

        camera.update(player, simDt, world);

        if (audioUnlocked) {
          const desiredTrack = isBossActive() ? 'boss' : currentLevel?.theme || 'meadow';
          audio.playMusic(desiredTrack);
        }
        syncAudioTrippyMode();

        if (playerResult?.died || player.dead) {
          handlePlayerDeath();
        } else if (playerResult?.reachedGoal || world.goalReached) {
          const bonus = playerResult?.goalBonus ?? world.goalBonus ?? 0;
          handleLevelClear(bonus);
        } else {
          syncCarryOverFromPlayer();
        }
        break;
      }

      case GAME_STATES.PAUSED: {
        const PAUSE_ITEM_COUNT = 4;
        if (input.justPressed.up || input.justPressed.left) {
          pauseMenuIndex = (pauseMenuIndex + PAUSE_ITEM_COUNT - 1) % PAUSE_ITEM_COUNT;
          audio.playSfx('select');
        } else if (input.justPressed.down || input.justPressed.right) {
          pauseMenuIndex = (pauseMenuIndex + 1) % PAUSE_ITEM_COUNT;
          audio.playSfx('select');
        } else if (input.justPressed.pause) {
          audio.playSfx('pause');
          state = GAME_STATES.PLAYING;
          stateTime = 0;
          touchControls?.syncVisibility?.();
        } else if (input.justPressed.restart) {
          audio.playSfx('select');
          restartCurrentStage();
        } else if (input.justPressed.quit) {
          audio.playSfx('select');
          quitToOverworld();
        } else if (input.justPressed.confirm) {
          if (pauseMenuIndex === 0) {
            audio.playSfx('pause');
            state = GAME_STATES.PLAYING;
            stateTime = 0;
            touchControls?.syncVisibility?.();
          } else if (pauseMenuIndex === 1) {
            audio.playSfx('select');
            restartCurrentStage();
          } else if (pauseMenuIndex === 2) {
            audio.playSfx('select');
            quitToOverworld();
          } else {
            audio.playSfx('select');
            quitToTitle();
          }
        }
        break;
      }

      case GAME_STATES.LEVEL_CLEAR: {
        if (world && player) {
          gameplayTime += dt;
          updateWorld(world, dt, player, enemies, audio);
          updatePlayer(player, null, world, enemies, audio, dt);
          camera?.update(player, dt, world);
        }
        // Let Kip visibly pass through the Torii Shrine, land, and hold victory pose before showing score card!
        if (!clearOverlayVisible) {
          const landedEnough = Boolean(
            player?.victoryLanded && (player?.victoryLandedTimer ?? 0) >= 0.95
          );
          if (landedEnough || stateTime >= 2.6) {
            clearOverlayVisible = true;
            clearOverlayTime = 0;
          }
        } else {
          clearOverlayTime += dt;
          if (clearOverlayTime >= 0.45 && input.justPressed.confirm) {
            audio.playSfx('select');
            if (currentLevelIndex >= LEVELS.length - 1) {
              state = GAME_STATES.VICTORY;
              stateTime = 0;
              if (audioUnlocked) {
                audio.playMusic('victory');
              }
            } else {
              enterOverworld(currentLevelIndex + 1);
            }
          }
        }
        break;
      }

      case GAME_STATES.GAME_OVER: {
        if (stateTime >= 0.5 && input.justPressed.confirm) {
          audio.playSfx('select');
          carryOver.lives = DEFAULT_LIVES;
          carryOver.power = POWER_STATES.SMALL;
          carryOver.reserveItem = null;
          carryOver.score = 0;
          carryOver.coins = 0;
          checkpointActive = false;
          autoSaveActiveSlot({
            lives: DEFAULT_LIVES,
            power: POWER_STATES.SMALL,
            reserveItem: null,
            score: 0,
            coins: 0,
          });
          enterOverworld(currentLevelIndex);
        }
        break;
      }

      case GAME_STATES.VICTORY: {
        if (stateTime >= 0.7 && input.justPressed.confirm) {
          audio.playSfx('select');
          state = GAME_STATES.TITLE;
          stateTime = 0;
          if (audioUnlocked) {
            audio.playMusic('title');
          }
        }
        break;
      }
    }

    if (state !== GAME_STATES.PLAYING) {
      syncAudioTrippyMode();
    }
    if (state !== lastSyncedState) {
      lastSyncedState = state;
      syncSettingsUi();
      syncTutorialVisibility();
      touchControls?.syncVisibility?.();
    }
    syncUiTheme();

    input.update(dt);
  }

  function renderFrame() {
    ctx.imageSmoothingEnabled = false;

    switch (state) {
      case GAME_STATES.TITLE:
        renderer.renderTitleScreen(globalTime, saveManager.getHighestBestScore(), heroId, !isTouchPrimary);
        break;

      case GAME_STATES.OVERWORLD:
        overworld.render(ctx, globalTime);
        break;

      case GAME_STATES.PLAYING:
        renderer.renderGameplay(world, player, enemies, camera, gameplayTime);
        renderHud(ctx, player, world, currentLevel, enemies);
        break;

      case GAME_STATES.PAUSED:
        renderer.renderGameplay(world, player, enemies, camera, gameplayTime);
        renderHud(ctx, player, world, currentLevel, enemies);
        if (
          !settingsOpen &&
          !touchControls?.isEditing?.() &&
          !leaderboardOverlay?.isOpen?.() &&
          !almanacOverlay?.isOpen?.()
        ) {
          renderer.renderPauseOverlay(pauseMenuIndex);
        }
        break;

      case GAME_STATES.LEVEL_CLEAR:
        renderer.renderGameplay(world, player, enemies, camera, gameplayTime);
        renderHud(ctx, player, world, currentLevel, enemies);
        if (clearOverlayVisible) {
          renderer.renderLevelClearOverlay(lastClearStats, clearOverlayTime);
        }
        break;

      case GAME_STATES.GAME_OVER:
        if (world && player && camera) {
          renderer.renderGameplay(world, player, enemies, camera, gameplayTime);
        }
        renderer.renderGameOverOverlay(lastClearStats, stateTime);
        break;

      case GAME_STATES.VICTORY:
        renderer.renderVictoryOverlay(
          lastClearStats || {
            hero: heroId,
            score: carryOver.score,
            bestScore: activeSlot.bestScore,
            totalMedallions: activeSlot.medallions.reduce((sum, n) => sum + n, 0),
            maxMedallions: LEVELS.length * 3,
          },
          stateTime,
        );
        break;
    }
  }

  function handlePauseOptionTap(rowIndex) {
    if (state !== GAME_STATES.PAUSED || settingsOpen) return;
    pauseMenuIndex = rowIndex;
    if (rowIndex === 0) {
      audio.playSfx('pause');
      state = GAME_STATES.PLAYING;
      stateTime = 0;
      touchControls?.syncVisibility?.();
    } else if (rowIndex === 1) {
      audio.playSfx('select');
      restartCurrentStage();
    } else if (rowIndex === 2) {
      audio.playSfx('select');
      quitToOverworld();
    } else if (rowIndex === 3) {
      audio.playSfx('select');
      quitToTitle();
    }
  }

  function handleOverworldTap(gx, gy) {
    if (state !== GAME_STATES.OVERWORLD) return;
    const res = overworld.handleCanvasTap?.(gx, gy, audio);
    if (res && typeof res.startLevelIndex === 'number') {
      unlockAudioAndSyncMusic();
      startLevel(res.startLevelIndex, { useCheckpoint: false });
    }
  }

  // Wire Top-Right 🏆 Leaderboard, 📖 Almanac & ⚙ Settings Button Events
  leaderboardBtn?.addEventListener('click', () => {
    if (leaderboardOverlay?.isOpen?.()) {
      closeLeaderboard({ resumeIfPausedByLeaderboard: true });
    } else {
      openLeaderboard();
    }
    leaderboardBtn.blur();
  });

  almanacBtn?.addEventListener('click', () => {
    if (almanacOverlay?.isOpen?.()) {
      closeAlmanac({ resumeIfPausedByAlmanac: true });
    } else {
      openAlmanac();
    }
    almanacBtn.blur();
  });

  settingsBtn?.addEventListener('click', () => {
    if (settingsOpen) {
      closeSettings({ resumeIfPausedBySettings: true });
    } else {
      openSettings();
    }
    settingsBtn.blur();
  });

  settingsClose?.addEventListener('click', () => {
    closeSettings({ resumeIfPausedBySettings: true });
  });

  settingsModal?.addEventListener('click', (e) => {
    if (e.target === settingsModal) {
      closeSettings({ resumeIfPausedBySettings: true });
    }
  });

  settingsPaceGroup?.querySelectorAll('[data-speed-index]').forEach((btn) => {
    btn.addEventListener('click', () => {
      unlockAudioAndSyncMusic();
      const idx = Number(btn.getAttribute('data-speed-index'));
      setSpeedIndex(idx, { persist: true, playSfx: true });
      btn.blur();
    });
  });

  settingsColorblindGroup?.querySelectorAll('[data-cb-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      unlockAudioAndSyncMusic();
      const mode = btn.getAttribute('data-cb-mode');
      colorblind?.setMode?.(mode);
      audio.playSfx('select');
      btn.blur();
    });
  });

  settingsMuteBtn?.addEventListener('click', () => {
    toggleMute();
    settingsMuteBtn.blur();
  });

  settingsTrippyBtn?.addEventListener('click', () => {
    toggleTrippyFx();
    settingsTrippyBtn.blur();
  });

  settingsFullscreenBtn?.addEventListener('click', async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen?.();
      } else {
        await document.documentElement?.requestFullscreen?.();
        await screen.orientation?.lock?.('landscape')?.catch?.(() => {});
      }
    } catch {
      // Ignore fullscreen/orientation lock rejections on browsers that restrict it (e.g. iOS Safari)
    }
    syncSettingsUi();
    settingsFullscreenBtn.blur();
  });
  document.addEventListener('fullscreenchange', () => {
    syncCanvasViewport();
    syncSettingsUi();
  });
  window.addEventListener('resize', syncCanvasViewport);
  window.addEventListener('orientationchange', syncCanvasViewport);

  settingsPadGroup?.querySelectorAll('[data-pad-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.getAttribute('data-pad-mode');
      touchControls?.setMode?.(mode);
      syncSettingsUi();
      btn.blur();
    });
  });

  settingsCustomizePadBtn?.addEventListener('click', () => {
    closeSettings({ resumeIfPausedBySettings: false });
    touchControls?.openEditor?.();
    settingsCustomizePadBtn.blur();
  });

  actionResumeBtn?.addEventListener('click', () => {
    if (state === GAME_STATES.PAUSED) {
      pausedBySettings = true;
    }
    closeSettings({ resumeIfPausedBySettings: true });
  });

  actionRestartBtn?.addEventListener('click', () => {
    audio.playSfx('select');
    restartCurrentStage();
  });

  actionTutorialBtn?.addEventListener('click', () => {
    unlockAudioAndSyncMusic();
    audio.playSfx('select');
    closeSettings({ resumeIfPausedBySettings: false });
    tutorial?.reset?.();
    if (state === GAME_STATES.PLAYING || state === GAME_STATES.PAUSED) {
      state = GAME_STATES.PLAYING;
      stateTime = 0;
      tutorial?.start?.({ force: true });
      syncTutorialVisibility();
      touchControls?.syncVisibility?.();
    } else {
      startLevel(0, { useCheckpoint: false });
    }
    actionTutorialBtn.blur();
  });

  actionMapBtn?.addEventListener('click', () => {
    audio.playSfx('select');
    quitToOverworld();
  });

  actionSavesBtn?.addEventListener('click', () => {
    audio.playSfx('select');
    openSavePicker();
  });

  savePickerClose?.addEventListener('click', () => {
    audio.playSfx('select');
    closeSavePicker();
  });

  savePickerModal?.addEventListener('click', (e) => {
    if (e.target === savePickerModal) {
      closeSavePicker();
    }
  });

  touchControls = createTouchControls({
    input,
    canvas,
    onFirstInteraction: unlockAudioAndSyncMusic,
    onPauseIfPlaying: () => {
      if (state === GAME_STATES.PLAYING) {
        pauseMenuIndex = 0;
        state = GAME_STATES.PAUSED;
        stateTime = 0;
        syncSettingsUi();
      }
    },
    getGameState: () => state,
    isModalOpen: isAnyModalOpen,
    onPauseOptionTap: handlePauseOptionTap,
    onOverworldTap: handleOverworldTap,
    onModeChange: () => syncSettingsUi(),
  });

  function handleAppBackground() {
    audio.suspendForBackground?.();
    input.reset();
    if (state === GAME_STATES.PLAYING && !pendingDeath) {
      pauseMenuIndex = 0;
      state = GAME_STATES.PAUSED;
      stateTime = 0;
      syncSettingsUi();
      touchControls?.syncVisibility?.();
    }
  }

  function handleAppForeground() {
    if (document.hidden) return;
    if (audioUnlocked) {
      audio.resumeFromBackground?.();
    }
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      handleAppBackground();
    } else {
      handleAppForeground();
    }
  });
  window.addEventListener('pagehide', handleAppBackground);
  window.addEventListener('freeze', handleAppBackground);
  window.addEventListener('blur', handleAppBackground);
  window.addEventListener('pageshow', handleAppForeground);
  window.addEventListener('focus', handleAppForeground);

  // Also ensure audio resumes on next user gesture (iOS Safari sometimes requires a tap after returning from background)
  const resumeAudioOnGesture = () => {
    unlockAudioAndSyncMusic();
    if (!document.hidden && audioUnlocked) {
      audio.resumeFromBackground?.();
    }
  };
  window.addEventListener('pointerdown', resumeAudioOnGesture, { passive: true });
  window.addEventListener('touchstart', resumeAudioOnGesture, { passive: true });
  window.addEventListener('keydown', resumeAudioOnGesture);
  window.addEventListener('appinstalled', () => {
    trackEvent('pwa_install');
  });

  // Apply URL query parameters (?level=1..12, ?screen=overworld|title, ?trip=..., ?speed=..., ?slot=1|2|3)
  const params = new URLSearchParams(window.location.search);
  const slotParam = params.get('slot');
  if (slotParam) {
    const parsedSlot = Number.parseInt(slotParam, 10);
    if (Number.isInteger(parsedSlot) && parsedSlot >= 1 && parsedSlot <= SLOT_COUNT) {
      saveManager.selectSlot(parsedSlot - 1);
      hydrateFromActiveSlot();
    }
  }

  const levelParam = params.get('level');
  const screenParam = params.get('screen');
  const tripParam = params.get('trip');
  const speedParam = parseSpeedParam(params.get('speed'));
  if (speedParam !== null) {
    setSpeedIndex(speedParam, { persist: false, playSfx: false });
  }

  if (levelParam) {
    const parsed = Number.parseInt(levelParam, 10);
    if (Number.isInteger(parsed) && parsed >= 1 && parsed <= LEVELS.length) {
      startLevel(parsed - 1, { useCheckpoint: false });
      if (tripParam) {
        applyTripParam(tripParam);
      }
      stepFixed(DT);
    }
  } else if (screenParam === 'overworld') {
    enterOverworld(0);
  } else if (screenParam === 'title') {
    state = GAME_STATES.TITLE;
    stateTime = 0;
  }

  // First-launch Colorblind / Visual Display Mode prompt (shown once on initial launch)
  if (!levelParam && colorblind && !colorblind.hasChosenBefore()) {
    colorblind.openPrompt({
      onComplete: () => {
        input.reset();
        syncSettingsUi();
        touchControls?.syncVisibility?.();
      },
    });
  }

  // Expose read-only debug hook for automated inspection
  const debugHook = Object.freeze({
    get state() {
      return state;
    },
    get levelIndex() {
      return currentLevelIndex;
    },
    get levelCode() {
      return currentLevel?.code ?? null;
    },
    get levelName() {
      return currentLevel?.name ?? null;
    },
    get levelCount() {
      return LEVELS.length;
    },
    get fps() {
      return Math.round(currentFps);
    },
    get score() {
      return player?.score ?? carryOver.score;
    },
    get bestScore() {
      return activeSlot.bestScore;
    },
    get coins() {
      return player?.coins ?? carryOver.coins;
    },
    get lives() {
      return player?.lives ?? carryOver.lives;
    },
    get timeLeft() {
      return world ? Math.ceil(world.timeLeft || 0) : null;
    },
    get medallions() {
      if (!world) return 0;
      return world.medallionsCollected instanceof Set
        ? world.medallionsCollected.size
        : Number(world.medallionsCollected || 0);
    },
    get dreamEffect() {
      return world?.dreamEffect ?? null;
    },
    get dreamTimer() {
      return Math.round((world?.dreamTimer || 0) * 100) / 100;
    },
    get dizzyTimer() {
      return Math.round((player?.dizzyTimer || 0) * 100) / 100;
    },
    get trippyFxEnabled() {
      return trippyFxEnabled;
    },
    get bossArenaLocked() {
      return Boolean(world?.bossArenaLocked);
    },
    get bossDefeated() {
      return Boolean(world?.bossDefeated);
    },
    get speed() {
      const p = getSpeedPreset();
      return Object.freeze({
        index: speedIndex,
        id: p.id,
        label: p.label,
        timeScale: p.timeScale,
        scoreMult: p.scoreMult,
      });
    },
    get saveSlot() {
      return Object.freeze({
        index: saveManager.getActiveIndex(),
        slotNumber: saveManager.getActiveIndex() + 1,
        summary: saveManager.getSlotSummary(saveManager.getActiveIndex(), LEVELS),
      });
    },
    get analytics() {
      return getAnalyticsSnapshot();
    },
    get overworldWorld() {
      return overworld.getActiveWorld?.() ?? null;
    },
    get player() {
      if (!player) return null;
      return Object.freeze({
        x: Math.round(player.x * 10) / 10,
        y: Math.round(player.y * 10) / 10,
        vx: Math.round((player.vx || 0) * 10) / 10,
        vy: Math.round((player.vy || 0) * 10) / 10,
        power: player.power ?? 0,
        facing: player.facing ?? 1,
        onGround: Boolean(player.onGround),
        reserveItem: player.reserveItem ?? null,
        pMeter: Math.round((player.pMeter || 0) * 100) / 100,
        dizzyTimer: Math.round((player.dizzyTimer || 0) * 100) / 100,
        wallSliding: player.wallSliding ?? 0,
      });
    },
    get camera() {
      if (!camera) return null;
      return Object.freeze({ x: camera.x, y: camera.y });
    },
    get viewport() {
      return Object.freeze({ width: VIEWPORT.width, height: VIEWPORT.height });
    },
    get enemiesAlive() {
      if (!enemies) return 0;
      return enemies.filter((e) => e && e.alive !== false && !e.dead).length;
    },
  });

  Object.defineProperty(window, '__GAME__', {
    value: debugHook,
    writable: false,
    configurable: false,
    enumerable: true,
  });

  syncSettingsUi();
  touchControls?.syncVisibility?.();
  renderFrame();

  // Fixed-timestep accumulator loop (60 Hz)
  let lastTimestamp = performance.now();
  let accumulator = 0;
  let fpsFrames = 0;
  let fpsTimer = 0;

  function frame(now) {
    const rawDt = Math.max(0, (now - lastTimestamp) / 1000);
    lastTimestamp = now;
    const clampedDt = Math.min(rawDt, 0.1);
    accumulator += clampedDt;

    fpsFrames += 1;
    fpsTimer += rawDt;
    if (fpsTimer >= 0.5) {
      currentFps = fpsFrames / fpsTimer;
      fpsFrames = 0;
      fpsTimer = 0;
    }

    let steps = 0;
    while (accumulator >= DT && steps < 5) {
      stepFixed(DT);
      accumulator -= DT;
      steps += 1;
    }
    if (steps >= 5) {
      accumulator = 0;
    }

    renderFrame();
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initGame, { once: true });
  } else {
    initGame();
  }
}
