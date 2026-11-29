import { createSpriteAtlas, makeCanvas } from './sprites.js';

export const ALMANAC_ENTRIES = [
  // --- ITEMS (7) ---
  {
    id: 'sunberry',
    category: 'item',
    name: 'Sunberry',
    description:
      'Grows Stefi to Super size so she can smash Brick Blocks and take an extra hit. Spare berries tuck into your Reserve Box.',
    sprite: { kind: 'item', key: 'sunberry', state: null, prism: false },
  },
  {
    id: 'solar_bloom',
    category: 'item',
    name: 'Solar Bloom',
    description:
      'Empowers Solar Stefi to fire bouncing Sunburst Bolts (F / X / Shift, or tap ✦) that split into 2 prism sparks on impact!',
    sprite: { kind: 'item', key: 'solar_bloom', state: null, prism: false },
  },
  {
    id: 'windleaf',
    category: 'item',
    name: 'Windleaf',
    description:
      'Grants Breeze Stefi an emerald gliding cloak. Hold Jump while falling to soar gently across wide gaps and line up stomps.',
    sprite: { kind: 'item', key: 'windleaf', state: null, prism: false },
  },
  {
    id: 'oneup',
    category: 'item',
    name: 'Golden Acorn 1-UP',
    description:
      'A rare sunlit acorn hidden in secret blocks and high routes. Grabbing one immediately awards Stefi an extra life.',
    sprite: { kind: 'item', key: 'oneup', state: null, prism: false },
  },
  {
    id: 'prism_bloom',
    category: 'item',
    name: 'Prism Bloom',
    description:
      'Sparks a 14s Dream Surge cycling across stages: Moonbounce (low gravity), Hyper Pulse (2x score + coin magnet), and Chrono Drift (bullet-time foes).',
    sprite: { kind: 'item', key: 'prism_bloom', state: null, prism: false },
  },
  {
    id: 'medallion',
    category: 'item',
    name: 'Sun Medallion',
    description:
      'Three giant medallions hide in every stage (36 across the isles). Each awards 1,000 points and tracks stage mastery.',
    sprite: { kind: 'item', key: 'medallion', state: null, prism: false },
  },
  {
    id: 'coin',
    category: 'item',
    name: 'Sun Coin',
    description:
      'Gleaming island coins lining safe arcs and ? Blocks. Collect 100 Sun Coins to earn an automatic 1-UP.',
    sprite: { kind: 'item', key: 'coin', state: null, prism: false },
  },

  // --- ENEMIES (7) ---
  {
    id: 'puffcap',
    category: 'enemy',
    name: 'Puffcap',
    description:
      'Plump marching mushroom patrolling sunlit paths. Stomp it flat or Spin-Jump to shatter it for chain combo points.',
    sprite: { kind: 'enemy', key: 'puffcap', state: 'walk', prism: false },
  },
  {
    id: 'clackback',
    category: 'enemy',
    name: 'Clackback',
    description:
      'Hard-shelled beetle walker. Stomp to knock it into its shell, then kick or hold Run to carry and bowl down lines of foes.',
    sprite: { kind: 'enemy', key: 'clackback', state: 'walk', prism: false },
  },
  {
    id: 'bramblewing',
    category: 'enemy',
    name: 'Bramblewing',
    description:
      'Swooping winged patrol bug. A regular stomp clips its wings to the ground, while a Spin-Jump defeats it in one hit.',
    sprite: { kind: 'enemy', key: 'bramblewing', state: 'fly', prism: false },
  },
  {
    id: 'snapbulb',
    category: 'enemy',
    name: 'Snapbulb',
    description:
      'Hungry chomper lurking inside warp pipes. Time your crossing as it hides, Spin-Jump off its jaws, or bowl it with a shell.',
    sprite: { kind: 'enemy', key: 'snapbulb', state: 'head', prism: false },
  },
  {
    id: 'spikepuff',
    category: 'enemy',
    name: 'Spikepuff',
    description:
      'Needle-backed crawler that hurts normal stomps. Bounce safely across its spikes with a Spin-Jump or sweep it with a sliding shell.',
    sprite: { kind: 'enemy', key: 'spikepuff', state: 'walk', prism: false },
  },
  {
    id: 'fuzzmote',
    category: 'enemy',
    name: 'Fuzzmote',
    description:
      'Dreamy floating spore that causes harmless dizzy drift on touch. Spin-Jump right through it to burst it for 5 coins and 500 pts!',
    sprite: { kind: 'enemy', key: 'fuzzmote', state: 'float', prism: false },
  },
  {
    id: 'phaseling',
    category: 'enemy',
    name: 'Phaseling',
    description:
      'Shy prism phantom that freezes when faced and creeps closer when you look away. Banish it cleanly with a Spin-Jump, shell, or block bump!',
    sprite: { kind: 'enemy', key: 'phaseling', state: 'chase', prism: false },
  },

  // --- BOSSES (2) ---
  {
    id: 'king_clackback',
    category: 'boss',
    name: 'King Clackback',
    description:
      'Crowned fortress tyrant who seals the arena. Leap over his hops, shockwave sparks, and rolling charges, then stomp his crown when he pauses!',
    sprite: { kind: 'enemy', key: 'king_clackback', state: 'idle', prism: false },
  },
  {
    id: 'prism_king_clackback',
    category: 'boss',
    name: 'Prism King Clackback',
    description:
      'Radiant 4-HP sovereign of Prism Vortex with rainbow afterimages and bouncing prism sparks. Spin-Jump off his rolls and stomp his crown to win!',
    sprite: { kind: 'enemy', key: 'king_clackback', state: 'idle', prism: true },
  },
];

const VALID_ALMANAC_IDS = new Set(ALMANAC_ENTRIES.map((e) => e.id));
const ENCOUNTER_SCAN_RADIUS = 260;

let sharedAtlas = null;
function getDefaultAtlas() {
  if (!sharedAtlas) {
    sharedAtlas = createSpriteAtlas();
  }
  return sharedAtlas;
}

function normalizeDiscoveredSet(raw) {
  if (raw instanceof Set) return raw;
  const out = new Set();
  if (raw && typeof raw[Symbol.iterator] === 'function') {
    for (const id of raw) {
      if (VALID_ALMANAC_IDS.has(id)) out.add(id);
    }
  }
  return out;
}

/**
 * Headless-safe gameplay scanner that records nearby/active enemies, bosses,
 * world items, and player-acquired powerups/collectibles into `discoveredSet`.
 * Returns an array of newly discovered entry IDs.
 */
export function scanGameplayEncounters(world, enemies, player, discoveredSet) {
  const targetSet = discoveredSet instanceof Set ? discoveredSet : normalizeDiscoveredSet(discoveredSet);
  const newlyDiscovered = [];

  const record = (id) => {
    if (!id || !VALID_ALMANAC_IDS.has(id)) return;
    if (!targetSet.has(id)) {
      targetSet.add(id);
      newlyDiscovered.push(id);
    }
  };

  const hasPlayer = Boolean(player && typeof player.x === 'number' && typeof player.y === 'number');
  const px = hasPlayer ? player.x + (player.w ?? 12) * 0.5 : 0;
  const py = hasPlayer ? player.y + (player.h ?? 16) * 0.5 : 0;

  if (Array.isArray(enemies)) {
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      if (!e || !e.type) continue;
      let encountered = Boolean(e.active);
      if (!encountered && hasPlayer && typeof e.x === 'number' && typeof e.y === 'number') {
        const ex = e.x + (e.w ?? 16) * 0.5;
        const ey = e.y + (e.h ?? 16) * 0.5;
        encountered = Math.hypot(ex - px, ey - py) <= ENCOUNTER_SCAN_RADIUS;
      }
      if (!encountered) continue;

      if (e.type === 'king_clackback' && e.props?.prism) {
        record('prism_king_clackback');
      } else {
        record(e.type);
      }
    }
  }

  if (Array.isArray(world?.items)) {
    for (let i = 0; i < world.items.length; i++) {
      const item = world.items[i];
      if (!item || !item.type) continue;
      if (
        item.type === 'sunberry' ||
        item.type === 'windleaf' ||
        item.type === 'solar_bloom' ||
        item.type === 'oneup'
      ) {
        record(item.type);
      }
    }
  }

  if (player) {
    const power = Number(player.power ?? 0);
    if (power >= 1 || player.reserveItem === 'sunberry') {
      record('sunberry');
    }
    if (power === 2 || player.reserveItem === 'windleaf') {
      record('windleaf');
    }
    if (power === 3 || player.reserveItem === 'solar_bloom') {
      record('solar_bloom');
    }
    if ((player.coins ?? 0) > 0) {
      record('coin');
    }
  }

  if (world) {
    const medallionCount =
      world.medallionsCollected instanceof Set
        ? world.medallionsCollected.size
        : Number(world.medallionsCollected ?? 0);
    if (medallionCount > 0) {
      record('medallion');
    }
    if (world.dreamEffect) {
      record('prism_bloom');
    }
  }

  return newlyDiscovered;
}

function getEntrySpriteCanvas(entry, atlas) {
  if (!entry?.sprite || !atlas) return null;
  const { kind, key, state, prism } = entry.sprite;

  if (kind === 'item') {
    return atlas.getItem(key, 0);
  }

  if (kind === 'enemy') {
    if (key === 'snapbulb') {
      const head = atlas.getEnemy('snapbulb', 'head', 0, 1, false);
      const stem = atlas.getEnemy('snapbulb', 'stem', 0, 1, false);
      if (!head) return null;
      if (!stem) return head;
      const w = Math.max(head.width, stem.width);
      const h = head.height + Math.max(6, stem.height - 2);
      const composite = makeCanvas(w, h);
      if (!composite) return head;
      const g = composite.getContext('2d');
      if (!g) return head;
      g.imageSmoothingEnabled = false;
      g.drawImage(stem, Math.round((w - stem.width) / 2), head.height - 2);
      g.drawImage(head, Math.round((w - head.width) / 2), 0);
      return composite;
    }

    const facing = entry.category === 'boss' ? -1 : 1;
    return atlas.getEnemy(key, state || 'walk', 0, facing, Boolean(prism));
  }

  return null;
}

/**
 * Renders an Almanac entry's pixel sprite onto `canvas` (centered, crisp 2x).
 * Undiscovered entries are drawn as a dark silhouette (#2a2f52) via `source-in`.
 */
export function renderAlmanacPortrait(canvas, entry, discovered, atlas = getDefaultAtlas()) {
  if (!canvas || !entry) return false;
  const ctx = canvas.getContext?.('2d');
  if (!ctx) return false;

  const cw = canvas.width || 96;
  const ch = canvas.height || 84;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, cw, ch);

  const spriteImg = getEntrySpriteCanvas(entry, atlas);
  if (!spriteImg) return false;

  const sw = spriteImg.width || 16;
  const sh = spriteImg.height || 16;
  const maxFitScale = Math.min((cw - 4) / sw, (ch - 4) / sh);
  const scale = maxFitScale >= 2 ? 2 : Math.max(1, Math.floor(maxFitScale));
  const drawW = Math.round(sw * scale);
  const drawH = Math.round(sh * scale);
  const dx = Math.round((cw - drawW) / 2);
  const dy = Math.round((ch - drawH) / 2);

  if (discovered) {
    ctx.drawImage(spriteImg, dx, dy, drawW, drawH);
    return true;
  }

  const silhouette = makeCanvas(sw, sh);
  if (!silhouette) return false;
  const sCtx = silhouette.getContext?.('2d');
  if (!sCtx) return false;

  sCtx.imageSmoothingEnabled = false;
  sCtx.drawImage(spriteImg, 0, 0);
  sCtx.globalCompositeOperation = 'source-in';
  sCtx.fillStyle = '#2a2f52';
  sCtx.fillRect(0, 0, sw, sh);

  ctx.drawImage(silhouette, dx, dy, drawW, drawH);
  return true;
}

const STYLE_ELEMENT_ID = 'sunburst-almanac-styles';
const ALMANAC_CSS = `
.almanac-backdrop {
  position: fixed;
  inset: 0;
  z-index: 9500;
  display: flex;
  align-items: center;
  justify-content: center;
  padding:
    max(12px, env(safe-area-inset-top))
    max(12px, env(safe-area-inset-right))
    max(12px, env(safe-area-inset-bottom))
    max(12px, env(safe-area-inset-left));
  background: rgba(8, 6, 20, 0.84);
  font-family: ui-monospace, 'SFMono-Regular', 'Menlo', 'Consolas', 'Liberation Mono', monospace;
  color: #f4f6ff;
}

.almanac-backdrop[hidden] {
  display: none !important;
}

.almanac-modal {
  width: min(740px, 100%);
  max-height: min(88dvh, 680px);
  display: flex;
  flex-direction: column;
  background: #191334;
  border: 2px solid var(--theme-fab-border, #f7be2b);
  border-radius: 0;
  box-shadow:
    0 0 0 3px #0e091c,
    0 8px 0 3px #0e091c,
    inset 0 2px 0 var(--theme-fab-hi, #fff5a3);
  overflow: hidden;
}

.almanac-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 12px 16px;
  background: #261d4e;
  border-bottom: 2px solid #0e091c;
  flex-shrink: 0;
}

.almanac-title-group {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.almanac-title {
  margin: 0;
  font-size: 14px;
  font-weight: 800;
  letter-spacing: 0.14em;
  color: #f7be2b;
  text-shadow: 0 2px 0 #0e091c;
}

.almanac-count {
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.08em;
  padding: 3px 9px;
  border-radius: 0;
  background: #4e3910;
  border: 2px solid #f7be2b;
  color: #fff5a3;
  box-shadow: 0 2px 0 #0e091c;
}

.almanac-close-btn {
  appearance: none;
  border: 2px solid #ff5c6c;
  background: #4e1526;
  color: #ffd0d5;
  font-family: inherit;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.1em;
  padding: 6px 12px;
  border-radius: 0;
  cursor: pointer;
  box-shadow:
    0 3px 0 #0e091c,
    inset 0 2px 0 rgba(255, 190, 195, 0.3);
}

.almanac-close-btn:hover {
  background: #731d34;
  color: #ffffff;
}

.almanac-close-btn:active {
  transform: translateY(2px);
  box-shadow: 0 1px 0 #0e091c;
}

.almanac-tabs {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 10px 16px;
  background: #140f2a;
  border-bottom: 2px solid #0e091c;
  overflow-x: auto;
  flex-shrink: 0;
}

.almanac-tab {
  appearance: none;
  border: 2px solid #4c427a;
  background: #211a42;
  color: #b4bce0;
  font-family: inherit;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.1em;
  padding: 5px 11px;
  border-radius: 0;
  cursor: pointer;
  white-space: nowrap;
  box-shadow: 0 2px 0 #0e091c;
}

.almanac-tab:hover {
  background: #2d2459;
  color: #ffffff;
}

.almanac-tab.is-active {
  background: #5c420e;
  border-color: #f7be2b;
  color: #fff5a3;
  box-shadow:
    0 2px 0 #0e091c,
    inset 0 2px 0 #fff5a3;
}

.almanac-body {
  padding: 14px 16px 18px;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
  overscroll-behavior: contain;
  flex: 1 1 auto;
}

.almanac-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(195px, 1fr));
  gap: 12px;
}

.almanac-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 10px;
  border-radius: 0;
  background: #211a42;
  border: 2px solid #594e8c;
  box-shadow:
    0 3px 0 #0e091c,
    inset 0 2px 0 rgba(255, 255, 255, 0.1);
}

.almanac-card.is-undiscovered {
  background: #141029;
  border-color: #302954;
}

.almanac-portrait-wrap {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  height: 92px;
  border-radius: 0;
  background: #120d26;
  border: 2px solid #3c3466;
  box-shadow: inset 0 2px 0 rgba(0, 0, 0, 0.45);
}

.almanac-card.is-undiscovered .almanac-portrait-wrap {
  background: #0d0a1c;
  border-color: #252042;
}

.almanac-portrait {
  display: block;
  width: 96px;
  height: 84px;
  image-rendering: pixelated;
  image-rendering: crisp-edges;
}

.almanac-cat-tag {
  position: absolute;
  top: 5px;
  right: 5px;
  font-size: 9px;
  font-weight: 800;
  letter-spacing: 0.1em;
  padding: 2px 6px;
  border-radius: 0;
  text-transform: uppercase;
  box-shadow: 0 2px 0 #0e091c;
}

.almanac-cat-tag.cat-item {
  background: #154a30;
  border: 2px solid #58e897;
  color: #a6ffd0;
}

.almanac-cat-tag.cat-enemy {
  background: #133c52;
  border: 2px solid #4ceeff;
  color: #a8f6ff;
}

.almanac-cat-tag.cat-boss {
  background: #521445;
  border: 2px solid #ff66d4;
  color: #ffb8f0;
}

.almanac-card-name {
  margin: 0;
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: #fff5a3;
  text-shadow: 0 2px 0 #0e091c;
}

.almanac-card.is-undiscovered .almanac-card-name {
  color: #6b739c;
  letter-spacing: 0.16em;
}

.almanac-card-desc {
  margin: 0;
  font-size: 11px;
  line-height: 1.45;
  color: #cfd6f4;
}

.almanac-card.is-undiscovered .almanac-card-desc {
  color: #555c82;
}

@media (max-width: 520px) {
  .almanac-header {
    padding: 10px 12px;
  }
  .almanac-tabs {
    padding: 8px 12px;
  }
  .almanac-body {
    padding: 10px 12px 14px;
  }
  .almanac-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }
  .almanac-card {
    padding: 8px;
  }
  .almanac-portrait-wrap {
    height: 82px;
  }
  .almanac-portrait {
    width: 84px;
    height: 74px;
  }
}
`;

function injectAlmanacStyles() {
  if (typeof document === 'undefined' || !document.head) return;
  if (document.getElementById(STYLE_ELEMENT_ID)) return;
  const styleEl = document.createElement('style');
  styleEl.id = STYLE_ELEMENT_ID;
  styleEl.textContent = ALMANAC_CSS;
  document.head.appendChild(styleEl);
}

const FILTER_TABS = [
  { id: 'all', label: 'ALL' },
  { id: 'item', label: 'ITEMS' },
  { id: 'enemy', label: 'ENEMIES' },
  { id: 'boss', label: 'BOSSES' },
];

/**
 * Creates a self-contained DOM modal for the Sunburst Almanac.
 * Injects its own scoped styles once and exposes open(), close(), isOpen(), refresh().
 */
export function createAlmanacOverlay({ getDiscovered, onClose } = {}) {
  if (typeof document === 'undefined' || !document.body) {
    return {
      open() {},
      close() {},
      isOpen() {
        return false;
      },
      refresh() {},
      destroy() {},
    };
  }

  injectAlmanacStyles();
  const atlas = getDefaultAtlas();

  let opened = false;
  let activeFilter = 'all';

  const backdrop = document.createElement('div');
  backdrop.className = 'almanac-backdrop';
  backdrop.hidden = true;
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-label', 'Sunburst Almanac');

  const modal = document.createElement('div');
  modal.className = 'almanac-modal';

  // Header
  const header = document.createElement('div');
  header.className = 'almanac-header';

  const titleGroup = document.createElement('div');
  titleGroup.className = 'almanac-title-group';

  const titleEl = document.createElement('h2');
  titleEl.className = 'almanac-title';
  titleEl.textContent = 'SUNBURST ALMANAC';

  const countEl = document.createElement('span');
  countEl.className = 'almanac-count';
  countEl.textContent = `0 / ${ALMANAC_ENTRIES.length}`;

  titleGroup.appendChild(titleEl);
  titleGroup.appendChild(countEl);

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'almanac-close-btn';
  closeBtn.textContent = 'CLOSE';
  closeBtn.setAttribute('aria-label', 'Close Sunburst Almanac');

  header.appendChild(titleGroup);
  header.appendChild(closeBtn);

  // Filter tabs
  const tabsEl = document.createElement('div');
  tabsEl.className = 'almanac-tabs';
  const tabButtons = new Map();

  for (const tab of FILTER_TABS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'almanac-tab';
    btn.textContent = tab.label;
    btn.dataset.filter = tab.id;
    btn.addEventListener('click', () => {
      activeFilter = tab.id;
      refresh();
    });
    tabsEl.appendChild(btn);
    tabButtons.set(tab.id, btn);
  }

  // Body & card grid
  const bodyEl = document.createElement('div');
  bodyEl.className = 'almanac-body';

  const gridEl = document.createElement('div');
  gridEl.className = 'almanac-grid';
  bodyEl.appendChild(gridEl);

  modal.appendChild(header);
  modal.appendChild(tabsEl);
  modal.appendChild(bodyEl);
  backdrop.appendChild(modal);
  document.body.appendChild(backdrop);

  function readDiscoveredSet() {
    const raw = typeof getDiscovered === 'function' ? getDiscovered() : null;
    return normalizeDiscoveredSet(raw);
  }

  function refresh() {
    const discovered = readDiscoveredSet();
    let discoveredCount = 0;
    for (const entry of ALMANAC_ENTRIES) {
      if (discovered.has(entry.id)) discoveredCount += 1;
    }
    countEl.textContent = `${discoveredCount} / ${ALMANAC_ENTRIES.length}`;

    for (const [id, btn] of tabButtons.entries()) {
      btn.classList.toggle('is-active', id === activeFilter);
      btn.setAttribute('aria-pressed', String(id === activeFilter));
    }

    gridEl.innerHTML = '';
    const filtered =
      activeFilter === 'all'
        ? ALMANAC_ENTRIES
        : ALMANAC_ENTRIES.filter((entry) => entry.category === activeFilter);

    for (const entry of filtered) {
      const isFound = discovered.has(entry.id);
      const card = document.createElement('article');
      card.className = `almanac-card ${isFound ? 'is-discovered' : 'is-undiscovered'}`;
      card.dataset.entryId = entry.id;

      const portraitWrap = document.createElement('div');
      portraitWrap.className = 'almanac-portrait-wrap';

      const canvas = document.createElement('canvas');
      canvas.className = 'almanac-portrait';
      canvas.width = 96;
      canvas.height = 84;
      renderAlmanacPortrait(canvas, entry, isFound, atlas);

      const catTag = document.createElement('span');
      catTag.className = `almanac-cat-tag cat-${entry.category}`;
      catTag.textContent = entry.category;

      portraitWrap.appendChild(canvas);
      portraitWrap.appendChild(catTag);

      const nameEl = document.createElement('h3');
      nameEl.className = 'almanac-card-name';
      nameEl.textContent = isFound ? entry.name : '???';

      const descEl = document.createElement('p');
      descEl.className = 'almanac-card-desc';
      descEl.textContent = isFound ? entry.description : '???';

      card.appendChild(portraitWrap);
      card.appendChild(nameEl);
      card.appendChild(descEl);
      gridEl.appendChild(card);
    }
  }

  function close() {
    if (!opened) return;
    opened = false;
    backdrop.hidden = true;
    if (typeof onClose === 'function') {
      onClose();
    }
  }

  function open() {
    opened = true;
    refresh();
    backdrop.hidden = false;
  }

  function onKeyDown(ev) {
    if (!opened) return;
    if (ev.key === 'Escape' || ev.code === 'Escape') {
      ev.preventDefault();
      ev.stopPropagation();
      close();
    }
  }

  closeBtn.addEventListener('click', close);
  backdrop.addEventListener('click', (ev) => {
    if (ev.target === backdrop) close();
  });
  window.addEventListener('keydown', onKeyDown, true);

  function destroy() {
    window.removeEventListener('keydown', onKeyDown, true);
    backdrop.remove();
  }

  return {
    open,
    close,
    isOpen() {
      return opened;
    },
    refresh,
    destroy,
  };
}
