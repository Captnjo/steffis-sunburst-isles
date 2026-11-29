import { POWER_STATES } from './constants.js';
import {
  STEFFI_PALETTES,
  SMALL_STEFFI,
  SUPER_STEFFI,
  STEFFI_HEAD_GRID,
} from './steffi-sprites.js';

export function makeCanvas(w, h) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function renderPixelGrid(rows, palette, flipX = false, scale = 1) {
  const h = rows.length;
  const w = rows[0].length;
  const c = makeCanvas(w * scale, h * scale);
  if (!c) return null;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  for (let y = 0; y < h; y++) {
    const row = rows[y];
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch === '.' || ch === ' ') continue;
      const color = palette[ch];
      if (!color) continue;
      ctx.fillStyle = color;
      const dx = flipX ? (w - 1 - x) * scale : x * scale;
      ctx.fillRect(dx, y * scale, scale, scale);
    }
  }
  return c;
}

// ---------------------------------------------------------------------------
// Crisp 5x7 SNES Bitmap Pixel Font
// ---------------------------------------------------------------------------
const FONT_5X7 = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01110', '10001', '10000', '10111', '10001', '10001', '01111'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
  J: ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  '0': ['01110', '10011', '10101', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['01110', '10000', '11110', '10001', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  '+': ['00000', '00100', '00100', '11111', '00100', '00100', '00000'],
  ':': ['00000', '00100', '00100', '00000', '00100', '00100', '00000'],
  '!': ['00100', '00100', '00100', '00100', '00100', '00000', '00100'],
  '?': ['01110', '10001', '00001', '00110', '00100', '00000', '00100'],
  '/': ['00001', '00010', '00010', '00100', '01000', '01000', '10000'],
  '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
  ',': ['00000', '00000', '00000', '00000', '00000', '00100', '01000'],
  "'": ['00100', '00100', '01000', '00000', '00000', '00000', '00000'],
  '(': ['00010', '00100', '01000', '01000', '01000', '00100', '00010'],
  ')': ['01000', '00100', '00010', '00010', '00010', '00100', '01000'],
  '[': ['01110', '01000', '01000', '01000', '01000', '01000', '01110'],
  ']': ['01110', '00010', '00010', '00010', '00010', '00010', '01110'],
  '×': ['00000', '10001', '01010', '00100', '01010', '10001', '00000'],
  '★': ['00100', '00100', '11111', '01110', '01010', '10001', '00000'],
  '☆': ['00100', '01010', '10001', '01010', '01010', '10001', '00000'],
  '✦': ['00100', '00100', '01110', '11111', '01110', '00100', '00100'],
  '⚡': ['00110', '01100', '11111', '00110', '01100', '11000', '00000'],
  '◎': ['01110', '10001', '10101', '10101', '10001', '01110', '00000'],
  '~': ['00000', '00000', '01001', '10110', '00000', '00000', '00000'],
  '<': ['00010', '00110', '01100', '11000', '01100', '00110', '00010'],
  '>': ['01000', '01100', '00110', '00011', '00110', '01100', '01000'],
  '·': ['00000', '00000', '00100', '00100', '00000', '00000', '00000'],
  '•': ['00000', '00000', '01110', '01110', '01110', '00000', '00000'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
};

export function measurePixelText(text, scale = 1) {
  const str = String(text ?? '');
  if (!str.length) return 0;
  return (str.length * 6 - 1) * scale;
}

export function drawPixelText(ctx, text, x, y, opts = {}) {
  const {
    scale = 1,
    color = '#ffffff',
    topColor = null,
    shadow = '#140c24',
    outline = false,
    align = 'left',
  } = opts;
  const str = String(text ?? '').toUpperCase();
  const totalW = measurePixelText(str, scale);
  let sx = Math.round(x);
  if (align === 'center') sx = Math.round(x - totalW / 2);
  else if (align === 'right') sx = Math.round(x - totalW);
  const sy = Math.round(y);

  const drawPass = (ox, oy, fill, halfTop = false) => {
    ctx.fillStyle = fill;
    let cx = sx + ox;
    for (let i = 0; i < str.length; i++) {
      const glyph = FONT_5X7[str[i]] || FONT_5X7[' '];
      const maxRow = halfTop ? 3 : 7;
      for (let r = 0; r < maxRow; r++) {
        const row = glyph[r];
        for (let c = 0; c < 5; c++) {
          if (row[c] === '1') {
            ctx.fillRect(cx + c * scale, sy + oy + r * scale, scale, scale);
          }
        }
      }
      cx += 6 * scale;
    }
  };

  if (outline && shadow) {
    drawPass(-scale, 0, shadow);
    drawPass(scale, 0, shadow);
    drawPass(0, -scale, shadow);
    drawPass(0, scale, shadow);
    drawPass(scale, scale, shadow);
  } else if (shadow) {
    drawPass(scale, scale, shadow);
  }
  drawPass(0, 0, color);
  if (topColor) {
    drawPass(0, 0, topColor, true);
  }
}

// ---------------------------------------------------------------------------
// Hero "Kip" Palettes (Small, Super, Breeze)
// ---------------------------------------------------------------------------
const KIP_PALETTES = {
  [POWER_STATES.SMALL]: {
    k: '#1c1226', // dark plum-navy outline
    o: '#f46b32', // bright coral-orange fur
    O: '#ff9d57', // sunlit fur highlight
    d: '#b83c18', // deep fur shadow
    c: '#fff4d6', // cream muzzle/ear/tail-tip
    C: '#e3c898', // cream shadow
    w: '#ffffff', // eye shine
    e: '#181024', // eye pupil
    r: '#e6293d', // crimson scarf
    R: '#ff6670', // scarf highlight
    s: '#941226', // scarf shadow
    t: '#2e6de6', // cobalt vest/tunic
    T: '#639dff', // tunic highlight
    u: '#183c8c', // tunic shadow
    g: '#f7b824', // golden boots / trim
    G: '#ffe473', // gold highlight
    b: '#a6630c', // boot shadow
  },
  [POWER_STATES.SUPER]: {
    k: '#1c1226',
    o: '#f46b32',
    O: '#ffa35c',
    d: '#b83c18',
    c: '#fff5d9',
    C: '#e3c898',
    w: '#ffffff',
    e: '#181024',
    r: '#e6293d',
    R: '#ff6670',
    s: '#941226',
    t: '#2563eb',
    T: '#60a5fa',
    u: '#16357a',
    g: '#f7be2b',
    G: '#ffeb80',
    b: '#a8640a',
  },
  [POWER_STATES.BREEZE]: {
    k: '#161b26',
    o: '#f77838',
    O: '#ffb066',
    d: '#bd4519',
    c: '#fff7e0',
    C: '#e0cfa3',
    w: '#ffffff',
    e: '#141a24',
    // Emerald & gold wind-cloak / scarf!
    r: '#1ec768',
    R: '#6ef29e',
    s: '#0e7a40',
    t: '#f5f9ff', // crisp ivory-gold breeze tunic
    T: '#c7f5e8',
    u: '#7ec4b2',
    g: '#ffd23f',
    G: '#fff399',
    b: '#b57b0d',
  },
  [POWER_STATES.SOLAR]: {
    k: '#22101a',
    o: '#ff9c2a', // radiant solar-gold fur
    O: '#ffe873', // sunlit crest highlight
    d: '#c94c14', // warm amber shadow
    c: '#fffbe6', // luminous cream
    C: '#f2d99b',
    w: '#ffffff',
    e: '#1f0e1c',
    // Radiant sunburst gold-and-coral solar cape/scarf
    r: '#ffd83d',
    R: '#fff9b8',
    s: '#c97a0c',
    t: '#e83448', // vivid solar-coral tunic
    T: '#ff7b54',
    u: '#941428',
    g: '#5cf0ff', // prism-cyan solar boots
    G: '#d4fcff',
    b: '#1888b8',
  },
};

// ---------------------------------------------------------------------------
// Small Kip (16x20) Pixel Matrices — facing right
// ---------------------------------------------------------------------------
const SMALL_KIP = {
  idle0: [
    '....kk....kk....',
    '...kOck..kOck...',
    '...kOckkkkOck...',
    '...kOOoOOoOOk...',
    '..kOOoooooooOk..',
    '..kOoooewcweok..',
    '..kdoooewcweok..',
    '...kddcccccck...',
    '..kRRrrrrrrrsk..',
    '.kRrkTtttttuuk..',
    '.kskkTttgttuk...',
    'kcckkTtttttuuk..',
    'kcOdkutttttuk...',
    '.kddkkuuuuukk...',
    '..kk.kggkkggk...',
    '.....kGbk.kGbk..',
    '.....kbbk.kbbk..',
    '.....kkkk.kkkk..',
    '................',
    '................',
  ],
  idle1: [
    '................',
    '....kk....kk....',
    '...kOck..kOck...',
    '...kOckkkkOck...',
    '...kOOoOOoOOk...',
    '..kOOoooooooOk..',
    '..kOoooewcweok..',
    '..kdoooewcweok..',
    '...kddcccccck...',
    '..kRRrrrrrrrsk..',
    '.kRrkTtttttuuk..',
    'kcckkTttgttuk...',
    'kcOdkTtttttuuk..',
    '.kddkutttttuk...',
    '..kk.kggkkggk...',
    '.....kGbk.kGbk..',
    '.....kbbk.kbbk..',
    '.....kkkk.kkkk..',
    '................',
    '................',
  ],
  run0: [
    '.....kk....kk...',
    '....kOck..kOck..',
    '....kOckkkkOck..',
    '....kOOoOOoOOk..',
    '...kOOoooooooOk.',
    '...kOoooewcweok.',
    '...kdoooewcweok.',
    '....kddcccccck..',
    '.kkRRrrrrrrrsk..',
    'kRrrkTtttttuuk..',
    'kcckkTttgttoOk..',
    'kcOdkutttttuk...',
    '.kddkkuuuuukk...',
    '..kk.kGgk.kGgk..',
    '....kGbk...kGbk.',
    '....kbbk...kbbk.',
    '....kkkk...kkkk.',
    '................',
    '................',
    '................',
  ],
  run1: [
    '....kk....kk....',
    '...kOck..kOck...',
    '...kOckkkkOck...',
    '...kOOoOOoOOk...',
    '..kOOoooooooOk..',
    '..kOoooewcweok..',
    '..kdoooewcweok..',
    '...kddcccccck...',
    '.kRRRrrrrrrrsk..',
    'ksskkTtttttuuk..',
    'kcckkTttgttuk...',
    'kcOdkutttttuk...',
    '.kddkkuuuuukk...',
    '..kk..kggkggk...',
    '......kGbkGbk...',
    '......kbbkbbk...',
    '......kkkkkkk...',
    '................',
    '................',
    '................',
  ],
  run2: [
    '.....kk....kk...',
    '....kOck..kOck..',
    '....kOckkkkOck..',
    '....kOOoOOoOOk..',
    '...kOOoooooooOk.',
    '...kOoooewcweok.',
    '...kdoooewcweok.',
    '....kddcccccck..',
    'kRRRrrrrrrrrsk..',
    '.ksskTtttttuuk..',
    'kcckkTttgttuk...',
    'kcOdkoOttttuk...',
    '.kddkkuuuuukk...',
    '..kGgk....kGgk..',
    '..kGbk....kGbk..',
    '..kbbk....kbbk..',
    '..kkkk....kkkk..',
    '................',
    '................',
    '................',
  ],
  sprint0: [
    '......kk....kk..',
    '.....kOck..kOck.',
    '.....kOckkkkOck.',
    '.....kOOoOOoOOk.',
    '....kOOoooooooOk',
    '....kOoooewcweok',
    '....kdoooewcweok',
    'kRRRrkddcccccck.',
    'krrsskTtttttuuk.',
    'kccodkTttgtttok.',
    'kccOdkutttttuk..',
    '.kddkkuuuuukk...',
    '.kGgk.....kGgk..',
    '.kGbk.....kGbk..',
    '.kbbk.....kbbk..',
    '.kkkk.....kkkk..',
    '................',
    '................',
    '................',
    '................',
  ],
  skid: [
    '...kk....kk.....',
    '..kOck..kOck....',
    '..kOckkkkOck....',
    '..kOOoOOoOOk....',
    '.kOOoooooooOk...',
    '.kOoooewcweok...',
    '.kdoooewcweok...',
    '..kddcccccck....',
    '..kRRrrrrrrrRkk.',
    '..kTtttttuukrrk.',
    'kckTttgttukssk..',
    'kcOkutttttuk....',
    '.kdkkuuuuukk....',
    '....kGgk.kGgk...',
    '...kGbk..kGbk...',
    '...kbbk..kbbk...',
    '...kkkk..kkkk...',
    '................',
    '................',
    '................',
  ],
  jump: [
    '....kk....kk....',
    '...kOck..kOck...',
    '...kOckkkkOck...',
    '...kOOoOOoOOk.kk',
    '..kOOoooooooOkoK',
    '..kOoooewcweokoK',
    '..kdoooewcweokk.',
    '...kddcccccck...',
    '..kRRrrrrrrrsk..',
    '.kRrkTtttttuuk..',
    '.kskkTttgttuk...',
    'kcckkutttttuk...',
    'kcOd.kGgkkuuk...',
    '.kdd.kGbk.kGgk..',
    '.....kbbk.kGbk..',
    '.....kkkk.kbbk..',
    '..........kkkk..',
    '................',
    '................',
    '................',
  ].map((r) => r.replace(/K/g, 'k')),
  fall: [
    '...kk......kk...',
    '..kOck....kOck..',
    '...kOckkkkOck...',
    '...kOOoOOoOOk...',
    '..kOOoooooooOk..',
    '..kOoooewcweok..',
    '..kdoooewcweok..',
    '.kkddcccccck.kk.',
    'kOkrRrrrrrrrkOk.',
    '.kskTtttttuukk..',
    'kcckTttgttuk....',
    'kcOdutttttuk....',
    '.kddkuuuuukk....',
    '....kGgk.kGgk...',
    '....kGbk.kGbk...',
    '....kbbk.kbbk...',
    '....kkkk.kkkk...',
    '................',
    '................',
    '................',
  ],
  crouch: [
    '................',
    '................',
    '................',
    '................',
    '...kk......kk...',
    '..kOck....kOck..',
    '..kOOckkkkOOck..',
    '..kOOoOOoOOOOk..',
    '.kOOooooewcweok.',
    '.kddooooewcweok.',
    'kcckdddcccccck..',
    'kcOdkRRrrrrrrsk.',
    '.kddkTttgtttuuk.',
    '..kk.kGbk.kGbk..',
    '.....kbbk.kbbk..',
    '.....kkkk.kkkk..',
    '................',
    '................',
    '................',
    '................',
  ],
  carry: [
    '....kk....kk....',
    '...kOck..kOck...',
    '...kOckkkkOck...',
    '...kOOoOOoOOk...',
    '..kOOoooooooOk..',
    '..kOoooewcweok..',
    '..kdoooewcweok..',
    '...kddcccccck...',
    '..kRRrrrrrrrsk..',
    '.kRrkTtttttuoOk.',
    'kcckkTttgttuook.',
    'kcOdkutttttukkk.',
    '.kddkkuuuuukk...',
    '..kk.kGgk.kGgk..',
    '.....kGbk.kGbk..',
    '.....kbbk.kbbk..',
    '.....kkkk.kkkk..',
    '................',
    '................',
    '................',
  ],
  spin_front: [
    '....kk....kk....',
    '...kOck..kOck...',
    '...kOckkkkOck...',
    '...kOOoOOoOOk...',
    '..kOOoooooooOk..',
    '..kOoewcoewcok..',
    '..kdoewcoewcok..',
    '...kddcccccck...',
    '..kRRrrrrrrrrk..',
    '..kTtttgttttuk..',
    '..kTttttttttuk..',
    '...kutttttuuk...',
    '....kGgk.kGgk...',
    '....kGbk.kGbk...',
    '....kbbk.kbbk...',
    '....kkkk.kkkk...',
    '................',
    '................',
    '................',
    '................',
  ],
  spin_back: [
    '....kk....kk....',
    '...kddk..kddk...',
    '...kddkkkkddk...',
    '...kddooooOdk...',
    '..kddoooooooOk..',
    '..kdoooooooooOk.',
    '..kddoooooooOdk.',
    '...kddddddddk...',
    '..kssrrrrrrrRk..',
    '..kuuutttttTuk..',
    '..kuuukcckkTuk..',
    '...kuukcOdkuk...',
    '....kGkddkGgk...',
    '....kGbk.kGbk...',
    '....kbbk.kbbk...',
    '....kkkk.kkkk...',
    '................',
    '................',
    '................',
    '................',
  ],
  hurt: [
    '...kk......kk...',
    '..kOck....kOck..',
    '...kOckkkkOck...',
    '...kOOoOOoOOk...',
    '..kOOoowwoowwk..',
    '..kOoooewcoewk..',
    '..kdoooowwoowk..',
    '...kddcckkcck...',
    '.kRRrrrrrrrrsk..',
    'kOkkTtttttuukOk.',
    '.kk.kTttgttuk...',
    'kcc.kutttttuk...',
    'kcO..kGgk.kGgk..',
    '.kd..kbbk.kbbk..',
    '.....kkkk.kkkk..',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  wall_slide: [
    '....kk....kk..kk',
    '...kOck..kOckkOk',
    '...kOckkkkOckkOk',
    '...kOOoOOoOOk.kk',
    '..kOOoooooooOk..',
    '..kOoewcoooook..',
    '..kdoewcoooook..',
    '..kRddcccccck...',
    '.kRrRrrrrrrrsk..',
    'kRrk.kTtttttuuk.',
    'kcck.kTttgttuuk.',
    'kcOdk.kutttttuk.',
    '.kddk..kggkkggk.',
    '.......kGbk.kGgk',
    '.......kbbk.kbbk',
    '.......kkkk.kkkk',
    '................',
    '................',
    '................',
    '................',
  ],
  victory: [
    '....kk....kk..kk',
    '...kOck..kOckkOk',
    '...kOckkkkOckkOk',
    '...kOOoOOoOOk.kk',
    '..kOOoooooooOk..',
    '..kOoewcoewcok..',
    '..kdoowcoowcok..',
    '...kddcccccck...',
    '..kRRrrrrrrrRk..',
    '.kRrkTttgttTuk..',
    'kcckkTttttttuk..',
    'kcOdkutttttuk...',
    '.kddkkuuuuukk...',
    '..kk.kGgk.kGgk..',
    '.....kGbk.kGbk..',
    '.....kbbk.kbbk..',
    '.....kkkk.kkkk..',
    '................',
    '................',
    '................',
  ],
};

// ---------------------------------------------------------------------------
// Super / Breeze Kip (16x28) Pixel Matrices — taller heroic silhouette!
// ---------------------------------------------------------------------------
const SUPER_KIP = {
  idle0: [
    '....kk....kk....',
    '...kOck..kOck...',
    '...kOck..kOck...',
    '...kOckkkkOck...',
    '...kOOoOOoOOk...',
    '..kOOoooooooOk..',
    '..kOoooewcweok..',
    '..kOoooewcweok..',
    '..kdoooowcwwok..',
    '...kddcccccck...',
    '..kRRRrrrrrrsk..',
    '.kRrrkGggggGuk..',
    '.krrskTtttttuuk.',
    '.ksskTttggttuk..',
    '..kk.kTtttttuuk.',
    'kcck.kTtttttuuk.',
    'kcOdkkGgggggGuk.',
    'kcOdkkutttttuk..',
    '.kddkkuuuuukk...',
    '..kk.kuuk.kuuk..',
    '.....kggk.kggk..',
    '.....kGgk.kGgk..',
    '.....kGbk.kGbk..',
    '.....kbbk.kbbk..',
    '.....kkkk.kkkk..',
    '................',
    '................',
    '................',
  ],
  idle1: [
    '................',
    '....kk....kk....',
    '...kOck..kOck...',
    '...kOck..kOck...',
    '...kOckkkkOck...',
    '...kOOoOOoOOk...',
    '..kOOoooooooOk..',
    '..kOoooewcweok..',
    '..kOoooewcweok..',
    '..kdoooowcwwok..',
    '...kddcccccck...',
    '..kRRRrrrrrrsk..',
    '.kRrrkGggggGuk..',
    '.krrskTtttttuuk.',
    '.ksskTttggttuk..',
    'kcck.kTtttttuuk.',
    'kcOdkkTtttttuuk.',
    'kcOdkkGgggggGuk.',
    '.kddkkutttttuk..',
    '..kk.kuuk.kuuk..',
    '.....kggk.kggk..',
    '.....kGgk.kGgk..',
    '.....kGbk.kGbk..',
    '.....kbbk.kbbk..',
    '.....kkkk.kkkk..',
    '................',
    '................',
    '................',
  ],
  run0: [
    '.....kk....kk...',
    '....kOck..kOck..',
    '....kOck..kOck..',
    '....kOckkkkOck..',
    '....kOOoOOoOOk..',
    '...kOOoooooooOk.',
    '...kOoooewcweok.',
    '...kOoooewcweok.',
    '...kdoooowcwwok.',
    '....kddcccccck..',
    '.kkRRRrrrrrrsk..',
    'kRrrrkGggggGuk..',
    'krrsskTtttttuoOk',
    '.ksskkTttggttok.',
    'kcckkTtttttuukk.',
    'kcOdkkGgggggGuk.',
    'kcOdkkutttttuk..',
    '.kddkkuuuuukk...',
    '..kk.kGgk..kGgk.',
    '....kGgk....kGgk',
    '....kGbk....kGbk',
    '....kbbk....kbbk',
    '....kkkk....kkkk',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  run1: [
    '....kk....kk....',
    '...kOck..kOck...',
    '...kOck..kOck...',
    '...kOckkkkOck...',
    '...kOOoOOoOOk...',
    '..kOOoooooooOk..',
    '..kOoooewcweok..',
    '..kOoooewcweok..',
    '..kdoooowcwwok..',
    '...kddcccccck...',
    'kRRRRrrrrrrrsk..',
    'krrsskGggggGuk..',
    '.ksskkTtttttuuk.',
    'kcckkTttggttuk..',
    'kcOdkkTtttttuuk.',
    'kcOdkkGgggggGuk.',
    '.kddkkutttttuk..',
    '..kk.kuuuukkuuk.',
    '.....kggk.kggk..',
    '.....kGgk.kGgk..',
    '.....kGbk.kGbk..',
    '.....kbbk.kbbk..',
    '.....kkkk.kkkk..',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  run2: [
    '.....kk....kk...',
    '....kOck..kOck..',
    '....kOck..kOck..',
    '....kOckkkkOck..',
    '....kOOoOOoOOk..',
    '...kOOoooooooOk.',
    '...kOoooewcweok.',
    '...kOoooewcweok.',
    '...kdoooowcwwok.',
    '....kddcccccck..',
    'kRRRRrrrrrrrsk..',
    '.ksskkGggggGuk..',
    'kcckkTtttttuuk..',
    'kcOdkTttggttuk..',
    'kcOdkoOttttuuk..',
    '.kddkkGgggggGuk.',
    '..kk.kutttttuk..',
    '...kGgk...kGgk..',
    '..kGgk....kGgk..',
    '..kGbk....kGbk..',
    '..kbbk....kbbk..',
    '..kkkk....kkkk..',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  sprint0: [
    '......kk....kk..',
    '.....kOck..kOck.',
    '.....kOck..kOck.',
    '.....kOckkkkOck.',
    '.....kOOoOOoOOk.',
    '....kOOoooooooOk',
    '....kOoooewcweok',
    '....kOoooewcweok',
    '....kdoooowcwwok',
    'kRRRRkddcccccck.',
    'krrrrrGggggGuk..',
    'ksskkkTtttttuoOk',
    'kccodkTttggttok.',
    'kccOdkTtttttuuk.',
    '.kddkkGgggggGuk.',
    '..kk.kutttttuk..',
    '..kGgk....kGgk..',
    '.kGgk.....kGgk..',
    '.kGbk.....kGbk..',
    '.kbbk.....kbbk..',
    '.kkkk.....kkkk..',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  skid: [
    '...kk....kk.....',
    '..kOck..kOck....',
    '..kOck..kOck....',
    '..kOckkkkOck....',
    '..kOOoOOoOOk....',
    '.kOOoooooooOk...',
    '.kOoooewcweok...',
    '.kOoooewcweok...',
    '.kdoooowcwwok...',
    '..kddcccccck....',
    '..kRRRrrrrrrRkk.',
    '..kGggggGukrrrk.',
    '.kTtttttuukrrsk.',
    'kckTttggttukssk.',
    'kcOkTtttttuuk...',
    'kcOkGgggggGuk...',
    '.kdkutttttuk....',
    '....kGgk.kGgk...',
    '...kGgk..kGgk...',
    '...kGbk..kGbk...',
    '...kbbk..kbbk...',
    '...kkkk..kkkk...',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  jump: [
    '....kk....kk..kk',
    '...kOck..kOckkOk',
    '...kOck..kOckkOk',
    '...kOckkkkOckkk.',
    '...kOOoOOoOOk...',
    '..kOOoooooooOk..',
    '..kOoooewcweok..',
    '..kOoooewcweok..',
    '..kdoooowcwwok..',
    '...kddcccccck...',
    '..kRRRrrrrrrsk..',
    '.kRrrkGggggGuk..',
    '.krrskTtttttuuk.',
    '.ksskTttggttuk..',
    'kcck.kTtttttuuk.',
    'kcOdkkGgggggGuk.',
    '.kddkkutttttuk..',
    '....kGgk..kGgk..',
    '....kGbk..kGgk..',
    '....kbbk..kGbk..',
    '....kkkk..kbbk..',
    '..........kkkk..',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  fall: [
    '...kk......kk...',
    '..kOck....kOck..',
    '..kOck....kOck..',
    '...kOckkkkOck...',
    '...kOOoOOoOOk...',
    '..kOOoooooooOk..',
    '..kOoooewcweok..',
    '..kOoooewcweok..',
    '..kdoooowcwwok..',
    '.kkddcccccck.kk.',
    'kOkRRRrrrrrrkOk.',
    'kOkrrkGggggGkOk.',
    '.kksskTtttttuuk.',
    'kcck.kTttggttuk.',
    'kcOdkkTtttttuuk.',
    '.kddkkGgggggGuk.',
    '....kkutttttuk..',
    '....kGgk..kGgk..',
    '....kGbk..kGbk..',
    '....kbbk..kbbk..',
    '....kkkk..kkkk..',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  glide: [
    '....kk....kk....',
    '...kOck..kOck...',
    '...kOckkkkOck...',
    '...kOOoOOoOOk...',
    '..kOOoooooooOk..',
    '..kOoooewcweok..',
    '..kdoooowcwwok..',
    '.kkddcccccck.kk.',
    'kRRRRrrrrrrrrRRk',
    'kRrrGGggggGGRrrk',
    'krrsGTttttTGrrsk',
    'krsGGtttggttGsrk',
    'kssGTtttttttTGsk',
    '.kk.kGgggggGuk..',
    'kcck.kutttttuk..',
    'kcOd..kGgk.kGgk.',
    '.kdd..kGbk.kGbk.',
    '......kbbk.kbbk.',
    '......kkkk.kkkk.',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  crouch: [
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '...kk......kk...',
    '..kOck....kOck..',
    '..kOOckkkkOOck..',
    '..kOOoOOoOOOOk..',
    '.kOOooooewcweok.',
    '.kOoooooewcweok.',
    '.kddooooowcwwok.',
    'kcckdddcccccck..',
    'kcOdkRRRrrrrrsk.',
    'kcOdkGggggggGuk.',
    '.kddkTttggttuuk.',
    '..kk.kGgk.kGgk..',
    '.....kGbk.kGbk..',
    '.....kbbk.kbbk..',
    '.....kkkk.kkkk..',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  carry: [
    '....kk....kk....',
    '...kOck..kOck...',
    '...kOck..kOck...',
    '...kOckkkkOck...',
    '...kOOoOOoOOk...',
    '..kOOoooooooOk..',
    '..kOoooewcweok..',
    '..kOoooewcweok..',
    '..kdoooowcwwok..',
    '...kddcccccck...',
    '..kRRRrrrrrrsk..',
    '.kRrrkGggggGuk..',
    '.krrskTtttttuoOk',
    '.ksskTttggttuook',
    'kcck.kTtttttuukk',
    'kcOdkkGgggggGuk.',
    '.kddkkutttttuk..',
    '..kk.kuuk.kuuk..',
    '.....kGgk.kGgk..',
    '.....kGbk.kGbk..',
    '.....kbbk.kbbk..',
    '.....kkkk.kkkk..',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  spin_front: [
    '....kk....kk....',
    '...kOck..kOck...',
    '...kOck..kOck...',
    '...kOckkkkOck...',
    '...kOOoOOoOOk...',
    '..kOOoooooooOk..',
    '..kOoewcoewcok..',
    '..kOoewcoewcok..',
    '..kdoowcoowcok..',
    '...kddcccccck...',
    '..kRRRrrrrrrRk..',
    '..kGggggggggGk..',
    '..kTtttggtttuk..',
    '..kTttttttttuk..',
    '..kTttttttttuk..',
    '..kGggggggggGk..',
    '...kutttttuuk...',
    '....kuuk.kuuk...',
    '....kGgk.kGgk...',
    '....kGbk.kGbk...',
    '....kbbk.kbbk...',
    '....kkkk.kkkk...',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  spin_back: [
    '....kk....kk....',
    '...kddk..kddk...',
    '...kddk..kddk...',
    '...kddkkkkddk...',
    '...kddooooOdk...',
    '..kddoooooooOk..',
    '..kdoooooooooOk.',
    '..kdoooooooooOk.',
    '..kddoooooooOdk.',
    '...kddddddddk...',
    '..kssrrrrrrrRk..',
    '..kGggggggggGk..',
    '..kuuutttttTuk..',
    '..kuuutttttTuk..',
    '..kuuukcckkTuk..',
    '..kGggkcOdkGGk..',
    '...kuukddkkuk...',
    '....kuuk.kuuk...',
    '....kGgk.kGgk...',
    '....kGbk.kGbk...',
    '....kbbk.kbbk...',
    '....kkkk.kkkk...',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  hurt: [
    '...kk......kk...',
    '..kOck....kOck..',
    '...kOckkkkOck...',
    '...kOOoOOoOOk...',
    '..kOOoowwoowwk..',
    '..kOoooewcoewk..',
    '..kdoooowwoowk..',
    '...kddcckkcck...',
    '.kRRRrrrrrrrsk..',
    'kOkkGgggggGukOk.',
    'kOk.kTttggttukOk',
    '.kk.kTtttttuukk.',
    'kcc.kGgggggGuk..',
    'kcO..kutttttuk..',
    '.kd..kGgk.kGgk..',
    '.....kGbk.kGbk..',
    '.....kbbk.kbbk..',
    '.....kkkk.kkkk..',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  wall_slide: [
    '....kk....kk..kk',
    '...kOck..kOckkOk',
    '...kOck..kOckkOk',
    '...kOckkkkOckkk.',
    '...kOOoOOoOOk...',
    '..kOOoooooooOk..',
    '..kOoewcoooook..',
    '..kOoewcoooook..',
    '..kdoowcoooook..',
    '..kRddcccccck...',
    '.kRrRRrrrrrrsk..',
    'kRrr.kGggggGuk..',
    'kssk.kTtttttuuk.',
    'kcck.kTttggtuuk.',
    'kcOdkkTtttttuuk.',
    '.kddkkGgggggGuk.',
    '.....kutttttuk..',
    '......kuuk.kuuk.',
    '......kGgk..kGgk',
    '......kGbk..kGbk',
    '......kbbk..kbbk',
    '......kkkk..kkkk',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  victory: [
    '....kk....kk..kk',
    '...kOck..kOckkOk',
    '...kOck..kOckkOk',
    '...kOckkkkOckkk.',
    '...kOOoOOoOOk...',
    '..kOOoooooooOk..',
    '..kOoewcoewcok..',
    '..kOoowcoowcok..',
    '..kdoocccccook..',
    '...kddcccccck...',
    '..kRRRrrrrrrRk..',
    '.kRrrkGggggGuk..',
    '.krrskTttggTuk..',
    'kcck.kTtttttuk..',
    'kcOdkkTtttttuk..',
    'kcOdkkGgggggGk..',
    '.kddkkutttttuk..',
    '..kk.kuuk.kuuk..',
    '.....kGgk.kGgk..',
    '.....kGbk.kGbk..',
    '.....kbbk.kbbk..',
    '.....kkkk.kkkk..',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
};

// Trim trailing empty rows cleanly and anchor bottoms so Kip's feet ALWAYS touch the bottom of the sprite!
function alignBottom(rows, targetH) {
  let lastNonEmpty = rows.length - 1;
  while (lastNonEmpty > 0 && !rows[lastNonEmpty].replace(/\./g, '').length) {
    lastNonEmpty--;
  }
  const content = rows.slice(0, lastNonEmpty + 1);
  const w = rows[0].length;
  const blank = '.'.repeat(w);
  const padTop = Math.max(0, targetH - content.length);
  const result = [];
  for (let i = 0; i < padTop; i++) result.push(blank);
  for (let i = Math.max(0, content.length - targetH); i < content.length; i++) {
    result.push(content[i]);
  }
  return result;
}

// ---------------------------------------------------------------------------
// Enemies Pixel Art — Radically Distinct SNES Silhouettes & Color Families!
// ---------------------------------------------------------------------------
const ENEMY_PALETTES = {
  // Short squat purple-indigo spotted mushroom grunt (16x14)
  puffcap: {
    k: '#1a102b',
    p: '#5a3ec2', // rich purple-indigo cap
    P: '#8f70ff', // cap highlight
    d: '#321c75', // cap shadow
    s: '#fff4cf', // bright cream spots
    S: '#dec285', // spot shadow
    b: '#f7e6c4', // cream stem body
    B: '#cfb182', // stem shadow
    w: '#ffffff',
    e: '#181024', // grumpy eyes
    f: '#6b4226', // stubby brown shoes
    F: '#422414',
  },
  // Tall upright Emerald-Green & Gold Shell-Lizard (18x24) + matching Emerald Shell (16x14)!
  clackback: {
    k: '#101c16', // crisp dark outline
    g: '#1ec754', // vivid emerald-green shell
    G: '#78ff8c', // bright emerald specular shine
    d: '#0e7834', // deep shell shadow
    h: '#149e42', // hexagonal ridge mid
    y: '#ffd93d', // golden-yellow shell rim & belly plates
    Y: '#fff799', // gold highlight
    o: '#b57b12', // gold shadow
    c: '#ffdfa3', // warm amber-cream lizard head & snout
    C: '#e0a958', // snout shadow
    w: '#ffffff', // expressive eye white & shell shine
    e: '#121824', // pupil
    r: '#e62e3d', // bright crimson boots!
    R: '#ff7070', // boot highlight
    b: '#8f1224', // boot shadow
  },
  // Wide golden-yellow & deep-navy sky-wasp / hover-bird with huge bright-white wings (22x16)
  bramblewing: {
    k: '#121426',
    y: '#ffd22e', // bright golden-yellow body
    Y: '#fff48f', // gold highlight
    o: '#cc8210', // amber underside
    n: '#23326b', // deep navy stripes
    N: '#3f57a8', // navy sheen
    w: '#ffffff', // large bright-white flapping wings!
    W: '#c9edff', // wing feather edge
    s: '#8bc9f0', // wing shadow
    e: '#12101f',
    r: '#ff4757', // fierce red eye/beak accent
  },
  // Vivid crimson-red & jagged white-fanged Venus chomper on lime thorny stalk (18x24)
  snapbulb: {
    k: '#160d18',
    r: '#e62238', // vivid crimson chomper head
    R: '#ff6670', // crimson highlight
    d: '#8a0f24', // deep red shadow
    w: '#ffffff', // gleaming jagged white fangs & spots!
    m: '#4a0818', // dark gaping mouth
    g: '#52e042', // bright lime thorny vine stalk
    G: '#a8ff78', // lime highlight
    l: '#1c8524', // dark stem shadow
    y: '#ffe459', // fierce yellow eye
  },
  // Low vivid crimson-red & obsidian spike-beetle with tall blazing-white razor spikes (18x16)
  spikepuff: {
    k: '#160c14',
    r: '#e61e36', // vivid crimson carapace
    R: '#ff5e6c', // crimson highlight
    d: '#800d20', // deep crimson shadow
    o: '#2b2438', // obsidian armor underbelly
    O: '#4d4363', // obsidian highlight
    s: '#ffffff', // blazing-white tall razor spikes!
    S: '#ffe878', // golden-white spike edge
    y: '#ffe438', // fierce glowing yellow eyes
    e: '#160a14',
    f: '#ff9436', // claws
  },
  // Towering Emerald-and-Gold Shell-King (44x40) matching Clackback anatomy!
  king: {
    k: '#101818',
    g: '#1bc452', // royal emerald shell
    G: '#78ff8c', // emerald specular
    d: '#0b6b2c', // deep emerald shadow
    y: '#ffd23f', // royal gold crown & shell rim
    Y: '#fff7a8', // gold highlight
    b: '#a86b0c', // gold shadow
    c: '#ffdfa3', // lizard snout & jaw
    C: '#d9a152', // snout shadow
    r: '#e6293d', // royal crimson armored boots & crest
    R: '#ff6e75',
    w: '#ffffff', // gleaming spikes & tusks
    e: '#ff5226', // fiery boss eyes
    j: '#38e8ff', // cyan crown jewel
    s: '#fffbe6', // royal shell spikes
  },
};

// 1. PUFFCAP (16x14): Short, squat, wide purple-indigo spotted mushroom — feet flush on row 13!
const PUFFCAP_FRAMES = {
  walk0: [
    '...kkkkkkkkkk...',
    '.kkPPssppPPppkk.',
    'kPPssppppppPsspk',
    'kPppppppppppSspk',
    'kpppssppppppppdk',
    'kdppssppppppdddk',
    'kddddddddddddddk',
    '..kbbkbbbbkbbk..',
    '..kbwekbbkewbk..',
    '..kbbwwbbwwbBk..',
    '...kbbbbbbbbk...',
    '..kffk....kffk..',
    '.kffFk....kffFk.',
    '.kkkk......kkkk.',
  ],
  walk1: [
    '................',
    '...kkkkkkkkkk...',
    '.kkPPssppPPppkk.',
    'kPPssppppppPsspk',
    'kPppppppppppSspk',
    'kpppssppppppppdk',
    'kdppssppppppdddk',
    'kddddddddddddddk',
    '..kbbkbbbbkbbk..',
    '..kbwekbbkewbk..',
    '..kbbwwbbwwbBk..',
    '...kbbbbbbbbk...',
    '....kffkkffk....',
    '...kkkkkkkkkk...',
  ],
  squished: [
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '..kkkkkkkkkkkk..',
    '.kPPssppppPssdk.',
    'kPpppppsspppdddk',
    'kddddddddddddddk',
    'kbbekekbbekekbBk',
    'kffkbbbbbbbbkffk',
    '.kkkkkkkkkkkkkk.',
    '................',
  ],
};

// 2. CLACKBACK (18x24 tall upright Shell-Lizard, facing right — feet flush on row 23!)
const CLACKBACK_FRAMES = {
  walk0: [
    '.........kkkkk....',
    '........kccYcck...',
    '.......kccwkwcck..',
    '.......kccwewcckk.',
    '.......kcccccccccc',
    '...kkkkkccccccccCk',
    '..kGGggkcckkkCCCk.',
    '.kGGwgggkccCkk....',
    'kGGggghggkyycCk...',
    'kGgghggghkyycck...',
    'kGgghggghkyycckk..',
    'kgghggghdkyyycck..',
    'kdgghggddkyyyCkk..',
    '.kdddddddkyyCk....',
    '..kYYyyyyykkk.....',
    '...kkooooook......',
    '.....kcck.kcck....',
    '.....kcck..kcck...',
    '....kRRrk..kRRrk..',
    '...kRrrrk..kRrrrk.',
    '...krrrbk..krrrbk.',
    '...kbbbbk..kbbbbk.',
    '...kkkkkk..kkkkkk.',
    '..................',
  ].map((r) => r.slice(0, 18)),
  walk1: [
    '..................',
    '.........kkkkk....',
    '........kccYcck...',
    '.......kccwkwcck..',
    '.......kccwewcckk.',
    '.......kcccccccccc',
    '...kkkkkccccccccCk',
    '..kGGggkcckkkCCCk.',
    '.kGGwgggkccCkk....',
    'kGGggghggkyycCk...',
    'kGgghggghkyycck...',
    'kGgghggghkyycckk..',
    'kgghggghdkyyycck..',
    'kdgghggddkyyyCkk..',
    '.kdddddddkyyCk....',
    '..kYYyyyyykkk.....',
    '...kkooooook......',
    '......kcckkcck....',
    '.....kRRrkkRRrk...',
    '.....krrrbkrrbk...',
    '.....kbbbbkbbbk...',
    '.....kkkkkkkkkk...',
    '..................',
    '..................',
  ].map((r) => r.slice(0, 18)),
  // Glossy Emerald-Green & Gold-Rimmed Shell (16x14, flush bottom!)
  shell_idle: [
    '....kkkkkkkk....',
    '..kkGGggggGGkk..',
    '.kGGwwgghgggGgk.',
    'kGGwggghgghgggdk',
    'kGgghgggggghggdk',
    'kgghgghggggghddk',
    'kdgghggggghggddk',
    'kddgggggggggdddk',
    'kYYyyyyyyyyyyyok',
    'kYyyyyyyyyyyyyok',
    'kooooooooooooook',
    '.kkkkkkkkkkkkkk.',
    '................',
    '................',
  ],
  shell_spin0: [
    '....kkkkkkkk....',
    '..kkGGggggGGkk..',
    '.kGGwwgghgggGgk.',
    'kGGwggghgghgggdk',
    'kGgghgggggghggdk',
    'kgghgghggggghddk',
    'kdgghggggghggddk',
    'kddgggggggggdddk',
    'kYYyyyyyyyyyyyok',
    'kYyyyyyyyyyyyyok',
    'kooooooooooooook',
    '.kkkkkkkkkkkkkk.',
    '................',
    '................',
  ],
  shell_spin1: [
    '....kkkkkkkk....',
    '..kkggGGggggGGk.',
    '.kgggGGwwgghggdk',
    'kgggGGwggghgggdk',
    'kggggGgghgggggdk',
    'kdggggghgghggddk',
    'kddgggggggggdddk',
    'kddgggggggggdddk',
    'kYYyyyyyyyyyyyok',
    'kYyyyyyyyyyyyyok',
    'kooooooooooooook',
    '.kkkkkkkkkkkkkk.',
    '................',
    '................',
  ],
  shell_spin2: [
    '....kkkkkkkk....',
    '..kkggggGGwwggk.',
    '.kgggggGGwwgggdk',
    'kggggggGGwggggdk',
    'kdgghgggGgggggdk',
    'kddghgggggggdddk',
    'kddgggggggggdddk',
    'kddgggggggggdddk',
    'kYYyyyyyyyyyyyok',
    'kYyyyyyyyyyyyyok',
    'kooooooooooooook',
    '.kkkkkkkkkkkkkk.',
    '................',
    '................',
  ],
  shell_spin3: [
    '....kkkkkkkk....',
    '..kkGGggggggGGk.',
    '.kGGwgggggghggdk',
    'kGGgggggghggggdk',
    'kGgggghgggggggdk',
    'kdghgggggggGGddk',
    'kddggggggggwdddk',
    'kddgggggggggdddk',
    'kYYyyyyyyyyyyyok',
    'kYyyyyyyyyyyyyok',
    'kooooooooooooook',
    '.kkkkkkkkkkkkkk.',
    '................',
    '................',
  ],
};

// 3. BRAMBLEWING (22x16): Wide golden-yellow & deep-navy sky-wasp with HUGE bright-white wings!
const BRAMBLEWING_FRAMES = {
  fly0: [
    '.kkkkk..........kkkkk.',
    'kwwwwwk........kwwwwwk',
    'kwwwwWWk..kk..kWWwwwwk',
    'kwwwWWsskYYYYkssWWwwwk',
    '.kWWsssskYyyYkssssWWk.',
    '..kkkkkkYnnynYkkkkkk..',
    '......kYYnnynYYk......',
    '.....kYyykrrkyyYk.....',
    '.....kynnkekknnyok....',
    '.....kynnyyyynnyok....',
    '.....koyynnnnyyook....',
    '......koyyyyyyook.....',
    '.......koooooook......',
    '........kkkkkkk.......',
    '......................',
    '......................',
  ],
  fly1: [
    '......................',
    '......................',
    '........kkkkkk........',
    '.......kYYYYYYk.......',
    '......kYynnnnyYk......',
    'kkkk..kYykrrkyYk..kkkk',
    'kwwwkkYnkkekknYkkwwwkk',
    'kwwwWWkynnyyynykWWwwwk',
    'kwwWWskoyynnnyoksWWwwk',
    '.kWsssk.koyyyok.ksssWk',
    '..kkkk...koook...kkkk.',
    '..........kkk.........',
    '......................',
    '......................',
    '......................',
    '......................',
  ],
  walk0: [
    '......................',
    '......................',
    '........kkkkkk........',
    '.......kYYYYYYk.......',
    '......kYynnnnyYk......',
    '......kYykrrkyYk......',
    '.....kYnkkekknYyk.....',
    '.....kynnyyyynnyok....',
    '.....koyynnnnyyook....',
    '......koyyyyyyook.....',
    '.......koooooook......',
    '......krrk..krrk......',
    '......kkkk..kkkk......',
    '......................',
    '......................',
    '......................',
  ],
};

// 4. SNAPBULB (18x24): Vivid crimson-red & jagged white-fanged Venus chomper on bright lime stalk!
const SNAPBULB_FRAMES = {
  open: [
    '.kkk..........kkk.',
    'kRRrk........krRRk',
    'kRrrkk......kkrRRk',
    'krwwrkk....kkrwwrk',
    'krrrwkkw..wkkwrrrk',
    'krrrrkmwmmwmkrddrk',
    '.krrrmmwwwwmmrddk.',
    '.kRrmmmmmmmmmmddk.',
    '.kRrmymmmmmmyrddk.',
    '..kRrmmmmmmmrddk..',
    '..krrkwwwwwwkrdk..',
    '...krrkrrrrkrdk...',
    '....krrddddrdk....',
    '.....kkGGGGkk.....',
    '......kGgglk......',
    '.....kkGgglkk.....',
    '....kGgkGglkGk....',
    '.....kkGgglkk.....',
    '......kGgglk......',
    '.....kkGgglk......',
    '....kGgkGglk......',
    '.....kkGgglk......',
    '......kGgglk......',
    '......kllllk......',
  ],
  closed: [
    '.....kkkkkkkk.....',
    '...kkRRrrrrRRkk...',
    '..kRRwwrrrrwwRRk..',
    '.kRRwwrrrrrrrrddk.',
    '.kRrrrrrrrrrrrrdk.',
    '.kRryrrrrrrrrrydk.',
    '.kRrrrrrrrrrrrrdk.',
    '..krrkwwwwwwkrdk..',
    '..krrkwwwwwwkrdk..',
    '...krrkrrrrkrdk...',
    '....krrddddrdk....',
    '.....kkGGGGkk.....',
    '......kGgglk......',
    '.....kkGgglkk.....',
    '....kGgkGglkGk....',
    '.....kkGgglkk.....',
    '......kGgglk......',
    '.....kkGgglk......',
    '....kGgkGglk......',
    '.....kkGgglk......',
    '......kGgglk......',
    '......kGgglk......',
    '......kGgglk......',
    '......kllllk......',
  ],
  stem: [
    '......kGgglk......',
    '......kGgglk......',
    '.....kkGgglk......',
    '....kGgkGglk......',
    '.....kkGgglkk.....',
    '......kGgglkGk....',
    '......kGgglkk.....',
    '......kGgglk......',
    '......kGgglk......',
    '......kGgglk......',
    '......kGgglk......',
    '.....kkGgglk......',
    '....kGgkGglk......',
    '.....kkGgglk......',
    '......kGgglk......',
    '......kGgglk......',
  ],
};

// 5. SPIKEPUFF (18x16): Low vivid crimson-red & obsidian spike-beetle bristling with 4 TALL white razor spikes!
const SPIKEPUFF_FRAMES = {
  walk0: [
    '....kk......kk....',
    '...kssk....kssk...',
    'k..ksSk.kk.ksSk..k',
    'kskksskksskksskksk',
    'ksSkSSkksSkkSSksSk',
    '.kskRRrrrrrrRRksk.',
    '..kRRrrrrrrrrRRk..',
    '.kRrrrrrkkrrrrrdk.',
    '.kRrrkkykkykkrrdk.',
    '.krrrkyekkeykrrdk.',
    '.kdrroooooooorrdk.',
    '..kddOOOOOOooddk..',
    '...kkkooooookkk...',
    '...kffk....kffk...',
    '..kfffk....kfffk..',
    '..kkkk......kkkk..',
  ],
  walk1: [
    '..................',
    '....kk......kk....',
    '...kssk....kssk...',
    'k..ksSk.kk.ksSk..k',
    'kskksskksskksskksk',
    'ksSkSSkksSkkSSksSk',
    '.kskRRrrrrrrRRksk.',
    '..kRRrrrrrrrrRRk..',
    '.kRrrrrrkkrrrrrdk.',
    '.kRrrkkykkykkrrdk.',
    '.krrrkyekkeykrrdk.',
    '.kdrroooooooorrdk.',
    '..kddOOOOOOooddk..',
    '....kkkoooookkk...',
    '.....kffkkffk.....',
    '....kkkkkkkkkk....',
  ],
};

// 6. KING CLACKBACK (44x40): Towering Emerald-and-Gold armored Shell-King (and rainbow Prism variant)!
function buildKingClackbackCanvas(state, frame, flipX, isPrism = false) {
  const W = 44;
  const H = 40;
  const c = makeCanvas(W, H);
  if (!c) return null;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const p = ENEMY_PALETTES.king;

  const px = (x, y, w, h, color) => {
    ctx.fillStyle = color;
    if (flipX) {
      ctx.fillRect(W - x - w, y, w, h);
    } else {
      ctx.fillRect(x, y, w, h);
    }
  };

  const flash = state === 'hurt' && frame % 2 === 0;
  const prismShift = frame % 2 === 0;
  const shellMain = flash ? '#ffffff' : isPrism ? (prismShift ? '#d926b8' : '#7b33f0') : p.g;
  const shellHi = flash ? '#fff7cc' : isPrism ? (prismShift ? '#7df9ff' : '#ff7af0') : p.G;
  const shellDk = flash ? '#ffd23f' : isPrism ? '#3d0e6e' : p.d;
  const gold = flash ? '#ffffff' : isPrism ? '#ffe459' : p.y;
  const goldHi = isPrism ? '#c4fbff' : p.Y;
  const goldDk = flash ? '#ffe066' : p.b;
  const bootMain = flash ? '#ffffff' : isPrism ? '#ff4fd8' : p.r;
  const bootHi = flash ? '#ffffff' : isPrism ? '#ffb8f5' : p.R;
  const eyeCol = isPrism ? (prismShift ? '#5cf7ff' : '#ff5cd6') : p.e;
  const jewelCol = isPrism ? (prismShift ? '#ff5cd6' : '#5cf7ff') : p.j;
  const spikeCol = isPrism ? '#9cfaff' : p.s;

  if (state === 'roll') {
    // Giant rolling spiked Emerald-Gold (or Rainbow Prism) Royal Shell! Flush bottom at row 39!
    px(8, 12, 28, 26, p.k);
    px(5, 16, 34, 18, p.k);
    px(10, 14, 24, 22, shellMain);
    px(7, 17, 30, 16, shellMain);
    // Rotating armor bands & hexagonal ridges
    const bandShift = (frame % 4) * 5;
    for (let i = 0; i < 4; i++) {
      const bx = 9 + ((i * 7 + bandShift) % 24);
      px(bx, 15, 3, 20, shellDk);
      px(bx + 1, 16, 1, 18, isPrism && i % 2 === 0 ? '#6ef0ff' : gold);
    }
    px(12, 15, 18, 3, shellHi);
    px(14, 16, 10, 2, goldHi);
    // Gleaming spikes protruding around shell
    const spOff = (frame % 2) * 2;
    px(19 + spOff, 7, 5, 6, p.k);
    px(20 + spOff, 8, 3, 5, spikeCol);
    px(2, 22 + spOff, 5, 5, p.k);
    px(3, 23 + spOff, 4, 3, spikeCol);
    px(37, 23 - spOff, 5, 5, p.k);
    px(37, 24 - spOff, 4, 3, spikeCol);
    px(19 - spOff, 35, 5, 5, p.k);
    px(20 - spOff, 35, 3, 4, spikeCol);
    return c;
  }

  const bob = state === 'hop' ? -2 : frame % 2 === 1 ? 1 : 0;

  // Towering Royal Golden Crown on the Shell-King's head (right-front)
  px(22, 1 + bob, 16, 8, p.k);
  px(23, 2 + bob, 2, 6, isPrism ? '#6ef0ff' : gold);
  px(28, 0 + bob, 4, 8, p.k);
  px(29, 1 + bob, 2, 7, goldHi);
  px(35, 2 + bob, 2, 6, isPrism ? '#ff6ee6' : gold);
  px(23, 5 + bob, 14, 3, gold);
  px(23, 7 + bob, 14, 1, goldDk);
  px(29, 5 + bob, 2, 2, jewelCol);

  // Protruding Lizard-King Head & Snout (right side, matching Clackback anatomy!)
  px(23, 8 + bob, 17, 13, p.k);
  px(25, 11 + bob, 17, 9, p.k);
  px(24, 9 + bob, 15, 11, flash ? '#ffffff' : isPrism ? '#f5e6ff' : p.c);
  px(26, 12 + bob, 15, 7, flash ? '#ffffff' : isPrism ? '#f5e6ff' : p.c);
  px(24, 17 + bob, 16, 2, isPrism ? '#c9ade8' : p.C);
  // Fierce brow & glowing fiery eyes
  px(25, 10 + bob, 12, 2, shellDk);
  px(27, 12 + bob, 4, 4, p.k);
  px(28, 13 + bob, 3, 3, eyeCol);
  px(29, 13 + bob, 1, 1, p.w);
  px(34, 12 + bob, 4, 4, p.k);
  px(35, 13 + bob, 3, 3, eyeCol);
  px(36, 13 + bob, 1, 1, p.w);
  // Snout nostril & gleaming tusks
  px(38, 14 + bob, 2, 2, p.k);
  px(28, 18 + bob, 2, 3, p.w);
  px(35, 18 + bob, 2, 3, p.w);

  // Massive Spiked Emerald-and-Gold Royal Shell tilted on his BACK (left side!)
  px(4, 9 + bob, 23, 21, p.k);
  px(2, 14 + bob, 25, 14, p.k);
  px(6, 11 + bob, 19, 17, shellMain);
  px(4, 15 + bob, 21, 12, shellMain);
  // Specular emerald dome & hexagonal ribs
  px(8, 11 + bob, 13, 3, shellHi);
  px(10, 12 + bob, 7, 2, '#ffffff');
  px(11, 11 + bob, 2, 15, shellDk);
  px(18, 11 + bob, 2, 15, shellDk);
  if (isPrism) {
    px(12, 12 + bob, 1, 13, '#6ef0ff');
    px(19, 12 + bob, 1, 13, '#ffe459');
  }
  // Thick golden shell rim + belly plates
  px(5, 25 + bob, 22, 4, gold);
  px(7, 25 + bob, 18, 1, goldHi);
  px(5, 28 + bob, 22, 1, goldDk);
  px(24, 20 + bob, 9, 9, gold);
  px(25, 21 + bob, 7, 2, goldHi);
  px(25, 25 + bob, 7, 1, goldDk);

  // 3 Gleaming Royal Spikes jutting out from back shell!
  px(2, 11 + bob, 4, 4, p.k);
  px(3, 12 + bob, 3, 2, spikeCol);
  px(7, 6 + bob, 4, 5, p.k);
  px(8, 7 + bob, 2, 4, spikeCol);
  px(14, 5 + bob, 4, 5, p.k);
  px(15, 6 + bob, 2, 4, spikeCol);

  // Massive Crimson-and-Gold Armored Stomping Boots (flush to row 39!)
  const legStep = state === 'hop' ? -2 : frame % 2 === 0 ? 0 : 2;
  // Back leg
  px(10 + legStep, 29, 10, 11, p.k);
  px(11 + legStep, 30, 8, 3, gold);
  px(11 + legStep, 33, 8, 6, bootMain);
  px(12 + legStep, 33, 4, 2, bootHi);
  // Front leg
  px(25 - legStep, 29, 10, 11, p.k);
  px(26 - legStep, 30, 8, 3, gold);
  px(26 - legStep, 33, 8, 6, bootMain);
  px(27 - legStep, 33, 4, 2, bootHi);

  return c;
}

// ---------------------------------------------------------------------------
// 7. FUZZMOTE (18x18): Fluffy neon pastel-pink & cyan cloud-orb with oversized spiral eyes!
// ---------------------------------------------------------------------------
const FUZZMOTE_PALETTE = {
  k: '#1c0f33',
  p: '#ff6ee6', // vivid neon pastel pink
  P: '#ffc4f7', // soft pink cloud fluff
  c: '#4cf2ff', // bright pastel cyan
  C: '#c4fbff', // icy cyan fluff
  y: '#fff078', // sunny sparkle dot
  w: '#ffffff', // fluffy cloud core & eyes
  e: '#2b0e4f', // dark spiral eye
  m: '#ff38a8', // bright rosy cheek
};

const FUZZMOTE_FRAMES = [
  [
    '.....pp..cc.......',
    '...ppPPkkCCcc.....',
    '..pPPkkwwkkCCc....',
    '.ppkwwwwwwwwkcc...',
    '.pkwwPPwwCCwwkcc..',
    'pkkwwkkkkkkwwkkcc.',
    'pkwkweewkweewkwkc.',
    'ckwkwekwkwekwkwkp.',
    'ckwkweeekeeekwkwp.',
    'pkwkwwwwwwwwkwkwc.',
    'pkkwwmmwwmmwwkkcc.',
    '.pkwwwwkkwwwwkcc..',
    '.cckwwwwwwwwkpp...',
    '..cCCkkwwkkPPp....',
    '...ccCCkkPPpp.....',
    '.....cc..pp.......',
    '..................',
    '..................',
  ],
  [
    '.......cc..pp.....',
    '.....ccCCkkPPpp...',
    '....cCCkkwwkkPPp..',
    '...cckwwwwwwwwkpp.',
    '..cckwwCCwwPPwwkp.',
    '.cckkwwkkkkkkwwkkp',
    '.ckwkwweekwweekwkp',
    '.pkwkwwkewkwkewkwc',
    '.pkwkweewkweewkwkc',
    '.ckwkwwwwwwwwkwkwp',
    '.cckkwwmmwwmmwwkkp',
    '..cckwwwwkkwwwwkp.',
    '...ppkwwwwwwwwkcc.',
    '....pPPkkwwkkCCc..',
    '.....ppPPkkCCcc...',
    '.......pp..cc.....',
    '..................',
    '..................',
  ],
];

// 8. PHASELING (18x22): Tall ghostly pure-white & ice-blue hooded spirit with tapered floating tail!
const PHASELING_PALETTE = {
  k: '#10142e',
  w: '#ffffff', // pure ghostly white cloak
  i: '#c7f2ff', // ice-blue shimmer
  I: '#7ad4ff', // deeper ice-blue hood shadow
  s: '#4c96d6', // spectral depth shade
  p: '#ff2ec4', // wide glowing neon-magenta chase eyes!
  P: '#ffabf0', // bright eye highlight
  b: '#ff8cc8', // shy blush
};

const PHASELING_FRAMES = {
  shy: [
    '......kkkkkk......',
    '....kkwwwwwwkk....',
    '...kwwwwwiiwwwk...',
    '..kwwwwwwiiiwwwk..',
    '..kwwwiwwiiiiwwk..',
    '.kwwwiwwwwiiiiwwk.',
    '.kwwiwwkkwwkkiiwk.',
    '.kwwiwkwwkkwwkiwk.',
    '.kwwiwkwbwwbwkiwk.',
    '.kwwiwwkkwwkkiiwk.',
    '.kwwwiwwwwiiiiwwk.',
    '..kwwwiwwwiiiiwk..',
    '..kwwwiiwwiiiIwk..',
    '...kwwwiiiiiIwk...',
    '...kwwiiiiiiIwk...',
    '....kwwiiiiIwk....',
    '....kwwiiiIwk.....',
    '.....kwiiIsk......',
    '......kwIsk.......',
    '.......ksk........',
    '........k.........',
    '..................',
  ],
  chase0: [
    '......kkkkkk......',
    '....kkwwwwwwkk....',
    '...kwwwwwiiwwwk...',
    '..kwwwwwwiiiwwwk..',
    '..kwwkkkwwkkkwwk..',
    '.kwwkpppkpppkiiwk.',
    '.kwwkpPpkpPpkiiwk.',
    '.kwwkpppkpppkiiwk.',
    '.kwwwkkkwwkkkiiwk.',
    'kkwwwwwwkkkwwwwkk.',
    'kwwkwwwkssskwwkwwk',
    '.kk.kwwkssskww.kk.',
    '....kwwwiiiwwwk...',
    '....kwwiiiiiIwk...',
    '....kwwiiiiiiwk...',
    '.....kwwiiiIwk....',
    '.....kwwiiIsk.....',
    '......kwiIsk......',
    '.......kIsk.......',
    '........kk........',
    '..................',
    '..................',
  ],
  chase1: [
    '..................',
    '......kkkkkk......',
    '....kkwwwwwwkk....',
    '...kwwwwwiiwwwk...',
    '..kwwwwwwiiiwwwk..',
    '..kwwkkkwwkkkwwk..',
    '.kwwkpppkpppkiiwk.',
    '.kwwkpPpkpPpkiiwk.',
    '.kwwkpppkpppkiiwk.',
    '.kwwwkkkwwkkkiiwk.',
    'kkwwwwwwkkkwwwwkk.',
    'kwwkwwwkssskwwkwwk',
    '.kk.kwwkssskww.kk.',
    '....kwwwiiiwwwk...',
    '....kwwiiiiiIwk...',
    '....kwwiiiiiiwk...',
    '.....kwwiiiIwk....',
    '.....kwwiiIsk.....',
    '......kwIsk.......',
    '.......ksk........',
    '........k.........',
    '..................',
  ],
};

// 4-frame iridescent spinning 16x16 Prism Bloom lotus-star flower!
function buildPrismBloomCanvas(frame) {
  const c = makeCanvas(16, 16);
  if (!c) return null;
  const ctx = c.getContext('2d');
  const colors = ['#ff4fd8', '#4cf2ff', '#ffe459', '#7cff78'];
  const p0 = colors[frame % 4];
  const p1 = colors[(frame + 1) % 4];
  const p2 = colors[(frame + 2) % 4];
  const p3 = colors[(frame + 3) % 4];
  const px = (x, y, w, h, col) => {
    ctx.fillStyle = col;
    ctx.fillRect(x, y, w, h);
  };
  const diag = frame % 2 === 1;

  // Outline silhouette
  px(6, 1, 4, 14, '#1b0d30');
  px(1, 6, 14, 4, '#1b0d30');
  px(3, 3, 10, 10, '#1b0d30');

  // Cycling cardinal petals
  px(7, 2, 2, 4, diag ? p1 : p0);
  px(7, 10, 2, 4, diag ? p3 : p2);
  px(2, 7, 4, 2, diag ? p2 : p1);
  px(10, 7, 4, 2, diag ? p0 : p3);

  // Diagonal lotus petals
  px(4, 4, 3, 3, diag ? p0 : p3);
  px(9, 4, 3, 3, diag ? p2 : p1);
  px(4, 9, 3, 3, diag ? p3 : p2);
  px(9, 9, 3, 3, diag ? p1 : p0);

  // Gleaming white star core
  px(6, 6, 4, 4, '#ffffff');
  px(7, 5, 2, 6, '#ffffff');
  px(5, 7, 6, 2, '#ffffff');
  px(7, 7, 2, 2, p0);
  return c;
}

// Pulsing 8x8 diamond plasma/prism spark for Boss projectiles!
function buildSparkCanvas(frame, isPrism = false) {
  const c = makeCanvas(8, 8);
  if (!c) return null;
  const ctx = c.getContext('2d');
  const px = (x, y, w, h, col) => {
    ctx.fillStyle = col;
    ctx.fillRect(x, y, w, h);
  };
  const alt = frame % 2 === 1;
  const outer = isPrism
    ? alt
      ? '#ff4fd8'
      : '#4cf2ff'
    : alt
    ? '#ff6b2e'
    : '#ffd23f';
  const mid = isPrism ? (alt ? '#7cf7ff' : '#ffe459') : '#fff08a';
  px(3, 0, 2, 8, '#1a0c26');
  px(0, 3, 8, 2, '#1a0c26');
  px(2, 2, 4, 4, '#1a0c26');
  px(3, 1, 2, 6, outer);
  px(1, 3, 6, 2, outer);
  px(2, 2, 4, 4, mid);
  px(3, 3, 2, 2, '#ffffff');
  return c;
}

// ---------------------------------------------------------------------------
// Collectibles & Props Pixel Art
// ---------------------------------------------------------------------------
const ITEM_PALETTES = {
  coin: {
    k: '#261408',
    g: '#f7b818',
    G: '#ffea66',
    w: '#ffffff',
    d: '#b56e08',
  },
  medallion: {
    k: '#241206',
    g: '#f5b314',
    G: '#ffe459',
    w: '#ffffff',
    d: '#b06408',
    o: '#ff7b1c',
  },
  sunberry: {
    k: '#1c101e',
    r: '#e82c42',
    R: '#ff6e54',
    y: '#ffe366',
    d: '#991026',
    g: '#2cc953',
    G: '#78f57a',
    l: '#167532',
    w: '#ffffff',
  },
  windleaf: {
    k: '#121c22',
    g: '#1ec768',
    G: '#78f5a6',
    d: '#0d733e',
    y: '#ffd942',
    Y: '#fff49e',
    c: '#6ef0ff',
    w: '#ffffff',
  },
  oneup: {
    k: '#141e18',
    g: '#22c468',
    G: '#73f59d',
    d: '#12703d',
    y: '#f2b824',
    Y: '#ffe878',
    b: '#9c6210',
    w: '#ffffff',
  },
  solar_bloom: {
    k: '#24101c',
    r: '#ff4f42',
    R: '#ff8a4d',
    y: '#ffd83d',
    Y: '#fff7ad',
    c: '#5cf0ff',
    g: '#24bd64',
    G: '#73f59d',
    d: '#a61c2e',
    w: '#ffffff',
  },
};

const COIN_FRAMES = [
  [
    '....kkkk....',
    '..kkGGGGkk..',
    '.kGGggggGdk.',
    '.kGgwggdgdk.',
    'kGGgwggdggdk',
    'kGggwggdggdk',
    'kGggwggdggdk',
    'kGggwggdggdk',
    'kGggwggdggdk',
    'kGggwggdggdk',
    'kGggwggdggdk',
    'kGggwggdggdk',
    '.kGggggdgdk.',
    '.kGggggdddk.',
    '..kkddddkk..',
    '....kkkk....',
  ],
  [
    '....kkkk....',
    '...kGGGGk...',
    '..kGGggGdk..',
    '..kGwgdgdk..',
    '..kGwgdgdk..',
    '..kGwgdgdk..',
    '..kGwgdgdk..',
    '..kGwgdgdk..',
    '..kGwgdgdk..',
    '..kGwgdgdk..',
    '..kGwgdgdk..',
    '..kGwgdgdk..',
    '..kGggdgdk..',
    '...kddddk...',
    '....kkkk....',
    '............',
  ],
  [
    '.....kk.....',
    '....kGGk....',
    '....kGwk....',
    '....kGwk....',
    '....kGwk....',
    '....kGwk....',
    '....kGwk....',
    '....kGwk....',
    '....kGwk....',
    '....kGwk....',
    '....kGwk....',
    '....kGwk....',
    '....kGdk....',
    '....kddk....',
    '.....kk.....',
    '............',
  ],
  [
    '....kkkk....',
    '...kGGGGk...',
    '..kGgdggGk..',
    '..kGdgwggk..',
    '..kGdgwggk..',
    '..kGdgwggk..',
    '..kGdgwggk..',
    '..kGdgwggk..',
    '..kGdgwggk..',
    '..kGdgwggk..',
    '..kGdgwggk..',
    '..kGdgwggk..',
    '..kGdggggk..',
    '...kddddk...',
    '....kkkk....',
    '............',
  ],
];

function buildMedallionCanvas(frame) {
  const c = makeCanvas(24, 24);
  if (!c) return null;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const p = ITEM_PALETTES.medallion;
  const cx = 12;
  const cy = 12;

  // Draw crisp 8-ray golden sun emblem
  const px = (x, y, w, h, col) => {
    ctx.fillStyle = col;
    ctx.fillRect(x, y, w, h);
  };

  // Outer outline circle + rays
  for (let y = 1; y < 23; y++) {
    for (let x = 1; x < 23; x++) {
      const dx = x - cx + 0.5;
      const dy = y - cy + 0.5;
      const dist = Math.hypot(dx, dy);
      if (dist <= 10.6) {
        ctx.fillStyle = p.k;
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
  // Cardinal sun points
  px(10, 0, 4, 3, p.k);
  px(10, 21, 4, 3, p.k);
  px(0, 10, 3, 4, p.k);
  px(21, 10, 3, 4, p.k);

  // Inner golden bevel coin body
  for (let y = 2; y < 22; y++) {
    for (let x = 2; x < 22; x++) {
      const dx = x - cx + 0.5;
      const dy = y - cy + 0.5;
      const dist = Math.hypot(dx, dy);
      if (dist <= 9.2) {
        let col = p.g;
        if (dist > 7.6) {
          col = dx + dy < 0 ? p.G : p.d;
        } else if (dist < 5.5) {
          col = dx + dy < -1 ? p.G : p.o;
          if (dist < 4.2) col = p.G;
        }
        ctx.fillStyle = col;
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
  // Cardinal ray tips
  px(11, 1, 2, 2, p.G);
  px(11, 21, 2, 2, p.d);
  px(1, 11, 2, 2, p.G);
  px(21, 11, 2, 2, p.d);

  // Embossed 8-point star inside medallion
  px(11, 6, 2, 12, p.w);
  px(6, 11, 12, 2, p.w);
  px(9, 9, 6, 6, p.G);
  px(10, 10, 4, 4, p.w);
  // Cute tiny embossed sun eyes
  px(10, 11, 1, 2, p.d);
  px(13, 11, 1, 2, p.d);

  // Moving diagonal shimmer band + twinkling star glint
  const glintOffset = (frame % 4) * 5 - 6;
  for (let i = -8; i <= 8; i++) {
    const gx = Math.round(cx + i + glintOffset);
    const gy = Math.round(cy - i);
    const dist = Math.hypot(gx - cx, gy - cy);
    if (dist < 8.4) {
      px(gx, gy, 1, 1, p.w);
    }
  }
  // Twinkle sparkle on corner
  if (frame === 0 || frame === 2) {
    const sx = frame === 0 ? 18 : 5;
    const sy = frame === 0 ? 4 : 18;
    px(sx, sy - 2, 1, 5, p.w);
    px(sx - 2, sy, 5, 1, p.w);
  }
  return c;
}

const SUNBERRY_FRAMES = [
  [
    '......kkkk......',
    '....kkGGggkk....',
    '..kkGggllggGkk..',
    '...kkllllllkk...',
    '....kRRRRRRk....',
    '..kkRRyyyyRRkk..',
    '.kRRywwrryrrRdk.',
    'kRryywwrrrrrrddk',
    'kRrrrrrkrrkrrddk',
    'kRrrrrrkrrkrrddk',
    'kRrrrrrrrrrrrddk',
    '.kRrrrrrrrrrddk.',
    '..kRrrrrrrrddk..',
    '...kkdddddkkk...',
    '.....kkkkk......',
    '................',
  ],
  [
    '.....kkkkkk.....',
    '...kkGGggGGkk...',
    '..kGgggllgggGk..',
    '...kkllllllkk...',
    '....kRRRRRRk....',
    '..kkRyyyyyyRkk..',
    '.kRRywwrryrrRdk.',
    'kRryywwrrrrrrddk',
    'kRrrrrrkrrkrrddk',
    'kRrrrrrkrrkrrddk',
    'kRrrrrrrrrrrrddk',
    '.kRrrrrrrrrrddk.',
    '..kRrrrrrrrddk..',
    '...kkdddddkkk...',
    '.....kkkkk......',
    '................',
  ],
];

const SOLAR_BLOOM_FRAMES = [
  [
    '.....kkkkkk.....',
    '...kkRRYYRRkk...',
    '..kRRYyyyyYRRk..',
    '.kRYyYwwwwYyYRk.',
    'kRYywYccccYwyYRk',
    'kRYyYcwccwcYyYRk',
    'kRRyYccccccYyRRk',
    '.kRRYyYYYYyYRRk.',
    '..kdRRYyyYRRdk..',
    '...kkddddddkk...',
    '..kGGkkgkkGGk...',
    '.kGggkkGkkggGk..',
    '..kkk.kGk.kkk...',
    '......kGk.......',
    '.....kGGgk......',
    '......kkk.......',
  ],
  [
    '....kkkkkkkk....',
    '..kkYYRRRRYYkk..',
    '.kYYRyyyyyyRYYk.',
    '.kYRyYwwwwYyRYk.',
    'kYRywYccccYwyRYk',
    'kYRyYcwccwcYyRYk',
    'kYYyYccccccYyYYk',
    '.kRRYyYYYYyYRRk.',
    '..kdRRYyyYRRdk..',
    '...kkddddddkk...',
    '..kGGkkgkkGGk...',
    '.kGggkkGkkggGk..',
    '..kkk.kGk.kkk...',
    '......kGk.......',
    '.....kGGgk......',
    '......kkk.......',
  ],
];

function buildSolarBoltCanvas(frame = 0) {
  const c = makeCanvas(10, 10);
  if (!c) return null;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  const rot = frame % 2 === 0;
  // Dark crisp outline + radiant golden-coral core + cyan prism sparkle tips
  g.fillStyle = '#24101c';
  g.fillRect(3, 1, 4, 8);
  g.fillRect(1, 3, 8, 4);
  g.fillStyle = rot ? '#ff6a38' : '#ffd83d';
  g.fillRect(3, 2, 4, 6);
  g.fillRect(2, 3, 6, 4);
  g.fillStyle = rot ? '#ffe85c' : '#5cf0ff';
  g.fillRect(4, 1, 2, 1);
  g.fillRect(4, 8, 2, 1);
  g.fillRect(1, 4, 1, 2);
  g.fillRect(8, 4, 1, 2);
  g.fillStyle = '#ffffff';
  g.fillRect(4, 4, 2, 2);
  return c;
}

const WINDLEAF_FRAMES = [
  [
    '.........kkkkk..',
    '.......kkGGYGGk.',
    '.....kkGGwYggGk.',
    '....kGGgwYgggdk.',
    '...kGGggYggggdk.',
    '..kGGggYggccgdk.',
    '.kGGggYggcwgddk.',
    '.kGggYggccggddk.',
    '..kggYgggggddk..',
    '..kggYggggddk...',
    '...kYggggddk....',
    '...kYggddkk.....',
    '..kYkkkkk.......',
    '.kYk............',
    '.kk.............',
    '................',
  ],
  [
    '........kkkkk...',
    '......kkGGYGGk..',
    '....kkGGwYgggGk.',
    '...kGGgwYggggdk.',
    '..kGGggYggccgdk.',
    '.kGGggYggcwgddk.',
    '.kGggYggccggddk.',
    '..kggYgggggddk..',
    '..kggYggggddk...',
    '...kYggggddk....',
    '...kYggddkk.....',
    '..kYkkkkk.......',
    '.kYkc...........',
    '.kk.c...........',
    '................',
    '................',
  ],
];

const ONEUP_FRAMES = [
  [
    '.......kk.......',
    '......kbbk......',
    '...kkkYYYYkkk...',
    '..kYYyYyyYyybk..',
    '.kYyybyybyybbbk.',
    '.kbbbbbbbbbbbbk.',
    '..kGGggggggddk..',
    '..kGwGgggggddk..',
    '..kGwggkggkddk..',
    '..kGgggkggkddk..',
    '...kGgggggddk...',
    '...kGggggddk....',
    '....kGggddk.....',
    '.....kdddk......',
    '......kkk.......',
    '................',
  ],
  [
    '.......kk.......',
    '......kbbk......',
    '...kkkYYYYkkk...',
    '..kYYwYyyYyybk..',
    '.kYyybyybyybbbk.',
    '.kbbbbbbbbbbbbk.',
    '..kGGggggggddk..',
    '..kGwGgggggddk..',
    '..kGwggkggkddk..',
    '..kGgggkggkddk..',
    '...kGgggggddk...',
    '...kGggggddk....',
    '....kGggddk.....',
    '.....kdddk......',
    '......kkk.......',
    '................',
  ],
];

// ---------------------------------------------------------------------------
// Decor Sprites (Bush, Flower, Sign, Torch, Crystal, Tree)
// ---------------------------------------------------------------------------
function buildDecorCanvas(type, frame = 0) {
  if (type === 'bush') {
    const c = makeCanvas(32, 16);
    if (!c) return null;
    const ctx = c.getContext('2d');
    const px = (x, y, w, h, col) => {
      ctx.fillStyle = col;
      ctx.fillRect(x, y, w, h);
    };
    // Lush SMW bubbly pixel bush
    px(4, 6, 24, 10, '#164a2b');
    px(2, 9, 28, 7, '#164a2b');
    px(10, 2, 12, 6, '#164a2b');
    px(5, 7, 22, 8, '#28a846');
    px(3, 10, 26, 5, '#28a846');
    px(11, 3, 10, 5, '#28a846');
    // Highlights & polka dots
    px(12, 4, 6, 2, '#7ef257');
    px(6, 8, 5, 2, '#7ef257');
    px(20, 8, 5, 2, '#7ef257');
    px(8, 12, 3, 2, '#1d7a36');
    px(15, 11, 4, 2, '#1d7a36');
    px(22, 12, 3, 2, '#1d7a36');
    // Tiny cute SMW bush eyes
    px(13, 8, 1, 2, '#14331f');
    px(18, 8, 1, 2, '#14331f');
    return c;
  }

  if (type === 'flower') {
    const c = makeCanvas(16, 16);
    if (!c) return null;
    const ctx = c.getContext('2d');
    const sway = frame % 2;
    const px = (x, y, w, h, col) => {
      ctx.fillStyle = col;
      ctx.fillRect(x, y, w, h);
    };
    // Stem & leaves
    px(7, 9, 2, 7, '#1f8a3c');
    px(4, 12, 3, 2, '#3bd457');
    px(9, 11, 3, 2, '#3bd457');
    // Sunburst petals
    px(5 + sway, 2, 6, 8, '#1c1224');
    px(3 + sway, 4, 10, 4, '#1c1224');
    px(6 + sway, 3, 4, 6, '#ff6b8b');
    px(4 + sway, 5, 8, 2, '#ff6b8b');
    px(6 + sway, 3, 2, 2, '#ffb3c4');
    // Golden center
    px(6 + sway, 5, 4, 2, '#ffe14d');
    px(7 + sway, 4, 2, 4, '#ffe14d');
    return c;
  }

  if (type === 'sign') {
    const c = makeCanvas(16, 20);
    if (!c) return null;
    const ctx = c.getContext('2d');
    const px = (x, y, w, h, col) => {
      ctx.fillStyle = col;
      ctx.fillRect(x, y, w, h);
    };
    px(6, 11, 4, 9, '#24140e');
    px(7, 12, 2, 8, '#8a4f26');
    px(1, 2, 14, 10, '#24140e');
    px(2, 3, 12, 8, '#c97e3c');
    px(2, 3, 12, 2, '#eba960');
    px(2, 9, 12, 2, '#8a4f26');
    // Arrow pointing right on sign
    px(4, 6, 6, 2, '#fff5d6');
    px(8, 4, 2, 6, '#fff5d6');
    px(10, 5, 2, 4, '#fff5d6');
    px(12, 6, 1, 2, '#fff5d6');
    return c;
  }

  if (type === 'torch') {
    const c = makeCanvas(16, 24);
    if (!c) return null;
    const ctx = c.getContext('2d');
    const flick = frame % 2;
    const px = (x, y, w, h, col) => {
      ctx.fillStyle = col;
      ctx.fillRect(x, y, w, h);
    };
    // Iron sconce & wooden post
    px(6, 11, 4, 13, '#1a1222');
    px(7, 12, 2, 12, '#7d4c2c');
    px(4, 10, 8, 3, '#1a1222');
    px(5, 11, 6, 1, '#9aa2bf');
    // Animated flame
    px(5, 4 + flick, 6, 6 - flick, '#ff4d2e');
    px(6, 2 + flick, 4, 8 - flick, '#ff9d2e');
    px(7 - flick, 4, 3, 5, '#ffef6b');
    px(7, 6, 2, 3, '#ffffff');
    return c;
  }

  if (type === 'crystal') {
    const c = makeCanvas(18, 22);
    if (!c) return null;
    const ctx = c.getContext('2d');
    const shimmer = frame % 2;
    const px = (x, y, w, h, col) => {
      ctx.fillStyle = col;
      ctx.fillRect(x, y, w, h);
    };
    // Main cyan crystal shard
    px(6, 3, 6, 19, '#121833');
    px(7, 2, 4, 19, '#121833');
    px(7, 4, 4, 17, '#22c7e8');
    px(7, 4, 2, 16, shimmer ? '#aaf7ff' : '#6beaff');
    px(8, 3, 1, 4, '#ffffff');
    // Side shards
    px(2, 10, 5, 12, '#121833');
    px(3, 11, 3, 10, '#1d9bc4');
    px(3, 11, 1, 8, '#7cf2ff');
    px(11, 12, 5, 10, '#121833');
    px(12, 13, 3, 8, '#1d9bc4');
    px(12, 13, 1, 6, '#7cf2ff');
    return c;
  }

  if (type === 'tree') {
    const c = makeCanvas(36, 48);
    if (!c) return null;
    const ctx = c.getContext('2d');
    const px = (x, y, w, h, col) => {
      ctx.fillStyle = col;
      ctx.fillRect(x, y, w, h);
    };
    // Trunk
    px(13, 24, 10, 24, '#24130e');
    px(14, 25, 8, 23, '#8f4d28');
    px(15, 25, 2, 23, '#bd7242');
    px(20, 25, 2, 23, '#5e2c14');
    // Layered rounded canopy
    px(4, 12, 28, 16, '#143d22');
    px(8, 4, 20, 12, '#143d22');
    px(6, 13, 24, 13, '#259c44');
    px(10, 6, 16, 10, '#2fb84f');
    px(12, 7, 10, 4, '#7bf059');
    px(7, 14, 7, 3, '#7bf059');
    px(22, 14, 6, 3, '#5ce050');
    px(8, 22, 20, 3, '#1a7033');
    return c;
  }

  if (type === 'prism_pillar') {
    const c = makeCanvas(18, 32);
    if (!c) return null;
    const ctx = c.getContext('2d');
    const shimmer = frame % 2;
    const px = (x, y, w, h, col) => {
      ctx.fillStyle = col;
      ctx.fillRect(x, y, w, h);
    };
    px(4, 2, 10, 29, '#120826');
    px(5, 3, 8, 27, '#341e6b');
    px(6, 4, 6, 25, '#5934a8');
    px(6, 4, 2, 25, shimmer ? '#7df9ff' : '#ff7af0');
    px(10, 4, 2, 25, '#24124d');
    // Glowing floating rune rings
    px(3, 8, 12, 2, shimmer ? '#ff5cd6' : '#4ceeff');
    px(3, 18, 12, 2, shimmer ? '#4ceeff' : '#ffe459');
    px(7, 1, 4, 3, '#ffffff');
    return c;
  }

  return null;
}

// ---------------------------------------------------------------------------
// HUD Mini Icons
// ---------------------------------------------------------------------------
function buildHudIcon(name) {
  if (name === 'kip_head') {
    return renderPixelGrid(
      [
        '..kk....kk..',
        '.kOck..kOck.',
        '.kOckkkkOck.',
        '.kOOoOOoOOk.',
        'kOOoewcweoOk',
        'kdooewcweook',
        '.kddcccccck.',
        '..kRRrrrRk..',
      ],
      KIP_PALETTES[POWER_STATES.SMALL]
    );
  }
  if (name === 'coin_mini') {
    return renderPixelGrid(
      [
        '..kkkk..',
        '.kGGGGk.',
        'kGgwggdk',
        'kGgwggdk',
        'kGgwggdk',
        'kGgwggdk',
        '.kggddk.',
        '..kkkk..',
      ],
      ITEM_PALETTES.coin
    );
  }
  if (name === 'stefi_head') {
    return renderPixelGrid(STEFFI_HEAD_GRID, STEFFI_PALETTES[POWER_STATES.SMALL]);
  }
  if (name === 'medallion_full') {
    return renderPixelGrid(
      [
        '....kk....',
        '..kkGGkk..',
        '.kGGwwGGk.',
        '.kGwwwwGk.',
        'kGGwGGwGGk',
        'kGggGGggdk',
        '.kGggggdk.',
        '.kGgddgdk.',
        '..kkddkk..',
        '....kk....',
      ],
      ITEM_PALETTES.medallion
    );
  }
  if (name === 'medallion_empty') {
    return renderPixelGrid(
      [
        '....kk....',
        '..kkddkk..',
        '.kddbbddk.',
        '.kdbbbbdk.',
        'kddbbbbddk',
        'kdbbbbbddk',
        '.kdbbbbdk.',
        '.kddbbddk.',
        '..kkddkk..',
        '....kk....',
      ],
      { k: '#141024', d: '#352e4f', b: '#1e1933' }
    );
  }
  if (name === 'crown') {
    return renderPixelGrid(
      [
        'k...kk...k',
        'kG.kGGk.Gk',
        'kGkkGGkkGk',
        'kGGjGGjGGk',
        'kggggggggk',
        'kkkkkkkkkk',
      ],
      { k: '#1c1020', g: '#f5b314', G: '#fff078', j: '#38e8ff' }
    );
  }
  return null;
}

// ---------------------------------------------------------------------------
// Public Sprite Atlas Factory (Lazy, Node-Safe)
// ---------------------------------------------------------------------------
export function createSpriteAtlas() {
  const cache = new Map();

  // Eagerly load Stefi's crisp transparent 16-bit sprite sheet (144x144, 4x4 grid of 36x36 cells)
  let stefiSheet = null;
  let stefiSheetReady = false;
  if (typeof Image !== 'undefined') {
    const img = new Image();
    img.onload = () => {
      stefiSheet = img;
      stefiSheetReady = true;
      for (const k of Array.from(cache.keys())) {
        if (k.startsWith('stefi:') || k.startsWith('tint:stefi:') || k === 'hud:stefi_head') {
          cache.delete(k);
        }
      }
    };
    img.src = './icons/steffi-sheet.png';
  }

  function sliceStefiCell(col, row, flipX = false, offsetY = 0) {
    const CELL = 36;
    const c = makeCanvas(CELL, CELL);
    if (!c || !stefiSheet) return null;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    if (flipX) {
      g.translate(CELL, 0);
      g.scale(-1, 1);
    }
    g.drawImage(
      stefiSheet,
      col * CELL,
      row * CELL,
      CELL,
      CELL,
      0,
      offsetY,
      CELL,
      CELL
    );
    return c;
  }

  function sliceStefiHead() {
    const CELL = 36;
    const c = makeCanvas(14, 12);
    if (!c || !stefiSheet) return null;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.drawImage(stefiSheet, 3 * CELL + 10, 3 * CELL + 11, 16, 14, 0, 0, 14, 12);
    return c;
  }

  function getCached(key, builder) {
    if (typeof document === 'undefined') return null;
    if (!cache.has(key)) {
      cache.set(key, builder());
    }
    return cache.get(key);
  }

  function getKip(power = POWER_STATES.SMALL, anim = 'idle', frame = 0, facing = 1) {
    const heroId = 'stefi';
    const pState =
      power === POWER_STATES.SOLAR
        ? POWER_STATES.SOLAR
        : power === POWER_STATES.BREEZE
        ? POWER_STATES.BREEZE
        : power === POWER_STATES.SUPER
        ? POWER_STATES.SUPER
        : POWER_STATES.SMALL;
    const flipX = facing < 0;
    const isSmall = pState === POWER_STATES.SMALL;
    const targetH = heroId === 'stefi' ? (isSmall ? 24 : 32) : isSmall ? 20 : 28;
    const bank =
      heroId === 'stefi'
        ? isSmall
          ? SMALL_STEFFI
          : SUPER_STEFFI
        : isSmall
        ? SMALL_KIP
        : SUPER_KIP;
    const paletteSet = heroId === 'stefi' ? STEFFI_PALETTES : KIP_PALETTES;

    let pose = 'idle0';
    let effectiveFlip = flipX;
    const f = Math.abs(Math.floor(frame));

    switch (anim) {
      case 'idle':
        pose = f % 2 === 0 ? 'idle0' : 'idle1';
        break;
      case 'run':
        pose = ['run0', 'run1', 'run2'][f % 3];
        break;
      case 'sprint':
        pose = ['sprint0', 'run0', 'run2'][f % 3];
        break;
      case 'skid':
        pose = 'skid';
        break;
      case 'jump':
        pose = 'jump';
        break;
      case 'fall':
        pose = 'fall';
        break;
      case 'glide':
        pose = isSmall ? 'fall' : 'glide';
        break;
      case 'crouch':
        pose = 'crouch';
        break;
      case 'carry_idle':
        pose = 'carry';
        break;
      case 'carry_run':
        pose = f % 2 === 0 ? 'carry' : 'run0';
        break;
      case 'hurt':
        pose = 'hurt';
        break;
      case 'wall_slide':
        pose = 'wall_slide';
        break;
      case 'victory':
        pose = 'victory';
        break;
      case 'spin': {
        const s = f % 4;
        if (s === 0) {
          pose = 'spin_front';
          effectiveFlip = false;
        } else if (s === 1) {
          pose = 'jump';
          effectiveFlip = false;
        } else if (s === 2) {
          pose = 'spin_back';
          effectiveFlip = false;
        } else {
          pose = 'jump';
          effectiveFlip = true;
        }
        break;
      }
      default:
        pose = 'idle0';
    }

    const key = `${heroId}:${pState}:${pose}:${effectiveFlip ? 'L' : 'R'}`;
    if (heroId === 'stefi' && stefiSheetReady && stefiSheet) {
      const sheetRow =
        pState === POWER_STATES.SMALL
          ? 3
          : pState === POWER_STATES.BREEZE
          ? 1
          : pState === POWER_STATES.SOLAR
          ? 2
          : 0;
      let col = 0;
      let offsetY = 0;
      if (pose === 'idle1') {
        col = 0;
        offsetY = 1;
      } else if (pose === 'run0' || pose === 'sprint0') {
        col = 1;
        offsetY = 0;
      } else if (pose === 'run1') {
        col = 0;
        offsetY = -1;
      } else if (pose === 'run2') {
        col = 1;
        offsetY = -1;
      } else if (
        pose === 'jump' ||
        pose === 'fall' ||
        pose === 'glide' ||
        pose === 'victory' ||
        pose === 'wall_slide' ||
        pose === 'hurt'
      ) {
        col = 2;
      } else if (pose === 'crouch') {
        col = pState === POWER_STATES.SMALL ? 0 : 3;
        offsetY = pState === POWER_STATES.SMALL ? 3 : 0;
      } else if (pose === 'spin_front' || pose === 'spin_back') {
        col = 2;
        effectiveFlip = pose === 'spin_back';
      } else if (pose === 'skid') {
        col = 1;
        effectiveFlip = !flipX;
      }
      const sKey = `stefi:s:${sheetRow}:${col}:${effectiveFlip ? 'L' : 'R'}:${offsetY}`;
      return getCached(sKey, () => sliceStefiCell(col, sheetRow, effectiveFlip, offsetY));
    }

    return getCached(key, () => {
      const grid = alignBottom(bank[pose] || bank.idle0, targetH);
      return renderPixelGrid(grid, paletteSet[pState], effectiveFlip);
    });
  }

  function getTintedKip(
    power = POWER_STATES.SMALL,
    anim = 'idle',
    frame = 0,
    facing = 1,
    tintColor = '#4ceeff'
  ) {
    const heroId = 'stefi';
    const base = getKip(power, anim, frame, facing, heroId);
    if (!base) return null;
    const key = `tint:${heroId}:${power}:${anim}:${Math.abs(Math.floor(frame)) % 4}:${facing < 0 ? 'L' : 'R'}:${tintColor}`;
    return getCached(key, () => {
      const c = makeCanvas(base.width, base.height);
      if (!c) return null;
      const g = c.getContext('2d');
      g.imageSmoothingEnabled = false;
      g.drawImage(base, 0, 0);
      g.globalCompositeOperation = 'source-atop';
      g.fillStyle = tintColor;
      g.fillRect(0, 0, c.width, c.height);
      return c;
    });
  }

  function getEnemy(type, state = 'walk', frame = 0, facing = -1, isPrism = false) {
    const f = Math.abs(Math.floor(frame));
    const flipX = facing < 0;

    if (type === 'king_clackback') {
      const st = state === 'roll' || state === 'hop' || state === 'hurt' ? state : 'idle';
      const fr = st === 'roll' ? f % 4 : f % 2;
      const key = `enemy:king:${isPrism ? 'prism' : 'std'}:${st}:${fr}:${flipX ? 'L' : 'R'}`;
      return getCached(key, () => buildKingClackbackCanvas(st, fr, flipX, isPrism));
    }

    if (type === 'fuzzmote') {
      const idx = f % 2;
      return getCached(`enemy:fuzzmote:${idx}`, () =>
        renderPixelGrid(FUZZMOTE_FRAMES[idx], FUZZMOTE_PALETTE, false)
      );
    }

    if (type === 'phaseling') {
      const pose = state === 'shy' ? 'shy' : f % 2 === 0 ? 'chase0' : 'chase1';
      return getCached(`enemy:phaseling:${pose}:${flipX}`, () =>
        renderPixelGrid(PHASELING_FRAMES[pose], PHASELING_PALETTE, flipX)
      );
    }

    if (type === 'puffcap') {
      const pose = state === 'squished' ? 'squished' : f % 2 === 0 ? 'walk0' : 'walk1';
      return getCached(`enemy:puffcap:${pose}:${flipX}`, () =>
        renderPixelGrid(alignBottom(PUFFCAP_FRAMES[pose], 14), ENEMY_PALETTES.puffcap, flipX)
      );
    }

    if (type === 'clackback') {
      let pose = f % 2 === 0 ? 'walk0' : 'walk1';
      let targetH = 24;
      if (state === 'shell_idle') {
        pose = 'shell_idle';
        targetH = 14;
      } else if (state === 'shell_slide' || state === 'shell_spin') {
        pose = `shell_spin${f % 4}`;
        targetH = 14;
      }
      return getCached(`enemy:clackback:${pose}:${flipX}`, () =>
        renderPixelGrid(alignBottom(CLACKBACK_FRAMES[pose], targetH), ENEMY_PALETTES.clackback, flipX)
      );
    }

    if (type === 'bramblewing') {
      const pose =
        state === 'walk' || state === 'grounded'
          ? 'walk0'
          : f % 2 === 0
          ? 'fly0'
          : 'fly1';
      const rows = pose === 'walk0' ? alignBottom(BRAMBLEWING_FRAMES[pose], 16) : BRAMBLEWING_FRAMES[pose];
      return getCached(`enemy:bramblewing:${pose}:${flipX}`, () =>
        renderPixelGrid(rows, ENEMY_PALETTES.bramblewing, flipX)
      );
    }

    if (type === 'snapbulb') {
      const pose =
        state === 'stem' ? 'stem' : f % 2 === 0 ? 'open' : 'closed';
      return getCached(`enemy:snapbulb:${pose}`, () =>
        renderPixelGrid(SNAPBULB_FRAMES[pose], ENEMY_PALETTES.snapbulb, false)
      );
    }

    if (type === 'spikepuff') {
      const pose = f % 2 === 0 ? 'walk0' : 'walk1';
      return getCached(`enemy:spikepuff:${pose}:${flipX}`, () =>
        renderPixelGrid(alignBottom(SPIKEPUFF_FRAMES[pose], 16), ENEMY_PALETTES.spikepuff, flipX)
      );
    }

    return null;
  }

  function getItem(type, frame = 0) {
    const f = Math.abs(Math.floor(frame));
    if (type === 'coin') {
      const idx = f % 4;
      return getCached(`item:coin:${idx}`, () =>
        renderPixelGrid(COIN_FRAMES[idx], ITEM_PALETTES.coin)
      );
    }
    if (type === 'medallion') {
      const idx = f % 4;
      return getCached(`item:medallion:${idx}`, () => buildMedallionCanvas(idx));
    }
    if (type === 'sunberry') {
      const idx = f % 2;
      return getCached(`item:sunberry:${idx}`, () =>
        renderPixelGrid(SUNBERRY_FRAMES[idx], ITEM_PALETTES.sunberry)
      );
    }
    if (type === 'windleaf') {
      const idx = f % 2;
      return getCached(`item:windleaf:${idx}`, () =>
        renderPixelGrid(WINDLEAF_FRAMES[idx], ITEM_PALETTES.windleaf)
      );
    }
    if (type === 'solar_bloom') {
      const idx = f % 2;
      return getCached(`item:solar_bloom:${idx}`, () =>
        renderPixelGrid(SOLAR_BLOOM_FRAMES[idx], ITEM_PALETTES.solar_bloom)
      );
    }
    if (type === 'solar_bolt') {
      const idx = f % 2;
      return getCached(`item:solar_bolt:${idx}`, () => buildSolarBoltCanvas(idx));
    }
    if (type === 'oneup') {
      const idx = f % 2;
      return getCached(`item:oneup:${idx}`, () =>
        renderPixelGrid(ONEUP_FRAMES[idx], ITEM_PALETTES.oneup)
      );
    }
    if (type === 'prism_bloom') {
      const idx = f % 4;
      return getCached(`item:prism_bloom:${idx}`, () => buildPrismBloomCanvas(idx));
    }
    if (type === 'spark' || type === 'prism_spark') {
      const idx = f % 2;
      const prism = type === 'prism_spark';
      return getCached(`item:${type}:${idx}`, () => buildSparkCanvas(idx, prism));
    }
    return null;
  }

  function getDecor(type, frame = 0) {
    const f = Math.abs(Math.floor(frame)) % 2;
    return getCached(`decor:${type}:${f}`, () => buildDecorCanvas(type, f));
  }

  function getHudIcon(name) {
    if (name === 'stefi_head' && stefiSheetReady && stefiSheet) {
      return getCached('hud:stefi_head', () => sliceStefiHead());
    }
    return getCached(`hud:${name}`, () => buildHudIcon(name));
  }

  return {
    getKip,
    getTintedKip,
    getEnemy,
    getItem,
    getDecor,
    getHudIcon,
  };
}
