/**
 * Privacy-friendly player & event analytics adapter for Stefi's Sunburst Isles.
 *
 * Supports optional third-party cookieless providers (GoatCounter, Cloudflare
 * Web Analytics, Umami) configured via ANALYTICS_CONFIG or window.__ANALYTICS_CONFIG__.
 * Loads zero external scripts and logs zero console errors when unconfigured.
 * Always keeps lightweight local play telemetry in localStorage exposed on window.__GAME__.analytics.
 */

export const ANALYTICS_STORAGE_KEY = 'kips_sunburst_isles_analytics_v1';

export const ANALYTICS_CONFIG = {
  goatcounterSite: '',
  cloudflareToken: '',
  umamiUrl: '',
  umamiWebsiteId: '',
};

const MAX_RECENT_EVENTS = 25;

let initialized = false;
let activeProviders = [];
let telemetry = {
  sessions: 0,
  stagesStarted: 0,
  stagesCleared: 0,
  bossesDefeated: 0,
  pwaInstalls: 0,
  lastEvent: null,
  recentEvents: [],
};

function getStorage() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // Ignore restricted storage
  }
  return null;
}

function loadLocalTelemetry() {
  const storage = getStorage();
  if (!storage) return;
  try {
    const raw = storage.getItem(ANALYTICS_STORAGE_KEY);
    if (!raw) return;
    const p = JSON.parse(raw);
    if (!p || typeof p !== 'object') return;
    telemetry = {
      sessions: Math.max(0, Number(p.sessions) || 0),
      stagesStarted: Math.max(0, Number(p.stagesStarted) || 0),
      stagesCleared: Math.max(0, Number(p.stagesCleared) || 0),
      bossesDefeated: Math.max(0, Number(p.bossesDefeated) || 0),
      pwaInstalls: Math.max(0, Number(p.pwaInstalls) || 0),
      lastEvent: p.lastEvent || null,
      recentEvents: Array.isArray(p.recentEvents) ? p.recentEvents.slice(-MAX_RECENT_EVENTS) : [],
    };
  } catch {
    // Ignore malformed data
  }
}

function saveLocalTelemetry() {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.setItem(ANALYTICS_STORAGE_KEY, JSON.stringify(telemetry));
  } catch {
    // Ignore quota errors
  }
}

function resolveConfig(override) {
  const globalCfg =
    typeof window !== 'undefined' && window.__ANALYTICS_CONFIG__ && typeof window.__ANALYTICS_CONFIG__ === 'object'
      ? window.__ANALYTICS_CONFIG__
      : {};
  return {
    ...ANALYTICS_CONFIG,
    ...globalCfg,
    ...(override && typeof override === 'object' ? override : {}),
  };
}

function injectScriptOnce(id, attrs) {
  if (typeof document === 'undefined' || !document.head) return false;
  if (document.getElementById(id)) return false;
  const script = document.createElement('script');
  script.id = id;
  for (const [k, v] of Object.entries(attrs)) {
    if (v === true) {
      script.setAttribute(k, '');
    } else if (v !== false && v !== null && v !== undefined) {
      script.setAttribute(k, String(v));
    }
  }
  document.head.appendChild(script);
  return true;
}

export function initAnalytics(configOverride = null) {
  loadLocalTelemetry();

  if (initialized) {
    return getAnalyticsSnapshot();
  }
  initialized = true;
  activeProviders = [];

  const cfg = resolveConfig(configOverride);

  // 1. GoatCounter (privacy-first, no cookies)
  if (cfg.goatcounterSite && typeof cfg.goatcounterSite === 'string') {
    const site = cfg.goatcounterSite.trim();
    if (site) {
      const endpoint = /^https?:\/\//i.test(site)
        ? site
        : `https://${site.replace(/\.goatcounter\.com\/?$/i, '')}.goatcounter.com/count`;
      injectScriptOnce('analytics-goatcounter', {
        async: true,
        src: 'https://gc.zgo.at/count.js',
        'data-goatcounter': endpoint,
      });
      activeProviders.push('goatcounter');
    }
  }

  // 2. Cloudflare Web Analytics
  if (cfg.cloudflareToken && typeof cfg.cloudflareToken === 'string') {
    const token = cfg.cloudflareToken.trim();
    if (token) {
      injectScriptOnce('analytics-cloudflare', {
        defer: true,
        src: 'https://static.cloudflareinsights.com/beacon.min.js',
        'data-cf-beacon': JSON.stringify({ token }),
      });
      activeProviders.push('cloudflare');
    }
  }

  // 3. Umami (self-hosted or cloud)
  if (
    cfg.umamiUrl &&
    cfg.umamiWebsiteId &&
    typeof cfg.umamiUrl === 'string' &&
    typeof cfg.umamiWebsiteId === 'string'
  ) {
    const url = cfg.umamiUrl.trim();
    const websiteId = cfg.umamiWebsiteId.trim();
    if (url && websiteId) {
      injectScriptOnce('analytics-umami', {
        defer: true,
        src: url,
        'data-website-id': websiteId,
      });
      activeProviders.push('umami');
    }
  }

  return getAnalyticsSnapshot();
}

export function trackEvent(name, meta = {}) {
  if (!name || typeof name !== 'string') return;
  const cleanMeta = meta && typeof meta === 'object' ? { ...meta } : {};
  const entry = {
    name,
    meta: cleanMeta,
    at: new Date().toISOString(),
  };

  switch (name) {
    case 'session_start':
      telemetry.sessions += 1;
      break;
    case 'stage_start':
      telemetry.stagesStarted += 1;
      break;
    case 'stage_clear':
      telemetry.stagesCleared += 1;
      break;
    case 'boss_defeat':
      telemetry.bossesDefeated += 1;
      break;
    case 'pwa_install':
      telemetry.pwaInstalls += 1;
      break;
    default:
      break;
  }

  telemetry.lastEvent = entry;
  telemetry.recentEvents.push(entry);
  if (telemetry.recentEvents.length > MAX_RECENT_EVENTS) {
    telemetry.recentEvents.splice(0, telemetry.recentEvents.length - MAX_RECENT_EVENTS);
  }
  saveLocalTelemetry();

  // Forward to configured external providers if loaded
  if (typeof window !== 'undefined') {
    try {
      if (window.goatcounter && typeof window.goatcounter.count === 'function') {
        const suffix = cleanMeta.code ? `/${cleanMeta.code}` : '';
        window.goatcounter.count({
          path: `event/${name}${suffix}`,
          title: `${name}${suffix ? ` (${cleanMeta.code})` : ''}`,
          event: true,
        });
      }
    } catch {
      // Never throw from analytics
    }

    try {
      if (window.umami && typeof window.umami.track === 'function') {
        window.umami.track(name, cleanMeta);
      }
    } catch {
      // Never throw from analytics
    }
  }
}

export function getAnalyticsSnapshot() {
  return Object.freeze({
    initialized,
    providers: Object.freeze(activeProviders.slice()),
    sessions: telemetry.sessions,
    stagesStarted: telemetry.stagesStarted,
    stagesCleared: telemetry.stagesCleared,
    bossesDefeated: telemetry.bossesDefeated,
    pwaInstalls: telemetry.pwaInstalls,
    lastEvent: telemetry.lastEvent,
    recentEvents: Object.freeze(telemetry.recentEvents.slice()),
  });
}
