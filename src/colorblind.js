/**
 * Colorblind-Friendly Mode & Visual Cue System for Stefi's Sunburst Isles.
 *
 * 100% standalone ES module, zero dependencies, headless/Node-safe.
 * - Provides 5 visual display presets (Standard, Deuteranopia, Protanopia,
 *   Tritanopia, High Contrast + Symbols).
 * - Injects hidden SVG <feColorMatrix> separation filters and scoped CSS
 *   targeting `#game-canvas` plus colorblind-safe UI accent overrides.
 * - Draws razor-sharp 7x7 dark-outlined pixel badges on Canvas2D so
 *   power-ups and collectibles never rely on color alone.
 * - Presents a 16-bit SNES first-launch modal with live preview and
 *   localStorage persistence.
 */

export const COLORBLIND_STORAGE_KEY = 'stefi_colorblind_mode_v1';

export const COLORBLIND_MODES = Object.freeze([
  Object.freeze({
    id: 'off',
    label: 'Standard',
    desc: 'Original vibrant 16-bit island colors',
    swatches: Object.freeze(['#ff4d6d', '#3de070', '#38b6ff', '#ffbe1a']),
  }),
  Object.freeze({
    id: 'deuteranopia',
    label: 'Red-Green (Deuteranopia)',
    desc: 'Shifts reds & greens apart + adds item symbols',
    swatches: Object.freeze(['#0072b2', '#e69f00', '#56b4e9', '#f0e442']),
  }),
  Object.freeze({
    id: 'protanopia',
    label: 'Red-Weak (Protanopia)',
    desc: 'Boosts red/gold contrast + adds item symbols',
    swatches: Object.freeze(['#0072b2', '#f0e442', '#cc79a7', '#56b4e9']),
  }),
  Object.freeze({
    id: 'tritanopia',
    label: 'Blue-Yellow (Tritanopia)',
    desc: 'Separates blues & yellows + adds item symbols',
    swatches: Object.freeze(['#d55e00', '#009e73', '#ff70a6', '#ffffff']),
  }),
  Object.freeze({
    id: 'high_contrast',
    label: 'High Contrast + Symbols',
    desc: 'Bold Okabe-Ito accents + crisp shape & letter badges',
    swatches: Object.freeze(['#0072b2', '#e69f00', '#000000', '#ffffff']),
  }),
]);

const VALID_MODE_IDS = new Set(COLORBLIND_MODES.map((m) => m.id));

const PALETTES = {
  off: {
    accent: '#f7be2b',
    danger: '#ff4d6d',
    safe: '#3de070',
    highlight: '#6fe8ff',
  },
  deuteranopia: {
    accent: '#e69f00',
    danger: '#d55e00',
    safe: '#0072b2',
    highlight: '#56b4e9',
  },
  protanopia: {
    accent: '#f0e442',
    danger: '#cc79a7',
    safe: '#0072b2',
    highlight: '#56b4e9',
  },
  tritanopia: {
    accent: '#ff70a6',
    danger: '#d55e00',
    safe: '#009e73',
    highlight: '#ffffff',
  },
  high_contrast: {
    accent: '#f0e442',
    danger: '#d55e00',
    safe: '#0072b2',
    highlight: '#ffffff',
  },
};

/**
 * Normalize any raw mode identifier into a supported colorblind mode id.
 * Defaults to `'off'`.
 *
 * @param {unknown} raw
 * @returns {'off' | 'deuteranopia' | 'protanopia' | 'tritanopia' | 'high_contrast'}
 */
export function normalizeColorblindMode(raw) {
  if (typeof raw !== 'string') return 'off';
  const cleaned = raw.trim().toLowerCase().replace(/-/g, '_');
  return VALID_MODE_IDS.has(cleaned) ? cleaned : 'off';
}

/**
 * Return the semantic colorblind palette & cue flag for a given mode.
 *
 * @param {unknown} mode
 * @returns {{ mode: string, showCues: boolean, accent: string, danger: string, safe: string, highlight: string }}
 */
export function getColorblindPalette(mode) {
  const normalized = normalizeColorblindMode(mode);
  const p = PALETTES[normalized];
  return {
    mode: normalized,
    showCues: normalized !== 'off',
    accent: p.accent,
    danger: p.danger,
    safe: p.safe,
    highlight: p.highlight,
  };
}

// 5x5 crisp pixel glyphs rendered inside a 7x7 dark-outlined badge
// (1px #0b0818 border + 5x5 high-contrast colored interior + crisp pixel symbol).
const BADGE_SPECS = {
  sunberry: {
    symbol: 'S',
    bg: '#c45d00',
    fg: '#ffffff',
    grid: [
      '.###.',
      '.#...',
      '.###.',
      '...#.',
      '.###.',
    ],
  },
  windleaf: {
    symbol: 'W',
    bg: '#0072b2',
    fg: '#ffffff',
    grid: [
      '#...#',
      '#...#',
      '#.#.#',
      '##.##',
      '#...#',
    ],
  },
  solar_bloom: {
    symbol: 'F',
    bg: '#a82068',
    fg: '#ffffff',
    grid: [
      '.###.',
      '.#...',
      '.###.',
      '.#...',
      '.#...',
    ],
  },
  oneup: {
    symbol: '1',
    bg: '#007a58',
    fg: '#ffffff',
    grid: [
      '..#..',
      '.##..',
      '..#..',
      '..#..',
      '.###.',
    ],
  },
  prism_bloom: {
    symbol: 'P',
    bg: '#5b2ea6',
    fg: '#ffffff',
    grid: [
      '.###.',
      '.#..#',
      '.###.',
      '.#...',
      '.#...',
    ],
  },
  medallion: {
    symbol: '★',
    bg: '#1b1438',
    fg: '#ffe44d',
    grid: [
      '..#..',
      '#####',
      '.###.',
      '.#.#.',
      '#...#',
    ],
  },
};

const ITEM_TYPE_ALIASES = {
  sunberry: 'sunberry',
  berry: 'sunberry',
  super: 'sunberry',
  windleaf: 'windleaf',
  leaf: 'windleaf',
  breeze: 'windleaf',
  solar_bloom: 'solar_bloom',
  solarbloom: 'solar_bloom',
  solar: 'solar_bloom',
  flower: 'solar_bloom',
  oneup: 'oneup',
  '1up': 'oneup',
  '1_up': 'oneup',
  '1-up': 'oneup',
  prism_bloom: 'prism_bloom',
  prismbloom: 'prism_bloom',
  prism: 'prism_bloom',
  medallion: 'medallion',
  star: 'medallion',
};

function resolveBadgeSpec(itemType) {
  if (typeof itemType !== 'string') return null;
  const key = ITEM_TYPE_ALIASES[itemType.trim().toLowerCase()];
  return key ? BADGE_SPECS[key] : null;
}

/**
 * Draw a crisp 7x7 dark-outlined pixel badge with a clear single-letter symbol
 * (`S` Sunberry, `W` Windleaf, `F` Solar Bloom, `1` 1-UP, `P` Prism Bloom,
 * `★` Medallion) so power-ups never rely on color alone.
 *
 * Safe to call in headless/Node environments or with invalid inputs.
 *
 * @param {CanvasRenderingContext2D | null | undefined} ctx
 * @param {string} itemType
 * @param {number} x
 * @param {number} y
 * @param {number} [w=16]
 * @param {number} [h=16]
 * @returns {string | null} Drawn badge symbol, or null if skipped.
 */
export function drawColorblindItemBadge(ctx, itemType, x, y, w = 16, h = 16) {
  if (!ctx || typeof ctx.fillRect !== 'function') return null;
  const spec = resolveBadgeSpec(itemType);
  if (!spec) return null;

  const nx = Number.isFinite(x) ? x : 0;
  const ny = Number.isFinite(y) ? y : 0;
  const nw = Number.isFinite(w) ? w : 16;
  const nh = Number.isFinite(h) ? h : 16;

  // Place 7x7 badge cleanly at the top-right corner of the item bounds
  const bx = Math.round(nx + Math.max(0, nw - 7));
  const by = Math.round(ny + (nh < 7 ? Math.floor((nh - 7) / 2) : 0));

  const hasSaveRestore = typeof ctx.save === 'function' && typeof ctx.restore === 'function';
  const prevFill = ctx.fillStyle;
  if (hasSaveRestore) ctx.save();

  // 1. 7x7 dark outer pixel border
  ctx.fillStyle = '#0b0818';
  ctx.fillRect(bx, by, 7, 7);

  // 2. 5x5 colorblind-safe high-contrast interior
  ctx.fillStyle = spec.bg;
  ctx.fillRect(bx + 1, by + 1, 5, 5);

  // 3. Crisp 1px-aligned pixel glyph
  ctx.fillStyle = spec.fg;
  for (let row = 0; row < 5; row++) {
    const line = spec.grid[row];
    for (let col = 0; col < 5; col++) {
      if (line[col] === '#') {
        ctx.fillRect(bx + 1 + col, by + 1 + row, 1, 1);
      }
    }
  }

  if (hasSaveRestore) {
    ctx.restore();
  } else {
    ctx.fillStyle = prevFill;
  }

  return spec.symbol;
}

const STYLE_ID = 'stefi-colorblind-styles';
const SVG_ID = 'stefi-colorblind-svg';
const MODAL_ID = 'stefi-colorblind-modal';

// Color-separation (daltonization / high-contrast) <feColorMatrix> definitions.
// All row sums equal 1.0 so neutral whites and grays remain clean.
const CVD_MATRICES = {
  deuteranopia:
    '1.10 -0.15 0.05 0 0  -0.10 0.95 0.15 0 0  -0.20 0.45 0.75 0 0  0 0 0 1 0',
  protanopia:
    '1.05 -0.10 0.05 0 0  0.25 0.75 0.00 0 0  0.30 -0.15 0.85 0 0  0 0 0 1 0',
  tritanopia:
    '0.95 0.25 -0.20 0 0  -0.15 1.05 0.10 0 0  0.20 -0.25 1.05 0 0  0 0 0 1 0',
  high_contrast:
    '1.18 0 0 0 -0.09  0 1.18 0 0 -0.09  0 0 1.18 0 -0.09  0 0 0 1 0',
};

const COLORBLIND_CSS = `
/* =========================================================================
 * Stefi's Sunburst Isles — Colorblind Display Filters & UI Accent Overrides
 * ========================================================================= */
body[data-colorblind='off'] #game-canvas {
  filter: none;
}

body[data-colorblind='deuteranopia'] #game-canvas {
  filter: url(#cvd-deuteranopia);
}

body[data-colorblind='protanopia'] #game-canvas {
  filter: url(#cvd-protanopia);
}

body[data-colorblind='tritanopia'] #game-canvas {
  filter: url(#cvd-tritanopia);
}

body[data-colorblind='high_contrast'] #game-canvas {
  filter: url(#cvd-high_contrast);
}

body[data-colorblind='deuteranopia'] {
  --accent-gold: #e69f00;
  --accent-gold-hi: #fff0a8;
  --accent-cyan: #56b4e9;
  --accent-coral: #d55e00;
  --accent-green: #0072b2;
  --theme-fab-border: #e69f00;
  --theme-fab-hi: #fff0a8;
}

body[data-colorblind='protanopia'] {
  --accent-gold: #f0e442;
  --accent-gold-hi: #fffbd1;
  --accent-cyan: #56b4e9;
  --accent-coral: #cc79a7;
  --accent-green: #0072b2;
  --theme-fab-border: #f0e442;
  --theme-fab-hi: #fffbd1;
}

body[data-colorblind='tritanopia'] {
  --accent-gold: #ff70a6;
  --accent-gold-hi: #ffd6e7;
  --accent-cyan: #ffffff;
  --accent-coral: #d55e00;
  --accent-green: #009e73;
  --theme-fab-border: #ff70a6;
  --theme-fab-hi: #ffd6e7;
}

body[data-colorblind='high_contrast'] {
  --surface-panel: #0b0916;
  --surface-header: #141029;
  --surface-card: #120f24;
  --surface-card-hover: #1e193d;
  --border-subtle: #9ecae1;
  --border-strong: #ffffff;
  --text-main: #ffffff;
  --text-muted: #dbe6ff;
  --accent-gold: #f0e442;
  --accent-gold-hi: #ffffff;
  --accent-cyan: #56b4e9;
  --accent-coral: #d55e00;
  --accent-green: #0072b2;
  --theme-fab-border: #ffffff;
  --theme-fab-hi: #f0e442;
}

body[data-colorblind='high_contrast'] .top-fab,
body[data-colorblind='high_contrast'] .settings-fab,
body[data-colorblind='high_contrast'] .modal-sheet {
  border-width: 3px;
}

/* =========================================================================
 * 16-Bit SNES First-Launch Visual Display Mode Modal
 * ========================================================================= */
.cb-modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 65;
  display: flex;
  align-items: center;
  justify-content: center;
  padding:
    max(10px, env(safe-area-inset-top))
    max(12px, env(safe-area-inset-right))
    max(10px, env(safe-area-inset-bottom))
    max(12px, env(safe-area-inset-left));
  background: rgba(8, 6, 20, 0.72);
  font-family: ui-monospace, 'SFMono-Regular', 'Menlo', 'Consolas', 'Liberation Mono', monospace;
  color: #f4f6ff;
}

.cb-modal-backdrop[hidden] {
  display: none;
}

.cb-modal-sheet {
  width: min(540px, 100%);
  max-height: calc(100dvh - 20px);
  display: flex;
  flex-direction: column;
  background: #191334;
  border: 2px solid #f7be2b;
  border-radius: 0;
  box-shadow:
    0 0 0 3px #0e091c,
    0 8px 0 3px #0e091c,
    inset 0 2px 0 #fff5a3;
  overflow: hidden;
}

.cb-modal-header {
  padding: 12px 16px 10px;
  background: #261d4e;
  border-bottom: 2px solid #0e091c;
  display: flex;
  flex-direction: column;
  gap: 4px;
  flex-shrink: 0;
}

.cb-modal-title {
  margin: 0;
  font-size: 13px;
  font-weight: 900;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: #ffe04d;
  text-shadow: 0 2px 0 #0e091c;
  line-height: 1.3;
}

.cb-modal-sub {
  margin: 0;
  font-size: 11px;
  line-height: 1.4;
  color: #c7d0f2;
}

.cb-mode-list {
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  overflow-y: auto;
  flex: 1 1 auto;
}

.cb-mode-card {
  appearance: none;
  width: 100%;
  text-align: left;
  padding: 10px 12px;
  background: #211a42;
  border: 2px solid #4c427a;
  border-radius: 0;
  color: #f4f6ff;
  font-family: inherit;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  box-shadow: 0 3px 0 #0e091c;
  transition: transform 0.05s steps(2), border-color 0.08s steps(2), background 0.08s steps(2);
}

.cb-mode-card:hover,
.cb-mode-card:focus-visible {
  background: #2d2459;
  border-color: #8778c7;
  outline: none;
}

.cb-mode-card.is-selected {
  background: #2c235c;
  border-color: #ffe04d;
  box-shadow:
    0 0 0 2px #0e091c,
    0 3px 0 2px #0e091c,
    inset 0 2px 0 rgba(255, 245, 163, 0.35);
}

.cb-mode-card:active {
  transform: translateY(1px);
}

.cb-mode-info {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.cb-mode-label-row {
  display: flex;
  align-items: center;
  gap: 6px;
}

.cb-mode-radio {
  flex: 0 0 12px;
  width: 12px;
  height: 12px;
  border: 2px solid #8778c7;
  background: #0e091c;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.cb-mode-card.is-selected .cb-mode-radio {
  border-color: #ffe04d;
  background: #ffe04d;
  box-shadow: inset 0 0 0 2px #0e091c;
}

.cb-mode-label {
  font-size: 12px;
  font-weight: 900;
  letter-spacing: 0.04em;
  color: #ffffff;
}

.cb-mode-card.is-selected .cb-mode-label {
  color: #ffe04d;
}

.cb-mode-desc {
  font-size: 10.5px;
  line-height: 1.35;
  color: #bfc8ea;
}

.cb-mode-visuals {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 4px;
  flex-shrink: 0;
}

.cb-swatches {
  display: flex;
  align-items: center;
  gap: 3px;
}

.cb-swatch {
  width: 14px;
  height: 14px;
  border: 2px solid #0e091c;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.35);
}

.cb-symbol-tag {
  font-size: 9px;
  font-weight: 900;
  letter-spacing: 0.08em;
  padding: 1px 5px;
  background: #0e091c;
  border: 1px solid #56b4e9;
  color: #ffffff;
}

.cb-modal-footer {
  padding: 10px 14px 12px;
  background: #140f2c;
  border-top: 2px solid #0e091c;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-shrink: 0;
}

.cb-footer-hint {
  font-size: 10px;
  color: #9ba6cf;
  line-height: 1.35;
}

.cb-continue-btn {
  appearance: none;
  flex-shrink: 0;
  min-width: 148px;
  padding: 10px 18px;
  border: 2px solid #fff5a3;
  border-radius: 0;
  background: linear-gradient(180deg, #ffe04d 0%, #f7be2b 48%, #d48610 100%);
  color: #160c29;
  font-family: inherit;
  font-size: 13px;
  font-weight: 900;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  cursor: pointer;
  box-shadow:
    0 0 0 2px #0e091c,
    0 4px 0 2px #0e091c,
    0 0 14px rgba(247, 190, 43, 0.45);
}

.cb-continue-btn:hover,
.cb-continue-btn:focus-visible {
  background: linear-gradient(180deg, #fff5a3 0%, #ffe04d 50%, #e69d18 100%);
  outline: none;
}

.cb-continue-btn:active {
  transform: translateY(2px);
  box-shadow:
    0 0 0 2px #0e091c,
    0 2px 0 2px #0e091c;
}

@media (max-width: 480px) {
  .cb-mode-card {
    flex-direction: column;
    align-items: flex-start;
  }
  .cb-mode-visuals {
    align-items: flex-start;
  }
  .cb-modal-footer {
    flex-direction: column;
    align-items: stretch;
  }
  .cb-continue-btn {
    width: 100%;
  }
}
`;

function getStorage(explicitStorage) {
  if (explicitStorage) return explicitStorage;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
    if (typeof globalThis !== 'undefined') {
      const desc = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
      if (desc && 'value' in desc && desc.value) {
        return desc.value;
      }
    }
  } catch {
    // Ignore storage access errors in restricted frames
  }
  return null;
}

function readPersistedState(storage) {
  if (!storage || typeof storage.getItem !== 'function') {
    return { mode: 'off', chosen: false };
  }
  try {
    const raw = storage.getItem(COLORBLIND_STORAGE_KEY);
    if (!raw || typeof raw !== 'string') {
      return { mode: 'off', chosen: false };
    }
    const trimmed = raw.trim();
    if (!trimmed) {
      return { mode: 'off', chosen: false };
    }
    if (trimmed.startsWith('{')) {
      const parsed = JSON.parse(trimmed);
      if (parsed && typeof parsed === 'object') {
        return {
          mode: normalizeColorblindMode(parsed.mode),
          chosen: Boolean(parsed.chosen),
        };
      }
      return { mode: 'off', chosen: false };
    }
    // Support plain string mode stored directly
    const normalized = normalizeColorblindMode(trimmed);
    const recognized = VALID_MODE_IDS.has(trimmed.toLowerCase().replace(/-/g, '_'));
    return { mode: normalized, chosen: recognized };
  } catch {
    return { mode: 'off', chosen: false };
  }
}

function writePersistedState(storage, mode, chosen) {
  if (!storage || typeof storage.setItem !== 'function') return;
  try {
    storage.setItem(
      COLORBLIND_STORAGE_KEY,
      JSON.stringify({ mode: normalizeColorblindMode(mode), chosen: Boolean(chosen) })
    );
  } catch {
    // Ignore QuotaExceededError / private browsing errors
  }
}

function ensureDomAssets() {
  if (typeof document === 'undefined' || !document.head || !document.body) {
    return { svgEl: null, styleEl: null };
  }

  let styleEl = document.getElementById(STYLE_ID);
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = STYLE_ID;
    styleEl.textContent = COLORBLIND_CSS;
    document.head.appendChild(styleEl);
  }

  let svgEl = document.getElementById(SVG_ID);
  if (!svgEl && typeof document.createElementNS === 'function') {
    const SVG_NS = 'http://www.w3.org/2000/svg';
    svgEl = document.createElementNS(SVG_NS, 'svg');
    svgEl.setAttribute('id', SVG_ID);
    svgEl.setAttribute('aria-hidden', 'true');
    svgEl.setAttribute('focusable', 'false');
    // Hidden without `display: none` so SVG CSS url(#cvd-...) filters remain active
    svgEl.style.position = 'fixed';
    svgEl.style.width = '0';
    svgEl.style.height = '0';
    svgEl.style.overflow = 'hidden';
    svgEl.style.pointerEvents = 'none';
    svgEl.style.opacity = '0';

    const defs = document.createElementNS(SVG_NS, 'defs');
    for (const [modeId, matrixValues] of Object.entries(CVD_MATRICES)) {
      const filter = document.createElementNS(SVG_NS, 'filter');
      filter.setAttribute('id', `cvd-${modeId}`);
      filter.setAttribute('color-interpolation-filters', 'sRGB');

      const matrix = document.createElementNS(SVG_NS, 'feColorMatrix');
      matrix.setAttribute('type', 'matrix');
      matrix.setAttribute('values', matrixValues);

      filter.appendChild(matrix);
      defs.appendChild(filter);
    }

    svgEl.appendChild(defs);
    document.body.appendChild(svgEl);
  }

  return { svgEl, styleEl };
}

function applyModeToDom(mode) {
  if (typeof document === 'undefined' || !document.body) return;
  if (document.body.dataset) {
    document.body.dataset.colorblind = mode;
  } else if (typeof document.body.setAttribute === 'function') {
    document.body.setAttribute('data-colorblind', mode);
  }
}

/**
 * Create a Colorblind Mode controller with persistence, live SVG filter
 * injection, and a 16-bit SNES first-launch selection modal.
 *
 * @param {{ onChange?: (mode: string, palette: ReturnType<typeof getColorblindPalette>) => void, storage?: Storage }} [options]
 */
export function createColorblindController({ onChange, storage } = {}) {
  const store = getStorage(storage);
  const initial = readPersistedState(store);

  let currentMode = initial.mode;
  let chosenBefore = initial.chosen;
  let promptOpen = false;
  let pendingOnComplete = null;
  let previewMode = currentMode;
  let modeBeforePrompt = currentMode;
  let modalEl = null;
  let keydownHandler = null;
  let cardButtons = [];
  let destroyed = false;

  ensureDomAssets();
  applyModeToDom(currentMode);

  function notifyChange(nextMode) {
    if (typeof onChange === 'function') {
      onChange(nextMode, getColorblindPalette(nextMode));
    }
  }

  function getMode() {
    return currentMode;
  }

  function isCueMode() {
    return currentMode !== 'off';
  }

  function hasChosenBefore() {
    return chosenBefore;
  }

  function isPromptOpen() {
    return promptOpen;
  }

  function setMode(rawMode, options = {}) {
    if (destroyed) return currentMode;
    const { markChosen = true, persist = true } = options;
    const nextMode = normalizeColorblindMode(rawMode);
    const changed = nextMode !== currentMode;

    currentMode = nextMode;
    if (markChosen) {
      chosenBefore = true;
    }

    if (persist) {
      writePersistedState(store, currentMode, chosenBefore);
    }

    ensureDomAssets();
    applyModeToDom(currentMode);

    if (changed) {
      notifyChange(currentMode);
    }
    return currentMode;
  }

  function syncModalSelection() {
    for (let i = 0; i < cardButtons.length; i++) {
      const btn = cardButtons[i];
      const isSelected = btn.dataset?.mode === previewMode;
      btn.classList?.toggle?.('is-selected', isSelected);
      btn.setAttribute?.('aria-checked', isSelected ? 'true' : 'false');
    }
  }

  function selectPreview(modeId) {
    previewMode = normalizeColorblindMode(modeId);
    // Live preview without locking `chosenBefore` until CONTINUE is pressed
    setMode(previewMode, { markChosen: false, persist: false });
    syncModalSelection();
  }

  function confirmSelection() {
    if (!promptOpen) return;
    const cb = pendingOnComplete;
    const finalMode = setMode(previewMode, { markChosen: true, persist: true });
    closePrompt({ revertPreview: false });
    if (typeof cb === 'function') {
      cb(finalMode);
    }
  }

  function removeKeyListener() {
    if (keydownHandler && typeof document !== 'undefined' && typeof document.removeEventListener === 'function') {
      document.removeEventListener('keydown', keydownHandler);
    }
    keydownHandler = null;
  }

  function closePrompt({ revertPreview = false } = {}) {
    if (!promptOpen && !modalEl) return;
    promptOpen = false;
    pendingOnComplete = null;
    removeKeyListener();

    if (modalEl && modalEl.parentNode) {
      modalEl.parentNode.removeChild(modalEl);
    }
    modalEl = null;
    cardButtons = [];

    if (revertPreview && currentMode !== modeBeforePrompt) {
      setMode(modeBeforePrompt, { markChosen: false, persist: false });
    }
  }

  function buildModalDom() {
    if (typeof document === 'undefined' || !document.body || typeof document.createElement !== 'function') {
      return null;
    }

    const existing = document.getElementById(MODAL_ID);
    if (existing && existing.parentNode) {
      existing.parentNode.removeChild(existing);
    }

    const backdrop = document.createElement('div');
    backdrop.id = MODAL_ID;
    backdrop.className = 'cb-modal-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-labelledby', 'cb-modal-title');

    const sheet = document.createElement('div');
    sheet.className = 'cb-modal-sheet';

    const header = document.createElement('div');
    header.className = 'cb-modal-header';

    const title = document.createElement('h2');
    title.id = 'cb-modal-title';
    title.className = 'cb-modal-title';
    title.textContent = "VISUAL DISPLAY MODE — Stefi's Sunburst Isles";

    const sub = document.createElement('p');
    sub.className = 'cb-modal-sub';
    sub.textContent =
      'Pick a color palette for the island. Click any option to preview live — you can change this anytime in Settings.';

    header.appendChild(title);
    header.appendChild(sub);

    const list = document.createElement('div');
    list.className = 'cb-mode-list';
    list.setAttribute('role', 'radiogroup');
    list.setAttribute('aria-label', 'Colorblind display modes');

    cardButtons = [];

    for (let i = 0; i < COLORBLIND_MODES.length; i++) {
      const m = COLORBLIND_MODES[i];
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'cb-mode-card';
      card.dataset.mode = m.id;
      card.setAttribute('role', 'radio');
      card.setAttribute('aria-checked', m.id === previewMode ? 'true' : 'false');

      const info = document.createElement('div');
      info.className = 'cb-mode-info';

      const labelRow = document.createElement('div');
      labelRow.className = 'cb-mode-label-row';

      const radio = document.createElement('span');
      radio.className = 'cb-mode-radio';
      radio.setAttribute('aria-hidden', 'true');

      const label = document.createElement('span');
      label.className = 'cb-mode-label';
      label.textContent = m.label;

      labelRow.appendChild(radio);
      labelRow.appendChild(label);

      const desc = document.createElement('span');
      desc.className = 'cb-mode-desc';
      desc.textContent = m.desc;

      info.appendChild(labelRow);
      info.appendChild(desc);

      const visuals = document.createElement('div');
      visuals.className = 'cb-mode-visuals';
      visuals.setAttribute('aria-hidden', 'true');

      const swatches = document.createElement('div');
      swatches.className = 'cb-swatches';
      for (let s = 0; s < m.swatches.length; s++) {
        const dot = document.createElement('span');
        dot.className = 'cb-swatch';
        dot.style.background = m.swatches[s];
        swatches.appendChild(dot);
      }
      visuals.appendChild(swatches);

      if (m.id !== 'off') {
        const badgeTag = document.createElement('span');
        badgeTag.className = 'cb-symbol-tag';
        badgeTag.textContent = 'S · W · F · 1 · P · ★';
        visuals.appendChild(badgeTag);
      }

      card.appendChild(info);
      card.appendChild(visuals);

      card.addEventListener('click', () => {
        selectPreview(m.id);
      });

      list.appendChild(card);
      cardButtons.push(card);
    }

    const footer = document.createElement('div');
    footer.className = 'cb-modal-footer';

    const hint = document.createElement('span');
    hint.className = 'cb-footer-hint';
    hint.textContent = chosenBefore
      ? 'Press CONTINUE to save or ESC to cancel.'
      : 'Press CONTINUE to save your display preference.';

    const continueBtn = document.createElement('button');
    continueBtn.type = 'button';
    continueBtn.className = 'cb-continue-btn';
    continueBtn.textContent = 'CONTINUE';
    continueBtn.addEventListener('click', () => {
      confirmSelection();
    });

    footer.appendChild(hint);
    footer.appendChild(continueBtn);

    sheet.appendChild(header);
    sheet.appendChild(list);
    sheet.appendChild(footer);
    backdrop.appendChild(sheet);

    document.body.appendChild(backdrop);
    return backdrop;
  }

  function openPrompt({ onComplete } = {}) {
    if (destroyed) return;
    if (promptOpen) {
      closePrompt({ revertPreview: false });
    }

    ensureDomAssets();
    modeBeforePrompt = currentMode;
    previewMode = currentMode;
    pendingOnComplete = typeof onComplete === 'function' ? onComplete : null;
    promptOpen = true;

    modalEl = buildModalDom();
    syncModalSelection();

    if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
      keydownHandler = (e) => {
        if (!promptOpen) return;
        const key = e?.key;
        if (key === 'Escape' || key === 'Esc') {
          if (chosenBefore) {
            e.preventDefault?.();
            e.stopPropagation?.();
            closePrompt({ revertPreview: true });
          }
          return;
        }
        if (key === 'ArrowDown' || key === 'ArrowRight') {
          e.preventDefault?.();
          e.stopPropagation?.();
          const idx = COLORBLIND_MODES.findIndex((m) => m.id === previewMode);
          const next = COLORBLIND_MODES[(idx + 1) % COLORBLIND_MODES.length];
          selectPreview(next.id);
          return;
        }
        if (key === 'ArrowUp' || key === 'ArrowLeft') {
          e.preventDefault?.();
          e.stopPropagation?.();
          const idx = COLORBLIND_MODES.findIndex((m) => m.id === previewMode);
          const prev = COLORBLIND_MODES[(idx - 1 + COLORBLIND_MODES.length) % COLORBLIND_MODES.length];
          selectPreview(prev.id);
          return;
        }
        if (key === 'Enter' && e?.target?.classList?.contains?.('cb-mode-card')) {
          e.preventDefault?.();
          e.stopPropagation?.();
          confirmSelection();
        }
      };
      document.addEventListener('keydown', keydownHandler);
    }
  }

  function destroy() {
    if (destroyed) return;
    closePrompt({ revertPreview: false });
    destroyed = true;
  }

  return {
    getMode,
    setMode,
    hasChosenBefore,
    openPrompt,
    closePrompt,
    isPromptOpen,
    isCueMode,
    destroy,
  };
}
