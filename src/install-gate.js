/**
 * Mobile Browser PWA Install Gate for Stefi's Sunburst Isles.
 *
 * Detects mobile phones running inside a regular browser (or in-app browser like WhatsApp/Instagram)
 * rather than as an installed Home Screen PWA, and presents a polished 16-bit install gate:
 * - Android Chrome/Edge: native 1-tap INSTALL button via `beforeinstallprompt` (with menu fallback)
 * - iOS Safari: visual 2-step Share -> Add to Home Screen guide
 * - iOS in-app browsers (WhatsApp, Instagram, Chrome on iOS): prompt to Open in Safari first
 * - Desktop browsers & already-installed standalone/fullscreen PWAs: never shown
 */

export function detectMobileBrowserEnv({
  userAgent = '',
  maxTouchPoints = 0,
  innerWidth = 1024,
  innerHeight = 768,
  isStandalone = false,
  search = '',
} = {}) {
  const params = new URLSearchParams(search || '');
  if (params.get('preview') === 'browser') {
    return { shouldGate: false, platform: 'bypass', isMobile: false, isStandalone };
  }
  if (isStandalone) {
    return { shouldGate: false, platform: 'installed', isMobile: true, isStandalone: true };
  }

  const ua = String(userAgent || '');
  const isIPhoneOrIPod = /iPhone|iPod/i.test(ua);
  const isIPad = /iPad/i.test(ua) || (/Macintosh/i.test(ua) && maxTouchPoints > 1);
  const isIOS = isIPhoneOrIPod || isIPad;
  const isAndroid = /Android/i.test(ua);
  const isGenericMobile = /Mobile|webOS|BlackBerry|IEMobile|Opera Mini/i.test(ua);
  const smallestSide = Math.min(Number(innerWidth) || 1024, Number(innerHeight) || 768);
  const isPhoneSizedTouch = maxTouchPoints > 0 && smallestSide > 0 && smallestSide <= 540;

  const isMobile = isIOS || isAndroid || isGenericMobile || isPhoneSizedTouch;
  if (!isMobile) {
    return { shouldGate: false, platform: 'desktop', isMobile: false, isStandalone: false };
  }

  const isInAppBrowser = /FBAN|FBAV|Instagram|WhatsApp|Line\/|MicroMessenger|Snapchat|TikTok|Twitter/i.test(ua);

  if (isIOS) {
    const isNonSafariIOS = /CriOS|FxiOS|EdgiOS|OPiOS/i.test(ua) || isInAppBrowser;
    return {
      shouldGate: true,
      platform: isNonSafariIOS ? 'ios-inapp' : 'ios-safari',
      isMobile: true,
      isStandalone: false,
    };
  }

  if (isAndroid) {
    return {
      shouldGate: true,
      platform: isInAppBrowser ? 'android-inapp' : 'android',
      isMobile: true,
      isStandalone: false,
    };
  }

  return {
    shouldGate: true,
    platform: 'mobile-other',
    isMobile: true,
    isStandalone: false,
  };
}

function checkIsStandalone() {
  if (typeof window === 'undefined') return false;
  try {
    if (window.navigator?.standalone === true) return true;
    if (
      window.matchMedia?.('(display-mode: standalone)')?.matches ||
      window.matchMedia?.('(display-mode: fullscreen)')?.matches ||
      window.matchMedia?.('(display-mode: minimal-ui)')?.matches
    ) {
      return true;
    }
  } catch {
    // Ignore matchMedia errors
  }
  return false;
}

const STYLE_ID = 'stefi-install-gate-styles';
const GATE_CSS = `
.install-gate-backdrop {
  position: fixed;
  inset: 0;
  z-index: 9999;
  display: flex;
  align-items: center;
  justify-content: center;
  padding:
    max(16px, env(safe-area-inset-top))
    max(16px, env(safe-area-inset-right))
    max(16px, env(safe-area-inset-bottom))
    max(16px, env(safe-area-inset-left));
  background: radial-gradient(circle at 50% 24%, #291c5c 0%, #0b0818 78%);
  font-family: ui-monospace, 'SFMono-Regular', 'Menlo', 'Consolas', 'Liberation Mono', monospace;
  color: #f4f6ff;
  overflow-y: auto;
}

.install-gate-card {
  width: min(410px, 100%);
  padding: 22px 18px 20px;
  background: #191334;
  border: 2px solid #f7be2b;
  border-radius: 0;
  box-shadow:
    0 0 0 3px #0e091c,
    0 8px 0 3px #0e091c,
    inset 0 2px 0 #fff5a3;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 14px;
}

.install-gate-icon {
  width: 84px;
  height: 84px;
  image-rendering: pixelated;
  image-rendering: crisp-edges;
  border: 2px solid #f7be2b;
  box-shadow: 0 4px 0 #0e091c;
}

.install-gate-kicker {
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.16em;
  color: #6fe8ff;
  text-transform: uppercase;
}

.install-gate-title {
  margin: 0;
  font-size: 20px;
  font-weight: 800;
  letter-spacing: 0.1em;
  color: #ffe04d;
  text-shadow: 0 3px 0 #0e091c;
  line-height: 1.2;
}

.install-gate-sub {
  margin: 0;
  font-size: 12px;
  line-height: 1.5;
  color: #cfd6f4;
}

.install-gate-cta {
  width: 100%;
  appearance: none;
  border: 2px solid #fff5a3;
  background: linear-gradient(180deg, #f7be2b 0%, #d48610 100%);
  color: #160c29;
  font-family: inherit;
  font-size: 14px;
  font-weight: 900;
  letter-spacing: 0.1em;
  padding: 13px 16px;
  border-radius: 0;
  cursor: pointer;
  box-shadow:
    0 0 0 2px #0e091c,
    0 4px 0 2px #0e091c;
}

.install-gate-cta:active {
  transform: translateY(2px);
  box-shadow:
    0 0 0 2px #0e091c,
    0 2px 0 2px #0e091c;
}

.install-gate-steps {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 10px;
  text-align: left;
  padding: 12px;
  background: #120d26;
  border: 2px solid #4c427a;
}

.install-gate-step {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  font-size: 12px;
  line-height: 1.45;
  color: #e8ecff;
}

.install-gate-num {
  flex: 0 0 22px;
  height: 22px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: #5c420e;
  border: 2px solid #f7be2b;
  color: #fff5a3;
  font-size: 11px;
  font-weight: 900;
}

.install-gate-step strong {
  color: #fff5a3;
}

.install-gate-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 1px 6px;
  background: #251d4d;
  border: 1px solid #6fe8ff;
  color: #aef4ff;
  font-weight: 800;
  font-size: 11px;
  vertical-align: middle;
}

.install-gate-note {
  font-size: 10.5px;
  color: #9ba5cc;
  line-height: 1.4;
}
`;

function injectStyles() {
  if (typeof document === 'undefined' || !document.head) return;
  if (document.getElementById(STYLE_ID)) return;
  const el = document.createElement('style');
  el.id = STYLE_ID;
  el.textContent = GATE_CSS;
  document.head.appendChild(el);
}

/**
 * Checks whether the current mobile browser session should be gated behind the
 * Home Screen PWA install experience. Returns `{ gated: true }` if gated so
 * the caller can pause game boot until installed.
 */
export function initMobileInstallGate() {
  if (typeof window === 'undefined' || typeof document === 'undefined' || !document.body) {
    return { gated: false, platform: 'headless' };
  }

  const env = detectMobileBrowserEnv({
    userAgent: window.navigator?.userAgent || '',
    maxTouchPoints: window.navigator?.maxTouchPoints || 0,
    innerWidth: window.innerWidth,
    innerHeight: window.innerHeight,
    isStandalone: checkIsStandalone(),
    search: window.location?.search || '',
  });

  if (!env.shouldGate) {
    return { gated: false, platform: env.platform };
  }

  injectStyles();

  let deferredPrompt = null;
  const backdrop = document.createElement('div');
  backdrop.className = 'install-gate-backdrop';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-label', "Install Stefi's Sunburst Isles App");

  const card = document.createElement('div');
  card.className = 'install-gate-card';

  const icon = document.createElement('img');
  icon.className = 'install-gate-icon';
  icon.src = './icons/icon-192.png';
  icon.alt = "Stefi's Sunburst Isles";

  const kicker = document.createElement('div');
  kicker.className = 'install-gate-kicker';
  kicker.textContent = 'FULLSCREEN MOBILE APP';

  const title = document.createElement('h1');
  title.className = 'install-gate-title';
  title.textContent = "INSTALL STEFI'S SUNBURST ISLES";

  const sub = document.createElement('p');
  sub.className = 'install-gate-sub';
  sub.textContent =
    'Add this game to your Home Screen for true fullscreen play, smooth controls, and offline access — no App Store needed!';

  const installBtn = document.createElement('button');
  installBtn.type = 'button';
  installBtn.className = 'install-gate-cta';
  installBtn.textContent = '⬇ INSTALL APP NOW';
  installBtn.hidden = true;

  const stepsBox = document.createElement('div');
  stepsBox.className = 'install-gate-steps';

  const note = document.createElement('div');
  note.className = 'install-gate-note';

  function addStep(num, html) {
    const row = document.createElement('div');
    row.className = 'install-gate-step';
    const badge = document.createElement('span');
    badge.className = 'install-gate-num';
    badge.textContent = String(num);
    const body = document.createElement('div');
    body.innerHTML = html;
    row.appendChild(badge);
    row.appendChild(body);
    stepsBox.appendChild(row);
  }

  if (env.platform === 'ios-safari') {
    addStep(1, 'Tap the <span class="install-gate-badge">⎋ Share</span> button at the bottom of Safari.');
    addStep(2, 'Scroll down and tap <span class="install-gate-badge">＋ Add to Home Screen</span>, then tap <strong>Add</strong>.');
    addStep(3, 'Launch <strong>Stefi\'s Isles</strong> from your Home Screen to play fullscreen!');
    note.textContent = 'Takes 5 seconds · Uses zero App Store storage.';
  } else if (env.platform === 'ios-inapp') {
    addStep(1, 'Tap the browser menu (<span class="install-gate-badge">⋯</span> or <span class="install-gate-badge">🧭</span>) and choose <strong>Open in Safari</strong>.');
    addStep(2, 'In Safari, tap <span class="install-gate-badge">⎋ Share</span> → <span class="install-gate-badge">＋ Add to Home Screen</span>.');
    addStep(3, 'Open <strong>Stefi\'s Isles</strong> from your Home Screen to play!');
    note.textContent = 'iOS only allows installing Home Screen apps from Safari.';
  } else if (env.platform === 'android-inapp') {
    addStep(1, 'Tap <span class="install-gate-badge">⋮ Menu</span> and choose <strong>Open in Chrome</strong>.');
    addStep(2, 'Tap <strong>Install App</strong> (or <span class="install-gate-badge">⋮</span> → <strong>Add to Home screen</strong>).');
    addStep(3, 'Open <strong>Stefi\'s Isles</strong> from your Home Screen to play fullscreen!');
    note.textContent = 'In-app browsers block fullscreen installation.';
  } else {
    addStep(1, 'Tap <span class="install-gate-badge">⋮ Menu</span> in the top-right corner of your browser.');
    addStep(2, 'Tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.');
    addStep(3, 'Launch <strong>Stefi\'s Isles</strong> from your Home Screen for fullscreen play!');
    note.textContent = 'If an Install button appears above, tap it for 1-click install!';
  }

  installBtn.addEventListener('click', async () => {
    if (!deferredPrompt) return;
    installBtn.disabled = true;
    installBtn.textContent = 'OPENING INSTALLER...';
    try {
      deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice?.outcome === 'accepted') {
        installBtn.textContent = 'INSTALLED! OPEN FROM HOME SCREEN';
        note.textContent = "Awesome! Open Stefi's Isles from your Home Screen to play.";
      } else {
        installBtn.disabled = false;
        installBtn.textContent = '⬇ INSTALL APP NOW';
      }
    } catch {
      installBtn.disabled = false;
      installBtn.textContent = '⬇ INSTALL APP NOW';
    }
    deferredPrompt = null;
  });

  window.addEventListener('beforeinstallprompt', (ev) => {
    ev.preventDefault();
    deferredPrompt = ev;
    installBtn.hidden = false;
    note.textContent = 'Tap the golden button above for instant 1-tap install!';
  });

  window.addEventListener('appinstalled', () => {
    installBtn.hidden = false;
    installBtn.disabled = true;
    installBtn.textContent = '✓ INSTALLED! OPEN FROM HOME SCREEN';
    note.textContent = "You're all set — launch Stefi's Isles from your Home Screen!";
  });

  card.appendChild(icon);
  card.appendChild(kicker);
  card.appendChild(title);
  card.appendChild(sub);
  card.appendChild(installBtn);
  card.appendChild(stepsBox);
  card.appendChild(note);
  backdrop.appendChild(card);
  document.body.appendChild(backdrop);

  return { gated: true, platform: env.platform };
}
