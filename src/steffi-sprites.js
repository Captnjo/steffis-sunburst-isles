import { POWER_STATES } from './constants.js';

// ---------------------------------------------------------------------------
// Hero "Steffi" (S-T-E-F-F-I) Palettes — Small, Super, Breeze, Solar
// Rich 4-tone voluminous curly/frizzy brown hair (deep espresso, chocolate,
// warm chestnut, light caramel ringlet clusters), fair skin, rosy cheeks,
// crisp open glasses, fluttering crimson scarf, cobalt tunic, & golden boots!
// ---------------------------------------------------------------------------
export const STEFFI_PALETTES = {
  [POWER_STATES.SMALL]: {
    k: '#1a1126', // crisp dark plum-navy pixel outline
    d: '#2b1208', // deep espresso curl crevice shadow
    h: '#592c16', // rich dark chocolate-brown curls
    a: '#945228', // warm chestnut mid-curl tone
    H: '#de9f5e', // bright light-brown / caramel curl highlights
    c: '#ffdfcc', // fair peach skin
    C: '#e8ad90', // soft warm skin shading
    p: '#ff8ea0', // rosy cheek blush
    S: '#c45e5a', // warm sweet smile
    f: '#252b52', // crisp readable dark-navy glasses frames
    l: '#f0faff', // clear bright glass lens tint
    e: '#3d1d10', // warm brown eye iris/pupil
    w: '#ffffff', // crisp eye & lens catchlight
    r: '#e6293d', // fluttering crimson scarf
    R: '#ff6670', // scarf highlight
    s: '#941226', // scarf shadow
    t: '#2563eb', // cobalt adventure tunic
    T: '#60a5fa', // tunic highlight
    u: '#16357a', // tunic shadow
    m: '#7d461c', // leather belt
    M: '#c9883c', // belt buckle highlight
    n: '#262b52', // dark navy leggings
    g: '#f7be2b', // golden boots
    G: '#ffeb80', // boot highlight
    b: '#a8640a', // boot shadow
  },
  [POWER_STATES.SUPER]: {
    k: '#1a1126',
    d: '#2b1208',
    h: '#592c16',
    a: '#965429',
    H: '#e0a260',
    c: '#ffe1cf',
    C: '#e8ad90',
    p: '#ff8ea0',
    S: '#c45e5a',
    f: '#252b52',
    l: '#f0faff',
    e: '#3d1d10',
    w: '#ffffff',
    r: '#e6293d',
    R: '#ff6670',
    s: '#941226',
    t: '#2563eb',
    T: '#60a5fa',
    u: '#16357a',
    m: '#7d461c',
    M: '#c9883c',
    n: '#262b52',
    g: '#f7be2b',
    G: '#ffeb80',
    b: '#a8640a',
  },
  [POWER_STATES.BREEZE]: {
    k: '#141a26',
    d: '#2b1208',
    h: '#592c16',
    a: '#965429',
    H: '#e0a260',
    c: '#ffe2d1',
    C: '#e6ae92',
    p: '#ff96a8',
    S: '#c45e5a',
    f: '#1f364d',
    l: '#f2ffff',
    e: '#381b10',
    w: '#ffffff',
    // Emerald & gold wind-cloak scarf
    r: '#1ec768',
    R: '#6ef29e',
    s: '#0e7a40',
    t: '#f2fcf8',
    T: '#ffffff',
    u: '#7ec4b2',
    m: '#c98e22',
    M: '#ffe878',
    n: '#224f48',
    g: '#ffd23f',
    G: '#fff399',
    b: '#b57b0d',
  },
  [POWER_STATES.SOLAR]: {
    k: '#22101a',
    // Sunlit glowing golden-caramel curls matching the Solar concept art!
    d: '#7a350e',
    h: '#c46c1e',
    a: '#eba038',
    H: '#fff085',
    c: '#ffe4d1',
    C: '#e8ad8e',
    p: '#ff8496',
    S: '#c2524c',
    f: '#342054',
    l: '#fffce8',
    e: '#421d12',
    w: '#ffffff',
    // Radiant sunlit coral scarf & golden tunic
    r: '#ff5247',
    R: '#ffa07a',
    s: '#b02424',
    t: '#ffd83d',
    T: '#fff8b0',
    u: '#cc8210',
    m: '#e83448',
    M: '#ff8a7a',
    n: '#4c2659',
    g: '#f5a623',
    G: '#fff08a',
    b: '#a8520c',
  },
};

function makeBuf(w, h) {
  return Array.from({ length: h }, () => Array(w).fill('.'));
}

function stamp(buf, ox, oy, rows) {
  for (let r = 0; r < rows.length; r++) {
    const py = oy + r;
    if (py < 0 || py >= buf.length) continue;
    const line = rows[r];
    for (let c = 0; c < line.length; c++) {
      const ch = line[c];
      if (ch === '.') continue;
      const px = ox + c;
      if (px < 0 || px >= buf[0].length) continue;
      buf[py][px] = ch;
    }
  }
}

function toStrings(buf) {
  return buf.map((row) => row.join(''));
}

// ---------------------------------------------------------------------------
// Signature Big Voluminous Curly/Frizzy Head (22x17) — Facing Right!
// Grouped organic curl ringlets (HH / aa / hh clumps + dark d pockets)
// with fluffy outer waves, bright open glasses, rosy cheeks & sweet smile!
// ---------------------------------------------------------------------------
const HEAD_BIG_SIDE = [
  '.....kkk..kkkk..kk....',
  '...kkHHhkkhaaHkkHHk...',
  '..kHHaaHHhhaaHHHaaHk..',
  '.kHHaahhHHhhaHHhaaHhk.',
  '.khhddhhHHaaHhhddaaHHk',
  'kHaaHHddhHHaaHhhHaaHHk',
  'kHaaHhdhccccccchHaaHhk',
  'khddhhdcccccccccHhhddk',
  'kHaaHhdcfffccfffhaaHHk',
  'kHaaHhcfwleffwlefaaHhk',
  'khhddhcfleefcleefhhddk',
  'kHaaHddcpffccffcphHaaK'.replace('K', 'k'),
  '.kHaaHdcccCSSCccchhdk.',
  '.khhddhddcccccccchddk.',
  '..kHaaHdd..kkkk..ddk..',
  '...kddhhk........kk...',
  '....kkkk..............',
];

const HEAD_BIG_HAPPY = [
  '.....kkk..kkkk..kk....',
  '...kkHHhkkhaaHkkHHk...',
  '..kHHaaHHhhaaHHHaaHk..',
  '.kHHaahhHHhhaHHhaaHhk.',
  '.khhddhhHHaaHhhddaaHHk',
  'kHaaHHddhHHaaHhhHaaHHk',
  'kHaaHhdhccccccchHaaHhk',
  'khddhhdcccccccccHhhddk',
  'kHaaHhdcfffccfffhaaHHk',
  'kHaaHhcfleefcleefaaHhk',
  'khhddhcflllfclllfhhddk',
  'kHaaHddcpffcCffcphHaak',
  '.kHaaHdcccSwwScccHhdk.',
  '.khhddhddcccccccchddk.',
  '..kHaaHdd..kkkk..ddk..',
  '...kddhhk........kk...',
  '....kkkk..............',
];

const HEAD_BIG_HURT = [
  '.....kkk..kkkk..kk....',
  '...kkHHhkkhaaHkkHHk...',
  '..kHHaaHHhhaaHHHaaHk..',
  '.kHHaahhHHhhaHHhaaHhk.',
  '.khhddhhHHaaHhhddaaHHk',
  'kHaaHHddhHHaaHhhHaaHHk',
  'kHaaHhdhccccccchHaaHhk',
  'khddhhdcccccccccHhhddk',
  'kHaaHhdcfffccfffhaaHHk',
  'kHaaHhcfwwwffwwwfaaHhk',
  'khhddhcfwlwfcwlwfhhddk',
  'kHaaHddcpffcCffcphHaak',
  '.kHaaHdcccckkcccchhdk.',
  '.khhddhddcccccccchddk.',
  '..kHaaHdd..kkkk..ddk..',
  '...kddhhk........kk...',
  '....kkkk..............',
];

const HEAD_BIG_FRONT = [
  '.....kkk..kkkk..kk....',
  '...kkHHhkkhaaHkkHHk...',
  '..kHHaaHHhhaaHHHaaHk..',
  '.kHHaahhHHhhaHHhaaHhk.',
  '.khhddhhHHaaHhhddaaHHk',
  'kHaaHHddhHHaaHhhHaaHHk',
  'kHaaHhdhccccccchHaaHHk',
  'khddhhdcccccccccHhhddk',
  'kHaaHhdcfffcfffhHaaHHk',
  'kHaaHhcfwlefwlefhHaaHk',
  'khhddhcfleefleefhHhhdk',
  'kHaaHddcpffcfcpchHaaHk',
  '.kHaaHdcccCSSccchHhdk.',
  '.khhddhddccccccchHddk.',
  '..kHaaHdd..kkk..Hddk..',
  '...kddhhk.......kddk..',
  '....kkkk.........kk...',
];

const HEAD_BIG_BACK = [
  '.....kkk..kkkk..kk....',
  '...kkHHhkkhaaHkkHHk...',
  '..kHHaaHHhhaaHHHaaHk..',
  '.kHHaahhHHhhaHHhaaHhk.',
  '.khhddhhHHaaHhhddaaHHk',
  'kHaaHHddhHHaaHhhHaaHHk',
  'kHaaHhdhHHaaHHddHaaHHk',
  'khddhhdhhddhhHHaaHhhdk',
  'kHaaHhdaaHHddhhHHaaHHk',
  'kHaaHhdHHaaHHddhhaaHHk',
  'khhddhhddhhHHaaHHhhddk',
  'kHaaHddaaHHddhhHHaaHhk',
  '.kHaaHdhhHHaaHHddhhdk.',
  '.khhddhddaaHHddhhdddk.',
  '..kHaaHddhhddhhddhdk..',
  '...kddhhdk.kkk.kddk...',
  '....kkkkk.......kk....',
];

// Bouncy wind-swept curl ringlets trailing behind when running/jumping!
const WIND_CURL_TRAIL = [
  '..kkHkk.',
  '.kHHaaHk',
  'kHaaHddk',
  '.khhddk.',
  '..kkkk..',
];

// ---------------------------------------------------------------------------
// Compact Big-Hair Head for Small Steffi (20x14)
// ---------------------------------------------------------------------------
const HEAD_SMALL_SIDE = [
  '....kkk..kkk..kk....',
  '..kkHHhkkhaHkkHHk...',
  '.kHHaaHHhhaHHHaaHk..',
  '.khhddhhHHaaHhhddHk.',
  'kHaaHHdhcccccchHaaHk',
  'khddhhdccccccccHhddk',
  'kHaaHdcfffccfffhaaHk',
  'kHaaHcfwleffwlefaaHk',
  'khhddcfleefcleefhhdk',
  'kHaaHdcpffccffcphddk',
  '.kHaaHdcCCSSCCccddk.',
  '..khhdd..kkkk..dk...',
  '...kddk........kk...',
  '....kk..............',
];

const HEAD_SMALL_HAPPY = [
  '....kkk..kkk..kk....',
  '..kkHHhkkhaHkkHHk...',
  '.kHHaaHHhhaHHHaaHk..',
  '.khhddhhHHaaHhhddHk.',
  'kHaaHHdhcccccchHaaHk',
  'khddhhdccccccccHhddk',
  'kHaaHdcfffccfffhaaHk',
  'kHaaHcfleefcleefaaHk',
  'khhddcflllfclllfhhdk',
  'kHaaHdcpffcCffcphddk',
  '.kHaaHdcCSwwSCccddk.',
  '..khhdd..kkkk..dk...',
  '...kddk........kk...',
  '....kk..............',
];

const HEAD_SMALL_HURT = [
  '....kkk..kkk..kk....',
  '..kkHHhkkhaHkkHHk...',
  '.kHHaaHHhhaHHHaaHk..',
  '.khhddhhHHaaHhhddHk.',
  'kHaaHHdhcccccchHaaHk',
  'khddhhdccccccccHhddk',
  'kHaaHdcfffccfffhaaHk',
  'kHaaHcfwwwffwwwfaaHk',
  'khhddcfwlwfcwlwfhhdk',
  'kHaaHdcpffckkfcphddk',
  '.kHaaHdcCCCCCCccddk.',
  '..khhdd..kkkk..dk...',
  '...kddk........kk...',
  '....kk..............',
];

const HEAD_SMALL_FRONT = [
  '....kkk..kkk..kk....',
  '..kkHHhkkhaHkkHHk...',
  '.kHHaaHHhhaHHHaaHk..',
  '.khhddhhHHaaHhhddHk.',
  'kHaaHHdhcccccchHaaHk',
  'khddhhdccccccccHhddk',
  'kHaaHdcfffcfffhHaaHk',
  'kHaaHcfwlefwlefhHaHk',
  'khhddcfleefleefhHhdk',
  'kHaaHdcpffcfcpchHddk',
  '.kHaaHdcCCSSccchddk.',
  '..khhdd..kkk..Hddk..',
  '...kddk.......kddk..',
  '....kk.........kk...',
];

const HEAD_SMALL_BACK = [
  '....kkk..kkk..kk....',
  '..kkHHhkkhaHkkHHk...',
  '.kHHaaHHhhaHHHaaHk..',
  '.khhddhhHHaaHhhddHk.',
  'kHaaHHdhHHaaHHdHaaHk',
  'khddhhdhhddhhHHaHhdk',
  'kHaaHhdHHaaHHddHaaHk',
  'kHaaHhdaaHHddhhHaaHk',
  'khhddhhddhhHHaaHhhdk',
  'kHaaHddaaHHddhhHaddk',
  '.kHaaHdhHHaaHHddhdk.',
  '..khhddhhddhhddhdk..',
  '...kdddk..kkk.kdk...',
  '....kkk........k....',
];

// ---------------------------------------------------------------------------
// 14x12 HUD Head Icon for Steffi — round fluffy curly crown + open glasses!
// ---------------------------------------------------------------------------
export const STEFFI_HEAD_GRID = [
  '...kkk..kkk...',
  '.kkHHhkkhHHkk.',
  'kHHaaHHhhaaHHk',
  'khddhccccchddk',
  'kHaaHcccccHaaK'.replace('K', 'k'),
  'kHdhcfffcfffhk',
  'kHacfwlefwlefk',
  'kHdcfleefleefk',
  'kHhdcpffSfcpdk',
  '.kddccCSSCcdk.',
  '..kk..kkkk.kk.',
  '..............',
];

// ---------------------------------------------------------------------------
// Compose SUPER / BREEZE / SOLAR STEFFI (26x32)
// ---------------------------------------------------------------------------
function composeSuper({
  head = HEAD_BIG_SIDE,
  headX = 2,
  headY = 0,
  windHair = false,
  scarf = 'idle',
  body = 'idle',
  legs = 'idle',
  arms = 'idle',
}) {
  const b = makeBuf(26, 32);

  // 1. Legs & Golden Boots
  if (legs === 'idle') {
    stamp(b, 9, 24, [
      '.knnkk..knnk.',
      '.knnkk..knnk.',
      '.kGggk..kGggk',
      'kGGggk..kGGgk',
      'kGggbk..kGgbk',
      'kbbbbk..kbbbk',
      '.kkkk....kkkk',
    ]);
  } else if (legs === 'run0') {
    stamp(b, 6, 24, [
      '..knnk......knnk.',
      '.knnk........knnk',
      'kGggk........kGgk',
      'kGgbk.......kGGgk',
      'kbbbk.......kGgbk',
      '.kkkk.......kbbbk',
      '.............kkkk',
    ]);
  } else if (legs === 'run1') {
    stamp(b, 9, 24, [
      '..knnk.knnk.',
      '..knnk.knnk.',
      '..kGgk.kGgk.',
      '..kGbk.kGbk.',
      '..kbbk.kbbk.',
      '..kkkk.kkkk.',
    ]);
  } else if (legs === 'run2') {
    stamp(b, 7, 24, [
      '....knnk...knnk..',
      '...knnk.....knnk.',
      '..kGggk.....kGggk',
      '..kGgbk.....kGgbk',
      '..kbbbk.....kbbbk',
      '..kkkk.......kkkk',
    ]);
  } else if (legs === 'jump') {
    stamp(b, 8, 23, [
      '..knnk....knnk.',
      '.kGggk....knnk.',
      '.kGgbk...kGggk.',
      '.kbbbk...kGgbk.',
      '.kkkk....kbbbk.',
      '.........kkkk..',
    ]);
  } else if (legs === 'skid') {
    stamp(b, 7, 24, [
      '...knnk..knnk..',
      '..knnk...knnk..',
      '.kGggk..kGggk..',
      '.kGgbk..kGgbk..',
      '.kbbbk..kbbbk..',
      '.kkkk...kkkk...',
    ]);
  } else if (legs === 'crouch') {
    stamp(b, 8, 26, [
      '.kGggk...kGggk.',
      'kGGgbk..kGGgbk.',
      'kbbbbk..kbbbbk.',
      '.kkkk....kkkk..',
    ]);
  }

  // 2. Flowing Crimson Scarf Tail (connected smoothly to collar!)
  if (scarf === 'idle') {
    stamp(b, 2, 16, [
      '.....kkRRRRRRkk',
      '...kkRRrrrrrrsk',
      '.kkRRrrrrrrsskk',
      'kRRrrrrsskkk...',
      'krrssskk.......',
      '.kkkk..........',
    ]);
  } else if (scarf === 'run') {
    stamp(b, 0, 15, [
      '......kkRRRRRRkk',
      '..kkkkRRrrrrrrsk',
      'kRRRRRrrrrrrsskk',
      'krrssssskkkk....',
      '.kkkkkk.........',
    ]);
  } else if (scarf === 'skid') {
    stamp(b, 10, 15, [
      'kkRRRRRRkk....',
      '.krrrrrrRRkk..',
      '..kkssrrrrRRk.',
      '.....kkkssrrk.',
      '........kkkk..',
    ]);
  }

  // 3. Flared Cobalt Adventure Tunic + Leather Belt
  if (body === 'crouch') {
    stamp(b, 7, 20, [
      '..kRRRRRRRRsk..',
      '.kTttttttttuuk.',
      'kTtttmmmmmmtuuk',
      'kTttttttttttuuk',
      'kTttttttttttuuk',
      '.kuuuuuuuuuuuk.',
    ]);
  } else if (body === 'back') {
    stamp(b, 8, 15, [
      '..krrrrrrrrrk..',
      '.kssrrrrrrrssk.',
      '.kTttttttttuuk.',
      '.kTttttttttuuk.',
      '.kmmmmmmmmmmmk.',
      'kTttttttttttuuk',
      'kTttttttttttuuk',
      'kTttttttttttuuk',
      'kuuuuuuuuuuuuuk',
      '.kkkkkkkkkkkkk.',
    ]);
  } else {
    stamp(b, 8, 15, [
      '..kRRRRRRRRsk..',
      '.kRrrrrrrrrusk.',
      '.kTttttttttuuk.',
      '.kTttttttttuuk.',
      '.kmmmmMmmmmmmk.',
      'kTttttttttttuuk',
      'kTttttttttttuuk',
      'kTttttttttttuuk',
      'kuuuuuuuuuuuuuk',
      '.kkkkkkkkkkkkk.',
    ]);
  }

  // 4. Billowing Breeze Glide Cloak wings (drawn wide over shoulders!)
  if (scarf === 'glide') {
    stamp(b, 1, 15, [
      '..kkRRRRRRRRRRRRRRRRkk..',
      '.kRRrrrrrrrrrrrrrrrrRRk.',
      'kRrrRRTttttttttttTTRrrRk',
      'krrsRRTmmmmMmmmmmmTRsrrk',
      'kssskkTtttttttttttuksssk',
      '.kkk.kTtttttttttttuukkk.',
      '.....kuuuuuuuuuuuuuuk...',
    ]);
  }

  // 5. Lower / Side Arms (behind head)
  if (arms === 'idle') {
    stamp(b, 6, 17, ['kTk', 'kTk', 'kck', 'kck', '.k.']);
    stamp(b, 19, 17, ['kuk', 'kuk', 'kck', 'kck', '.k.']);
  } else if (arms === 'run0') {
    stamp(b, 5, 17, ['kTk', 'kck', '.k.']);
    stamp(b, 19, 16, ['.kTk', '..kck', '...k.']);
  } else if (arms === 'run2') {
    stamp(b, 6, 18, ['kTk', 'kck', '.k.']);
    stamp(b, 19, 17, ['kuk', 'kck', '.k.']);
  } else if (arms === 'carry') {
    stamp(b, 19, 16, ['kTkk', 'kcck', '.kkk']);
  } else if (arms === 'fall') {
    stamp(b, 4, 15, ['kck', 'kTk', '.kk']);
    stamp(b, 20, 15, ['kck', 'kTk', 'kk.']);
  }

  // 6. Wind-blown curly hair trailing on sprint/run
  if (windHair) {
    stamp(b, Math.max(0, headX - 2), headY + 6, WIND_CURL_TRAIL);
  }

  // 7. Big Voluminous Two-Tone Curly Head & Glasses!
  stamp(b, headX, headY, head);

  // 8. Raised expressive arms (Jump / Victory / Wall-Slide — cleanly visible!)
  if (arms === 'jump') {
    stamp(b, 5, 16, ['kck', 'kTk', '.k.']);
    stamp(b, 21, 12, ['kck', 'kck', 'kTk', 'kuk', '.k.']);
  } else if (arms === 'victory') {
    stamp(b, 2, 12, ['kck', 'kck', '.kTk', '..kTk']);
    stamp(b, 21, 12, ['.kck', '.kck', 'kTk.', 'kTk.']);
  } else if (arms === 'wall') {
    stamp(b, 21, 13, ['kck', 'kck', 'kTk', '.kk']);
  }

  return toStrings(b);
}

// ---------------------------------------------------------------------------
// Compose SMALL STEFFI (22x24)
// ---------------------------------------------------------------------------
function composeSmall({
  head = HEAD_SMALL_SIDE,
  headX = 1,
  headY = 0,
  scarf = 'idle',
  body = 'idle',
  legs = 'idle',
  arms = 'idle',
}) {
  const b = makeBuf(22, 24);

  if (legs === 'idle') {
    stamp(b, 7, 19, [
      'kGgk..kGgk',
      'kGbk..kGbk',
      'kbbk..kbbk',
      'kkkk..kkkk',
    ]);
  } else if (legs === 'run0') {
    stamp(b, 5, 19, [
      'kGgk......kGgk',
      'kGbk......kGbk',
      'kbbk......kbbk',
      'kkkk......kkkk',
    ]);
  } else if (legs === 'run1') {
    stamp(b, 8, 19, [
      'kGgkGgk',
      'kGbkGbk',
      'kbbkbbk',
      'kkkkkkk',
    ]);
  } else if (legs === 'jump') {
    stamp(b, 6, 18, [
      'kGgk...knnk',
      'kGbk..kGgk.',
      'kbbk..kGbk.',
      'kkkk..kbbk.',
      '......kkkk.',
    ]);
  } else if (legs === 'crouch') {
    stamp(b, 6, 20, [
      'kGgk...kGgk',
      'kbbk...kbbk',
      'kkkk...kkkk',
    ]);
  }

  if (scarf === 'idle') {
    stamp(b, 1, 13, [
      '....kkRRRRRkk',
      '.kkRRrrrrrsk.',
      'kRRrrsskkk...',
      '.kkkk........',
    ]);
  } else if (scarf === 'run') {
    stamp(b, 0, 12, [
      '....kkRRRRRkk',
      'kRRRRrrrrrrsk',
      'krrsssskkkk..',
      '.kkkk........',
    ]);
  } else if (scarf === 'skid') {
    stamp(b, 8, 12, [
      'kkRRRRRkk...',
      '.krrrrrRRkk.',
      '..kkssrrrRRk',
      '.....kkkkkk.',
    ]);
  }

  if (body === 'crouch') {
    stamp(b, 6, 15, [
      '.kRRRRRRsk.',
      'kTttmmmttuk',
      'kTtttttttuk',
      '.kuuuuuuuk.',
    ]);
  } else if (body === 'back') {
    stamp(b, 6, 12, [
      '.krrrrrrrk.',
      'kTtttttttuk',
      'kmmmmmmmmmk',
      'kTtttttttuk',
      'kuuuuuuuuuk',
      '.kkkkkkkkk.',
    ]);
  } else {
    stamp(b, 6, 12, [
      '.kRRRRRRsk.',
      'kTtttttttuk',
      'kmmmMmmmmuk',
      'kTtttttttuk',
      'kuuuuuuuuuk',
      '.kkkkkkkkk.',
    ]);
  }

  if (arms === 'idle') {
    stamp(b, 5, 14, ['kTk', 'kck', '.k.']);
    stamp(b, 16, 14, ['kuk', 'kck', '.k.']);
  } else if (arms === 'carry') {
    stamp(b, 16, 13, ['kTkk', 'kcck']);
  } else if (arms === 'fall') {
    stamp(b, 3, 12, ['kck', 'kTk']);
    stamp(b, 17, 12, ['kck', 'kTk']);
  }

  stamp(b, headX, headY, head);

  if (arms === 'jump') {
    stamp(b, 17, 10, ['kck', 'kTk', 'kuk']);
  } else if (arms === 'victory') {
    stamp(b, 2, 10, ['kck', '.kTk']);
    stamp(b, 17, 10, ['.kck', 'kTk.']);
  }

  return toStrings(b);
}

// ---------------------------------------------------------------------------
// Export Complete 17-Pose Animation Banks for Small & Super/Breeze/Solar Steffi
// ---------------------------------------------------------------------------
export const SMALL_STEFFI = {
  idle0: composeSmall({ headY: 0, scarf: 'idle', legs: 'idle', arms: 'idle' }),
  idle1: composeSmall({ headY: 1, scarf: 'idle', legs: 'idle', arms: 'idle' }),
  run0: composeSmall({ headX: 2, headY: 0, scarf: 'run', legs: 'run0', arms: 'idle' }),
  run1: composeSmall({ headX: 1, headY: 1, scarf: 'run', legs: 'run1', arms: 'idle' }),
  run2: composeSmall({ headX: 2, headY: 0, scarf: 'run', legs: 'run0', arms: 'jump' }),
  sprint0: composeSmall({ headX: 2, headY: 1, scarf: 'run', legs: 'run0', arms: 'jump' }),
  skid: composeSmall({ headX: 0, headY: 0, scarf: 'skid', legs: 'idle', arms: 'fall' }),
  jump: composeSmall({ headY: 0, scarf: 'run', legs: 'jump', arms: 'jump' }),
  fall: composeSmall({ headY: 0, scarf: 'run', legs: 'idle', arms: 'fall' }),
  crouch: composeSmall({ headY: 3, scarf: 'idle', body: 'crouch', legs: 'crouch', arms: 'none' }),
  carry: composeSmall({ headY: 0, scarf: 'idle', legs: 'idle', arms: 'carry' }),
  spin_front: composeSmall({ head: HEAD_SMALL_FRONT, headY: 0, scarf: 'idle', legs: 'idle', arms: 'idle' }),
  spin_back: composeSmall({ head: HEAD_SMALL_BACK, headY: 0, scarf: 'none', body: 'back', legs: 'idle', arms: 'none' }),
  hurt: composeSmall({ head: HEAD_SMALL_HURT, headY: 0, scarf: 'run', legs: 'idle', arms: 'fall' }),
  wall_slide: composeSmall({ headY: 0, scarf: 'run', legs: 'jump', arms: 'jump' }),
  victory: composeSmall({ head: HEAD_SMALL_HAPPY, headY: 0, scarf: 'idle', legs: 'idle', arms: 'victory' }),
};

export const SUPER_STEFFI = {
  idle0: composeSuper({ headY: 0, scarf: 'idle', legs: 'idle', arms: 'idle' }),
  idle1: composeSuper({ headY: 1, scarf: 'idle', legs: 'idle', arms: 'idle' }),
  run0: composeSuper({ headX: 3, headY: 0, windHair: true, scarf: 'run', legs: 'run0', arms: 'run0' }),
  run1: composeSuper({ headX: 2, headY: 1, windHair: true, scarf: 'run', legs: 'run1', arms: 'idle' }),
  run2: composeSuper({ headX: 3, headY: 0, windHair: true, scarf: 'run', legs: 'run2', arms: 'run2' }),
  sprint0: composeSuper({ headX: 3, headY: 1, windHair: true, scarf: 'run', legs: 'run0', arms: 'run0' }),
  skid: composeSuper({ headX: 1, headY: 0, scarf: 'skid', legs: 'skid', arms: 'fall' }),
  jump: composeSuper({ headY: 0, windHair: true, scarf: 'run', legs: 'jump', arms: 'jump' }),
  fall: composeSuper({ headY: 0, windHair: true, scarf: 'run', legs: 'idle', arms: 'fall' }),
  glide: composeSuper({ headY: 0, windHair: true, scarf: 'glide', legs: 'idle', arms: 'fall' }),
  crouch: composeSuper({ headY: 5, scarf: 'idle', body: 'crouch', legs: 'crouch', arms: 'none' }),
  carry: composeSuper({ headY: 0, scarf: 'idle', legs: 'idle', arms: 'carry' }),
  spin_front: composeSuper({ head: HEAD_BIG_FRONT, headY: 0, scarf: 'idle', legs: 'idle', arms: 'idle' }),
  spin_back: composeSuper({ head: HEAD_BIG_BACK, headY: 0, scarf: 'none', body: 'back', legs: 'idle', arms: 'none' }),
  hurt: composeSuper({ head: HEAD_BIG_HURT, headY: 0, scarf: 'run', legs: 'idle', arms: 'fall' }),
  wall_slide: composeSuper({ headY: 0, scarf: 'run', legs: 'jump', arms: 'wall' }),
  victory: composeSuper({ head: HEAD_BIG_HAPPY, headY: 0, scarf: 'idle', legs: 'idle', arms: 'victory' }),
};
