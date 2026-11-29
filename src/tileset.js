import { TILE_SIZE, TILES } from './constants.js';
import { makeCanvas } from './sprites.js';

const THEME_PALETTES = {
  meadow: {
    outline: '#1f162b',
    grassHi: '#88f759',
    grassMid: '#37c94a',
    grassDk: '#1c8036',
    grassEdge: '#114d26',
    dirtA: '#d48040',
    dirtB: '#bd682d',
    dirtHi: '#eba463',
    dirtDk: '#8a4319',
    brickBase: '#c95c2b',
    brickHi: '#f08c4f',
    brickDk: '#7d2f14',
    brickMortar: '#3d1912',
    pipeHi: '#9bf774',
    pipeLight: '#49d655',
    pipeMid: '#249e3c',
    pipeDk: '#135e28',
    bridgeTop: '#e8a454',
    bridgeMid: '#b56c2c',
    bridgeDk: '#693714',
    stoneHi: '#c2ccde',
    stoneMid: '#8a96b0',
    stoneDk: '#525b75',
  },
  canopy: {
    outline: '#24141d',
    grassHi: '#b4f05b',
    grassMid: '#58b842',
    grassDk: '#2d7529',
    grassEdge: '#19451d',
    dirtA: '#9e5631',
    dirtB: '#854322',
    dirtHi: '#c47849',
    dirtDk: '#592812',
    brickBase: '#a86232',
    brickHi: '#d99052',
    brickDk: '#663417',
    brickMortar: '#30170c',
    pipeHi: '#8af0d2',
    pipeLight: '#3ec4a3',
    pipeMid: '#1f8a75',
    pipeDk: '#104f47',
    bridgeTop: '#f0b65b',
    bridgeMid: '#bd762f',
    bridgeDk: '#6e3a12',
    stoneHi: '#d9c6b0',
    stoneMid: '#a38b73',
    stoneDk: '#635041',
  },
  ruins: {
    outline: '#120d21',
    grassHi: '#99a8e6',
    grassMid: '#636da8',
    grassDk: '#3b4173',
    grassEdge: '#202247',
    dirtA: '#4a4773',
    dirtB: '#3c3961',
    dirtHi: '#6b679c',
    dirtDk: '#252142',
    brickBase: '#635b8a',
    brickHi: '#8f87bd',
    brickDk: '#393357',
    brickMortar: '#1b172e',
    pipeHi: '#f0a675',
    pipeLight: '#c96d42',
    pipeMid: '#944326',
    pipeDk: '#592315',
    bridgeTop: '#8cf0ff',
    bridgeMid: '#4c70a8',
    bridgeDk: '#24355e',
    stoneHi: '#9ca8cf',
    stoneMid: '#626b91',
    stoneDk: '#343857',
  },
  vortex: {
    outline: '#0d061f',
    grassHi: '#7df9ff',
    grassMid: '#a44dff',
    grassDk: '#5a1ea6',
    grassEdge: '#270b52',
    dirtA: '#1e1642',
    dirtB: '#2b1f5c',
    dirtHi: '#4c3899',
    dirtDk: '#110a29',
    brickBase: '#482680',
    brickHi: '#ff5cd6',
    brickDk: '#240f4a',
    brickMortar: '#0d0521',
    pipeHi: '#94faff',
    pipeLight: '#ff66e5',
    pipeMid: '#7b33d6',
    pipeDk: '#2d105e',
    bridgeTop: '#ffe459',
    bridgeMid: '#38e8ff',
    bridgeDk: '#7c2ae8',
    stoneHi: '#c89eff',
    stoneMid: '#5d3ea8',
    stoneDk: '#25134d',
  },
};

function px(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function buildGroundTop(theme, leftSolid, rightSolid) {
  const c = makeCanvas(TILE_SIZE, TILE_SIZE);
  if (!c) return null;
  const ctx = c.getContext('2d');
  const p = THEME_PALETTES[theme] || THEME_PALETTES.meadow;

  // Checkerboard earth base
  px(ctx, 0, 5, 16, 11, p.dirtA);
  px(ctx, 0, 8, 8, 8, p.dirtB);
  px(ctx, 8, 5, 8, 3, p.dirtB);
  // Subtle dirt speckles / bevel pebbles
  px(ctx, 2, 10, 3, 2, p.dirtHi);
  px(ctx, 11, 11, 3, 2, p.dirtDk);
  px(ctx, 6, 13, 2, 2, p.dirtDk);
  px(ctx, 10, 8, 2, 1, p.dirtHi);

  // Side border outlines when exposed to air
  if (!leftSolid) {
    px(ctx, 0, 4, 1, 12, p.outline);
    px(ctx, 1, 6, 1, 10, p.dirtHi);
  }
  if (!rightSolid) {
    px(ctx, 15, 4, 1, 12, p.outline);
    px(ctx, 14, 6, 1, 10, p.dirtDk);
  }

  // Lush overhanging grass / mossy stone cap
  px(ctx, 0, 0, 16, 1, p.outline);
  px(ctx, 0, 1, 16, 5, p.grassMid);
  px(ctx, 0, 1, 16, 2, p.grassHi);
  // Scalloped overhang underside
  px(ctx, 0, 5, 16, 1, p.grassDk);
  for (let x = 1; x < 15; x += 4) {
    px(ctx, x, 6, 2, 1, p.grassDk);
    px(ctx, x, 7, 2, 1, p.dirtDk); // cast shadow on dirt
  }
  px(ctx, 0, 6, 16, 1, p.grassEdge);
  // Restore alternating grass blades over shadow line
  for (let x = 1; x < 15; x += 4) {
    px(ctx, x, 5, 2, 2, p.grassMid);
    px(ctx, x, 7, 2, 1, p.grassEdge);
  }

  // Ruins subtle cyan rune glints on top ledge
  if (theme === 'ruins') {
    px(ctx, 3, 3, 2, 1, '#6ef0ff');
    px(ctx, 11, 3, 2, 1, '#6ef0ff');
  } else if (theme === 'vortex') {
    // Neon magenta/gold/cyan crystal shimmer glints!
    px(ctx, 2, 3, 2, 1, '#ff66e5');
    px(ctx, 7, 2, 2, 1, '#ffe459');
    px(ctx, 12, 3, 2, 1, '#7df9ff');
  }

  // Auto-round top-left and top-right exposed corners!
  if (!leftSolid) {
    ctx.clearRect(0, 0, 2, 2);
    px(ctx, 1, 0, 1, 1, p.outline);
    px(ctx, 0, 1, 1, 5, p.outline);
    px(ctx, 2, 1, 1, 1, p.grassHi);
    px(ctx, 1, 2, 1, 3, p.grassHi);
  }
  if (!rightSolid) {
    ctx.clearRect(14, 0, 2, 2);
    px(ctx, 14, 0, 1, 1, p.outline);
    px(ctx, 15, 1, 1, 5, p.outline);
    px(ctx, 14, 2, 1, 3, p.grassDk);
  }

  return c;
}

function buildGroundFill(theme, leftSolid, rightSolid) {
  const c = makeCanvas(TILE_SIZE, TILE_SIZE);
  if (!c) return null;
  const ctx = c.getContext('2d');
  const p = THEME_PALETTES[theme] || THEME_PALETTES.meadow;

  // Classic SMW rich 8x8 checkerboard earth
  px(ctx, 0, 0, 8, 8, p.dirtA);
  px(ctx, 8, 0, 8, 8, p.dirtB);
  px(ctx, 0, 8, 8, 8, p.dirtB);
  px(ctx, 8, 8, 8, 8, p.dirtA);

  // Inner square highlights & shadows for tactile SNES depth
  px(ctx, 1, 1, 6, 1, p.dirtHi);
  px(ctx, 1, 1, 1, 6, p.dirtHi);
  px(ctx, 9, 9, 6, 1, p.dirtHi);
  px(ctx, 9, 9, 1, 6, p.dirtHi);

  px(ctx, 1, 6, 6, 1, p.dirtDk);
  px(ctx, 9, 6, 6, 1, p.dirtDk);
  px(ctx, 1, 14, 6, 1, p.dirtDk);
  px(ctx, 9, 14, 6, 1, p.dirtDk);

  if (!leftSolid) {
    px(ctx, 0, 0, 1, 16, p.outline);
    px(ctx, 1, 0, 1, 16, p.dirtHi);
  }
  if (!rightSolid) {
    px(ctx, 15, 0, 1, 16, p.outline);
    px(ctx, 14, 0, 1, 16, p.dirtDk);
  }
  return c;
}

function buildBrick(theme) {
  const c = makeCanvas(TILE_SIZE, TILE_SIZE);
  if (!c) return null;
  const ctx = c.getContext('2d');
  const p = THEME_PALETTES[theme] || THEME_PALETTES.meadow;

  px(ctx, 0, 0, 16, 16, p.brickMortar);
  // Row 1 (2 bricks)
  px(ctx, 1, 1, 6, 6, p.brickBase);
  px(ctx, 1, 1, 6, 1, p.brickHi);
  px(ctx, 1, 1, 1, 5, p.brickHi);
  px(ctx, 1, 6, 6, 1, p.brickDk);

  px(ctx, 8, 1, 7, 6, p.brickBase);
  px(ctx, 8, 1, 7, 1, p.brickHi);
  px(ctx, 8, 1, 1, 5, p.brickHi);
  px(ctx, 8, 6, 7, 1, p.brickDk);

  // Row 2 (staggered bricks)
  px(ctx, 1, 8, 3, 7, p.brickBase);
  px(ctx, 1, 8, 3, 1, p.brickHi);
  px(ctx, 1, 14, 3, 1, p.brickDk);

  px(ctx, 5, 8, 7, 7, p.brickBase);
  px(ctx, 5, 8, 7, 1, p.brickHi);
  px(ctx, 5, 8, 1, 6, p.brickHi);
  px(ctx, 5, 14, 7, 1, p.brickDk);

  px(ctx, 13, 8, 2, 7, p.brickBase);
  px(ctx, 13, 8, 2, 1, p.brickHi);
  px(ctx, 13, 14, 2, 1, p.brickDk);

  return c;
}

function buildQuestionBlock(frame) {
  const c = makeCanvas(TILE_SIZE, TILE_SIZE);
  if (!c) return null;
  const ctx = c.getContext('2d');

  // 4-frame golden shimmer ramp
  const palettes = [
    { base: '#f5b318', hi: '#fff082', dk: '#b8680a', q: '#fffbe6' },
    { base: '#ffca2b', hi: '#ffffff', dk: '#c97810', q: '#ffffff' },
    { base: '#f5b318', hi: '#ffe86b', dk: '#b8680a', q: '#fff5cc' },
    { base: '#e09812', hi: '#ffd242', dk: '#965008', q: '#ffeaa3' },
  ];
  const pal = palettes[frame % 4];

  px(ctx, 0, 0, 16, 16, '#261408');
  px(ctx, 1, 1, 14, 14, pal.base);
  px(ctx, 1, 1, 14, 2, pal.hi);
  px(ctx, 1, 1, 2, 14, pal.hi);
  px(ctx, 1, 13, 14, 2, pal.dk);
  px(ctx, 13, 1, 2, 14, pal.dk);

  // 4 corner rivets
  px(ctx, 2, 2, 1, 1, '#5e2e06');
  px(ctx, 13, 2, 1, 1, '#5e2e06');
  px(ctx, 2, 13, 1, 1, '#5e2e06');
  px(ctx, 13, 13, 1, 1, '#5e2e06');

  // Shadowed bold '?' glyph
  const drawQ = (ox, oy, col) => {
    px(ctx, 5 + ox, 3 + oy, 6, 2, col);
    px(ctx, 4 + ox, 4 + oy, 2, 2, col);
    px(ctx, 9 + ox, 4 + oy, 2, 3, col);
    px(ctx, 7 + ox, 7 + oy, 3, 2, col);
    px(ctx, 7 + ox, 9 + oy, 2, 1, col);
    px(ctx, 7 + ox, 11 + oy, 2, 2, col);
  };
  drawQ(1, 1, '#5e2c06');
  drawQ(0, 0, pal.q);
  return c;
}

function buildUsedBlock() {
  const c = makeCanvas(TILE_SIZE, TILE_SIZE);
  if (!c) return null;
  const ctx = c.getContext('2d');
  px(ctx, 0, 0, 16, 16, '#1f130d');
  px(ctx, 1, 1, 14, 14, '#8c5a3c');
  px(ctx, 1, 1, 14, 2, '#b8825e');
  px(ctx, 1, 1, 2, 14, '#b8825e');
  px(ctx, 1, 13, 14, 2, '#59331e');
  px(ctx, 13, 1, 2, 14, '#59331e');
  // 4 corner bolts
  px(ctx, 3, 3, 2, 2, '#3d2112');
  px(ctx, 11, 3, 2, 2, '#3d2112');
  px(ctx, 3, 11, 2, 2, '#3d2112');
  px(ctx, 11, 11, 2, 2, '#3d2112');
  return c;
}

function buildTurnBlock(spinFrame) {
  const c = makeCanvas(TILE_SIZE, TILE_SIZE);
  if (!c) return null;
  const ctx = c.getContext('2d');

  if (spinFrame === 0) {
    // Solid SMW expressive golden-yellow turn block with cute eyes!
    px(ctx, 0, 0, 16, 16, '#261808');
    px(ctx, 1, 1, 14, 14, '#ffd43b');
    px(ctx, 1, 1, 14, 2, '#fff5a3');
    px(ctx, 1, 1, 2, 14, '#fff5a3');
    px(ctx, 1, 13, 14, 2, '#c48312');
    px(ctx, 13, 1, 2, 14, '#c48312');
    // Cute SMW eyes
    px(ctx, 5, 5, 2, 5, '#261808');
    px(ctx, 9, 5, 2, 5, '#261808');
    px(ctx, 5, 5, 1, 2, '#ffffff');
    px(ctx, 9, 5, 1, 2, '#ffffff');
    return c;
  }

  // Spinning frames (1 = tilted, 2 = flat edge, 3 = reverse tilt)
  if (spinFrame === 1 || spinFrame === 3) {
    px(ctx, 1, 4, 14, 8, '#261808');
    px(ctx, 2, 5, 12, 6, '#ffd43b');
    px(ctx, 2, 5, 12, 2, '#fff5a3');
    px(ctx, 2, 9, 12, 2, '#c48312');
    return c;
  }
  // Thin spinning edge
  px(ctx, 1, 6, 14, 4, '#261808');
  px(ctx, 2, 7, 12, 2, '#fff5a3');
  return c;
}

function buildBridge(theme) {
  const c = makeCanvas(TILE_SIZE, TILE_SIZE);
  if (!c) return null;
  const ctx = c.getContext('2d');
  const p = THEME_PALETTES[theme] || THEME_PALETTES.meadow;

  if (theme === 'vortex') {
    // Iridescent Star-Road cosmic bridge slab!
    px(ctx, 0, 0, 16, 7, p.outline);
    px(ctx, 0, 1, 16, 5, '#4c26a8');
    px(ctx, 0, 1, 16, 2, '#7df9ff');
    px(ctx, 0, 5, 16, 1, '#ff5cd6');
    px(ctx, 2, 2, 3, 2, '#ffe459');
    px(ctx, 10, 2, 3, 2, '#ff8cf0');
    px(ctx, 6, 3, 2, 1, '#ffffff');
    return c;
  }

  if (theme === 'ruins') {
    // Floating carved temple bridge slab with glowing cyan underside
    px(ctx, 0, 0, 16, 7, p.outline);
    px(ctx, 0, 1, 16, 5, p.stoneMid);
    px(ctx, 0, 1, 16, 2, p.stoneHi);
    px(ctx, 1, 5, 14, 1, p.bridgeTop); // glowing cyan strip
    px(ctx, 4, 2, 1, 3, p.stoneDk);
    px(ctx, 11, 2, 1, 3, p.stoneDk);
    return c;
  }

  // Wooden slatted SNES one-way bridge with rope knots
  px(ctx, 0, 0, 16, 7, p.outline);
  px(ctx, 0, 1, 16, 5, p.bridgeMid);
  px(ctx, 0, 1, 16, 2, p.bridgeTop);
  px(ctx, 0, 5, 16, 1, p.bridgeDk);
  // Plank seams & nails
  px(ctx, 5, 1, 1, 5, p.bridgeDk);
  px(ctx, 11, 1, 1, 5, p.bridgeDk);
  px(ctx, 2, 2, 1, 1, '#fff0c4');
  px(ctx, 8, 2, 1, 1, '#fff0c4');
  px(ctx, 13, 2, 1, 1, '#fff0c4');
  // Subtle hanging support beam underneath
  px(ctx, 1, 7, 2, 2, p.bridgeDk);
  px(ctx, 13, 7, 2, 2, p.bridgeDk);
  return c;
}

function buildPipe(tileId, theme) {
  const c = makeCanvas(TILE_SIZE, TILE_SIZE);
  if (!c) return null;
  const ctx = c.getContext('2d');
  const p = THEME_PALETTES[theme] || THEME_PALETTES.meadow;

  const isTop = tileId === TILES.PIPE_TL || tileId === TILES.PIPE_TR;
  const isLeft = tileId === TILES.PIPE_TL || tileId === TILES.PIPE_BL;

  if (isTop) {
    // Lipped pipe top
    px(ctx, 0, 0, 16, 16, p.pipeMid);
    if (isLeft) {
      px(ctx, 0, 0, 16, 1, p.outline);
      px(ctx, 0, 0, 1, 10, p.outline);
      px(ctx, 0, 9, 16, 1, p.outline);
      px(ctx, 1, 1, 15, 1, p.pipeHi);
      // Cylindrical vertical specular highlight bands
      px(ctx, 2, 1, 2, 8, p.pipeLight);
      px(ctx, 5, 1, 3, 8, p.pipeHi);
      px(ctx, 9, 1, 1, 8, p.pipeLight);
      // Lower shaft under lip
      px(ctx, 1, 10, 1, 6, p.outline);
      ctx.clearRect(0, 10, 1, 6);
      px(ctx, 2, 10, 14, 2, p.pipeDk); // overhang shadow
      px(ctx, 3, 12, 2, 4, p.pipeLight);
      px(ctx, 6, 12, 3, 4, p.pipeHi);
    } else {
      px(ctx, 0, 0, 16, 1, p.outline);
      px(ctx, 15, 0, 1, 10, p.outline);
      px(ctx, 0, 9, 16, 1, p.outline);
      px(ctx, 0, 1, 15, 1, p.pipeLight);
      px(ctx, 8, 1, 3, 8, p.pipeDk);
      px(ctx, 12, 1, 3, 8, p.pipeDk);
      px(ctx, 11, 1, 1, 8, p.pipeMid);
      // Lower shaft under lip
      px(ctx, 14, 10, 1, 6, p.outline);
      ctx.clearRect(15, 10, 1, 6);
      px(ctx, 0, 10, 14, 2, p.pipeDk);
      px(ctx, 8, 12, 6, 4, p.pipeDk);
    }
  } else {
    // Pipe vertical shaft
    px(ctx, 0, 0, 16, 16, p.pipeMid);
    if (isLeft) {
      ctx.clearRect(0, 0, 1, 16);
      px(ctx, 1, 0, 1, 16, p.outline);
      px(ctx, 3, 0, 2, 16, p.pipeLight);
      px(ctx, 6, 0, 3, 16, p.pipeHi);
      px(ctx, 10, 0, 1, 16, p.pipeLight);
    } else {
      ctx.clearRect(15, 0, 1, 16);
      px(ctx, 14, 0, 1, 16, p.outline);
      px(ctx, 8, 0, 6, 16, p.pipeDk);
      px(ctx, 10, 0, 1, 16, p.pipeMid);
    }
  }
  return c;
}

function buildBounceShroom(frame) {
  const c = makeCanvas(TILE_SIZE, TILE_SIZE);
  if (!c) return null;
  const ctx = c.getContext('2d');
  const bob = frame % 2 === 1 ? 1 : 0;

  // Coiled golden-cream spring stalk
  px(ctx, 5, 9, 6, 7, '#241418');
  px(ctx, 6, 10, 4, 6, '#f5e1b8');
  px(ctx, 6, 11, 4, 1, '#c9a468');
  px(ctx, 6, 13, 4, 1, '#c9a468');

  // Plump bouncy crimson spotted cap
  px(ctx, 1, 3 + bob, 14, 7, '#241418');
  px(ctx, 3, 1 + bob, 10, 3, '#241418');
  px(ctx, 2, 4 + bob, 12, 5, '#e62e45');
  px(ctx, 4, 2 + bob, 8, 3, '#ff5c6a');
  // Glossy cream spots
  px(ctx, 4, 4 + bob, 3, 3, '#fff6db');
  px(ctx, 10, 4 + bob, 3, 2, '#fff6db');
  px(ctx, 7, 2 + bob, 2, 2, '#ffffff');
  // Rim highlight
  px(ctx, 2, 8 + bob, 12, 1, '#9e162c');
  return c;
}

function buildHazard(theme, frame) {
  const c = makeCanvas(TILE_SIZE, TILE_SIZE);
  if (!c) return null;
  const ctx = c.getContext('2d');

  if (theme === 'vortex') {
    // Pulsing neon magenta-plasma energy waves!
    const wave = frame % 4;
    px(ctx, 0, 4, 16, 12, '#7a108f');
    px(ctx, 0, 6, 16, 10, '#cc1fb8');
    for (let x = 0; x < 16; x++) {
      const wy = Math.round(Math.sin((x + wave * 4) * 0.75) * 1.4) + 3;
      px(ctx, x, wy, 1, 3, '#ff66f0');
      px(ctx, x, wy, 1, 1, '#ffffff');
    }
    px(ctx, (2 + wave * 3) % 13, 9, 3, 2, '#7df9ff');
    px(ctx, (9 + wave * 2) % 13, 13, 2, 2, '#ffe459');
    return c;
  }

  if (theme === 'ruins') {
    // Animated glowing molten ember lava!
    const wave = frame % 4;
    px(ctx, 0, 4, 16, 12, '#cf291d');
    px(ctx, 0, 6, 16, 10, '#ff591c');
    // Bubbling bright magma surface
    for (let x = 0; x < 16; x++) {
      const wy = Math.round(Math.sin((x + wave * 4) * 0.7) * 1.2) + 4;
      px(ctx, x, wy, 1, 3, '#ffbe2e');
      px(ctx, x, wy, 1, 1, '#fff599');
    }
    // Glowing lava bubbles
    px(ctx, (3 + wave * 3) % 13, 10, 3, 2, '#ffe459');
    px(ctx, (10 + wave * 2) % 13, 13, 2, 2, '#ff9d2e');
    return c;
  }

  // Gleaming metallic thorns / spikes for meadow & canopy
  for (let i = 0; i < 2; i++) {
    const ox = i * 8;
    px(ctx, ox + 3, 2, 2, 14, '#1c1224');
    px(ctx, ox + 2, 5, 4, 11, '#1c1224');
    px(ctx, ox + 1, 9, 6, 7, '#1c1224');
    px(ctx, ox, 13, 8, 3, '#1c1224');

    px(ctx, ox + 3, 4, 2, 11, '#d9e3f0');
    px(ctx, ox + 2, 8, 4, 7, '#a7b6cc');
    px(ctx, ox + 1, 12, 6, 3, '#6e7c96');
    px(ctx, ox + 3, 4, 1, 8, '#ffffff');
    // Danger crimson base rim
    px(ctx, ox + 1, 14, 6, 1, '#e63946');
  }
  return c;
}

function buildStone(theme) {
  const c = makeCanvas(TILE_SIZE, TILE_SIZE);
  if (!c) return null;
  const ctx = c.getContext('2d');
  const p = THEME_PALETTES[theme] || THEME_PALETTES.ruins;

  px(ctx, 0, 0, 16, 16, p.outline);
  px(ctx, 1, 1, 14, 14, p.stoneMid);
  // Outer chisel bevel
  px(ctx, 1, 1, 14, 2, p.stoneHi);
  px(ctx, 1, 1, 2, 14, p.stoneHi);
  px(ctx, 1, 13, 14, 2, p.stoneDk);
  px(ctx, 13, 1, 2, 14, p.stoneDk);
  // Inner recessed carved square
  px(ctx, 4, 4, 8, 8, p.stoneDk);
  px(ctx, 5, 5, 6, 6, p.stoneMid);
  px(ctx, 5, 5, 6, 1, p.stoneHi);
  px(ctx, 5, 10, 6, 1, p.stoneDk);
  // Diagonal corner notches
  px(ctx, 3, 3, 1, 1, p.outline);
  px(ctx, 12, 3, 1, 1, p.outline);
  px(ctx, 3, 12, 1, 1, p.outline);
  px(ctx, 12, 12, 1, 1, p.outline);
  return c;
}

export function createTileset() {
  const cache = new Map();

  function getCached(key, builder) {
    if (typeof document === 'undefined') return null;
    if (!cache.has(key)) {
      cache.set(key, builder());
    }
    return cache.get(key);
  }

  function getTileCanvas(tileId, theme = 'meadow', animFrame = 0, neighbors = null, spinFrame = 0) {
    if (typeof document === 'undefined') return null;
    const t = THEME_PALETTES[theme] ? theme : 'meadow';
    const leftSolid = neighbors ? Boolean(neighbors.left) : true;
    const rightSolid = neighbors ? Boolean(neighbors.right) : true;

    switch (tileId) {
      case TILES.GROUND_TOP:
        return getCached(`gt:${t}:${leftSolid ? 1 : 0}:${rightSolid ? 1 : 0}`, () =>
          buildGroundTop(t, leftSolid, rightSolid)
        );
      case TILES.GROUND_FILL:
        return getCached(`gf:${t}:${leftSolid ? 1 : 0}:${rightSolid ? 1 : 0}`, () =>
          buildGroundFill(t, leftSolid, rightSolid)
        );
      case TILES.BRICK:
        return getCached(`br:${t}`, () => buildBrick(t));
      case TILES.Q_COIN:
      case TILES.Q_POWER:
      case TILES.Q_1UP: {
        const f = Math.abs(Math.floor(animFrame)) % 4;
        return getCached(`q:${f}`, () => buildQuestionBlock(f));
      }
      case TILES.USED:
        return getCached('used', () => buildUsedBlock());
      case TILES.TURN_BLOCK: {
        const sf = Math.abs(Math.floor(spinFrame)) % 4;
        return getCached(`turn:${sf}`, () => buildTurnBlock(sf));
      }
      case TILES.BRIDGE:
        return getCached(`bridge:${t}`, () => buildBridge(t));
      case TILES.PIPE_TL:
      case TILES.PIPE_TR:
      case TILES.PIPE_BL:
      case TILES.PIPE_BR:
        return getCached(`pipe:${tileId}:${t}`, () => buildPipe(tileId, t));
      case TILES.BOUNCE: {
        const f = Math.abs(Math.floor(animFrame)) % 2;
        return getCached(`bounce:${f}`, () => buildBounceShroom(f));
      }
      case TILES.HAZARD: {
        const f = Math.abs(Math.floor(animFrame)) % 4;
        return getCached(`hazard:${t}:${f}`, () => buildHazard(t, f));
      }
      case TILES.STONE:
        return getCached(`stone:${t}`, () => buildStone(t));
      default:
        return null;
    }
  }

  function drawTile(ctx, tileId, x, y, theme = 'meadow', animFrame = 0, neighbors = null, spinFrame = 0) {
    const img = getTileCanvas(tileId, theme, animFrame, neighbors, spinFrame);
    if (img) {
      ctx.drawImage(img, Math.round(x), Math.round(y));
    }
  }

  return {
    getTileCanvas,
    drawTile,
  };
}
