/**
 * 16-Bit Shared Leaderboard Client & Modal Overlay for Stefi's Sunburst Isles.
 *
 * Connects to the Cloudflare Worker + D1 API (`LEADERBOARD_CONFIG.endpoint`) when configured,
 * and gracefully falls back to a timestamped local leaderboard in localStorage when offline
 * or before the Worker endpoint is deployed.
 */

export const LEADERBOARD_STORAGE_KEY = 'steffis_sunburst_isles_leaderboard_v1';

export const LEADERBOARD_CONFIG = {
  endpoint: 'https://api.jkstudios.cc',
  gameId: 'sunburst-isles',
};

export const LEADERBOARD_PERIODS = [
  { id: '7d', label: '7 DAYS', ms: 7 * 24 * 60 * 60 * 1000 },
  { id: '30d', label: '30 DAYS', ms: 30 * 24 * 60 * 60 * 1000 },
  { id: '90d', label: '90 DAYS', ms: 90 * 24 * 60 * 60 * 1000 },
  { id: 'all', label: 'ALL TIME', ms: null },
];

const PERIOD_MAP = new Map(LEADERBOARD_PERIODS.map((p) => [p.id, p]));
const MAX_LOCAL_ENTRIES = 120;

export function sanitizeNickname(raw) {
  return String(raw ?? '')
    .replace(/[\x00-\x1f\x7f<>`]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 14);
}

export function filterAndRankEntries(entries, periodId = '7d', nowMs = Date.now(), limit = 25) {
  const period = PERIOD_MAP.get(periodId) || LEADERBOARD_PERIODS[0];
  const cutoff = period.ms ? nowMs - period.ms : 0;
  const bestByPlayer = new Map();

  for (const raw of Array.isArray(entries) ? entries : []) {
    if (!raw || typeof raw !== 'object') continue;
    const score = Math.max(0, Math.floor(Number(raw.score) || 0));
    if (score <= 0) continue;
    const createdAt = Number(raw.createdAt) || 0;
    if (period.ms && createdAt < cutoff) continue;

    const pid = String(raw.playerId || raw.nickname || 'anon');
    const medallions = Math.max(0, Math.floor(Number(raw.medallions) || 0));
    const maxMedallions = Math.max(1, Math.floor(Number(raw.maxMedallions) || 36));
    const candidate = {
      playerId: pid,
      nickname: sanitizeNickname(raw.nickname) || 'PLAYER',
      score,
      medallions: Math.min(maxMedallions, medallions),
      maxMedallions,
      stageCode: String(raw.stageCode || '1-1').toUpperCase(),
      allCleared: Boolean(raw.allCleared),
      hero: raw.hero === 'kip' ? 'kip' : 'stefi',
      createdAt: createdAt || nowMs,
    };

    const existing = bestByPlayer.get(pid);
    if (
      !existing ||
      candidate.score > existing.score ||
      (candidate.score === existing.score && candidate.medallions > existing.medallions) ||
      (candidate.score === existing.score &&
        candidate.medallions === existing.medallions &&
        candidate.createdAt < existing.createdAt)
    ) {
      bestByPlayer.set(pid, candidate);
    }
  }

  return Array.from(bestByPlayer.values())
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (b.medallions !== a.medallions) return b.medallions - a.medallions;
      return a.createdAt - b.createdAt;
    })
    .slice(0, Math.max(1, Math.min(50, limit)))
    .map((entry, idx) => ({ ...entry, rank: idx + 1 }));
}

function getStorage() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // Restricted storage
  }
  return null;
}

function generatePlayerId() {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID().replace(/-/g, '').slice(0, 20);
    }
  } catch {
    // Fallback below
  }
  return `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

function resolveConfig(override) {
  const globalCfg =
    typeof window !== 'undefined' &&
    window.__LEADERBOARD_CONFIG__ &&
    typeof window.__LEADERBOARD_CONFIG__ === 'object'
      ? window.__LEADERBOARD_CONFIG__
      : {};
  const merged = {
    ...LEADERBOARD_CONFIG,
    ...globalCfg,
    ...(override && typeof override === 'object' ? override : {}),
  };
  return {
    endpoint: String(merged.endpoint || '').trim().replace(/\/+$/, ''),
    gameId: String(merged.gameId || 'sunburst-isles').trim() || 'sunburst-isles',
  };
}

function loadStore() {
  const fallback = {
    playerId: generatePlayerId(),
    nickname: '',
    localEntries: [],
  };
  const storage = getStorage();
  if (!storage) return fallback;
  try {
    const raw = storage.getItem(LEADERBOARD_STORAGE_KEY);
    if (!raw) {
      storage.setItem(LEADERBOARD_STORAGE_KEY, JSON.stringify(fallback));
      return fallback;
    }
    const parsed = JSON.parse(raw);
    const store = {
      playerId:
        typeof parsed?.playerId === 'string' && parsed.playerId.length >= 6
          ? parsed.playerId
          : fallback.playerId,
      nickname: sanitizeNickname(parsed?.nickname || ''),
      localEntries: Array.isArray(parsed?.localEntries) ? parsed.localEntries.slice(-MAX_LOCAL_ENTRIES) : [],
    };
    return store;
  } catch {
    return fallback;
  }
}

function saveStore(store) {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.setItem(
      LEADERBOARD_STORAGE_KEY,
      JSON.stringify({
        playerId: store.playerId,
        nickname: store.nickname,
        localEntries: (store.localEntries || []).slice(-MAX_LOCAL_ENTRIES),
      }),
    );
  } catch {
    // Ignore quota errors
  }
}

function formatTimeAgo(timestampMs) {
  const diff = Math.max(0, Date.now() - (Number(timestampMs) || Date.now()));
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'JUST NOW';
  if (mins < 60) return `${mins}M AGO`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}H AGO`;
  const days = Math.floor(hrs / 24);
  return `${days}D AGO`;
}

const STYLE_ELEMENT_ID = 'sunburst-leaderboard-styles';
const LEADERBOARD_CSS = `
.lb-backdrop {
  position: fixed;
  inset: 0;
  z-index: 9520;
  display: flex;
  align-items: center;
  justify-content: center;
  padding:
    max(12px, env(safe-area-inset-top))
    max(12px, env(safe-area-inset-right))
    max(12px, env(safe-area-inset-bottom))
    max(12px, env(safe-area-inset-left));
  background: rgba(8, 6, 20, 0.86);
  font-family: ui-monospace, 'SFMono-Regular', 'Menlo', 'Consolas', 'Liberation Mono', monospace;
  color: #f4f6ff;
}

.lb-backdrop[hidden] {
  display: none !important;
}

.lb-modal {
  width: min(680px, 100%);
  max-height: min(88dvh, 660px);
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

.lb-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 12px 16px;
  background: #261d4e;
  border-bottom: 2px solid #0e091c;
  flex-shrink: 0;
}

.lb-title-group {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.lb-title {
  margin: 0;
  font-size: 14px;
  font-weight: 800;
  letter-spacing: 0.14em;
  color: #f7be2b;
  text-shadow: 0 2px 0 #0e091c;
}

.lb-mode-pill {
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.08em;
  padding: 3px 8px;
  border-radius: 0;
  border: 2px solid #58e897;
  background: #134a30;
  color: #b4ffd8;
  box-shadow: 0 2px 0 #0e091c;
}

.lb-mode-pill.is-local {
  border-color: #6fe8ff;
  background: #133b54;
  color: #c2f6ff;
}

.lb-header-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.lb-refresh-btn {
  appearance: none;
  border: 2px solid #6fe8ff;
  background: #153752;
  color: #c2f6ff;
  font-family: inherit;
  font-size: 12px;
  font-weight: 800;
  padding: 5px 9px;
  border-radius: 0;
  cursor: pointer;
  box-shadow: 0 3px 0 #0e091c;
}

.lb-refresh-btn:hover {
  background: #1f4f75;
  color: #ffffff;
}

.lb-close-btn {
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

.lb-close-btn:hover {
  background: #731d34;
  color: #ffffff;
}

.lb-tabs {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 10px 16px;
  background: #140f2a;
  border-bottom: 2px solid #0e091c;
  overflow-x: auto;
  flex-shrink: 0;
}

.lb-tab {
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

.lb-tab:hover {
  background: #2d2459;
  color: #ffffff;
}

.lb-tab.is-active {
  background: #5c420e;
  border-color: #f7be2b;
  color: #fff5a3;
  box-shadow:
    0 2px 0 #0e091c,
    inset 0 2px 0 #fff5a3;
}

.lb-profile-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  padding: 10px 16px;
  background: #1f183d;
  border-bottom: 2px solid #0e091c;
  flex-shrink: 0;
}

.lb-name-input {
  flex: 1 1 160px;
  min-width: 130px;
  padding: 7px 10px;
  border: 2px solid #6b5fa6;
  border-radius: 0;
  background: #120d26;
  color: #fff5a3;
  font-family: inherit;
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  outline: none;
  user-select: text;
  -webkit-user-select: text;
}

.lb-name-input:focus {
  border-color: #f7be2b;
  background: #181133;
}

.lb-submit-btn {
  appearance: none;
  border: 2px solid #f7be2b;
  background: #61430d;
  color: #fff5a3;
  font-family: inherit;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.08em;
  padding: 7px 12px;
  border-radius: 0;
  cursor: pointer;
  box-shadow:
    0 3px 0 #0e091c,
    inset 0 2px 0 #fff5a3;
}

.lb-submit-btn:hover {
  background: #805910;
  color: #ffffff;
}

.lb-submit-btn:disabled {
  opacity: 0.55;
  cursor: default;
}

.lb-status-line {
  width: 100%;
  font-size: 10.5px;
  color: #a9b2d8;
  letter-spacing: 0.04em;
}

.lb-status-line.is-ok {
  color: #7effb5;
}

.lb-status-line.is-err {
  color: #ff99a4;
}

.lb-body {
  padding: 12px 16px 16px;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
  overscroll-behavior: contain;
  flex: 1 1 auto;
}

.lb-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.lb-row {
  display: grid;
  grid-template-columns: 38px minmax(0, 1fr) auto auto;
  align-items: center;
  gap: 8px 10px;
  padding: 9px 11px;
  background: #211a42;
  border: 2px solid #4c427a;
  box-shadow: 0 3px 0 #0e091c;
}

.lb-row.is-me {
  background: #302459;
  border-color: #f7be2b;
  box-shadow:
    0 3px 0 #0e091c,
    inset 0 2px 0 rgba(255, 245, 163, 0.35);
}

.lb-rank {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 24px;
  font-size: 11px;
  font-weight: 800;
  background: #140f2b;
  border: 2px solid #5a4f8f;
  color: #d0d7f5;
}

.lb-rank.rank-1 {
  background: #6e4e0a;
  border-color: #ffd84d;
  color: #fff8b8;
}

.lb-rank.rank-2 {
  background: #3d4861;
  border-color: #cdd8f2;
  color: #ffffff;
}

.lb-rank.rank-3 {
  background: #57301b;
  border-color: #e89b5d;
  color: #ffdec2;
}

.lb-player-col {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.lb-player-top {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.lb-player-name {
  font-size: 12px;
  font-weight: 800;
  color: #ffffff;
  letter-spacing: 0.06em;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.lb-you-pill {
  font-size: 9px;
  font-weight: 800;
  padding: 1px 5px;
  background: #5c420e;
  border: 1px solid #f7be2b;
  color: #fff5a3;
}

.lb-meta {
  font-size: 10px;
  color: #a9b2d8;
}

.lb-medallions {
  font-size: 11px;
  font-weight: 800;
  color: #ffe04d;
  white-space: nowrap;
}

.lb-score {
  font-size: 13px;
  font-weight: 800;
  letter-spacing: 0.06em;
  color: #fff5a3;
  text-shadow: 0 2px 0 #0e091c;
  white-space: nowrap;
}

.lb-empty {
  padding: 28px 14px;
  text-align: center;
  font-size: 11.5px;
  line-height: 1.5;
  color: #a9b2d8;
  border: 2px dashed #433a6e;
  background: #140f2a;
}

@media (max-width: 520px) {
  .lb-header {
    padding: 10px 12px;
  }
  .lb-tabs,
  .lb-profile-bar {
    padding: 8px 12px;
  }
  .lb-body {
    padding: 10px 12px 14px;
  }
  .lb-row {
    grid-template-columns: 32px minmax(0, 1fr) auto;
    padding: 8px 9px;
  }
  .lb-medallions {
    display: none;
  }
}
`;

function injectLeaderboardStyles() {
  if (typeof document === 'undefined' || !document.head) return;
  if (document.getElementById(STYLE_ELEMENT_ID)) return;
  const styleEl = document.createElement('style');
  styleEl.id = STYLE_ELEMENT_ID;
  styleEl.textContent = LEADERBOARD_CSS;
  document.head.appendChild(styleEl);
}

/**
 * Creates a self-contained 16-bit Shared Leaderboard modal + sync client.
 */
export function createLeaderboardOverlay({ getCurrentRunStats, onClose, config } = {}) {
  const cfg = resolveConfig(config);
  const store = loadStore();

  function recordLocalEntry(stats, nicknameOverride) {
    const nick = sanitizeNickname(nicknameOverride ?? store.nickname);
    const score = Math.max(0, Math.floor(Number(stats?.score) || 0));
    if (!nick || score <= 0) return null;

    const entry = {
      playerId: store.playerId,
      nickname: nick,
      score,
      medallions: Math.max(0, Math.floor(Number(stats?.medallions) || 0)),
      maxMedallions: Math.max(1, Math.floor(Number(stats?.maxMedallions) || 36)),
      stageCode: String(stats?.stageCode || '1-1').toUpperCase(),
      allCleared: Boolean(stats?.allCleared),
      hero: stats?.hero === 'kip' ? 'kip' : 'stefi',
      createdAt: Date.now(),
    };
    store.nickname = nick;
    store.localEntries.push(entry);
    if (store.localEntries.length > MAX_LOCAL_ENTRIES) {
      store.localEntries = store.localEntries.slice(-MAX_LOCAL_ENTRIES);
    }
    saveStore(store);
    return entry;
  }

  async function postRemoteEntry(entry) {
    if (!cfg.endpoint || typeof fetch !== 'function') {
      return { ok: false, offline: true };
    }
    try {
      const res = await fetch(`${cfg.endpoint}/api/scores`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          gameId: cfg.gameId,
          playerId: entry.playerId,
          nickname: entry.nickname,
          score: entry.score,
          medallions: entry.medallions,
          maxMedallions: entry.maxMedallions,
          stageCode: entry.stageCode,
          allCleared: entry.allCleared,
          hero: entry.hero,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.ok === false) {
        return { ok: false, error: data.error || `HTTP ${res.status}` };
      }
      return { ok: true, data };
    } catch (err) {
      return { ok: false, offline: true, error: err?.message || 'Network error' };
    }
  }

  async function fetchRemoteEntries(periodId) {
    if (!cfg.endpoint || typeof fetch !== 'function') {
      return { ok: false, offline: true, entries: [] };
    }
    try {
      const url = `${cfg.endpoint}/api/scores?game=${encodeURIComponent(cfg.gameId)}&period=${encodeURIComponent(periodId)}&limit=25`;
      const res = await fetch(url, {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.ok === false || !Array.isArray(data.entries)) {
        return { ok: false, error: data.error || `HTTP ${res.status}`, entries: [] };
      }
      return { ok: true, entries: data.entries };
    } catch (err) {
      return { ok: false, offline: true, error: err?.message || 'Network error', entries: [] };
    }
  }

  async function submitRun(stats, { nickname } = {}) {
    const entry = recordLocalEntry(stats, nickname);
    if (!entry) return { ok: false, skipped: true };
    const remote = await postRemoteEntry(entry);
    return { ok: true, entry, remote };
  }

  if (typeof document === 'undefined' || !document.body) {
    return {
      open() {},
      close() {},
      isOpen() {
        return false;
      },
      refresh: async () => [],
      submitRun,
      getNickname: () => store.nickname,
      getPlayerId: () => store.playerId,
      getLocalEntries: (period = '7d') => filterAndRankEntries(store.localEntries, period),
      destroy() {},
    };
  }

  injectLeaderboardStyles();

  let opened = false;
  let activePeriod = '7d';
  let loading = false;

  const backdrop = document.createElement('div');
  backdrop.className = 'lb-backdrop';
  backdrop.hidden = true;
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-label', 'Stefi Sunburst Isles Leaderboard');

  const modal = document.createElement('div');
  modal.className = 'lb-modal';

  // Header
  const header = document.createElement('div');
  header.className = 'lb-header';

  const titleGroup = document.createElement('div');
  titleGroup.className = 'lb-title-group';

  const titleEl = document.createElement('h2');
  titleEl.className = 'lb-title';
  titleEl.textContent = 'LEADERBOARD';

  const modePill = document.createElement('span');
  modePill.className = `lb-mode-pill ${cfg.endpoint ? '' : 'is-local'}`;
  modePill.textContent = cfg.endpoint ? 'GLOBAL LIVE' : 'LOCAL BOARD';

  titleGroup.appendChild(titleEl);
  titleGroup.appendChild(modePill);

  const headerActions = document.createElement('div');
  headerActions.className = 'lb-header-actions';

  const refreshBtn = document.createElement('button');
  refreshBtn.type = 'button';
  refreshBtn.className = 'lb-refresh-btn';
  refreshBtn.textContent = '↻';
  refreshBtn.title = 'Refresh scores';
  refreshBtn.setAttribute('aria-label', 'Refresh leaderboard');

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'lb-close-btn';
  closeBtn.textContent = 'CLOSE';
  closeBtn.setAttribute('aria-label', 'Close leaderboard');

  headerActions.appendChild(refreshBtn);
  headerActions.appendChild(closeBtn);

  header.appendChild(titleGroup);
  header.appendChild(headerActions);

  // Period Tabs (7D / 30D / 90D / ALL TIME)
  const tabsEl = document.createElement('div');
  tabsEl.className = 'lb-tabs';
  const tabButtons = new Map();

  for (const period of LEADERBOARD_PERIODS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'lb-tab';
    btn.textContent = period.label;
    btn.dataset.period = period.id;
    btn.addEventListener('click', () => {
      activePeriod = period.id;
      refresh();
    });
    tabsEl.appendChild(btn);
    tabButtons.set(period.id, btn);
  }

  // Profile & Quick Post Bar
  const profileBar = document.createElement('div');
  profileBar.className = 'lb-profile-bar';

  const nameInput = document.createElement('input');
  nameInput.type = 'text';
  nameInput.className = 'lb-name-input';
  nameInput.maxLength = 14;
  nameInput.placeholder = 'YOUR NAME (E.G. STEFI)';
  nameInput.value = store.nickname;
  nameInput.setAttribute('aria-label', 'Leaderboard nickname');
  // Prevent game keyboard shortcuts while typing nickname
  nameInput.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') {
      nameInput.blur();
      return;
    }
    ev.stopPropagation();
    if (ev.key === 'Enter') {
      ev.preventDefault();
      handleManualPost();
    }
  });

  const submitBtn = document.createElement('button');
  submitBtn.type = 'button';
  submitBtn.className = 'lb-submit-btn';
  submitBtn.textContent = 'SAVE & POST BEST';

  const statusLine = document.createElement('div');
  statusLine.className = 'lb-status-line';
  statusLine.textContent = store.nickname
    ? `Signed as ${store.nickname.toUpperCase()} · Scores auto-post on stage clear!`
    : 'Set your name once to post scores & compare with friends!';

  profileBar.appendChild(nameInput);
  profileBar.appendChild(submitBtn);
  profileBar.appendChild(statusLine);

  // Body & Ranked List
  const bodyEl = document.createElement('div');
  bodyEl.className = 'lb-body';

  const listEl = document.createElement('div');
  listEl.className = 'lb-list';
  bodyEl.appendChild(listEl);

  modal.appendChild(header);
  modal.appendChild(tabsEl);
  modal.appendChild(profileBar);
  modal.appendChild(bodyEl);
  backdrop.appendChild(modal);
  document.body.appendChild(backdrop);

  function setStatus(msg, tone = '') {
    statusLine.textContent = msg;
    statusLine.className = `lb-status-line${tone ? ` is-${tone}` : ''}`;
  }

  function renderEntries(entries) {
    listEl.innerHTML = '';
    if (!entries || entries.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'lb-empty';
      empty.textContent = 'NO SCORES IN THIS WINDOW YET — PLAY A STAGE AND CLAIM #1!';
      listEl.appendChild(empty);
      return;
    }

    for (const entry of entries) {
      const isMe = entry.playerId === store.playerId;
      const row = document.createElement('div');
      row.className = `lb-row${isMe ? ' is-me' : ''}`;

      const rankEl = document.createElement('span');
      rankEl.className = `lb-rank${entry.rank <= 3 ? ` rank-${entry.rank}` : ''}`;
      rankEl.textContent = `#${entry.rank}`;

      const playerCol = document.createElement('div');
      playerCol.className = 'lb-player-col';

      const topLine = document.createElement('div');
      topLine.className = 'lb-player-top';

      const nameSpan = document.createElement('span');
      nameSpan.className = 'lb-player-name';
      nameSpan.textContent = entry.nickname;
      topLine.appendChild(nameSpan);

      if (isMe) {
        const youPill = document.createElement('span');
        youPill.className = 'lb-you-pill';
        youPill.textContent = 'YOU';
        topLine.appendChild(youPill);
      }

      const metaLine = document.createElement('div');
      metaLine.className = 'lb-meta';
      const stageLabel = entry.allCleared ? 'ALL CLEAR' : `WORLD ${entry.stageCode}`;
      metaLine.textContent = `${stageLabel} · ${formatTimeAgo(entry.createdAt)}`;

      playerCol.appendChild(topLine);
      playerCol.appendChild(metaLine);

      const medEl = document.createElement('span');
      medEl.className = 'lb-medallions';
      medEl.textContent = `★ ${entry.medallions}/${entry.maxMedallions}`;

      const scoreEl = document.createElement('span');
      scoreEl.className = 'lb-score';
      scoreEl.textContent = String(entry.score).padStart(7, '0');

      row.appendChild(rankEl);
      row.appendChild(playerCol);
      row.appendChild(medEl);
      row.appendChild(scoreEl);
      listEl.appendChild(row);
    }
  }

  async function refresh() {
    for (const [id, btn] of tabButtons.entries()) {
      btn.classList.toggle('is-active', id === activePeriod);
      btn.setAttribute('aria-pressed', String(id === activePeriod));
    }

    if (loading) return;
    loading = true;
    refreshBtn.disabled = true;

    try {
      if (cfg.endpoint) {
        const remote = await fetchRemoteEntries(activePeriod);
        if (remote.ok) {
          modePill.textContent = 'GLOBAL LIVE';
          modePill.classList.remove('is-local');
          renderEntries(remote.entries);
          return remote.entries;
        }
        modePill.textContent = 'OFFLINE CACHE';
        modePill.classList.add('is-local');
      } else {
        modePill.textContent = 'LOCAL BOARD';
        modePill.classList.add('is-local');
      }
      const localRanked = filterAndRankEntries(store.localEntries, activePeriod);
      renderEntries(localRanked);
      return localRanked;
    } finally {
      loading = false;
      refreshBtn.disabled = false;
    }
  }

  async function handleManualPost() {
    const clean = sanitizeNickname(nameInput.value);
    if (!clean) {
      setStatus('Please enter a nickname (1-14 characters).', 'err');
      nameInput.focus();
      return;
    }
    nameInput.value = clean;
    store.nickname = clean;
    saveStore(store);

    const stats = typeof getCurrentRunStats === 'function' ? getCurrentRunStats() : null;
    const score = Math.max(0, Math.floor(Number(stats?.score) || 0));
    if (score <= 0) {
      setStatus(`Saved name "${clean}"! Play any stage and your score will post automatically.`, 'ok');
      return;
    }

    submitBtn.disabled = true;
    setStatus('Posting your best score...', '');
    try {
      const res = await submitRun(stats, { nickname: clean });
      if (cfg.endpoint && res.remote?.ok) {
        setStatus(`Posted ${String(score).padStart(7, '0')} as ${clean}!`, 'ok');
      } else if (cfg.endpoint && !res.remote?.ok) {
        setStatus(`Saved locally (${res.remote?.error || 'offline'}).`, 'err');
      } else {
        setStatus(`Saved ${String(score).padStart(7, '0')} to local board as ${clean}!`, 'ok');
      }
      await refresh();
    } finally {
      submitBtn.disabled = false;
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
    nameInput.value = store.nickname;
    backdrop.hidden = false;
    refresh();
  }

  function onKeyDown(ev) {
    if (!opened) return;
    if (ev.key === 'Escape') {
      ev.preventDefault();
      close();
    }
  }

  submitBtn.addEventListener('click', handleManualPost);
  refreshBtn.addEventListener('click', () => refresh());
  closeBtn.addEventListener('click', close);
  backdrop.addEventListener('click', (ev) => {
    if (ev.target === backdrop) close();
  });
  window.addEventListener('keydown', onKeyDown);

  return {
    open,
    close,
    isOpen: () => opened,
    refresh,
    submitRun,
    getNickname: () => store.nickname,
    getPlayerId: () => store.playerId,
    getLocalEntries: (period = '7d') => filterAndRankEntries(store.localEntries, period),
    destroy() {
      window.removeEventListener('keydown', onKeyDown);
      backdrop.remove();
    },
  };
}
