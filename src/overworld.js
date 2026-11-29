import { VIEWPORT, POWER_STATES } from './constants.js';
import { createSpriteAtlas, drawPixelText } from './sprites.js';

const DEFAULT_WORLDS = [
  { id: 1, name: 'Sunlit Meadow', theme: 'meadow' },
  { id: 2, name: 'Canopy Bridges', theme: 'canopy' },
  { id: 3, name: 'Ember Ruins', theme: 'ruins' },
  { id: 4, name: 'Prism Vortex', theme: 'vortex' },
];

const STAGE_LAYOUTS = {
  1: [{ x: 240, y: 142 }],
  2: [
    { x: 148, y: 152 },
    { x: 332, y: 128 },
  ],
  3: [
    { x: 100, y: 158 },
    { x: 240, y: 118 },
    { x: 380, y: 146 },
  ],
  4: [
    { x: 84, y: 162 },
    { x: 188, y: 122 },
    { x: 292, y: 158 },
    { x: 396, y: 110 },
  ],
};

const RAINBOW_DOTS = ['#ff4fd8', '#ff944d', '#ffe459', '#6ef29e', '#4ceeff', '#b366ff'];

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function getNodesForCount(n) {
  if (STAGE_LAYOUTS[n]) return STAGE_LAYOUTS[n];
  const out = [];
  const step = n > 1 ? 300 / (n - 1) : 0;
  for (let i = 0; i < n; i++) {
    out.push({
      x: Math.round(90 + i * step),
      y: i % 2 === 0 ? 154 : 122,
    });
  }
  return out;
}

function sampleArc(a, b, t, arcHeight = -14) {
  const clamped = Math.max(0, Math.min(1, t));
  const x = lerp(a.x, b.x, clamped);
  const baseY = lerp(a.y, b.y, clamped);
  const arch = Math.sin(clamped * Math.PI) * arcHeight;
  return { x, y: baseY + arch };
}

function drawRoundedPanel(ctx, x, y, w, h, border = '#ffd23f', bg = 'rgba(18, 16, 40, 0.9)') {
  ctx.fillStyle = '#120b24';
  ctx.fillRect(x - 1, y, w + 2, h);
  ctx.fillRect(x, y - 1, w, h + 2);
  ctx.fillStyle = bg;
  ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
  ctx.fillStyle = border;
  ctx.fillRect(x + 1, y, w - 2, 2);
  ctx.fillRect(x + 1, y + h - 2, w - 2, 2);
  ctx.fillRect(x, y + 1, 2, h - 2);
  ctx.fillRect(x + w - 2, y + 1, 2, h - 2);
  ctx.fillStyle = '#fff5a3';
  ctx.fillRect(x + 3, y + 1, Math.max(2, w - 6), 1);
}

function drawIslandBlob(ctx, cx, cy, rx, ry, color) {
  ctx.fillStyle = color;
  for (let y = -ry; y <= ry; y += 2) {
    const ratio = 1 - (y * y) / (ry * ry);
    if (ratio <= 0) continue;
    const halfW = Math.round(Math.sqrt(ratio) * rx);
    ctx.fillRect(Math.round(cx - halfW), Math.round(cy + y), halfW * 2, 2);
  }
}

function drawMiniTree(ctx, x, y, tint = 'meadow') {
  ctx.fillStyle = '#1a331d';
  ctx.fillRect(x - 1, y + 4, 4, 5);
  ctx.fillStyle = '#7d4422';
  ctx.fillRect(x, y + 5, 2, 4);

  const dk = tint === 'canopy' ? '#174f2c' : '#1b7a38';
  const mid = tint === 'canopy' ? '#278d44' : '#32ba4e';
  const hi = tint === 'canopy' ? '#7fe058' : '#85f55c';
  ctx.fillStyle = dk;
  ctx.fillRect(x - 5, y - 2, 12, 7);
  ctx.fillRect(x - 3, y - 5, 8, 4);
  ctx.fillStyle = mid;
  ctx.fillRect(x - 4, y - 2, 10, 5);
  ctx.fillRect(x - 2, y - 4, 6, 3);
  ctx.fillStyle = hi;
  ctx.fillRect(x - 2, y - 4, 4, 2);
  ctx.fillRect(x - 4, y - 1, 3, 2);
}

function drawMiniHill(ctx, x, y, w, h) {
  ctx.fillStyle = '#176632';
  ctx.fillRect(x - w / 2, y - h + 3, w, h - 3);
  ctx.fillRect(x - w / 2 + 3, y - h, w - 6, 4);
  ctx.fillStyle = '#38c452';
  ctx.fillRect(x - w / 2 + 1, y - h + 4, w - 2, h - 4);
  ctx.fillRect(x - w / 2 + 4, y - h + 1, w - 8, 4);
  ctx.fillStyle = '#85f55c';
  ctx.fillRect(x - w / 2 + 5, y - h + 2, Math.max(4, w - 12), 2);
  ctx.fillStyle = '#123d22';
  ctx.fillRect(x - 3, y - h + 6, 1, 3);
  ctx.fillRect(x + 2, y - h + 6, 1, 3);
}

function drawFortressTower(ctx, x, y, palette = 'meadow') {
  const dark = palette === 'ruins' ? '#1c1230' : palette === 'canopy' ? '#2c1f14' : '#25263c';
  const mid = palette === 'ruins' ? '#48386e' : palette === 'canopy' ? '#7a4e26' : '#6e7694';
  const hi = palette === 'ruins' ? '#7d69b3' : palette === 'canopy' ? '#b87d3b' : '#a7b2d4';
  const door = palette === 'ruins' ? '#ff6a26' : '#140c24';

  ctx.fillStyle = dark;
  ctx.fillRect(x - 16, y - 24, 32, 24);
  ctx.fillRect(x - 18, y - 28, 8, 6);
  ctx.fillRect(x - 4, y - 28, 8, 6);
  ctx.fillRect(x + 10, y - 28, 8, 6);

  ctx.fillStyle = mid;
  ctx.fillRect(x - 14, y - 22, 28, 21);
  ctx.fillRect(x - 16, y - 26, 6, 5);
  ctx.fillRect(x - 3, y - 26, 6, 5);
  ctx.fillRect(x + 10, y - 26, 6, 5);

  ctx.fillStyle = hi;
  ctx.fillRect(x - 13, y - 21, 5, 19);
  ctx.fillStyle = door;
  ctx.fillRect(x - 5, y - 12, 10, 12);
}

function drawVolcanoTemple(ctx, x, y, time) {
  ctx.fillStyle = '#251c42';
  ctx.fillRect(x - 28, y - 14, 56, 24);
  ctx.fillRect(x - 20, y - 26, 40, 14);
  ctx.fillRect(x - 12, y - 35, 24, 11);
  ctx.fillStyle = '#40346b';
  ctx.fillRect(x - 26, y - 13, 52, 20);
  ctx.fillRect(x - 18, y - 24, 36, 12);
  ctx.fillRect(x - 10, y - 33, 20, 10);
  ctx.fillStyle = '#685b9c';
  ctx.fillRect(x - 8, y - 32, 7, 9);
  ctx.fillRect(x - 16, y - 22, 6, 10);
  const pulse = Math.sin(time * 5) > 0;
  ctx.fillStyle = pulse ? '#ff6a26' : '#e6392e';
  ctx.fillRect(x - 6, y - 35, 12, 4);
  ctx.fillStyle = pulse ? '#ffe459' : '#ffa62e';
  ctx.fillRect(x - 4, y - 34, 8, 2);
  ctx.fillStyle = '#ff6a26';
  ctx.fillRect(x + 2, y - 31, 2, 10);
  ctx.fillRect(x + 4, y - 22, 2, 9);
  ctx.fillStyle = '#160f2b';
  ctx.fillRect(x - 10, y - 12, 20, 14);
  ctx.fillStyle = '#757ea8';
  ctx.fillRect(x - 9, y - 11, 4, 13);
  ctx.fillRect(x + 5, y - 11, 4, 13);
  ctx.fillRect(x - 11, y - 14, 22, 4);
  ctx.fillStyle = '#4ceeff';
  ctx.fillRect(x - 8, y - 9, 2, 3);
  ctx.fillRect(x + 6, y - 9, 2, 3);
}

function drawFloatingPrismPad(ctx, cx, cy, rx, ry, time, phase = 0) {
  const bob = Math.round(Math.sin(time * 2.4 + phase) * 2.2);
  const y = cy + bob;
  const shift = Math.floor(time * 5 + phase * 2);

  // Cosmic aura below
  ctx.fillStyle = 'rgba(130, 56, 255, 0.24)';
  ctx.fillRect(Math.round(cx - rx * 0.72), cy + ry + 10, Math.round(rx * 1.44), 7);

  // Underside crystal spire
  ctx.fillStyle = '#14092e';
  ctx.fillRect(Math.round(cx - rx * 0.68), y, Math.round(rx * 1.36), 10);
  ctx.fillRect(Math.round(cx - rx * 0.45), y + 9, Math.round(rx * 0.9), 8);
  ctx.fillRect(Math.round(cx - rx * 0.2), y + 16, Math.round(rx * 0.4), 7);
  ctx.fillStyle = '#2d1666';
  ctx.fillRect(Math.round(cx - rx * 0.6), y + 1, Math.round(rx * 1.2), 8);
  ctx.fillRect(Math.round(cx - rx * 0.36), y + 8, Math.round(rx * 0.72), 7);
  ctx.fillStyle = '#4ceeff';
  ctx.fillRect(cx - 10, y + 7, 2, 8);
  ctx.fillStyle = '#ff5cd6';
  ctx.fillRect(cx + 8, y + 6, 2, 7);

  // Plateau top
  drawIslandBlob(ctx, cx, y - 4, rx + 2, ry + 2, '#120829');
  drawIslandBlob(ctx, cx, y - 4, rx, ry, '#472296');
  drawIslandBlob(ctx, cx, y - 6, Math.round(rx * 0.84), Math.round(ry * 0.76), '#6b38cc');
  ctx.fillStyle = RAINBOW_DOTS[shift % RAINBOW_DOTS.length];
  ctx.fillRect(Math.round(cx - rx * 0.65), y - ry - 3, Math.round(rx * 1.3), 2);
}

function drawBossCrownBadge(ctx, cx, cy, time, isPrism = false) {
  const floatY = Math.round(Math.sin(time * 4.5) * 1.5);
  const y = cy + floatY;
  const shift = Math.floor(time * 6);
  const gold = isPrism ? RAINBOW_DOTS[shift % RAINBOW_DOTS.length] : '#ffd23f';
  const hi = isPrism ? '#ffffff' : '#fff7b0';
  const gem = isPrism ? RAINBOW_DOTS[(shift + 2) % RAINBOW_DOTS.length] : '#ff3b5c';

  ctx.fillStyle = '#181024';
  ctx.fillRect(cx - 8, y - 7, 16, 9);
  ctx.fillRect(cx - 7, y - 9, 3, 3);
  ctx.fillRect(cx - 1, y - 10, 3, 4);
  ctx.fillRect(cx + 5, y - 9, 3, 3);

  ctx.fillStyle = gold;
  ctx.fillRect(cx - 7, y - 6, 14, 7);
  ctx.fillRect(cx - 6, y - 8, 2, 3);
  ctx.fillRect(cx, y - 9, 2, 4);
  ctx.fillRect(cx + 5, y - 8, 2, 3);

  ctx.fillStyle = hi;
  ctx.fillRect(cx - 6, y - 5, 12, 2);
  ctx.fillStyle = gem;
  ctx.fillRect(cx - 1, y - 3, 3, 2);
}

function renderWorldBackdrop(ctx, theme, nodes, time, mapOffsetX = 0) {
  const W = VIEWPORT.width;
  const H = VIEWPORT.height;
  const foamPulse = Math.sin(time * 3.2) > 0 ? 1 : 0;

  if (theme === 'vortex') {
    // Deep cosmic nebula sky/ocean
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#12082d');
    sky.addColorStop(0.5, '#251059');
    sky.addColorStop(1, '#140933');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // Nebula bands
    const aura = ctx.createLinearGradient(0, 36, W, H - 40);
    aura.addColorStop(0, 'rgba(255, 79, 216, 0.16)');
    aura.addColorStop(0.5, 'rgba(76, 238, 255, 0.14)');
    aura.addColorStop(1, 'rgba(179, 102, 255, 0.2)');
    ctx.fillStyle = aura;
    ctx.fillRect(0, 34, W, H - 84);

    // Drifting twinkling stars
    const starCount = Math.max(34, Math.ceil(W / 14));
    for (let i = 0; i < starCount; i++) {
      const sx = ((i * 53 + Math.floor(time * (4 + (i % 3) * 3))) % (W + 16)) - 8;
      const sy = 36 + ((i * 29) % (H - 96));
      const twinkle = (Math.floor(time * 4 + i) % 3) === 0;
      ctx.fillStyle = twinkle ? RAINBOW_DOTS[i % RAINBOW_DOTS.length] : 'rgba(220, 235, 255, 0.72)';
      ctx.fillRect(Math.round(sx), sy, twinkle ? 2 : 1, twinkle ? 2 : 1);
    }

    ctx.save();
    ctx.translate(mapOffsetX, 0);
    // Floating crystalline Star-Road archipelago for each node
    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      drawFloatingPrismPad(ctx, n.x, n.y + 6, i === nodes.length - 1 ? 66 : 56, 28, time, i * 1.4);
    }

    // Crystal spires on the final island
    const last = nodes[nodes.length - 1];
    if (last) {
      const drawSpire = (sx, sy, h, colA, colB) => {
        ctx.fillStyle = '#120829';
        ctx.fillRect(sx - 4, sy - h, 8, h);
        ctx.fillStyle = colA;
        ctx.fillRect(sx - 3, sy - h + 1, 6, h - 2);
        ctx.fillStyle = colB;
        ctx.fillRect(sx - 2, sy - h + 2, 2, h - 4);
      };
      drawSpire(last.x - 36, last.y - 6, 22, '#38c8ff', '#b8fbff');
      drawSpire(last.x + 36, last.y - 6, 20, '#ff4fd8', '#ffc4f5');
      drawSpire(last.x + 18, last.y - 16, 15, '#ffe459', '#ffffff');
    }
    ctx.restore();
    return;
  }

  if (theme === 'ruins') {
    // Twilight volcanic obsidian sea
    const sea = ctx.createLinearGradient(0, 0, 0, H);
    sea.addColorStop(0, '#2a153d');
    sea.addColorStop(0.55, '#471e46');
    sea.addColorStop(1, '#22102e');
    ctx.fillStyle = sea;
    ctx.fillRect(0, 0, W, H);

    // Glowing molten ripples
    const waveShift = Math.floor(time * 14);
    const waveSpan = W + 40;
    const waveCols = Math.ceil(waveSpan / 64) + 1;
    for (let row = 0; row < 10; row++) {
      const wy = 32 + row * 22;
      for (let col = 0; col < waveCols; col++) {
        const wx =
          (((col * 64 + (row % 2) * 32 + waveShift * (row % 2 === 0 ? 1 : -1)) % waveSpan) +
            waveSpan) %
            waveSpan -
          20;
        ctx.fillStyle = 'rgba(255, 106, 38, 0.35)';
        ctx.fillRect(Math.round(wx), wy, 14, 2);
        ctx.fillStyle = 'rgba(255, 224, 89, 0.45)';
        ctx.fillRect(Math.round(wx) + 4, wy, 5, 1);
      }
    }

    ctx.save();
    ctx.translate(mapOffsetX, 0);
    // Volcanic basalt archipelago
    drawIslandBlob(ctx, 114, 154, 78 + foamPulse, 46 + foamPulse, '#ff6a26');
    drawIslandBlob(ctx, 240, 128, 86 + foamPulse, 48 + foamPulse, '#ff6a26');
    drawIslandBlob(ctx, 368, 148, 78 + foamPulse, 46 + foamPulse, '#ff6a26');

    drawIslandBlob(ctx, 114, 156, 74, 42, '#2d2247');
    drawIslandBlob(ctx, 240, 130, 82, 44, '#2d2247');
    drawIslandBlob(ctx, 368, 150, 74, 42, '#2d2247');

    drawIslandBlob(ctx, 114, 150, 66, 35, '#4d4075');
    drawIslandBlob(ctx, 240, 124, 74, 37, '#4d4075');
    drawIslandBlob(ctx, 368, 144, 66, 35, '#4d4075');

    drawIslandBlob(ctx, 114, 147, 56, 28, '#625491');
    drawIslandBlob(ctx, 240, 121, 62, 29, '#625491');
    drawIslandBlob(ctx, 368, 141, 56, 28, '#625491');

    // Ancient columns & Volcano Boss Citadel
    ctx.fillStyle = '#9aa2c4';
    ctx.fillRect(66, 136, 4, 14);
    ctx.fillRect(76, 140, 4, 10);
    ctx.fillRect(204, 102, 4, 12);
    ctx.fillRect(272, 104, 4, 12);
    ctx.fillStyle = '#4ceeff';
    ctx.fillRect(67, 139, 2, 3);
    ctx.fillRect(273, 107, 2, 3);

    const last = nodes[nodes.length - 1];
    if (last) {
      drawVolcanoTemple(ctx, last.x + 6, last.y - 6, time);
    }
    ctx.restore();
    return;
  }

  if (theme === 'canopy') {
    // Deep emerald-turquoise rainforest delta sea
    const sea = ctx.createLinearGradient(0, 0, 0, H);
    sea.addColorStop(0, '#0f5e78');
    sea.addColorStop(0.55, '#198ca3');
    sea.addColorStop(1, '#105c70');
    ctx.fillStyle = sea;
    ctx.fillRect(0, 0, W, H);

    const waveShift = Math.floor(time * 16);
    const waveSpan = W + 40;
    const waveCols = Math.ceil(waveSpan / 56) + 1;
    for (let row = 0; row < 11; row++) {
      const wy = 28 + row * 21;
      for (let col = 0; col < waveCols; col++) {
        const wx =
          (((col * 56 + (row % 2) * 28 + waveShift * (row % 2 === 0 ? 1 : -1)) % waveSpan) +
            waveSpan) %
            waveSpan -
          20;
        ctx.fillStyle = '#42c4d9';
        ctx.fillRect(Math.round(wx), wy, 14, 2);
        ctx.fillStyle = '#9cf8ff';
        ctx.fillRect(Math.round(wx) + 3, wy, 6, 1);
      }
    }

    ctx.save();
    ctx.translate(mapOffsetX, 0);
    // Lush connected rainforest islands
    drawIslandBlob(ctx, 114, 154, 78 + foamPulse, 46 + foamPulse, '#8cf0ff');
    drawIslandBlob(ctx, 240, 126, 86 + foamPulse, 48 + foamPulse, '#8cf0ff');
    drawIslandBlob(ctx, 368, 148, 78 + foamPulse, 46 + foamPulse, '#8cf0ff');

    drawIslandBlob(ctx, 114, 158, 72, 42, '#8a592b');
    drawIslandBlob(ctx, 240, 130, 80, 44, '#7d4f25');
    drawIslandBlob(ctx, 368, 152, 72, 42, '#8a592b');

    drawIslandBlob(ctx, 114, 152, 70, 39, '#dfb562');
    drawIslandBlob(ctx, 240, 124, 78, 41, '#dfb562');
    drawIslandBlob(ctx, 368, 146, 70, 39, '#dfb562');

    drawIslandBlob(ctx, 114, 148, 62, 33, '#228f44');
    drawIslandBlob(ctx, 240, 120, 70, 35, '#228f44');
    drawIslandBlob(ctx, 368, 142, 62, 33, '#228f44');

    drawIslandBlob(ctx, 114, 144, 52, 25, '#3fc456');
    drawIslandBlob(ctx, 240, 116, 58, 27, '#3fc456');
    drawIslandBlob(ctx, 368, 138, 52, 25, '#3fc456');

    // Turquoise river & wooden suspension bridges
    ctx.fillStyle = '#38c7f2';
    ctx.fillRect(166, 128, 14, 30);
    ctx.fillRect(300, 124, 14, 30);
    ctx.fillStyle = '#8ef0ff';
    ctx.fillRect(170, 134 + (Math.floor(time * 8) % 6), 3, 5);
    ctx.fillRect(304, 130 + (Math.floor(time * 8) % 6), 3, 5);

    const drawBridge = (bx, by) => {
      ctx.fillStyle = '#3b1e0c';
      ctx.fillRect(bx, by, 26, 7);
      ctx.fillStyle = '#d98c3f';
      for (let x = bx + 2; x < bx + 24; x += 4) {
        ctx.fillRect(x, by + 1, 3, 5);
      }
    };
    drawBridge(158, 136);
    drawBridge(292, 132);

    // Dense canopy trees
    drawMiniTree(ctx, 64, 144, 'canopy');
    drawMiniTree(ctx, 84, 128, 'canopy');
    drawMiniTree(ctx, 134, 166, 'canopy');
    drawMiniTree(ctx, 206, 98, 'canopy');
    drawMiniTree(ctx, 268, 96, 'canopy');
    drawMiniTree(ctx, 254, 142, 'canopy');
    drawMiniTree(ctx, 344, 164, 'canopy');
    drawMiniTree(ctx, 412, 152, 'canopy');

    const last = nodes[nodes.length - 1];
    if (last) {
      drawFortressTower(ctx, last.x + 12, last.y - 8, 'canopy');
    }
    ctx.restore();
    return;
  }

  // Default: World 1 — Sunlit Meadow tropical paradise
  const oceanGrad = ctx.createLinearGradient(0, 0, 0, H);
  oceanGrad.addColorStop(0, '#1868c7');
  oceanGrad.addColorStop(0.55, '#2299e0');
  oceanGrad.addColorStop(1, '#1668b8');
  ctx.fillStyle = oceanGrad;
  ctx.fillRect(0, 0, W, H);

  const waveShift = Math.floor(time * 16);
  const waveSpan = W + 40;
  const waveCols = Math.ceil(waveSpan / 56) + 1;
  for (let row = 0; row < 12; row++) {
    const wy = 26 + row * 21;
    for (let col = 0; col < waveCols; col++) {
      const wx =
        (((col * 56 + (row % 2) * 28 + waveShift * (row % 2 === 0 ? 1 : -1)) % waveSpan) +
          waveSpan) %
          waveSpan -
        20;
      ctx.fillStyle = '#4ec4f5';
      ctx.fillRect(Math.round(wx), wy, 14, 2);
      ctx.fillStyle = '#9be8ff';
      ctx.fillRect(Math.round(wx) + 3, wy, 6, 1);
    }
  }

  ctx.save();
  ctx.translate(mapOffsetX, 0);
  // Sunlit Meadow sprawling triple-lobe island
  drawIslandBlob(ctx, 114, 156, 78 + foamPulse, 46 + foamPulse, '#8cf0ff');
  drawIslandBlob(ctx, 240, 128, 86 + foamPulse, 48 + foamPulse, '#8cf0ff');
  drawIslandBlob(ctx, 368, 148, 78 + foamPulse, 46 + foamPulse, '#8cf0ff');

  drawIslandBlob(ctx, 114, 160, 72, 42, '#b57b3c');
  drawIslandBlob(ctx, 240, 132, 80, 44, '#b57b3c');
  drawIslandBlob(ctx, 368, 152, 72, 42, '#b57b3c');

  drawIslandBlob(ctx, 114, 154, 70, 39, '#f7d67e');
  drawIslandBlob(ctx, 240, 126, 78, 41, '#f7d67e');
  drawIslandBlob(ctx, 368, 146, 70, 39, '#f7d67e');

  drawIslandBlob(ctx, 114, 150, 62, 33, '#37c94a');
  drawIslandBlob(ctx, 240, 122, 70, 35, '#37c94a');
  drawIslandBlob(ctx, 368, 142, 62, 33, '#37c94a');

  drawIslandBlob(ctx, 114, 146, 52, 26, '#5be356');
  drawIslandBlob(ctx, 240, 118, 58, 27, '#5be356');
  drawIslandBlob(ctx, 368, 138, 52, 26, '#5be356');

  // Smiling hills, trees, flowers, and Meadow Boss Fortress
  drawMiniHill(ctx, 68, 144, 30, 18);
  drawMiniHill(ctx, 198, 106, 26, 16);
  drawMiniHill(ctx, 294, 112, 24, 14);
  drawMiniTree(ctx, 64, 164, 'meadow');
  drawMiniTree(ctx, 142, 166, 'meadow');
  drawMiniTree(ctx, 276, 138, 'meadow');
  drawMiniTree(ctx, 340, 164, 'meadow');

  // Wildflowers
  const flowers = [
    [82, 172],
    [128, 144],
    [216, 138],
    [328, 142],
  ];
  for (const [fx, fy] of flowers) {
    ctx.fillStyle = '#ff6b8b';
    ctx.fillRect(fx, fy, 3, 3);
    ctx.fillStyle = '#ffe459';
    ctx.fillRect(fx + 1, fy + 1, 1, 1);
  }

  const last = nodes[nodes.length - 1];
  if (last) {
    drawFortressTower(ctx, last.x + 12, last.y - 8, 'meadow');
  }
  ctx.restore();
}

function buildWorldGroups(levels) {
  const safeLevels = Array.isArray(levels) && levels.length > 0 ? levels : [{ id: 1, code: '1-1', name: 'Sunlit Meadow', world: 1, stage: 1, theme: 'meadow' }];
  const map = new Map();

  for (let idx = 0; idx < safeLevels.length; idx++) {
    const lvl = safeLevels[idx] || {};
    const worldId = Number(lvl.world) || idx + 1;
    if (!map.has(worldId)) {
      const meta = DEFAULT_WORLDS.find((w) => w.id === worldId) || {
        id: worldId,
        name: lvl.worldName || lvl.name || `World ${worldId}`,
        theme: lvl.theme || 'meadow',
      };
      map.set(worldId, {
        id: worldId,
        name: meta.name,
        theme: lvl.theme || meta.theme || 'meadow',
        levelIndices: [],
      });
    }
    map.get(worldId).levelIndices.push(idx);
  }

  return Array.from(map.values()).sort((a, b) => a.id - b.id);
}

export function createOverworld(levels = []) {
  const atlas = createSpriteAtlas();
  const count = Math.max(1, levels.length);
  const worldGroups = buildWorldGroups(levels);

  let selectedIndex = 0;
  let unlockedCount = 1;
  let hero = 'stefi';
  const cleared = Array(count).fill(false);
  const medallions = Array(count).fill(0);

  // Smooth Kip walking state between stage nodes in the active world
  let kipX = 100;
  let kipY = 158;
  let kipFacing = 1;
  let walking = false;
  let walkWorldIdx = 0;
  let walkFromLocal = 0;
  let walkToLocal = 0;
  let walkProgress = 0;
  let walkTime = 0;

  function findWorldPos(levelIdx) {
    for (let w = 0; w < worldGroups.length; w++) {
      const localIdx = worldGroups[w].levelIndices.indexOf(levelIdx);
      if (localIdx >= 0) {
        return { worldIdx: w, localIdx };
      }
    }
    return { worldIdx: 0, localIdx: 0 };
  }

  function isWorldUnlocked(worldIdx) {
    const grp = worldGroups[worldIdx];
    if (!grp || grp.levelIndices.length === 0) return false;
    return grp.levelIndices[0] < unlockedCount;
  }

  function isWorldCleared(worldIdx) {
    const grp = worldGroups[worldIdx];
    if (!grp || grp.levelIndices.length === 0) return false;
    return grp.levelIndices.every((idx) => Boolean(cleared[idx]));
  }

  function getActiveWorldMeta() {
    const { worldIdx, localIdx } = findWorldPos(selectedIndex);
    const group = worldGroups[worldIdx] || worldGroups[0];
    const nodes = getNodesForCount(group.levelIndices.length);
    return { worldIdx, localIdx, group, nodes };
  }

  function syncKipToSelection() {
    const { localIdx, nodes } = getActiveWorldMeta();
    const node = nodes[Math.max(0, Math.min(nodes.length - 1, localIdx))] || { x: 240, y: 142 };
    if (!walking) {
      kipX = node.x;
      kipY = node.y;
    }
  }

  function moveToIndex(nextIdx, audio) {
    const clamped = Math.max(0, Math.min(count - 1, nextIdx));
    if (clamped >= unlockedCount || clamped === selectedIndex) return;
    const prevIdx = selectedIndex;
    const prevPos = findWorldPos(prevIdx);
    const nextPos = findWorldPos(clamped);

    selectedIndex = clamped;
    audio?.playSfx?.('select');

    if (prevPos.worldIdx === nextPos.worldIdx && Math.abs(prevPos.localIdx - nextPos.localIdx) === 1) {
      const nodes = getNodesForCount(worldGroups[prevPos.worldIdx].levelIndices.length);
      walkWorldIdx = prevPos.worldIdx;
      walkFromLocal = prevPos.localIdx;
      walkToLocal = nextPos.localIdx;
      walking = true;
      walkProgress = 0;
      kipFacing = nodes[walkToLocal].x >= nodes[walkFromLocal].x ? 1 : -1;
    } else {
      walking = false;
      kipFacing = clamped >= prevIdx ? 1 : -1;
      syncKipToSelection();
    }
  }

  function switchWorld(targetWorldIdx, audio, preferLastUnlocked = false) {
    if (targetWorldIdx < 0 || targetWorldIdx >= worldGroups.length) return false;
    if (!isWorldUnlocked(targetWorldIdx)) return false;
    const grp = worldGroups[targetWorldIdx];
    let targetIdx = grp.levelIndices[0];
    if (preferLastUnlocked) {
      for (const idx of grp.levelIndices) {
        if (idx < unlockedCount) targetIdx = idx;
      }
    }
    if (targetIdx === selectedIndex) return false;
    selectedIndex = targetIdx;
    walking = false;
    syncKipToSelection();
    audio?.playSfx?.('select');
    return true;
  }

  syncKipToSelection();

  // Layout constants for top World indicator dots (shared between render & tap hit-test)
  function getWorldDotCenter(worldIdx) {
    const W = VIEWPORT.width;
    const mapOffsetX = Math.round((W - 480) / 2);
    const total = worldGroups.length;
    const spacing = 14;
    const totalW = (total - 1) * spacing;
    const baseStart = Math.round(240 - totalW / 2) + 42 + mapOffsetX;
    const maxStart = W - (W < 340 ? 92 : 114) - totalW;
    const startX = Math.min(baseStart, maxStart);
    return { x: startX + worldIdx * spacing, y: 20 };
  }

  const api = {
    get selectedIndex() {
      return selectedIndex;
    },
    set selectedIndex(val) {
      const clamped = Math.max(0, Math.min(count - 1, Number(val) || 0));
      selectedIndex = clamped;
      walking = false;
      syncKipToSelection();
    },
    get unlockedCount() {
      return unlockedCount;
    },
    set unlockedCount(val) {
      unlockedCount = Math.max(1, Math.min(count, Number(val) || 1));
    },
    get hero() {
      return hero;
    },
    set hero(_val) {
      hero = 'stefi';
    },
    cleared,
    medallions,

    getActiveWorld() {
      const { worldIdx, group } = getActiveWorldMeta();
      return { index: worldIdx, id: group.id, name: group.name, theme: group.theme };
    },

    handleCanvasTap(gx, gy, audio) {
      if (walking) return null;
      const W = VIEWPORT.width;
      const H = VIEWPORT.height;
      const mapOffsetX = Math.round((W - 480) / 2);
      const { worldIdx, group, nodes } = getActiveWorldMeta();

      // 1. Tap top World indicator dots
      if (gy <= 36) {
        for (let w = 0; w < worldGroups.length; w++) {
          const c = getWorldDotCenter(w);
          if (Math.hypot(gx - c.x, gy - c.y) <= 9) {
            switchWorld(w, audio, false);
            return null;
          }
        }
        return null;
      }

      // 2. Tap left / right World Switcher arrows
      if (gy >= 72 && gy <= 198) {
        if (gx <= 42 && worldIdx > 0 && isWorldUnlocked(worldIdx - 1)) {
          switchWorld(worldIdx - 1, audio, true);
          return null;
        }
        if (gx >= W - 42 && worldIdx < worldGroups.length - 1 && isWorldUnlocked(worldIdx + 1)) {
          switchWorld(worldIdx + 1, audio, false);
          return null;
        }
      }

      // 3. Tap a stage node directly
      for (let i = 0; i < group.levelIndices.length; i++) {
        const lvlIdx = group.levelIndices[i];
        const node = nodes[i];
        if (!node) continue;
        if (Math.hypot(gx - (node.x + mapOffsetX), gy - node.y) <= 28) {
          if (lvlIdx >= unlockedCount) {
            audio?.playSfx?.('bump');
            return null;
          }
          if (lvlIdx === selectedIndex) {
            audio?.playSfx?.('select');
            return { startLevelIndex: selectedIndex };
          }
          moveToIndex(lvlIdx, audio);
          return null;
        }
      }

      // 4. Tap bottom Stage Info Banner to start selected stage
      if (gy >= H - 56) {
        audio?.playSfx?.('select');
        return { startLevelIndex: selectedIndex };
      }

      return null;
    },

    update(input, dt, audio) {
      walkTime += dt;

      if (walking) {
        walkProgress += dt * 3.1;
        const grp = worldGroups[walkWorldIdx] || worldGroups[0];
        const nodes = getNodesForCount(grp.levelIndices.length);
        const a = nodes[walkFromLocal] || nodes[0];
        const b = nodes[walkToLocal] || nodes[0];
        const pos = sampleArc(a, b, walkProgress, -14);
        kipX = pos.x;
        kipY = pos.y;
        if (walkProgress >= 1) {
          walking = false;
          syncKipToSelection();
        }
        return null;
      }

      const maxUnlockedIdx = Math.min(count - 1, Math.max(0, unlockedCount - 1));
      const jp = input?.justPressed || {};

      if (jp.right || jp.up) {
        if (selectedIndex < maxUnlockedIdx) {
          moveToIndex(selectedIndex + 1, audio);
        }
      } else if (jp.left || jp.down) {
        if (selectedIndex > 0) {
          moveToIndex(selectedIndex - 1, audio);
        }
      } else if (jp.confirm) {
        audio?.playSfx?.('select');
        return { startLevelIndex: selectedIndex };
      }

      return null;
    },

    render(ctx, time = 0) {
      if (!ctx) return;
      const W = VIEWPORT.width;
      const H = VIEWPORT.height;
      const mapOffsetX = Math.round((W - 480) / 2);
      ctx.save();
      ctx.imageSmoothingEnabled = false;

      const { worldIdx, group, nodes } = getActiveWorldMeta();
      const theme = group.theme || 'meadow';
      const isVortex = theme === 'vortex';
      const dotShift = Math.floor(time * 8);

      // 1. Themed World Island Backdrop
      renderWorldBackdrop(ctx, theme, nodes, time, mapOffsetX);

      // Center 480px map paths, nodes, and hero cleanly inside dynamic viewport
      ctx.save();
      ctx.translate(mapOffsetX, 0);

      // 2. Dotted Paths Connecting Stages in This World
      for (let i = 0; i < group.levelIndices.length - 1; i++) {
        const a = nodes[i];
        const b = nodes[i + 1];
        const nextLevelIdx = group.levelIndices[i + 1];
        const pathUnlocked = nextLevelIdx < unlockedCount;
        const steps = 11;
        for (let s = 1; s < steps; s++) {
          const pt = sampleArc(a, b, s / steps, -14);
          const waveY = isVortex ? Math.round(Math.sin(time * 4 + s * 0.7) * 1.5) : 0;
          ctx.fillStyle = '#181024';
          ctx.fillRect(Math.round(pt.x) - 3, Math.round(pt.y) + waveY - 2, 6, 5);
          if (isVortex) {
            ctx.fillStyle = pathUnlocked
              ? RAINBOW_DOTS[(s + dotShift) % RAINBOW_DOTS.length]
              : '#6a5d94';
          } else {
            ctx.fillStyle = pathUnlocked ? '#ffe066' : '#7a7591';
          }
          ctx.fillRect(Math.round(pt.x) - 2, Math.round(pt.y) + waveY - 1, 4, 3);
        }
      }

      // 3. Stage Nodes + Boss Crown Icon + Victory Pennants
      for (let i = 0; i < group.levelIndices.length; i++) {
        const lvlIdx = group.levelIndices[i];
        const lvl = levels[lvlIdx] || {};
        const node = nodes[i];
        const bob = isVortex ? Math.round(Math.sin(time * 2.4 + i * 1.4) * 2.2) : 0;
        const ny = node.y + bob;
        const isUnlocked = lvlIdx < unlockedCount;
        const isCleared = Boolean(cleared[lvlIdx]);
        const isSelected = lvlIdx === selectedIndex;
        const isBoss = Boolean(lvl.isBossStage || lvl.stage === 3);

        if (isSelected) {
          const pulse = Math.sin(time * 6) * 2;
          ctx.fillStyle = isVortex ? 'rgba(125, 249, 255, 0.45)' : 'rgba(255, 232, 92, 0.45)';
          ctx.fillRect(
            Math.round(node.x - 15 - pulse / 2),
            Math.round(ny - 8 - pulse / 4),
            Math.round(30 + pulse),
            Math.round(16 + pulse / 2),
          );
        }

        // Oval stage pad
        ctx.fillStyle = '#181024';
        ctx.fillRect(node.x - 12, ny - 5, 24, 11);
        ctx.fillRect(node.x - 10, ny - 6, 20, 13);

        const padCol = !isUnlocked
          ? '#5e5975'
          : isCleared
            ? '#2ed465'
            : isBoss
              ? isVortex
                ? RAINBOW_DOTS[dotShift % RAINBOW_DOTS.length]
                : '#ff5c4d'
              : isVortex
                ? RAINBOW_DOTS[(dotShift + i) % RAINBOW_DOTS.length]
                : '#ffbe2e';
        const padHi = !isUnlocked
          ? '#827c9e'
          : isCleared
            ? '#82ff9e'
            : isBoss
              ? '#ffd9a8'
              : '#fff08a';
        ctx.fillStyle = padCol;
        ctx.fillRect(node.x - 11, ny - 4, 22, 9);
        ctx.fillStyle = padHi;
        ctx.fillRect(node.x - 9, ny - 4, 18, 3);

        // Boss Crown icon floating cleanly above Boss stages (X-3)
        if (isBoss) {
          drawBossCrownBadge(ctx, node.x, ny - 16, time, isVortex);
        }

        const code = lvl.code || `${group.id}-${i + 1}`;
        const label = isBoss ? `${code} ★BOSS` : code;
        drawPixelText(ctx, label, node.x, ny + 10, {
          color: isSelected
            ? '#fff59e'
            : isBoss && isUnlocked
              ? '#ffb8a3'
              : isUnlocked
                ? '#ffffff'
                : '#9c96b8',
          outline: true,
          align: 'center',
        });

        // Mini medallion pips under node
        const earned = Math.max(0, Math.min(3, Number(medallions[lvlIdx]) || 0));
        if (isUnlocked) {
          for (let m = 0; m < 3; m++) {
            const mx = node.x - 7 + m * 6;
            const my = ny + 20;
            ctx.fillStyle = '#181024';
            ctx.fillRect(mx - 1, my - 1, 5, 5);
            ctx.fillStyle = m < earned ? '#ffe04d' : '#4a4566';
            ctx.fillRect(mx, my, 3, 3);
          }
        }

        if (isCleared) {
          const flutter = Math.sin(time * 8 + i) > 0 ? 1 : 0;
          const fx = node.x + 12;
          const fy = ny - 22;
          ctx.fillStyle = '#181024';
          ctx.fillRect(fx, fy, 2, 20);
          ctx.fillStyle = '#ffd23f';
          ctx.fillRect(fx, fy - 2, 2, 2);
          ctx.fillStyle = isVortex ? '#ff4fd8' : '#e6293d';
          ctx.fillRect(fx + 2, fy + 1, 10, 7);
          ctx.fillRect(fx + 10, fy + 2 + flutter, 4, 5);
          ctx.fillStyle = '#ffd23f';
          ctx.fillRect(fx + 4, fy + 3, 4, 3);
        }
      }

      // 4. Hero Kip Standing / Walking on the World Map
      const kipAnim = walking ? 'run' : 'idle';
      const kipFrame = walking ? Math.floor(walkTime * 12) % 3 : Math.floor(time * 3) % 2;
      const kipImg = atlas.getKip(POWER_STATES.SMALL, kipAnim, kipFrame, kipFacing, hero);
      if (kipImg) {
        const hop = walking ? Math.abs(Math.sin(walkProgress * Math.PI * 3)) * 3 : 0;
        const { localIdx } = getActiveWorldMeta();
        const bobOffset = !walking && isVortex ? Math.round(Math.sin(time * 2.4 + localIdx * 1.4) * 2.2) : 0;
        ctx.fillStyle = 'rgba(18, 12, 30, 0.45)';
        ctx.fillRect(Math.round(kipX - 6), Math.round(kipY + bobOffset - 2), 12, 4);
        ctx.drawImage(
          kipImg,
          Math.round(kipX - kipImg.width / 2),
          Math.round(kipY + bobOffset - kipImg.height - hop),
        );
      }

      ctx.restore(); // end centered mapOffsetX transform

      // 5. Left / Right World Switcher Arrows (visible when adjacent worlds are unlocked)
      const arrowPulse = Math.round(Math.sin(time * 5) * 1.5);
      if (worldIdx > 0 && isWorldUnlocked(worldIdx - 1)) {
        const ax = 12 - arrowPulse;
        drawRoundedPanel(ctx, ax, 118, 22, 24, '#7cf0ff', 'rgba(16, 14, 38, 0.84)');
        drawPixelText(ctx, '<', ax + 11, 126, { color: '#fff59e', outline: true, align: 'center' });
      }
      if (worldIdx < worldGroups.length - 1 && isWorldUnlocked(worldIdx + 1)) {
        const ax = W - 34 + arrowPulse;
        drawRoundedPanel(ctx, ax, 118, 22, 24, '#7cf0ff', 'rgba(16, 14, 38, 0.84)');
        drawPixelText(ctx, '>', ax + 11, 126, { color: '#fff59e', outline: true, align: 'center' });
      }

      // 6. Gentle Drifting Sky Clouds (non-vortex worlds)
      if (!isVortex) {
        const cloudCount = Math.max(3, Math.ceil(W / 160));
        for (let c = 0; c < cloudCount; c++) {
          const cx = ((time * (7 + (c % 3) * 3) + c * 175) % (W + 80)) - 40;
          const cy = 38 + (c % 2) * 16;
          ctx.fillStyle = theme === 'ruins' ? 'rgba(190, 140, 195, 0.25)' : 'rgba(255, 255, 255, 0.62)';
          ctx.fillRect(Math.round(cx), cy, 26, 8);
          ctx.fillRect(Math.round(cx) + 5, cy - 4, 14, 6);
        }
      }

      // 7. Top Header Ribbon: "WORLD X · NAME" + 4 World Indicator Dots + Medallions (inset from top-right ⚙)
      const headerBorder = isVortex ? RAINBOW_DOTS[dotShift % RAINBOW_DOTS.length] : '#ffd23f';
      drawRoundedPanel(ctx, 10, 8, W - 48, 24, headerBorder, 'rgba(16, 12, 38, 0.88)');

      const worldPrefix = W < 360 ? `W${group.id}` : `WORLD ${group.id}`;
      const worldTitle = `${worldPrefix} · ${String(group.name || '').toUpperCase()}`;
      drawPixelText(ctx, worldTitle, 20, 16, {
        color: isVortex ? '#ff94f0' : '#ffd23f',
        topColor: isVortex ? '#9cfaff' : '#fff7b0',
        outline: true,
      });

      // 4 World Indicator Dots
      for (let w = 0; w < worldGroups.length; w++) {
        const c = getWorldDotCenter(w);
        const wUnlocked = isWorldUnlocked(w);
        const wCleared = isWorldCleared(w);
        const wActive = w === worldIdx;
        ctx.fillStyle = '#120b24';
        ctx.fillRect(c.x - 5, c.y - 5, 10, 10);
        ctx.fillStyle = wActive
          ? '#fff59e'
          : wCleared
            ? '#49e38a'
            : wUnlocked
              ? '#78e6ff'
              : '#4a4666';
        ctx.fillRect(c.x - 4, c.y - 4, 8, 8);
        if (wActive) {
          ctx.fillStyle = '#ff6e54';
          ctx.fillRect(c.x - 2, c.y - 2, 4, 4);
        }
      }

      const totalMed = medallions.reduce((acc, m) => acc + (Number(m) || 0), 0);
      const maxMed = count * 3;
      const medFull = atlas.getHudIcon('medallion_full');
      const medIconX = W < 340 ? W - 84 : W - 102;
      if (medFull) {
        ctx.drawImage(medFull, medIconX, 15);
      }
      drawPixelText(ctx, `${totalMed}/${maxMed}`, medIconX + 14, 16, {
        color: '#fff4a3',
        outline: true,
      });

      // 8. Bottom Stage Info Banner
      const selLevel = levels[selectedIndex] || { code: `${group.id}-1`, name: 'STAGE' };
      const selMed = Math.max(0, Math.min(3, Number(medallions[selectedIndex]) || 0));
      const selCleared = Boolean(cleared[selectedIndex]);
      const selBoss = Boolean(selLevel.isBossStage || selLevel.stage === 3);
      const bannerBorder = isVortex
        ? RAINBOW_DOTS[dotShift % RAINBOW_DOTS.length]
        : selBoss
          ? '#ff7a59'
          : '#ffd23f';

      drawRoundedPanel(ctx, 14, H - 54, W - 28, 46, bannerBorder, 'rgba(16, 12, 36, 0.92)');

      drawPixelText(ctx, `${selLevel.code || '1-1'}  ${selLevel.name || ''}`, 26, H - 44, {
        color: isVortex ? '#ff94f0' : '#ffffff',
        topColor: isVortex ? '#9cfaff' : '#ffe999',
        outline: true,
      });

      drawPixelText(
        ctx,
        selCleared ? 'CLEARED!' : selBoss ? '★ BOSS STAGE' : 'READY',
        W - 26,
        H - 44,
        {
          color: selCleared ? '#6ef29e' : selBoss ? '#ff8a66' : '#78e6ff',
          outline: true,
          align: 'right',
        },
      );

      drawPixelText(ctx, 'MEDALLIONS:', 26, H - 28, {
        color: '#b8c4e8',
        outline: true,
      });
      const medEmpty = atlas.getHudIcon('medallion_empty');
      for (let m = 0; m < 3; m++) {
        const icon = m < selMed ? medFull : medEmpty;
        if (icon) {
          ctx.drawImage(icon, 100 + m * 14, H - 30);
        }
      }

      const blink = Math.floor(time * 2.6) % 2 === 0;
      if (blink) {
        drawPixelText(ctx, W < 360 ? 'TAP TO PLAY' : 'PLAY / TAP STAGE', W - 26, H - 28, {
          color: '#ffd23f',
          outline: true,
          align: 'right',
        });
      }
      if (unlockedCount > 1 && W >= 380) {
        drawPixelText(ctx, '< MOVE >', W / 2 + 8, H - 28, {
          color: '#93a8d9',
          outline: true,
          align: 'center',
        });
      }

      ctx.restore();
    },
  };

  return api;
}
