import { POWER_STATES, SPEED_PRESETS, DEFAULT_SPEED_INDEX } from './constants.js';

export const SLOT_COUNT = 3;
export const SLOTS_STORAGE_KEY = 'kips_sunburst_isles_slots_v2';
export const LEGACY_STORAGE_KEY = 'kips_sunburst_isles_save_v1';
export const DEFAULT_LIVES = 5;

function getStorage() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // Private browsing or restricted storage
  }
  return null;
}

function clampInt(val, min, max, fallback) {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, Math.floor(num)));
}

export function createEmptySlot(levelCount = 12) {
  const count = Math.max(1, Math.floor(levelCount) || 1);
  return {
    exists: false,
    unlockedCount: 1,
    cleared: Array(count).fill(false),
    medallions: Array(count).fill(0),
    score: 0,
    bestScore: 0,
    lives: DEFAULT_LIVES,
    coins: 0,
    power: POWER_STATES.SMALL,
    reserveItem: null,
    speedIndex: DEFAULT_SPEED_INDEX,
    hero: 'stefi',
    almanac: [],
    updatedAt: null,
  };
}

export function normalizeSlot(raw, levelCount = 12) {
  const count = Math.max(1, Math.floor(levelCount) || 1);
  const base = createEmptySlot(count);
  if (!raw || typeof raw !== 'object') return base;

  const cleared = Array.from({ length: count }, (_, i) => Boolean(raw.cleared?.[i]));
  const medallions = Array.from({ length: count }, (_, i) =>
    clampInt(raw.medallions?.[i], 0, 3, 0),
  );
  const unlockedCount = clampInt(raw.unlockedCount, 1, count, 1);
  const score = clampInt(raw.score, 0, 99999999, 0);
  const bestScore = Math.max(score, clampInt(raw.bestScore, 0, 99999999, 0));
  const lives = clampInt(raw.lives, 1, 99, DEFAULT_LIVES);
  const coins = clampInt(raw.coins, 0, 99, 0);
  const power = clampInt(raw.power, POWER_STATES.SMALL, POWER_STATES.SOLAR, POWER_STATES.SMALL);
  const reserveItem = typeof raw.reserveItem === 'string' && raw.reserveItem ? raw.reserveItem : null;
  const speedIndex = clampInt(
    raw.speedIndex,
    0,
    SPEED_PRESETS.length - 1,
    DEFAULT_SPEED_INDEX,
  );
  const hero = 'stefi';
  const almanac = Array.isArray(raw.almanac)
    ? Array.from(new Set(raw.almanac.filter((id) => typeof id === 'string' && id.length > 0)))
    : [];
  const exists = Boolean(raw.exists);
  const updatedAt =
    typeof raw.updatedAt === 'number' && Number.isFinite(raw.updatedAt)
      ? raw.updatedAt
      : typeof raw.updatedAt === 'string' && raw.updatedAt
        ? Date.parse(raw.updatedAt) || null
        : null;

  return {
    exists,
    unlockedCount,
    cleared,
    medallions,
    score,
    bestScore,
    lives,
    coins,
    power,
    reserveItem,
    speedIndex,
    hero,
    almanac,
    updatedAt,
  };
}

function tryMigrateLegacyV1(storage, levelCount) {
  if (!storage) return null;
  try {
    const raw = storage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;

    const slot = normalizeSlot(
      {
        exists: true,
        unlockedCount: parsed.unlockedCount ?? 1,
        cleared: parsed.cleared,
        medallions: parsed.medallions,
        score: parsed.score ?? 0,
        bestScore: parsed.bestScore ?? 0,
        lives: parsed.lives ?? DEFAULT_LIVES,
        coins: parsed.coins ?? 0,
        power: parsed.power ?? POWER_STATES.SMALL,
        reserveItem: parsed.reserveItem ?? null,
        speedIndex: parsed.speedIndex ?? DEFAULT_SPEED_INDEX,
        updatedAt: Date.now(),
      },
      levelCount,
    );

    const hasMeaningfulProgress =
      slot.bestScore > 0 ||
      slot.unlockedCount > 1 ||
      slot.cleared.some(Boolean) ||
      slot.medallions.some((m) => m > 0);
    slot.exists = hasMeaningfulProgress;
    if (!hasMeaningfulProgress) {
      slot.updatedAt = null;
    }
    return slot;
  } catch {
    return null;
  }
}

export function createSaveManager(levelCount = 12) {
  const count = Math.max(1, Math.floor(levelCount) || 1);
  const storage = getStorage();

  let activeIndex = 0;
  let slots = Array.from({ length: SLOT_COUNT }, () => createEmptySlot(count));

  function persist() {
    if (!storage) return;
    try {
      storage.setItem(
        SLOTS_STORAGE_KEY,
        JSON.stringify({
          version: 2,
          activeIndex,
          slots,
        }),
      );
    } catch {
      // Ignore quota or storage errors
    }
  }

  function loadInitial() {
    if (!storage) return;
    try {
      const raw = storage.getItem(SLOTS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.slots)) {
          slots = Array.from({ length: SLOT_COUNT }, (_, i) =>
            normalizeSlot(parsed.slots[i], count),
          );
          activeIndex = clampInt(parsed.activeIndex, 0, SLOT_COUNT - 1, 0);
          return;
        }
      }
    } catch {
      // Fall through to legacy migration / defaults
    }

    // First-time load on v2: migrate any legacy v1 save into Slot 1
    const migrated = tryMigrateLegacyV1(storage, count);
    if (migrated) {
      slots[0] = migrated;
      activeIndex = 0;
      persist();
    }
  }

  loadInitial();

  return {
    slotCount: SLOT_COUNT,
    levelCount: count,

    getActiveIndex() {
      return activeIndex;
    },

    getSlot(index) {
      const idx = clampInt(index, 0, SLOT_COUNT - 1, 0);
      return slots[idx];
    },

    getActiveSlot() {
      return slots[activeIndex];
    },

    getSlots() {
      return slots.map((s) => ({
        ...s,
        cleared: s.cleared.slice(),
        medallions: s.medallions.slice(),
        almanac: (s.almanac || []).slice(),
      }));
    },

    selectSlot(index, { markExists = false } = {}) {
      const idx = clampInt(index, 0, SLOT_COUNT - 1, 0);
      activeIndex = idx;
      if (markExists && !slots[idx].exists) {
        slots[idx].exists = true;
        slots[idx].updatedAt = Date.now();
      }
      persist();
      return slots[idx];
    },

    saveSlot(index, patch = {}) {
      const idx = clampInt(index, 0, SLOT_COUNT - 1, activeIndex);
      const current = slots[idx];
      const merged = normalizeSlot(
        {
          ...current,
          ...patch,
          cleared: patch.cleared ? patch.cleared.slice() : current.cleared.slice(),
          medallions: patch.medallions ? patch.medallions.slice() : current.medallions.slice(),
          almanac: patch.almanac ? Array.from(patch.almanac) : (current.almanac || []).slice(),
          exists: patch.exists !== undefined ? Boolean(patch.exists) : true,
          updatedAt: Date.now(),
        },
        count,
      );
      slots[idx] = merged;
      persist();
      return merged;
    },

    saveActiveSlot(patch = {}) {
      return this.saveSlot(activeIndex, patch);
    },

    eraseSlot(index) {
      const idx = clampInt(index, 0, SLOT_COUNT - 1, 0);
      slots[idx] = createEmptySlot(count);
      persist();
      return slots[idx];
    },

    getHighestBestScore() {
      let best = 0;
      for (let i = 0; i < slots.length; i++) {
        if (slots[i].bestScore > best) best = slots[i].bestScore;
      }
      return best;
    },

    getSlotSummary(index, levels = []) {
      const idx = clampInt(index, 0, SLOT_COUNT - 1, 0);
      const s = slots[idx];
      const totalMedallions = s.medallions.reduce((sum, n) => sum + (Number(n) || 0), 0);
      const maxMedallions = count * 3;
      const clearedCount = s.cleared.filter(Boolean).length;
      const latestIdx = Math.max(0, Math.min(count - 1, s.unlockedCount - 1));
      const latestLevel = levels[latestIdx] || null;
      const worldNum = latestLevel?.world ?? Math.floor(latestIdx / 3) + 1;
      const stageNum = latestLevel?.stage ?? (latestIdx % 3) + 1;
      const worldCode = latestLevel?.code || `${worldNum}-${stageNum}`;
      const allCleared = clearedCount >= count;

      return {
        index: idx,
        label: `SLOT ${idx + 1}`,
        exists: s.exists,
        isActive: idx === activeIndex,
        worldCode,
        allCleared,
        clearedCount,
        totalLevels: count,
        totalMedallions,
        maxMedallions,
        score: s.score,
        bestScore: s.bestScore,
        lives: s.lives,
        coins: s.coins,
        speedIndex: s.speedIndex,
        almanacCount: (s.almanac || []).length,
        updatedAt: s.updatedAt,
      };
    },
  };
}
