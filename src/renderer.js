import { VIEWPORT, TILE_SIZE, TILES, POWER_STATES } from './constants.js';
import { createSpriteAtlas, drawPixelText, makeCanvas } from './sprites.js';
import { createTileset } from './tileset.js';
import { drawColorblindItemBadge } from './colorblind.js';
import { setActiveBossForHud } from './hud.js';

const NEON_PALETTE = ['#4ceeff', '#ff4fd8', '#ffe459', '#6ef29e', '#a466ff', '#ff7a4d'];

function isSolidLike(tileId) {
  return (
    tileId === TILES.GROUND_TOP ||
    tileId === TILES.GROUND_FILL ||
    tileId === TILES.STONE
  );
}

function drawPixelCircle(ctx, cx, cy, r, color) {
  ctx.fillStyle = color;
  const rx = Math.round(cx);
  const ry = Math.round(cy);
  const ri = Math.max(1, Math.round(r));
  for (let dy = -ri; dy <= ri; dy++) {
    const span = Math.floor(Math.sqrt(ri * ri - dy * dy) + 0.35);
    ctx.fillRect(rx - span, ry + dy, span * 2 + 1, 1);
  }
}

function drawPixelRing(ctx, cx, cy, r, thickness, color) {
  ctx.fillStyle = color;
  const rx = Math.round(cx);
  const ry = Math.round(cy);
  const ro = Math.max(2, Math.round(r));
  const ri = Math.max(0, ro - Math.max(1, Math.round(thickness)));
  const ro2 = ro * ro;
  const ri2 = ri * ri;
  for (let dy = -ro; dy <= ro; dy++) {
    const dy2 = dy * dy;
    const outer = Math.floor(Math.sqrt(Math.max(0, ro2 - dy2)) + 0.35);
    if (Math.abs(dy) >= ri) {
      ctx.fillRect(rx - outer, ry + dy, outer * 2 + 1, 1);
    } else {
      const inner = Math.floor(Math.sqrt(Math.max(0, ri2 - dy2)) + 0.35);
      const seg = outer - inner;
      if (seg > 0) {
        ctx.fillRect(rx - outer, ry + dy, seg, 1);
        ctx.fillRect(rx + inner + 1, ry + dy, seg, 1);
      }
    }
  }
}

// ---------------------------------------------------------------------------
// 4 Signature Sunburst Isles 16-Bit Parallax Themes ('meadow', 'canopy', 'ruins', 'vortex')
// ---------------------------------------------------------------------------
function drawMeadowParallax(ctx, camX, time) {
  const W = VIEWPORT.width;
  const H = VIEWPORT.height;
  // Sunlit archipelago sky with warm golden horizon glow
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#1e78d6');
  sky.addColorStop(0.45, '#4eb8f5');
  sky.addColorStop(0.76, '#a4ebff');
  sky.addColorStop(0.92, '#fff0c2');
  sky.addColorStop(1, '#ffe29c');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // Signature Sunburst Emblem Sun with gently rotating pixel-stepped rays
  const sunX = Math.round(W * 0.78) - Math.floor(camX * 0.015);
  const sunY = 46;
  const rayPhase = time * 0.16;
  ctx.fillStyle = 'rgba(255, 245, 178, 0.13)';
  for (let r = 0; r < 8; r++) {
    const ang = rayPhase + (r * Math.PI) / 4;
    for (let d = 18; d < 126; d += 5) {
      const rx = Math.round(sunX + Math.cos(ang) * d);
      const ry = Math.round(sunY + Math.sin(ang) * d);
      const sz = d < 52 ? 4 : d < 92 ? 6 : 8;
      ctx.fillRect(rx - Math.floor(sz / 2), ry - Math.floor(sz / 2), sz, sz);
    }
  }
  drawPixelCircle(ctx, sunX, sunY, 26, 'rgba(255, 244, 176, 0.16)');
  drawPixelCircle(ctx, sunX, sunY, 19, 'rgba(255, 236, 136, 0.28)');
  drawPixelCircle(ctx, sunX, sunY, 13, '#ffe76b');
  drawPixelCircle(ctx, sunX, sunY, 8, '#fffce0');

  // High wispy layered island clouds (parallax 0.06)
  const cloudScroll = camX * 0.06 + time * 5;
  const cloudWrap = W + 110;
  const cloudCount = Math.max(6, Math.ceil(cloudWrap / 108));
  for (let i = 0; i < cloudCount; i++) {
    const cx = Math.round((((i * 108 - cloudScroll) % cloudWrap) + cloudWrap) % cloudWrap - 55);
    const cy = 22 + (i % 3) * 20;
    const w = 44 + (i % 2) * 18;
    ctx.fillStyle = '#c8edff';
    ctx.fillRect(cx + 2, cy + 7, w - 2, 5);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx, cy + 4, w, 5);
    ctx.fillRect(cx + 8, cy, w - 18, 5);
    ctx.fillStyle = '#fff9d6';
    ctx.fillRect(cx + 10, cy, Math.max(8, w - 24), 2);
  }

  // Distant turquoise Sunburst Lagoon horizon shimmer (parallax 0.10)
  const lagoonY = H - 54;
  ctx.fillStyle = '#2da8bd';
  ctx.fillRect(0, lagoonY, W, 54);
  ctx.fillStyle = '#5ee3eb';
  ctx.fillRect(0, lagoonY, W, 2);
  const glintScroll = camX * 0.12 + time * 14;
  ctx.fillStyle = '#bffbff';
  const glintCount = Math.max(18, Math.ceil(W / 26));
  for (let g = 0; g < glintCount; g++) {
    const gx = Math.round((((g * 47 - glintScroll) % W) + W) % W);
    const gy = lagoonY + 5 + (g % 4) * 5;
    const gw = 8 + (g % 3) * 4;
    ctx.fillRect(gx, gy, gw, 1);
  }

  // Far terraced Sunburst Archipelago cliff mesas with turquoise waterfalls (parallax 0.16)
  const farScroll = camX * 0.16;
  const farSpan = 168;
  const startFar = Math.floor(farScroll / farSpan) - 1;
  for (let i = startFar; i <= startFar + Math.ceil(W / farSpan) + 2; i++) {
    const mx = Math.round(i * farSpan - farScroll);
    const mesaH = 62 + (Math.abs(i * 31) % 34);
    const mesaW = 84 + (Math.abs(i * 19) % 28);
    const topY = lagoonY - mesaH + 10;

    // Stepped sandstone cliff body
    ctx.fillStyle = '#48799c';
    ctx.fillRect(mx + 6, topY + 6, mesaW - 12, mesaH + 16);
    ctx.fillRect(mx, topY + 18, mesaW, mesaH + 6);
    // Warm sunlit limestone face
    ctx.fillStyle = '#6da6bd';
    ctx.fillRect(mx + 8, topY + 7, mesaW - 22, mesaH + 12);
    ctx.fillRect(mx + 2, topY + 19, Math.floor(mesaW * 0.65), mesaH);
    // Horizontal cliff strata
    ctx.fillStyle = '#386280';
    ctx.fillRect(mx + 4, topY + 26, mesaW - 8, 2);
    ctx.fillRect(mx + 2, topY + 42, mesaW - 4, 2);
    // Lush emerald plateau crown
    ctx.fillStyle = '#258c65';
    ctx.fillRect(mx + 4, topY + 3, mesaW - 8, 6);
    ctx.fillStyle = '#53cc7a';
    ctx.fillRect(mx + 6, topY + 1, mesaW - 14, 4);
    ctx.fillStyle = '#9ef58e';
    ctx.fillRect(mx + 8, topY + 1, Math.max(12, mesaW - 34), 2);

    // Animated turquoise waterfall cascading down every other mesa
    if (Math.abs(i) % 2 === 0) {
      const wx = mx + Math.floor(mesaW * 0.56);
      ctx.fillStyle = '#5ee8ff';
      ctx.fillRect(wx, topY + 6, 7, mesaH + 8);
      ctx.fillStyle = '#d4ffff';
      const foamShift = Math.floor(time * 28) % 8;
      for (let fy = topY + 8 + foamShift; fy < lagoonY + 8; fy += 8) {
        ctx.fillRect(wx + 1, fy, 3, 3);
      }
      ctx.fillStyle = '#e8ffff';
      ctx.fillRect(wx - 3, lagoonY - 1, 13, 3);
    }
  }

  // Mid-ground Sunburst emerald terraced islets with turning timber windmills (parallax 0.34)
  const midScroll = camX * 0.34;
  const midSpan = 152;
  const startMid = Math.floor(midScroll / midSpan) - 1;
  for (let i = startMid; i <= startMid + Math.ceil(W / midSpan) + 2; i++) {
    const ix = Math.round(i * midSpan - midScroll);
    const isleH = 44 + (Math.abs(i * 23) % 24);
    const isleW = 94;
    const topY = H - isleH;

    // Warm island sandstone cliff base + stepped emerald grass terrace
    ctx.fillStyle = '#6b4832';
    ctx.fillRect(ix + 4, topY + 8, isleW - 8, isleH + 8);
    ctx.fillStyle = '#a87447';
    ctx.fillRect(ix + 6, topY + 9, isleW - 18, isleH + 4);
    ctx.fillStyle = '#d49d63';
    ctx.fillRect(ix + 8, topY + 10, 14, isleH);
    ctx.fillStyle = '#1b6e42';
    ctx.fillRect(ix, topY + 4, isleW, 8);
    ctx.fillRect(ix + 8, topY, isleW - 16, 6);
    ctx.fillStyle = '#36ba5c';
    ctx.fillRect(ix + 2, topY + 4, isleW - 4, 5);
    ctx.fillRect(ix + 10, topY + 1, isleW - 20, 4);
    ctx.fillStyle = '#8ff578';
    ctx.fillRect(ix + 12, topY + 1, 32, 2);

    // Miniature island windmill silhouette with turning blades on alternating islets
    if (Math.abs(i) % 2 === 1) {
      const wx = ix + 44;
      const wy = topY - 22;
      ctx.fillStyle = '#3b2520';
      ctx.fillRect(wx - 4, wy + 5, 9, 18);
      ctx.fillStyle = '#c48347';
      ctx.fillRect(wx - 3, wy + 6, 7, 16);
      ctx.fillStyle = '#f2c166';
      ctx.fillRect(wx - 2, wy + 7, 2, 14);
      ctx.fillStyle = '#c94338';
      ctx.fillRect(wx - 5, wy + 2, 11, 4);
      ctx.fillRect(wx - 3, wy, 7, 3);
      // Turning 4-blade pixel sail
      const hubX = wx;
      const hubY = wy + 6;
      const bladeAng = time * 1.1 + i;
      for (let b = 0; b < 4; b++) {
        const a = bladeAng + (b * Math.PI) / 2;
        for (let step = 2; step <= 11; step += 2) {
          const bx = Math.round(hubX + Math.cos(a) * step);
          const by = Math.round(hubY + Math.sin(a) * step);
          ctx.fillStyle = step > 5 ? '#fff3cc' : '#5e3922';
          ctx.fillRect(bx, by, 2, 2);
        }
      }
      ctx.fillStyle = '#ffd84d';
      ctx.fillRect(hubX - 1, hubY - 1, 3, 3);
    }
  }

  // Drifting golden island dandelion puffs (parallax 0.45)
  const puffCount = Math.max(10, Math.ceil(W / 48));
  for (let d = 0; d < puffCount; d++) {
    const dx = (((d * 67 - camX * 0.45 + time * (10 + (d % 3) * 4)) % W) + W) % W;
    const dy = 72 + ((d * 39) % 130) + Math.sin(time * 2 + d) * 6;
    ctx.fillStyle = 'rgba(255, 250, 210, 0.75)';
    ctx.fillRect(Math.round(dx), Math.round(dy), 2, 2);
  }
}

function drawCanopyParallax(ctx, camX, time) {
  const W = VIEWPORT.width;
  const H = VIEWPORT.height;
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#3a2b78');
  sky.addColorStop(0.32, '#b04e68');
  sky.addColorStop(0.68, '#f09042');
  sky.addColorStop(1, '#ffe082');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // Glowing sunset sun disk + diagonal canopy sunbeams
  const sunX = Math.round(W * 0.7) - Math.floor(camX * 0.025);
  const sunY = 74;
  drawPixelCircle(ctx, sunX, sunY, 32, 'rgba(255, 224, 130, 0.14)');
  drawPixelCircle(ctx, sunX, sunY, 24, 'rgba(255, 224, 130, 0.24)');
  drawPixelCircle(ctx, sunX, sunY, 16, '#ffdb66');
  drawPixelCircle(ctx, sunX, sunY, 10, '#fff5bd');

  // Diagonal warm golden canopy light shafts
  ctx.fillStyle = 'rgba(255, 232, 148, 0.07)';
  const shaftWrap = W + 120;
  const shaftCount = Math.max(4, Math.ceil(shaftWrap / 136));
  for (let b = 0; b < shaftCount; b++) {
    const bx = (((b * 136 - camX * 0.1) % shaftWrap) + shaftWrap) % shaftWrap - 40;
    for (let sy = 0; sy < H; sy += 6) {
      ctx.fillRect(Math.round(bx - sy * 0.35), sy, 18, 6);
    }
  }

  // Warm sunset clouds
  const cloudScroll = camX * 0.07 + time * 4;
  const cloudWrap = W + 100;
  const cloudCount = Math.max(6, Math.ceil(cloudWrap / 108));
  for (let i = 0; i < cloudCount; i++) {
    const cx = (((i * 108 - cloudScroll) % cloudWrap) + cloudWrap) % cloudWrap - 50;
    const cy = 22 + (i % 3) * 18;
    ctx.fillStyle = '#e87e74';
    ctx.fillRect(Math.round(cx), cy + 4, 44, 5);
    ctx.fillStyle = '#ffd294';
    ctx.fillRect(Math.round(cx) + 4, cy + 1, 34, 4);
  }

  // Far volcanic ridge mesas (parallax 0.14)
  const mtScroll = camX * 0.14;
  const mtSpan = 148;
  const startMt = Math.floor(mtScroll / mtSpan) - 1;
  for (let i = startMt; i <= startMt + Math.ceil(W / mtSpan) + 2; i++) {
    const mx = Math.round(i * mtSpan - mtScroll);
    const mh = 76 + (Math.abs(i * 41) % 34);
    const baseY = H - 32;
    ctx.fillStyle = '#5e3f73';
    for (let step = 0; step < mh; step += 4) {
      const halfW = Math.round((step / mh) * 74) + 8;
      ctx.fillRect(mx + 74 - halfW, baseY - mh + step, halfW * 2, 4);
    }
    ctx.fillStyle = '#8c5f8a';
    for (let step = 0; step < mh - 12; step += 4) {
      const halfW = Math.round((step / mh) * 32) + 3;
      ctx.fillRect(mx + 74 - halfW, baseY - mh + step, halfW, 4);
    }
  }

  // Giant Sunburst Banyan trees linked by rope suspension bridges & glowing treehouse lanterns (parallax 0.32)
  const trScroll = camX * 0.32;
  const trSpan = 88;
  const startTr = Math.floor(trScroll / trSpan) - 1;
  for (let i = startTr; i <= startTr + Math.ceil(W / trSpan) + 2; i++) {
    const tx = Math.round(i * trSpan - trScroll);
    const topY = 86 + (Math.abs(i * 29) % 40);

    // Distant swaying rope bridge spanning to next banyan
    const bridgeY = topY + 56;
    for (let seg = 0; seg < trSpan; seg += 8) {
      const sag = Math.round(Math.sin((seg / trSpan) * Math.PI) * 9);
      ctx.fillStyle = '#593327';
      ctx.fillRect(tx + 36 + seg, bridgeY + sag, 8, 2);
      ctx.fillStyle = '#996038';
      ctx.fillRect(tx + 36 + seg, bridgeY + sag - 5, 8, 1);
    }

    // Thick flared banyan trunk
    ctx.fillStyle = '#3b1e24';
    ctx.fillRect(tx + 24, topY + 24, 22, H - topY);
    ctx.fillRect(tx + 20, topY + 64, 30, H - topY);
    ctx.fillStyle = '#63342c';
    ctx.fillRect(tx + 26, topY + 24, 7, H - topY);

    // Layered banyan foliage crown
    ctx.fillStyle = '#194532';
    ctx.fillRect(tx + 2, topY + 18, 66, 22);
    ctx.fillRect(tx + 12, topY + 6, 46, 18);
    ctx.fillRect(tx + 22, topY, 26, 10);
    ctx.fillStyle = '#4e9c46';
    ctx.fillRect(tx + 14, topY + 7, 30, 4);
    ctx.fillRect(tx + 6, topY + 19, 36, 4);
    ctx.fillStyle = '#f2be52';
    ctx.fillRect(tx + 24, topY + 1, 16, 2);

    // Glowing amber treehouse lantern hanging beneath canopy
    if (Math.abs(i) % 2 === 0) {
      const lx = tx + 14;
      const ly = topY + 42;
      ctx.fillStyle = '#26141a';
      ctx.fillRect(lx + 1, topY + 38, 1, 4);
      drawPixelCircle(ctx, lx + 2, ly + 2, 7, 'rgba(255, 206, 84, 0.20)');
      ctx.fillStyle = '#ffbf3f';
      ctx.fillRect(lx, ly, 4, 5);
      ctx.fillStyle = '#fff9c4';
      ctx.fillRect(lx + 1, ly + 1, 2, 3);
    }
  }

  // Hanging canopy vines + swaying golden fireflies
  const vScroll = camX * 0.45;
  const vSpan = 96;
  const startV = Math.floor(vScroll / vSpan) - 1;
  for (let i = startV; i <= startV + Math.ceil(W / vSpan) + 2; i++) {
    const vx = Math.round(i * vSpan - vScroll) + 22;
    const vh = 28 + (Math.abs(i * 19) % 34);
    const sway = Math.round(Math.sin(time * 2 + i) * 2);
    ctx.fillStyle = '#1b5933';
    ctx.fillRect(vx, 0, 2, vh);
    ctx.fillStyle = '#47b854';
    ctx.fillRect(vx + sway, Math.floor(vh * 0.4), 4, 3);
    ctx.fillRect(vx - 3 + sway, Math.floor(vh * 0.7), 4, 3);
  }

  const fireflyCount = Math.max(14, Math.ceil(W / 34));
  for (let f = 0; f < fireflyCount; f++) {
    const fx = (((f * 67 - camX * 0.42 + Math.sin(time * 1.4 + f) * 18) % W) + W) % W;
    const fy = 64 + ((f * 41) % 165) + Math.cos(time * 2.1 + f * 1.7) * 10;
    const glow = Math.sin(time * 4 + f * 2) * 0.5 + 0.5;
    if (glow > 0.25) {
      drawPixelCircle(
        ctx,
        Math.round(fx) + 1,
        Math.round(fy) + 1,
        3,
        `rgba(255, 232, 102, ${(glow * 0.35).toFixed(2)})`
      );
      ctx.fillStyle = '#fff9c4';
      ctx.fillRect(Math.round(fx), Math.round(fy), 2, 2);
    }
  }
}

function drawRuinsParallax(ctx, camX, time) {
  const W = VIEWPORT.width;
  const H = VIEWPORT.height;
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#0c071c');
  sky.addColorStop(0.5, '#1d143d');
  sky.addColorStop(0.82, '#3d1c45');
  sky.addColorStop(1, '#692434');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // Iconic Sunburst Eclipse Crescent high in the temple sky
  const ecX = Math.round(W * 0.76) - Math.floor(camX * 0.015);
  const ecY = 48;
  drawPixelCircle(ctx, ecX, ecY, 26, 'rgba(255, 138, 64, 0.14)');
  drawPixelCircle(ctx, ecX, ecY, 19, 'rgba(255, 206, 86, 0.24)');
  drawPixelCircle(ctx, ecX, ecY, 14, '#ffae42');
  drawPixelCircle(ctx, ecX - 3, ecY - 1, 12, '#130b29');

  // Distant stepped Sun-Temple Ziggurats (parallax 0.12)
  const zigScroll = camX * 0.12;
  const zigSpan = 196;
  const startZig = Math.floor(zigScroll / zigSpan) - 1;
  for (let i = startZig; i <= startZig + Math.ceil(W / zigSpan) + 2; i++) {
    const zx = Math.round(i * zigSpan - zigScroll) + 24;
    const baseY = H - 28;
    ctx.fillStyle = '#181133';
    ctx.fillRect(zx, baseY - 26, 96, 40);
    ctx.fillRect(zx + 12, baseY - 46, 72, 22);
    ctx.fillRect(zx + 24, baseY - 64, 48, 20);
    ctx.fillRect(zx + 36, baseY - 78, 24, 16);
    // Glowing cyan sun-temple altar rune at peak
    const glow = Math.sin(time * 3 + i) * 0.5 + 0.5;
    ctx.fillStyle = glow > 0.45 ? '#5ceeff' : '#2694b8';
    ctx.fillRect(zx + 45, baseY - 74, 6, 6);
    ctx.fillStyle = '#33285e';
    ctx.fillRect(zx + 12, baseY - 46, 72, 2);
    ctx.fillRect(zx + 24, baseY - 64, 48, 2);
  }

  // Molten lava underglow rising from chasm
  const emberPulse = 0.24 + Math.sin(time * 3) * 0.06;
  const emberGrad = ctx.createLinearGradient(0, H - 82, 0, H);
  emberGrad.addColorStop(0, 'rgba(255, 92, 28, 0)');
  emberGrad.addColorStop(1, `rgba(255, 92, 28, ${emberPulse.toFixed(2)})`);
  ctx.fillStyle = emberGrad;
  ctx.fillRect(0, H - 82, W, 82);

  // Basalt temple aqueduct columns with glowing sun-runes & molten lava-falls (parallax 0.22)
  const archScroll = camX * 0.22;
  const archSpan = 136;
  const startArch = Math.floor(archScroll / archSpan) - 1;
  for (let i = startArch; i <= startArch + Math.ceil(W / archSpan) + 2; i++) {
    const ax = Math.round(i * archSpan - archScroll);
    ctx.fillStyle = '#1e163d';
    ctx.fillRect(ax, 20, 20, H);
    ctx.fillRect(ax, 12, archSpan, 14);
    ctx.fillStyle = '#362a63';
    ctx.fillRect(ax + 3, 24, 4, H - 24);
    ctx.fillRect(ax + 2, 14, archSpan - 4, 3);
    // Carved glowing sun-rune inlay on pillar
    ctx.fillStyle = '#ff983d';
    ctx.fillRect(ax + 8, 56, 4, 4);
    ctx.fillRect(ax + 9, 52, 2, 12);
    ctx.fillRect(ax + 6, 57, 8, 2);

    // Molten amber lava-fall spilling from every other aqueduct arch
    if (Math.abs(i) % 2 === 1) {
      const lx = ax + 66;
      ctx.fillStyle = '#e04819';
      ctx.fillRect(lx, 26, 6, H - 26);
      ctx.fillStyle = '#ffaa33';
      const shift = Math.floor(time * 34) % 10;
      for (let ly = 26 + shift; ly < H; ly += 10) {
        ctx.fillRect(lx + 1, ly, 3, 4);
      }
    }
  }

  // Foreground crystal obelisk shrines (parallax 0.36)
  const midScroll = camX * 0.36;
  const midSpan = 168;
  const startMid = Math.floor(midScroll / midSpan) - 1;
  for (let i = startMid; i <= startMid + Math.ceil(W / midSpan) + 2; i++) {
    const mx = Math.round(i * midSpan - midScroll);
    ctx.fillStyle = '#251e47';
    ctx.fillRect(mx + 22, H - 66, 38, 66);
    ctx.fillRect(mx + 30, H - 82, 22, 18);
    const pulse = Math.sin(time * 3.5 + i) > 0;
    ctx.fillStyle = pulse ? '#32d9f5' : '#22adc9';
    ctx.fillRect(mx + 36, H - 96, 6, 18);
    ctx.fillRect(mx + 44, H - 90, 4, 14);
    ctx.fillStyle = '#c4fbff';
    ctx.fillRect(mx + 37, H - 95, 2, 12);
  }

  // Rising golden forge embers
  const emberCount = Math.max(18, Math.ceil(W / 26));
  for (let e = 0; e < emberCount; e++) {
    const ex = (((e * 53 - camX * 0.4 + Math.sin(time * 2 + e) * 14) % W) + W) % W;
    const ey = H - ((time * (22 + (e % 3) * 10) + e * 37) % H);
    ctx.fillStyle = e % 2 === 0 ? '#ff9d2e' : '#ffe459';
    ctx.fillRect(Math.round(ex), Math.round(ey), 2, 2);
  }
}

function drawVortexParallax(ctx, camX, time) {
  const W = VIEWPORT.width;
  const H = VIEWPORT.height;
  // Deep cosmic Sunburst Prism Nexus sky
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#08041a');
  sky.addColorStop(0.38, '#1a0c45');
  sky.addColorStop(0.74, '#3e1468');
  sky.addColorStop(1, '#681c78');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // Iridescent aurora ribbons drifting across the upper zenith
  for (let a = 0; a < 3; a++) {
    const baseY = 24 + a * 18;
    const col = a === 0 ? 'rgba(76, 238, 255, 0.12)' : a === 1 ? 'rgba(255, 79, 216, 0.11)' : 'rgba(255, 228, 89, 0.09)';
    ctx.fillStyle = col;
    for (let x = 0; x < W; x += 8) {
      const wy = Math.round(baseY + Math.sin(x * 0.025 + time * (1.2 + a * 0.4) + a) * 7);
      ctx.fillRect(x, wy, 8, 5);
    }
  }

  // Cosmic starfield (parallax 0.05)
  const starCount = Math.max(42, Math.ceil(W / 11));
  for (let s = 0; s < starCount; s++) {
    const sx =
      (((s * 71 - camX * 0.05 + Math.sin(time * 0.7 + s) * 6) % W) + W) % W;
    const sy = (s * 37) % (H - 56);
    const twinkle = Math.sin(time * 4 + s * 1.9);
    if (twinkle > -0.3) {
      ctx.fillStyle = s % 5 === 0 ? '#7df9ff' : s % 5 === 1 ? '#ff7af0' : s % 5 === 2 ? '#ffe459' : '#ffffff';
      const sz = twinkle > 0.65 ? 2 : 1;
      ctx.fillRect(Math.round(sx), Math.round(sy), sz, sz);
    }
  }

  // Kaleidoscope Sunburst Prism Core + concentric vortex rings
  const vcx = Math.round(W * 0.52 + Math.sin(time * 0.6) * 20 - (camX * 0.04) % 40);
  const vcy = Math.round(H * 0.4 + Math.cos(time * 0.8) * 9);
  const ringColors = [
    'rgba(76, 238, 255, 0.16)',
    'rgba(255, 79, 216, 0.15)',
    'rgba(164, 77, 255, 0.18)',
    'rgba(255, 228, 89, 0.12)',
  ];
  const phase = (time * 24) % 28;
  for (let rIdx = 0; rIdx < 7; rIdx++) {
    const rad = Math.round(14 + rIdx * 28 + phase);
    if (rad > 206) continue;
    drawPixelRing(ctx, vcx, vcy, rad, 4, ringColors[rIdx % ringColors.length]);
  }
  // Rotating 8-point Sunburst star crest inside the vortex core
  for (let sp = 0; sp < 8; sp++) {
    const ang = time * 0.7 + (sp * Math.PI) / 4;
    const len = sp % 2 === 0 ? 22 : 14;
    ctx.fillStyle = sp % 2 === 0 ? 'rgba(255, 232, 112, 0.34)' : 'rgba(124, 247, 255, 0.34)';
    for (let d = 4; d <= len; d += 3) {
      ctx.fillRect(Math.round(vcx + Math.cos(ang) * d) - 1, Math.round(vcy + Math.sin(ang) * d) - 1, 2, 2);
    }
  }
  drawPixelCircle(ctx, vcx, vcy, 10 + Math.round(Math.sin(time * 4) * 2), 'rgba(255, 255, 255, 0.18)');

  // Floating archipelago crystal shards & prism monoliths (parallax 0.2)
  const cryScroll = camX * 0.2;
  const crySpan = 116;
  const startCry = Math.floor(cryScroll / crySpan) - 1;
  for (let i = startCry; i <= startCry + Math.ceil(W / crySpan) + 2; i++) {
    const cx = Math.round(i * crySpan - cryScroll) + 42;
    const cy = 78 + (Math.abs(i * 43) % 74) + Math.round(Math.sin(time * 2 + i) * 7);
    if (Math.abs(i) % 2 === 0) {
      // Floating mini crystal islet shard (Sunburst Isles motif!)
      ctx.fillStyle = '#120826';
      ctx.fillRect(cx - 15, cy - 1, 30, 6);
      ctx.fillStyle = '#6cf0ff';
      ctx.fillRect(cx - 14, cy, 28, 3);
      ctx.fillStyle = '#ff66d4';
      ctx.fillRect(cx - 10, cy + 3, 20, 4);
      ctx.fillStyle = '#4e27a8';
      ctx.fillRect(cx - 6, cy + 7, 12, 5);
      ctx.fillRect(cx - 3, cy + 12, 6, 4);
    } else {
      const sz = 10 + (Math.abs(i * 7) % 7);
      const colA = '#e845c5';
      const colB = '#ffb8f4';
      for (let dy = -sz; dy <= sz; dy++) {
        const half = Math.max(0, Math.round((sz - Math.abs(dy)) * 0.65));
        ctx.fillStyle = '#120826';
        ctx.fillRect(cx - half - 1, cy + dy, half * 2 + 2, 1);
        if (half > 0) {
          ctx.fillStyle = colA;
          ctx.fillRect(cx - half, cy + dy, half * 2, 1);
          ctx.fillStyle = colB;
          ctx.fillRect(cx - half, cy + dy, Math.max(1, Math.floor(half * 0.7)), 1);
        }
      }
    }
  }

  // SNES Mode-7 style undulating perspective checkerboard horizon band
  const horizonTop = H - 54;
  ctx.fillStyle = '#1b0b3d';
  ctx.fillRect(0, horizonTop, W, 54);
  ctx.fillStyle = '#ff5cd6';
  ctx.fillRect(0, horizonTop, W, 1);
  ctx.fillStyle = '#7df9ff';
  ctx.fillRect(0, horizonTop + 1, W, 1);

  for (let row = 0; row < 13; row++) {
    const ry = horizonTop + 2 + row * 4;
    const depth = (row + 2) / 14;
    const cellW = Math.max(8, Math.round(10 + depth * 36));
    const waveX = Math.sin(time * 2.4 + row * 0.45) * (6 + row * 1.4);
    const scrollRow = (camX * (0.25 + depth * 0.45) + time * (16 + depth * 28) + waveX);
    const startCell = Math.floor(scrollRow / cellW) - 1;
    const cellsNeeded = Math.ceil(W / cellW) + 3;
    for (let c = 0; c < cellsNeeded; c++) {
      const cellIdx = startCell + c;
      const x = Math.round(cellIdx * cellW - scrollRow);
      const isAlt = ((cellIdx + row) & 1) === 0;
      ctx.fillStyle = isAlt
        ? row % 3 === 0
          ? '#3b1c7a'
          : '#2f1666'
        : row % 3 === 0
        ? '#6a24a8'
        : '#501e8c';
      ctx.fillRect(x, ry, cellW, 4);
      if (isAlt && row > 5) {
        ctx.fillStyle = 'rgba(125, 249, 255, 0.22)';
        ctx.fillRect(x, ry, cellW, 1);
      }
    }
  }
}

// ---------------------------------------------------------------------------
// Sunburst Isles Landmarks: Sunburst Lantern Totem (Checkpoint) & Torii Shrine (Goal)
// ---------------------------------------------------------------------------
function drawSunCrystalDiamond(ctx, cx, cy, r, coreCol, hiCol, outlineCol = '#181024') {
  for (let dy = -r; dy <= r; dy++) {
    const half = r - Math.abs(dy);
    ctx.fillStyle = outlineCol;
    ctx.fillRect(cx - half - 1, cy + dy, half * 2 + 3, 1);
    ctx.fillStyle = coreCol;
    ctx.fillRect(cx - half, cy + dy, half * 2 + 1, 1);
    if (half > 0) {
      ctx.fillStyle = hiCol;
      ctx.fillRect(cx - half, cy + dy, Math.max(1, half), 1);
    }
  }
}

function drawCheckpointGate(ctx, cp, reached, time, frontPass) {
  if (!cp) return;
  const x = Math.round(cp.x);
  const y = Math.round(cp.y);
  const cx = x + 10;

  if (!frontPass) {
    // Back pass: carved sandstone plinth + timber sun-totem pillar + hanging lantern arm
    // Plinth base
    ctx.fillStyle = '#181024';
    ctx.fillRect(cx - 8, y - 7, 16, 8);
    ctx.fillStyle = '#9c6e46';
    ctx.fillRect(cx - 7, y - 6, 14, 6);
    ctx.fillStyle = '#e0b075';
    ctx.fillRect(cx - 7, y - 6, 14, 2);

    // Carved island timber totem shaft
    ctx.fillStyle = '#181024';
    ctx.fillRect(cx - 4, y - 42, 8, 36);
    ctx.fillStyle = '#6e3f28';
    ctx.fillRect(cx - 3, y - 41, 6, 35);
    ctx.fillStyle = '#a8653b';
    ctx.fillRect(cx - 3, y - 41, 2, 35);
    // Turquoise & gold carved island chevrons along totem
    ctx.fillStyle = reached ? '#ffd84d' : '#40b8c9';
    ctx.fillRect(cx - 2, y - 16, 4, 2);
    ctx.fillRect(cx - 2, y - 24, 4, 2);
    ctx.fillRect(cx - 2, y - 32, 4, 2);

    // Carved sunburst capital eaves at top of totem
    ctx.fillStyle = '#181024';
    ctx.fillRect(cx - 9, y - 46, 18, 6);
    ctx.fillStyle = '#c4512d';
    ctx.fillRect(cx - 8, y - 45, 16, 4);
    ctx.fillStyle = '#f7be2b';
    ctx.fillRect(cx - 7, y - 45, 14, 2);
  } else {
    // Front pass: Radiant Sun-Crystal Lantern crown (ignites with spinning sunburst halo when reached!)
    const lanternY = y - 53 + Math.round(Math.sin(time * (reached ? 6 : 2.5)) * 1.2);
    if (reached) {
      const pulse = Math.round(Math.sin(time * 8) * 1.5);
      drawPixelCircle(ctx, cx, lanternY, 15 + pulse, 'rgba(255, 216, 61, 0.18)');
      drawPixelCircle(ctx, cx, lanternY, 10, 'rgba(255, 246, 168, 0.30)');
      // Spinning 8-ray golden sunburst halo!
      const rot = time * 2.8;
      for (let r = 0; r < 8; r++) {
        const a = rot + (r * Math.PI) / 4;
        const dist = r % 2 === 0 ? 11 : 8;
        const rx = Math.round(cx + Math.cos(a) * dist);
        const ry = Math.round(lanternY + Math.sin(a) * dist);
        ctx.fillStyle = r % 2 === 0 ? '#ffe459' : '#6ef4ff';
        ctx.fillRect(rx - 1, ry - 1, 2, 2);
      }
      drawSunCrystalDiamond(ctx, cx, lanternY, 5, '#ffb82e', '#fffbe0');
      // Rising lantern embers
      for (let e = 0; e < 3; e++) {
        const ey = lanternY - 6 - ((Math.floor(time * 22 + e * 9) % 18));
        const ex = cx + Math.round(Math.sin(time * 4 + e * 2.1) * 5);
        ctx.fillStyle = e === 0 ? '#fff5a3' : '#ff944d';
        ctx.fillRect(ex, ey, 2, 2);
      }
    } else {
      // Unlit twilight-indigo crystal waiting for Kip
      drawPixelCircle(ctx, cx, lanternY, 9, 'rgba(110, 210, 255, 0.14)');
      drawSunCrystalDiamond(ctx, cx, lanternY, 5, '#46528c', '#98b4f0');
      // Gentle pulsing beacon spark to catch Kip's eye
      if (Math.floor(time * 4) % 2 === 0) {
        ctx.fillStyle = '#c8f2ff';
        ctx.fillRect(cx, lanternY - 1, 1, 2);
      }
    }
  }
}

function drawBossArenaBarriers(ctx, world, enemies, camX, camY, time) {
  if (!world?.bossArenaLocked || !world.bossArena) return;
  const W = VIEWPORT.width;
  const H = VIEWPORT.height;
  const isPrism =
    world.theme === 'vortex' ||
    (Array.isArray(enemies) &&
      enemies.some((e) => e && e.type === 'king_clackback' && Boolean(e.props?.prism)));

  const walls = [world.bossArena.left, world.bossArena.right];
  const floorScreenY = Math.min(H, Math.max(0, Math.round(world.heightPx - camY)));
  const colHeight = Math.max(H, floorScreenY);
  const pulse = 0.5 + 0.5 * Math.sin(time * 6.5);

  ctx.save();
  for (let wIdx = 0; wIdx < walls.length; wIdx++) {
    const sx = Math.round(walls[wIdx] - camX);
    if (sx < -16 || sx > W + 16) continue;

    // Outer translucent aura column
    ctx.globalAlpha = 0.16 + pulse * 0.08;
    ctx.fillStyle = isPrism
      ? NEON_PALETTE[Math.floor(time * 6 + wIdx * 2) % NEON_PALETTE.length]
      : '#a466ff';
    ctx.fillRect(sx - 5, 0, 10, colHeight);

    // Animated segmented shimmer bands along the column
    const segH = 8;
    const scrollOffset = Math.floor(time * 38) % (segH * 6);
    for (let y = -segH; y < colHeight; y += segH) {
      const bandIdx = Math.floor((y + scrollOffset) / segH);
      if (isPrism) {
        ctx.globalAlpha = 0.42 + pulse * 0.12;
        ctx.fillStyle = NEON_PALETTE[Math.abs(bandIdx + wIdx * 3) % NEON_PALETTE.length];
      } else {
        ctx.globalAlpha = 0.36 + pulse * 0.14;
        ctx.fillStyle = bandIdx % 2 === 0 ? '#ffd83d' : '#b47cff';
      }
      ctx.fillRect(sx - 3, y, 6, segH - 1);
    }

    // Crisp bright vertical energy core
    ctx.globalAlpha = 0.78 + pulse * 0.18;
    ctx.fillStyle = isPrism ? '#e0ffff' : '#fff5b0';
    ctx.fillRect(sx - 1, 0, 2, colHeight);

    // Rising diamond energy sparks along the barrier
    ctx.globalAlpha = 0.9;
    const sparkStep = 36;
    const sparkShift = Math.floor(time * 48) % sparkStep;
    for (let sy = colHeight - sparkShift; sy > -8; sy -= sparkStep) {
      ctx.fillStyle = isPrism
        ? NEON_PALETTE[Math.abs(Math.floor(sy / sparkStep) + Math.floor(time * 8)) % NEON_PALETTE.length]
        : '#ffffff';
      ctx.fillRect(sx - 2, sy, 4, 1);
      ctx.fillRect(sx - 1, sy - 1, 2, 3);
    }
  }
  ctx.restore();
}

function drawToriiPillar(ctx, px, bottomY, height, locked) {
  const topY = bottomY - height;
  // Jade-sandstone base plinth
  ctx.fillStyle = '#181024';
  ctx.fillRect(px - 2, bottomY - 10, 12, 11);
  ctx.fillStyle = locked ? '#3c345c' : '#2c7d7a';
  ctx.fillRect(px - 1, bottomY - 9, 10, 9);
  ctx.fillStyle = locked ? '#6b6294' : '#6be0d0';
  ctx.fillRect(px - 1, bottomY - 9, 10, 2);

  // Carved warm cedar pillar
  ctx.fillStyle = '#181024';
  ctx.fillRect(px - 1, topY, 10, height - 9);
  ctx.fillStyle = locked ? '#4a324f' : '#b83c2c';
  ctx.fillRect(px, topY + 1, 8, height - 10);
  ctx.fillStyle = locked ? '#704d78' : '#e86842';
  ctx.fillRect(px + 1, topY + 1, 3, height - 10);
  // Golden decorative ring bands
  ctx.fillStyle = locked ? '#877da8' : '#f7be2b';
  ctx.fillRect(px, topY + 18, 8, 3);
  ctx.fillRect(px, bottomY - 24, 8, 3);
}

function drawGoalGate(
  ctx,
  goal,
  goalReached,
  goalBarY,
  time,
  frontPass,
  goalLocked = false,
  goalFx = null
) {
  if (!goal) return;
  const x = Math.round(goal.x);
  const y = Math.round(goal.y);
  const h = 92;
  const topY = y - h;
  const midX = x + 18;
  const flashTimer = goalFx?.flashTimer ?? 0;
  const hitOrb = Boolean(goalFx?.hitOrb);
  const flashProgress = flashTimer > 0 ? Math.max(0, Math.min(1, 1 - flashTimer / 1.1)) : 1;

  if (!frontPass) {
    // Back pass: Left Torii shrine pillar + translucent sunbeam curtain + curved golden Torii roof eaves
    drawToriiPillar(ctx, x + 2, y, h, goalLocked);

    // Sunlit light curtain inside the archway (flashes brightly on passthrough!)
    if (!goalLocked) {
      if (!goalReached) {
        const shimmer = 0.1 + Math.sin(time * 4) * 0.04;
        ctx.fillStyle = `rgba(255, 232, 118, ${shimmer.toFixed(3)})`;
        ctx.fillRect(x + 10, topY + 10, 16, h - 12);
        ctx.fillStyle = 'rgba(124, 247, 255, 0.12)';
        ctx.fillRect(x + 16, topY + 10, 4, h - 12);
      } else if (flashTimer > 0) {
        const alpha = (1 - flashProgress) * (hitOrb ? 0.55 : 0.28);
        ctx.fillStyle = hitOrb
          ? `rgba(255, 236, 118, ${alpha.toFixed(3)})`
          : `rgba(124, 247, 255, ${alpha.toFixed(3)})`;
        ctx.fillRect(x + 10, topY + 10, 16, h - 12);
      }
    }

    // Crossbar lintel + curved upturned Torii shrine roof eaves
    ctx.fillStyle = '#181024';
    ctx.fillRect(x - 6, topY - 2, 48, 8);
    ctx.fillRect(x - 10, topY - 9, 56, 8);
    ctx.fillRect(x - 12, topY - 12, 8, 5);
    ctx.fillRect(x + 40, topY - 12, 8, 5);

    // Lower crossbar
    ctx.fillStyle = goalLocked ? '#3e325c' : '#b83c2c';
    ctx.fillRect(x - 5, topY - 1, 46, 6);
    ctx.fillStyle = goalLocked ? '#75689e' : '#f7be2b';
    ctx.fillRect(x - 5, topY - 1, 46, 2);

    // Curved golden upper eave beam
    ctx.fillStyle = goalLocked ? '#4e4273' : '#d48a18';
    ctx.fillRect(x - 9, topY - 8, 54, 6);
    ctx.fillStyle = goalLocked ? '#8d80b8' : '#ffd84d';
    ctx.fillRect(x - 11, topY - 11, 7, 4);
    ctx.fillRect(x + 40, topY - 11, 7, 4);
    ctx.fillRect(x - 8, topY - 8, 52, 3);
    ctx.fillStyle = goalLocked ? '#c4bce0' : '#fff8bd';
    ctx.fillRect(x - 6, topY - 8, 48, 1);

    // Sun-Crest Keystone plaque at top center
    ctx.fillStyle = '#181024';
    ctx.fillRect(midX - 7, topY - 16, 14, 14);
    ctx.fillStyle = goalLocked ? '#2c2247' : '#1b3d6e';
    ctx.fillRect(midX - 6, topY - 15, 12, 12);
    drawSunCrystalDiamond(
      ctx,
      midX,
      topY - 9,
      4,
      goalLocked ? '#887ab0' : '#ffd83d',
      goalLocked ? '#c4bce0' : '#ffffff'
    );

    // Swaying prism wind-chimes hanging under the lintel
    const sway = Math.round(Math.sin(time * 3.5) * 1.2);
    ctx.fillStyle = goalLocked ? '#6c6294' : '#6ef4ff';
    ctx.fillRect(x + 12 + sway, topY + 6, 2, 5);
    ctx.fillRect(x + 22 - sway, topY + 6, 2, 5);
  } else {
    // Front pass: Right Torii shrine pillar + gliding Radiant Sun-Crystal Orb (or Violet Boss Seal)
    drawToriiPillar(ctx, x + 26, y, h, goalLocked);

    if (!goalReached) {
      if (goalLocked) {
        const sealY = Math.round(y - 46);
        // Crossed violet prism-rune seal beams
        ctx.save();
        ctx.globalAlpha = 0.78;
        ctx.fillStyle = '#6c28b8';
        for (let step = 0; step < 18; step += 2) {
          ctx.fillRect(x + 9 + step, sealY - 9 + step, 3, 2);
          ctx.fillRect(x + 25 - step, sealY - 9 + step, 3, 2);
        }
        ctx.restore();
        // Central boss-lock padlock emblem
        const lx = midX - 4;
        const ly = sealY - 4;
        ctx.fillStyle = '#181024';
        ctx.fillRect(lx, ly, 8, 9);
        ctx.fillStyle = '#c8d2eb';
        ctx.fillRect(lx + 2, ly - 3, 4, 1);
        ctx.fillRect(lx + 1, ly - 2, 1, 3);
        ctx.fillRect(lx + 6, ly - 2, 1, 3);
        ctx.fillStyle = '#3b335c';
        ctx.fillRect(lx + 1, ly + 1, 6, 7);
        ctx.fillStyle = '#ffd23f';
        ctx.fillRect(lx + 3, ly + 3, 2, 4);
      } else {
        // Radiant levitating Sun-Crystal Orb gliding smoothly along goalBarY!
        const ratio = Math.max(0, Math.min(1, goalBarY ?? 0.5));
        const orbY = Math.round(y - 20 - ratio * 56);
        const pulse = Math.round(Math.sin(time * 9) * 1.4);

        // Horizontal beam tether lines connecting orb to shrine pillars
        ctx.fillStyle = 'rgba(255, 232, 128, 0.55)';
        ctx.fillRect(x + 10, orbY, 16, 1);

        // Radiant pixel glow aura + diamond Sun-Crystal Orb
        drawPixelCircle(ctx, midX, orbY, 11 + pulse, 'rgba(255, 224, 77, 0.22)');
        drawPixelCircle(ctx, midX, orbY, 7, 'rgba(110, 244, 255, 0.30)');
        drawSunCrystalDiamond(ctx, midX, orbY, 5, '#ffd83d', '#ffffff');

        // Two orbiting cyan-gold prism motes
        const ox = Math.round(Math.cos(time * 5.5) * 9);
        const oy = Math.round(Math.sin(time * 5.5) * 4);
        ctx.fillStyle = '#6ef4ff';
        ctx.fillRect(midX + ox - 1, orbY + oy, 2, 2);
        ctx.fillStyle = '#ffe459';
        ctx.fillRect(midX - ox - 1, orbY - oy, 2, 2);
      }
    } else if (flashTimer > 0) {
      // Passthrough feedback animation so player clearly sees whether they hit or missed the moving orb!
      const ratio = Math.max(0, Math.min(1, goalBarY ?? 0.5));
      const orbY = Math.round(y - 20 - ratio * 56);
      const fade = Math.max(0, 1 - flashProgress);
      ctx.save();
      if (hitOrb) {
        // Expanding golden-cyan Sunburst Shockwave Ring + 8 radiating rays
        const ringRad = Math.round(7 + flashProgress * 36);
        ctx.globalAlpha = fade * 0.9;
        drawPixelRing(ctx, midX, orbY, ringRad, 2, flashProgress < 0.45 ? '#fff7b0' : '#6ef4ff');
        if (flashProgress < 0.55) {
          drawPixelRing(ctx, midX, orbY, Math.max(3, Math.round(ringRad * 0.55)), 2, '#ffd83d');
        }
        // Radiating golden sunburst rays bursting from impact point
        for (let r = 0; r < 8; r++) {
          const ang = (r * Math.PI) / 4 + flashProgress * 0.8;
          const dist = 6 + flashProgress * 30;
          const rx = Math.round(midX + Math.cos(ang) * dist);
          const ry = Math.round(orbY + Math.sin(ang) * dist);
          ctx.fillStyle = r % 2 === 0 ? '#ffe459' : '#ffffff';
          ctx.fillRect(rx - 1, ry - 1, 3, 3);
        }
        if (flashProgress < 0.25) {
          drawSunCrystalDiamond(ctx, midX, orbY, 6, '#ffffff', '#fff7b0');
        }
      } else {
        // Missed the moving orb: keep the orb visibly intact (dimmed & gently fading) so it's unmistakable!
        ctx.globalAlpha = Math.max(0.25, fade * 0.85);
        drawSunCrystalDiamond(ctx, midX, orbY, 5, '#6882b8', '#c8e4ff');
        ctx.fillStyle = 'rgba(124, 247, 255, 0.55)';
        ctx.fillRect(x + 10, orbY, 16, 1);
      }
      ctx.restore();
    }
  }
}

// ---------------------------------------------------------------------------
// Moving Platform Renderer
// ---------------------------------------------------------------------------
function drawMovingPlatform(ctx, plat, theme) {
  const x = Math.round(plat.x);
  const y = Math.round(plat.y);
  const w = Math.round(plat.w || 48);
  const h = Math.round(plat.h || 12);

  ctx.fillStyle = '#181024';
  ctx.fillRect(x - 1, y - 1, w + 2, h + 2);

  if (theme === 'vortex') {
    ctx.fillStyle = '#4e27a8';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#7df9ff';
    ctx.fillRect(x, y, w, 3);
    ctx.fillStyle = '#251057';
    ctx.fillRect(x, y + h - 3, w, 3);
    ctx.fillStyle = '#ff5cd6';
    ctx.fillRect(x + 4, y + h - 2, w - 8, 2);
  } else if (theme === 'ruins') {
    ctx.fillStyle = '#5c6696';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#9aa8db';
    ctx.fillRect(x, y, w, 3);
    ctx.fillStyle = '#313659';
    ctx.fillRect(x, y + h - 3, w, 3);
    ctx.fillStyle = '#6cf0ff';
    ctx.fillRect(x + 4, y + h - 2, w - 8, 2);
  } else {
    ctx.fillStyle = '#c4752b';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#f5b856';
    ctx.fillRect(x, y, w, 3);
    ctx.fillStyle = '#753d12';
    ctx.fillRect(x, y + h - 3, w, 3);
    for (let px = x + 12; px < x + w - 4; px += 12) {
      ctx.fillRect(px, y + 1, 1, h - 2);
    }
  }
  ctx.fillStyle = '#ffe878';
  ctx.fillRect(x + 2, y + 4, 2, 2);
  ctx.fillRect(x + w - 4, y + 4, 2, 2);
}

// ---------------------------------------------------------------------------
// Modal Panel Helper for Overlays
// ---------------------------------------------------------------------------
function drawOverlayBox(ctx, x, y, w, h, border = '#ffd23f') {
  ctx.fillStyle = '#0e081c';
  ctx.fillRect(x - 2, y, w + 4, h);
  ctx.fillRect(x, y - 2, w, h + 4);
  ctx.fillStyle = 'rgba(20, 15, 44, 0.94)';
  ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
  ctx.fillStyle = border;
  ctx.fillRect(x + 2, y, w - 4, 2);
  ctx.fillRect(x + 2, y + h - 2, w - 4, 2);
  ctx.fillRect(x, y + 2, 2, h - 4);
  ctx.fillRect(x + w - 2, y + 2, 2, h - 4);
  ctx.fillStyle = '#fff6b3';
  ctx.fillRect(x + 4, y + 1, w - 8, 1);
}

// ---------------------------------------------------------------------------
// Public Renderer Factory
// ---------------------------------------------------------------------------
export function createRenderer(ctx) {
  const atlas = createSpriteAtlas();
  const tileset = createTileset();

  // Lazy offscreen canvas for SNES HDMA background scanline ripple (Node-safe!)
  let bgFxCanvas = null;
  let bgFxCtx = null;
  function ensureBgFxCanvas() {
    const W = VIEWPORT.width;
    const H = VIEWPORT.height;
    if (!bgFxCanvas && typeof document !== 'undefined') {
      bgFxCanvas = makeCanvas(W, H);
      if (bgFxCanvas) {
        bgFxCtx = bgFxCanvas.getContext('2d');
        if (bgFxCtx) bgFxCtx.imageSmoothingEnabled = false;
      }
    } else if (bgFxCanvas && (bgFxCanvas.width !== W || bgFxCanvas.height !== H)) {
      bgFxCanvas.width = W;
      bgFxCanvas.height = H;
      if (bgFxCtx) bgFxCtx.imageSmoothingEnabled = false;
    }
    return bgFxCanvas && bgFxCtx;
  }

  function renderThemeBackground(targetCtx, theme, camX, time) {
    if (theme === 'vortex') {
      drawVortexParallax(targetCtx, camX, time);
    } else if (theme === 'canopy') {
      drawCanopyParallax(targetCtx, camX, time);
    } else if (theme === 'ruins') {
      drawRuinsParallax(targetCtx, camX, time);
    } else {
      drawMeadowParallax(targetCtx, camX, time);
    }
  }

  function drawSnapbulbs(enemies, camX, camY, time) {
    if (!Array.isArray(enemies)) return;
    const W = VIEWPORT.width;
    const chompFrame = Math.floor(time * 7) % 2;
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      if (!e || e.type !== 'snapbulb') continue;
      if (!e.alive && e.state !== 'flipped') continue;
      if (e.state === 'hidden' || (e.emergeRatio ?? 0) <= 0.02) continue;

      const sx = Math.round(e.x - camX);
      const sy = Math.round(e.y - camY);
      if (sx < -40 || sx > W + 40) continue;

      ctx.save();
      if (e.state !== 'flipped' && typeof e.pipeTopY === 'number') {
        const clipBottom = Math.round(e.pipeTopY - camY) + 1;
        ctx.beginPath();
        ctx.rect(sx - 12, sy - 16, 48, Math.max(0, clipBottom - (sy - 16)));
        ctx.clip();
      }

      const stem = atlas.getEnemy('snapbulb', 'stem', 0, 1);
      if (stem && typeof e.pipeTopY === 'number' && e.state !== 'flipped') {
        ctx.drawImage(stem, Math.round(sx + (e.w - stem.width) / 2), sy + 14);
      }
      const head = atlas.getEnemy('snapbulb', 'head', chompFrame, 1);
      if (head) {
        if (e.state === 'flipped') {
          ctx.translate(sx + e.w / 2, sy + e.h / 2);
          ctx.scale(1, -1);
          ctx.drawImage(head, -head.width / 2, -head.height / 2);
        } else {
          ctx.drawImage(head, Math.round(sx + (e.w - head.width) / 2), sy);
        }
      }
      ctx.restore();
    }
  }

  function drawEnemies(enemies, camX, camY, time, player) {
    if (!Array.isArray(enemies)) return;
    const W = VIEWPORT.width;
    const H = VIEWPORT.height;
    let activeBoss = null;

    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      if (!e) continue;
      if (e.type === 'snapbulb' && e.state !== 'flipped') continue;
      if (e.state === 'carried') continue;
      if (e.state === 'shattered') continue;
      if (!e.alive && e.state !== 'squished' && e.state !== 'flipped') continue;

      if (e.type === 'king_clackback' && e.alive && (e.hp ?? 0) > 0) {
        const dx = player ? Math.abs(e.x - player.x) : 0;
        if (e.active || dx < 420) activeBoss = e;
      }

      const sx = Math.round(e.x - camX);
      const sy = Math.round(e.y - camY);
      if (sx < -64 || sx > W + 64 || sy < -64 || sy > H + 64) continue;

      let sprState = e.state || 'walk';
      let frame = Math.floor((e.animTimer || time) * 7);
      const isPrismBoss = e.type === 'king_clackback' && Boolean(e.props?.prism);

      if (e.type === 'clackback') {
        if (e.state === 'shell_slide') {
          sprState = 'shell_slide';
          frame = Math.floor(time * 22) % 4;
        } else if (e.state === 'shell_idle') {
          sprState = 'shell_idle';
        }
      } else if (e.type === 'bramblewing') {
        sprState = e.state === 'walk' ? 'walk' : 'fly';
        frame = Math.floor(time * 10) % 2;
      } else if (e.type === 'fuzzmote') {
        frame = Math.floor(time * 6) % 2;
        // Soft pastel trippy aura halo behind Fuzzmote!
        drawPixelCircle(ctx, sx + e.w / 2, sy + e.h / 2, 11, 'rgba(255, 143, 230, 0.16)');
        drawPixelCircle(ctx, sx + e.w / 2, sy + e.h / 2, 8, 'rgba(124, 247, 255, 0.16)');
      } else if (e.type === 'phaseling') {
        sprState = e.state === 'shy' ? 'shy' : 'chase';
        frame = Math.floor(time * 8) % 2;
        if (sprState === 'chase') {
          drawPixelCircle(ctx, sx + e.w / 2, sy + e.h / 2, 12, 'rgba(255, 56, 199, 0.16)');
          drawPixelCircle(ctx, sx + e.w / 2, sy + e.h / 2, 8, 'rgba(76, 238, 255, 0.18)');
        }
      } else if (e.type === 'king_clackback') {
        if ((e.invulnTimer ?? 0) > 0 && Math.floor(time * 22) % 2 === 0) {
          sprState = 'hurt';
          frame = 0;
        } else if (e.state === 'charge') {
          sprState = 'roll';
          frame = Math.floor(time * 24) % 4;
        } else if (e.state === 'hop' || !e.onGround) {
          sprState = 'hop';
          frame = 0;
        } else {
          sprState = 'idle';
          frame = Math.floor(time * 5) % 2;
        }
      }

      const img = atlas.getEnemy(e.type, sprState, frame, e.facing ?? -1, isPrismBoss);
      if (!img) continue;

      const drawX = Math.round(sx + (e.w - img.width) / 2);
      const drawY = Math.round(sy + e.h - img.height);

      // Prism King Clackback rainbow aura + trailing afterimage echo!
      if (isPrismBoss && e.alive) {
        const auraCol = NEON_PALETTE[Math.floor(time * 8) % NEON_PALETTE.length];
        drawPixelCircle(ctx, sx + e.w / 2, sy + e.h / 2, 24, 'rgba(255, 79, 216, 0.14)');
        if (Math.abs(e.vx || 0) > 20 || !e.onGround) {
          const prevAlpha = ctx.globalAlpha;
          ctx.globalAlpha = 0.34;
          const lagX = Math.round(-(e.vx || 0) * 0.04);
          const lagY = Math.round(-(e.vy || 0) * 0.02);
          ctx.drawImage(img, drawX + lagX, drawY + lagY);
          ctx.globalAlpha = 0.18;
          ctx.drawImage(img, drawX + lagX * 2, drawY + lagY * 2);
          ctx.globalAlpha = prevAlpha;
        }
        // Subtle crown star glint
        ctx.fillStyle = auraCol;
        ctx.fillRect(drawX + 19, drawY - 1, 2, 2);
      }

      if (e.state === 'flipped') {
        ctx.save();
        ctx.translate(drawX + img.width / 2, drawY + img.height / 2);
        ctx.scale(1, -1);
        ctx.drawImage(img, -img.width / 2, -img.height / 2);
        ctx.restore();
      } else if (e.type === 'phaseling' && sprState === 'shy') {
        const prevAlpha = ctx.globalAlpha;
        ctx.globalAlpha = 0.62;
        ctx.drawImage(img, drawX, drawY);
        ctx.globalAlpha = prevAlpha;
      } else {
        ctx.drawImage(img, drawX, drawY);
      }
    }

    setActiveBossForHud(activeBoss);
  }

  function drawSparks(world, camX, camY, time) {
    const sparks = world?.sparks;
    if (!Array.isArray(sparks) || sparks.length === 0) return;
    const W = VIEWPORT.width;
    const H = VIEWPORT.height;
    const frame = Math.floor(time * 16) % 2;
    for (let i = 0; i < sparks.length; i++) {
      const s = sparks[i];
      if (!s) continue;
      const sx = Math.round(s.x - camX);
      const sy = Math.round(s.y - camY);
      if (sx < -24 || sx > W + 24 || sy < -24 || sy > H + 24) continue;
      const cx = sx + Math.floor((s.w ?? 8) / 2);
      const cy = sy + Math.floor((s.h ?? 8) / 2);
      drawPixelCircle(
        ctx,
        cx,
        cy,
        7,
        s.prism ? 'rgba(255, 79, 216, 0.25)' : 'rgba(255, 166, 46, 0.25)'
      );
      const img = atlas.getItem(s.prism ? 'prism_spark' : 'spark', frame);
      if (img) {
        ctx.drawImage(img, cx - 4, cy - 4);
      }
    }
  }

  function drawProjectiles(world, camX, camY, time) {
    const projs = world?.projectiles;
    if (!Array.isArray(projs) || projs.length === 0) return;
    const W = VIEWPORT.width;
    const H = VIEWPORT.height;
    const frame = Math.floor(time * 22) % 4;
    for (let i = 0; i < projs.length; i++) {
      const p = projs[i];
      if (!p) continue;
      const sx = Math.round(p.x - camX);
      const sy = Math.round(p.y - camY);
      if (sx < -24 || sx > W + 24 || sy < -24 || sy > H + 24) continue;
      const cx = sx + Math.floor((p.w ?? 8) / 2);
      const cy = sy + Math.floor((p.h ?? 8) / 2);
      if (p.isSplit) {
        drawPixelCircle(ctx, cx, cy, 5, 'rgba(92, 240, 255, 0.28)');
        drawSunCrystalDiamond(ctx, cx, cy, 3, '#ffd83d', '#ffffff');
      } else {
        drawPixelCircle(ctx, cx, cy, 8, 'rgba(255, 204, 64, 0.26)');
        drawPixelCircle(ctx, cx, cy, 5, 'rgba(110, 244, 255, 0.26)');
        const img = atlas.getItem('solar_bolt', frame);
        if (img) {
          ctx.drawImage(img, cx - Math.floor(img.width / 2), cy - Math.floor(img.height / 2));
        }
      }
    }
  }

  function drawPlayer(player, camX, camY, time) {
    if (!player) return;
    const heroId = 'stefi';

    // 1. Rainbow Afterimages trailing behind Hero!
    if (Array.isArray(player.afterimages) && player.afterimages.length > 0) {
      const prevAlpha = ctx.globalAlpha;
      for (let i = 0; i < player.afterimages.length; i++) {
        const ghost = player.afterimages[i];
        if (!ghost || (ghost.alpha ?? 0) <= 0.02) continue;
        const colorIdx = Math.floor(((ghost.hue ?? i * 60) / 60) % NEON_PALETTE.length);
        const tint = NEON_PALETTE[Math.abs(colorIdx) % NEON_PALETTE.length];
        const gAnim = ghost.animState === 'carry' ? 'carry_idle' : ghost.animState || 'run';
        const gImg = atlas.getTintedKip(
          ghost.power ?? player.power ?? POWER_STATES.SMALL,
          gAnim,
          ghost.animFrame ?? 0,
          ghost.facing ?? player.facing ?? 1,
          tint,
          heroId
        );
        if (!gImg) continue;
        const gx = Math.round(ghost.x - camX + (player.w - gImg.width) / 2);
        const gy = Math.round(ghost.y - camY + player.h - gImg.height);
        ctx.globalAlpha = Math.max(0.08, Math.min(0.62, ghost.alpha * 0.65));
        ctx.drawImage(gImg, gx, gy);
      }
      ctx.globalAlpha = prevAlpha;
    }

    // Invulnerability blink after shrinking
    if ((player.invulnTimer ?? 0) > 0 && Math.floor(time * 24) % 2 === 0 && !player.dead) {
      return;
    }

    const sx = Math.round(player.x - camX);
    const sy = Math.round(player.y - camY);

    let anim = player.animState || 'idle';
    let facing = player.facing ?? 1;
    if ((player.wallSliding ?? 0) !== 0 && !player.dead && !player.victory) {
      anim = 'wall_slide';
      facing = player.wallSliding;
    }

    let frame = 0;
    if (anim === 'carry') {
      anim = Math.abs(player.vx || 0) > 8 ? 'carry_run' : 'carry_idle';
      frame = Math.floor((player.animTimer || time) * 10);
    } else if (anim === 'run') {
      frame = Math.floor((player.animTimer || time) * 12);
    } else if (anim === 'sprint') {
      frame = Math.floor((player.animTimer || time) * 18);
    } else if (anim === 'spin') {
      frame = Math.floor(time * 26) % 4;
    } else if (anim === 'idle') {
      frame = Math.floor(time * 2.5) % 2;
    }

    const img = atlas.getKip(player.power ?? POWER_STATES.SMALL, anim, frame, facing, heroId);
    if (!img) return;

    const drawX = Math.round(sx + (player.w - img.width) / 2);
    const drawY = Math.round(sy + player.h - img.height);

    // Spin Jump motion streak aura!
    if (anim === 'spin') {
      ctx.fillStyle = 'rgba(255, 240, 140, 0.42)';
      ctx.fillRect(drawX - 4, drawY + Math.floor(img.height * 0.45), img.width + 8, 3);
      ctx.fillStyle = 'rgba(130, 240, 255, 0.35)';
      ctx.fillRect(drawX - 2, drawY + Math.floor(img.height * 0.65), img.width + 4, 2);
    }

    // Breeze Glide wind-current ribbon lines!
    if (anim === 'glide') {
      const wave = Math.round(Math.sin(time * 18) * 2);
      ctx.fillStyle = 'rgba(140, 255, 200, 0.55)';
      ctx.fillRect(drawX - 5, drawY + 6 + wave, 4, 2);
      ctx.fillRect(drawX + img.width + 1, drawY + 8 - wave, 4, 2);
    }

    // Full P-Meter golden speed aura shimmer!
    if ((player.pMeter ?? 0) >= 0.99 && Math.floor(time * 20) % 2 === 0) {
      drawPixelCircle(
        ctx,
        drawX + Math.floor(img.width / 2),
        drawY + Math.floor(img.height / 2),
        Math.floor(img.height * 0.55),
        'rgba(255, 224, 77, 0.24)'
      );
    }

    ctx.drawImage(img, drawX, drawY);

    // Draw carried Clackback shell neatly held in Kip's paws!
    if (player.carryingShell && player.carryingShell.alive) {
      const sh = player.carryingShell;
      const shImg = atlas.getEnemy('clackback', 'shell_idle', 0, player.facing ?? 1);
      if (shImg) {
        const shX = Math.round(sh.x - camX + (sh.w - shImg.width) / 2);
        const shY = Math.round(sh.y - camY + sh.h - shImg.height);
        ctx.drawImage(shImg, shX, shY);
      }
    }
  }

  function drawParticlesAndPopups(world, camX, camY, time) {
    const W = VIEWPORT.width;
    const H = VIEWPORT.height;
    const particles = world?.particles;
    if (Array.isArray(particles)) {
      const coinFrame = Math.floor(time * 18) % 4;
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (!p || (p.life ?? 0) <= 0) continue;
        const px = Math.round(p.x - camX);
        const py = Math.round(p.y - camY);
        if (px < -24 || px > W + 24 || py < -24 || py > H + 24) continue;

        const alpha = Math.max(0.15, Math.min(1, (p.life ?? 0.5) / (p.maxLife || 0.5)));
        ctx.globalAlpha = alpha;

        if (p.type === 'coinPop') {
          const cImg = atlas.getItem('coin', coinFrame);
          if (cImg) {
            ctx.drawImage(cImg, px - 6, py - 8);
          }
        } else if (p.type === 'star' || p.type === 'sparkle') {
          const s = Math.max(2, Math.round(p.size || 3));
          ctx.fillStyle = p.color || '#ffe459';
          ctx.fillRect(px - Math.floor(s / 2), py, s, 1);
          ctx.fillRect(px, py - Math.floor(s / 2), 1, s);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(px, py, 1, 1);
        } else if (p.type === 'debris') {
          const s = Math.max(3, Math.round(p.size || 5));
          ctx.fillStyle = '#24120c';
          ctx.fillRect(px - 1, py - 1, s + 2, s + 2);
          ctx.fillStyle = p.color || '#c95c2b';
          ctx.fillRect(px, py, s, s);
          ctx.fillStyle = '#f5a56b';
          ctx.fillRect(px, py, s, 1);
        } else if (p.type === 'bubble') {
          drawPixelRing(ctx, px, py, Math.max(2, Math.round(p.size || 3)), 1, p.color || '#ff9ce6');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(px - 1, py - 1, 1, 1);
        } else {
          const s = Math.max(2, Math.round(p.size || 3));
          ctx.fillStyle = p.color || '#fff5d6';
          ctx.fillRect(px - Math.floor(s / 2), py - Math.floor(s / 2), s, s);
        }
      }
      ctx.globalAlpha = 1;
    }

    const popups = world?.scorePopups;
    if (Array.isArray(popups)) {
      for (let i = 0; i < popups.length; i++) {
        const pop = popups[i];
        if (!pop || (pop.life ?? 0) <= 0) continue;
        const sx = Math.round(pop.x - camX);
        const sy = Math.round(pop.y - camY);
        drawPixelText(ctx, pop.text, sx, sy, {
          color: pop.color || '#ffffff',
          outline: true,
          align: 'center',
        });
      }
    }
  }

  function drawTrippyOverlayFx(world, player, time) {
    const dream = world?.dreamEffect || null;
    const dizzy = (player?.dizzyTimer ?? 0) > 0;
    if (!dream && !dizzy) return;
    const W = VIEWPORT.width;
    const H = VIEWPORT.height;

    // 1. Subtle shifting iridescent color-wash gradient (readable & atmospheric!)
    const wash = ctx.createLinearGradient(0, 0, W, H);
    if (dizzy) {
      const p = Math.sin(time * 2.5) * 0.5 + 0.5;
      wash.addColorStop(0, `rgba(255, 84, 214, ${(0.08 + p * 0.06).toFixed(3)})`);
      wash.addColorStop(0.5, `rgba(76, 238, 255, ${(0.06 + (1 - p) * 0.05).toFixed(3)})`);
      wash.addColorStop(1, `rgba(255, 224, 77, ${(0.07 + p * 0.05).toFixed(3)})`);
    } else if (dream === 'moonbounce') {
      wash.addColorStop(0, 'rgba(92, 66, 255, 0.11)');
      wash.addColorStop(0.5, 'rgba(76, 238, 255, 0.07)');
      wash.addColorStop(1, 'rgba(180, 92, 255, 0.10)');
    } else if (dream === 'hyper') {
      wash.addColorStop(0, 'rgba(255, 196, 46, 0.10)');
      wash.addColorStop(0.5, 'rgba(255, 68, 178, 0.08)');
      wash.addColorStop(1, 'rgba(255, 130, 46, 0.10)');
    } else {
      // chrono drift (astral time-dilation indigo/cyan wash)
      wash.addColorStop(0, 'rgba(64, 224, 255, 0.10)');
      wash.addColorStop(0.5, 'rgba(104, 88, 255, 0.11)');
      wash.addColorStop(1, 'rgba(186, 110, 255, 0.09)');
    }
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, W, H);

    // 2. Floating psychedelic rainbow stardust & dreamy dizzy bubbles!
    const moteCount = dizzy ? 16 : 12;
    for (let i = 0; i < moteCount; i++) {
      const mx =
        (((i * 59 + time * (dizzy ? 22 : 16) * (i % 2 === 0 ? 1 : -1) + Math.sin(time * 2 + i) * 18) %
          W) +
          W) %
        W;
      const my =
        (((H - time * (18 + (i % 3) * 9) + i * 37) % H) + H) % H;
      const col = NEON_PALETTE[(i + Math.floor(time * 4)) % NEON_PALETTE.length];
      if (dizzy && i % 2 === 0) {
        drawPixelRing(ctx, Math.round(mx), Math.round(my), 3 + (i % 3), 1, col);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(Math.round(mx) - 1, Math.round(my) - 1, 1, 1);
      } else {
        ctx.fillStyle = col;
        ctx.fillRect(Math.round(mx) - 1, Math.round(my), 3, 1);
        ctx.fillRect(Math.round(mx), Math.round(my) - 1, 1, 3);
      }
    }

    // 3. Crisp animated 2px rainbow SNES viewport border aura!
    const segLen = 24;
    const shift = Math.floor(time * 10);
    for (let x = 0; x < W; x += segLen) {
      const idx = (Math.floor(x / segLen) + shift) % NEON_PALETTE.length;
      ctx.fillStyle = NEON_PALETTE[idx];
      ctx.fillRect(x, 0, segLen, 2);
      ctx.fillStyle = NEON_PALETTE[(idx + 3) % NEON_PALETTE.length];
      ctx.fillRect(x, H - 2, segLen, 2);
    }
    for (let y = 0; y < H; y += segLen) {
      const idx = (Math.floor(y / segLen) + shift + 2) % NEON_PALETTE.length;
      ctx.fillStyle = NEON_PALETTE[idx];
      ctx.fillRect(0, y, 2, segLen);
      ctx.fillStyle = NEON_PALETTE[(idx + 3) % NEON_PALETTE.length];
      ctx.fillRect(W - 2, y, 2, segLen);
    }
  }

  return {
    renderGameplay(world, player, enemies, camera, time = 0) {
      if (!ctx || !world) return;
      const W = VIEWPORT.width;
      const H = VIEWPORT.height;
      ctx.save();
      ctx.imageSmoothingEnabled = false;

      const camX = Math.round((camera?.x ?? 0) + (camera?.shakeX ?? 0));
      const camY = Math.round((camera?.y ?? 0) + (camera?.shakeY ?? 0));
      const theme = world.theme || 'meadow';
      const trippyAllowed = world.trippyFxEnabled !== false;
      const isDizzy = (player?.dizzyTimer ?? 0) > 0;
      const hasDream = Boolean(world.dreamEffect && (world.dreamTimer ?? 0) > 0);
      const trippyActive = trippyAllowed && (isDizzy || hasDream);

      // 1. Parallax Background (with SNES HDMA Wavy Scanline Ripple when trippy FX is active!)
      if (trippyActive && ensureBgFxCanvas()) {
        renderThemeBackground(bgFxCtx, theme, camX, time);
        // Base fill so slight horizontal wave offsets never expose empty margins
        ctx.drawImage(bgFxCanvas, 0, 0);
        const amp = isDizzy ? 4.2 : 2.2;
        const speed = isDizzy ? 5.6 : 3.8;
        const sliceH = 3;
        for (let y = 0; y < H; y += sliceH) {
          const dx = Math.round(Math.sin(y * 0.068 + time * speed) * amp);
          ctx.drawImage(bgFxCanvas, 0, y, W, sliceH, dx, y, W, sliceH);
        }
      } else {
        renderThemeBackground(ctx, theme, camX, time);
      }

      // Subtle slow dreamy rotational & scale breathe during Dizzy Prism (±1.1° — playable & fun!)
      ctx.save();
      if (trippyAllowed && isDizzy) {
        const dizzyStrength = Math.min(1, (player.dizzyTimer ?? 0) / 1.5);
        const angle = Math.sin(time * 2.1) * 0.019 * dizzyStrength;
        const zoom = 1 + (0.016 + Math.sin(time * 3.0) * 0.007) * dizzyStrength;
        ctx.translate(W / 2, H / 2);
        ctx.rotate(angle);
        ctx.scale(zoom, zoom);
        ctx.translate(-W / 2, -H / 2);
      }

      // 2. Background Level Decor (bushes, flowers, signs, flickering torches, glowing crystals, trees, prism pillars)
      const decorFrame = Math.floor(time * 6) % 2;
      if (Array.isArray(world.decor)) {
        for (let i = 0; i < world.decor.length; i++) {
          const d = world.decor[i];
          if (!d) continue;
          const img = atlas.getDecor(d.type, decorFrame);
          if (!img) continue;
          const dx = Math.round(d.x - camX - img.width / 2 + 8);
          const dy = Math.round(d.y - camY - img.height);
          if (dx + img.width < -16 || dx > W + 16) continue;

          // Ambient warm torch or cyan/prism crystal glow halo (crisp pixel-stepped circles)
          if (d.type === 'torch') {
            const rad = 18 + (decorFrame ? 2 : 0);
            drawPixelCircle(ctx, dx + 8, dy + 6, rad, 'rgba(255, 146, 46, 0.11)');
            drawPixelCircle(ctx, dx + 8, dy + 6, Math.round(rad * 0.62), 'rgba(255, 196, 76, 0.18)');
          } else if (d.type === 'crystal') {
            const cx = dx + Math.floor(img.width / 2);
            const cy = dy + Math.floor(img.height / 2);
            drawPixelCircle(ctx, cx, cy, 15 + (decorFrame ? 1 : 0), 'rgba(84, 238, 255, 0.10)');
            drawPixelCircle(ctx, cx, cy, 10, 'rgba(130, 246, 255, 0.16)');
          } else if (d.type === 'prism_pillar') {
            const cx = dx + Math.floor(img.width / 2);
            const cy = dy + Math.floor(img.height / 2);
            drawPixelCircle(ctx, cx, cy, 17, 'rgba(255, 79, 216, 0.12)');
            drawPixelCircle(ctx, cx, cy, 11, 'rgba(125, 249, 255, 0.16)');
          }
          ctx.drawImage(img, dx, dy);
        }
      }

      // 3. Back Layer of Checkpoint & Goal Gates
      if (world.checkpoint) {
        drawCheckpointGate(
          ctx,
          { x: world.checkpoint.x - camX, y: world.checkpoint.y - camY },
          world.checkpointReached,
          time,
          false
        );
      }
      const goalLocked = Boolean(world.bossRequired && !world.bossDefeated);
      const goalFx = {
        hitOrb: Boolean(world.goalHitOrb),
        impactY: world.goalImpactY,
        flashTimer: world.goalFlashTimer ?? 0,
      };
      if (world.goal) {
        drawGoalGate(
          ctx,
          { x: world.goal.x - camX, y: world.goal.y - camY },
          world.goalReached,
          world.goalBarY,
          time,
          false,
          goalLocked,
          goalFx
        );
      }

      // 4. Snapbulbs emerging behind Pipe mouths
      drawSnapbulbs(enemies, camX, camY, time);

      // 5. Emerging Items peeking from behind ? blocks
      const itemFrame = Math.floor(time * 8);
      if (Array.isArray(world.items)) {
        for (let i = 0; i < world.items.length; i++) {
          const item = world.items[i];
          if (!item || item.collected || !item.emerging) continue;
          const img = atlas.getItem(item.type, itemFrame);
          if (img) {
            ctx.drawImage(img, Math.round(item.x - camX - 1), Math.round(item.y - camY - 1));
          }
        }
      }

      // 6. Visible World Tiles (culled to camera viewport!)
      const startCol = Math.max(0, Math.floor(camX / TILE_SIZE) - 1);
      const endCol = Math.min(world.tileWidth - 1, Math.ceil((camX + W) / TILE_SIZE) + 1);
      const startRow = Math.max(0, Math.floor(camY / TILE_SIZE) - 1);
      const endRow = Math.min(world.tileHeight - 1, Math.ceil((camY + H) / TILE_SIZE) + 1);

      let bumpMap = null;
      if (Array.isArray(world.bumpedBlocks) && world.bumpedBlocks.length > 0) {
        bumpMap = new Map();
        for (let i = 0; i < world.bumpedBlocks.length; i++) {
          const b = world.bumpedBlocks[i];
          bumpMap.set(`${b.col},${b.row}`, b.offsetY || 0);
        }
      }

      const tileAnimFrame = Math.floor(time * 7);
      const coinAnimFrame = Math.floor(time * 8) % 4;
      const medAnimFrame = Math.floor(time * 6) % 4;
      const prismAnimFrame = Math.floor(time * 10) % 4;
      const spinAnimFrame = (Math.floor(time * 16) % 3) + 1;

      for (let r = startRow; r <= endRow; r++) {
        const rowArr = world.tiles[r];
        if (!rowArr) continue;
        for (let c = startCol; c <= endCol; c++) {
          const tileId = rowArr[c];
          if (!tileId || tileId === TILES.EMPTY) continue;

          const sx = c * TILE_SIZE - camX;
          let sy = r * TILE_SIZE - camY;
          if (bumpMap) {
            const off = bumpMap.get(`${c},${r}`);
            if (off) sy += Math.round(off);
          }

          if (tileId === TILES.COIN) {
            const coinImg = atlas.getItem('coin', coinAnimFrame);
            if (coinImg) {
              const bob = Math.round(Math.sin(time * 4 + c * 0.6) * 1.2);
              ctx.drawImage(coinImg, sx + 2, sy + bob);
            }
            continue;
          }

          if (tileId === TILES.MEDALLION) {
            const medImg = atlas.getItem('medallion', medAnimFrame);
            if (medImg) {
              const bob = Math.round(Math.sin(time * 3.5 + c) * 2);
              drawPixelCircle(ctx, sx + 8, sy + 8 + bob, 14, 'rgba(255, 224, 77, 0.16)');
              drawPixelCircle(ctx, sx + 8, sy + 8 + bob, 10, 'rgba(255, 240, 128, 0.22)');
              ctx.drawImage(medImg, sx - 4, sy - 4 + bob);
            }
            continue;
          }

          if (tileId === TILES.PRISM_BLOOM) {
            const bloomImg = atlas.getItem('prism_bloom', prismAnimFrame);
            if (bloomImg) {
              const bob = Math.round(Math.sin(time * 4.2 + c * 0.8) * 2);
              const pulse = Math.round(Math.sin(time * 6 + c) * 2);
              // Pulsing concentric rainbow circular pixel radiance!
              drawPixelCircle(ctx, sx + 8, sy + 8 + bob, 14 + pulse, 'rgba(255, 79, 216, 0.16)');
              drawPixelCircle(ctx, sx + 8, sy + 8 + bob, 10 + Math.floor(pulse / 2), 'rgba(76, 238, 255, 0.22)');
              ctx.drawImage(bloomImg, sx, sy + bob);
            }
            continue;
          }

          let neighbors = null;
          if (tileId === TILES.GROUND_TOP || tileId === TILES.GROUND_FILL) {
            const leftT = c > 0 ? rowArr[c - 1] : tileId;
            const rightT = c < world.tileWidth - 1 ? rowArr[c + 1] : tileId;
            neighbors = {
              left: isSolidLike(leftT),
              right: isSolidLike(rightT),
            };
          }

          let spinFrame = 0;
          if (tileId === TILES.TURN_BLOCK && world.spinningBlocks?.has(`${c},${r}`)) {
            spinFrame = spinAnimFrame;
          }

          tileset.drawTile(ctx, tileId, sx, sy, theme, tileAnimFrame, neighbors, spinFrame);
        }
      }

      // 7. Moving Platforms
      if (Array.isArray(world.platforms)) {
        for (let i = 0; i < world.platforms.length; i++) {
          const plat = world.platforms[i];
          if (!plat) continue;
          const sx = plat.x - camX;
          if (sx + plat.w < -16 || sx > W + 16) continue;
          drawMovingPlatform(
            ctx,
            { x: sx, y: plat.y - camY, w: plat.w, h: plat.h },
            theme
          );
        }
      }

      // 8. Active Collectible / Power-Up Items (non-emerging)
      if (Array.isArray(world.items)) {
        for (let i = 0; i < world.items.length; i++) {
          const item = world.items[i];
          if (!item || item.collected || item.emerging) continue;
          const img = atlas.getItem(item.type, itemFrame);
          if (img) {
            const ix = Math.round(item.x - camX - 1);
            const iy = Math.round(item.y - camY - 1);
            if (item.fromReserve) {
              drawPixelCircle(
                ctx,
                ix + Math.floor(img.width / 2),
                iy + Math.floor(img.height / 2),
                10,
                'rgba(255, 240, 140, 0.28)'
              );
            }
            ctx.drawImage(img, ix, iy);
            if (world.colorblindMode && world.colorblindMode !== 'off') {
              drawColorblindItemBadge(ctx, item.type, ix, iy, img.width, img.height);
            }
          }
        }
      }

      // 9. Enemies, Boss Projectiles (world.sparks) & Kip's Solar Bolts (world.projectiles)
      drawEnemies(enemies, camX, camY, time, player);
      drawSparks(world, camX, camY, time);
      drawProjectiles(world, camX, camY, time);

      // 10. Hero (Stefi or Kip) with rainbow afterimages & wall-slide pose!
      drawPlayer(player, camX, camY, time, world.hero || 'stefi');

      // 10.5. Boss Arena Energy Barriers (when locked in Boss Instance)
      drawBossArenaBarriers(ctx, world, enemies, camX, camY, time);

      // 11. Foreground Layer of Checkpoint & Goal Gates
      if (world.checkpoint) {
        drawCheckpointGate(
          ctx,
          { x: world.checkpoint.x - camX, y: world.checkpoint.y - camY },
          world.checkpointReached,
          time,
          true
        );
      }
      if (world.goal) {
        drawGoalGate(
          ctx,
          { x: world.goal.x - camX, y: world.goal.y - camY },
          world.goalReached,
          world.goalBarY,
          time,
          true,
          goalLocked,
          goalFx
        );
      }

      // 12. Particles & Floating Score Popups
      drawParticlesAndPopups(world, camX, camY, time);

      ctx.restore(); // end optional dizzy tilt/zoom transform

      // 13. Psychedelic Wash, Rainbow Stardust & Viewport Border Aura (when trippy FX active)
      if (trippyActive) {
        drawTrippyOverlayFx(world, player, time);
      }

      ctx.restore();
    },

    renderTitleScreen(time = 0, highScore = 0, hero = 'stefi', showKeyboardBar = true) {
      if (!ctx) return;
      const W = VIEWPORT.width;
      const H = VIEWPORT.height;
      const cx = Math.round(W / 2);
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      const heroId = hero === 'kip' ? 'kip' : 'stefi';

      const scrollX = time * 24;
      drawMeadowParallax(ctx, scrollX, time);

      // Grassy SNES stage floor along bottom
      const floorY = H - 40;
      const tileOffset = Math.floor(scrollX) % TILE_SIZE;
      for (let c = -1; c <= Math.ceil(W / TILE_SIZE) + 1; c++) {
        const tx = c * TILE_SIZE - tileOffset;
        tileset.drawTile(ctx, TILES.GROUND_TOP, tx, floorY, 'meadow', 0, { left: true, right: true });
        tileset.drawTile(ctx, TILES.GROUND_FILL, tx, floorY + 16, 'meadow', 0, { left: true, right: true });
        tileset.drawTile(ctx, TILES.GROUND_FILL, tx, floorY + 32, 'meadow', 0, { left: true, right: true });
      }

      // Scenic meadow decor centered cleanly around W / 2 so narrow & wide screens never clip
      const bush = atlas.getDecor('bush', 0);
      const flower = atlas.getDecor('flower', Math.floor(time * 3) % 2);
      const tree = atlas.getDecor('tree', 0);
      const leftTreeX = Math.max(4, cx - Math.min(212, Math.round(W * 0.44)));
      const rightTreeX = Math.min(W - 42, cx + Math.min(174, Math.round(W * 0.36)));
      if (tree) ctx.drawImage(tree, leftTreeX, floorY - 48);
      if (tree) ctx.drawImage(tree, rightTreeX, floorY - 48);
      if (bush) {
        ctx.drawImage(bush, cx - Math.min(166, Math.round(W * 0.35)), floorY - 16);
        ctx.drawImage(bush, cx + Math.min(126, Math.round(W * 0.26)), floorY - 16);
      }
      if (flower) {
        ctx.drawImage(flower, cx - Math.min(114, Math.round(W * 0.24)), floorY - 16);
        ctx.drawImage(flower, cx + Math.min(86, Math.round(W * 0.18)), floorY - 16);
      }

      // Floating animated coins, Sun Medallion, AND an iridescent floating Prism Bloom!
      const coinImg = atlas.getItem('coin', Math.floor(time * 8) % 4);
      const medImg = atlas.getItem('medallion', Math.floor(time * 6) % 4);
      const bloomImg = atlas.getItem('prism_bloom', Math.floor(time * 10) % 4);
      if (coinImg) {
        const coinBaseX = cx + Math.min(70, Math.round(W * 0.16));
        for (let i = 0; i < 3; i++) {
          const cy = floorY - 54 - Math.sin((i / 2) * Math.PI) * 14 + Math.sin(time * 4 + i) * 2;
          ctx.drawImage(coinImg, coinBaseX + i * 20, Math.round(cy));
        }
      }
      if (medImg) {
        const medCx = cx - Math.min(110, Math.round(W * 0.32));
        const my = Math.round(floorY - 68 + Math.sin(time * 3) * 3);
        drawPixelCircle(ctx, medCx, my + 12, 13, 'rgba(255, 224, 77, 0.16)');
        ctx.drawImage(medImg, medCx - 12, my);
      }
      if (bloomImg) {
        const bloomCx = cx + Math.min(144, Math.round(W * 0.34));
        const by = Math.round(floorY - 72 + Math.cos(time * 3.2) * 3);
        drawPixelCircle(ctx, bloomCx, by + 8, 13, 'rgba(255, 79, 216, 0.16)');
        drawPixelCircle(ctx, bloomCx, by + 8, 9, 'rgba(76, 238, 255, 0.20)');
        ctx.drawImage(bloomImg, bloomCx - 8, by);
      }

      // Friendly Puffcap waddling in foreground right
      const puffSpan = Math.min(26, Math.round(W * 0.06));
      const puffX = cx + Math.min(128, Math.round(W * 0.28)) + Math.sin(time * 1.1) * puffSpan;
      const puffFacing = Math.cos(time * 1.1) >= 0 ? 1 : -1;
      const puffImg = atlas.getEnemy('puffcap', 'walk', Math.floor(time * 6) % 2, puffFacing);
      if (puffImg) {
        ctx.drawImage(puffImg, Math.round(puffX), floorY - puffImg.height);
      }

      // Animated hero cheerfully running & hopping across the Meadow stage!
      const cycle = (time * 0.55) % 1;
      const heroSpan = Math.min(58, Math.round(W * 0.14));
      const kipX = cx - Math.min(80, Math.round(W * 0.22)) + Math.sin(time * 0.9) * heroSpan;
      const kipFacing = Math.cos(time * 0.9) >= 0 ? 1 : -1;
      const hopPhase = cycle < 0.28 ? Math.sin((cycle / 0.28) * Math.PI) : 0;
      const kipAnim = hopPhase > 0.1 ? 'jump' : 'run';
      const kipImg = atlas.getKip(POWER_STATES.SUPER, kipAnim, Math.floor(time * 11) % 3, kipFacing, heroId);
      if (kipImg) {
        const kipY = floorY - kipImg.height - hopPhase * 22;
        ctx.drawImage(kipImg, Math.round(kipX), Math.round(kipY));
      }

      // Iconic SNES Franchise IP Lockup: Big "STEFI" + "SUNBURST ISLES" chapter subtitle
      const logoBob = Math.round(Math.sin(time * 2.4) * 2);
      const heroTitle = 'STEFI';
      const titleScale = 5;
      const titleY = 18 + logoBob;
      const charStep = 6 * titleScale;
      const titleW = (heroTitle.length * 6 - 1) * titleScale;
      const titleStartX = Math.round(W / 2 - titleW / 2);

      // Playful Super Mario World-inspired multi-color 16-bit SNES 5-letter hero palette
      const letterColors = [
        { color: '#ff4d6d', top: '#ffc4d0' },
        { color: '#38b6ff', top: '#c2f0ff' },
        { color: '#ffbe1a', top: '#fff6a8' },
        { color: '#3de070', top: '#c2ffd6' },
        { color: '#ff7a29', top: '#ffd8a8' },
      ];

      // Deep 3D extruded drop shadow behind the flagship wordmark
      drawPixelText(ctx, heroTitle, W / 2 + 4, titleY + 5, {
        scale: titleScale,
        color: '#140929',
        shadow: null,
        outline: false,
        align: 'center',
      });
      drawPixelText(ctx, heroTitle, W / 2 + 2, titleY + 3, {
        scale: titleScale,
        color: '#25134a',
        shadow: null,
        outline: false,
        align: 'center',
      });

      // Individual outlined multi-color SNES letters
      for (let i = 0; i < heroTitle.length; i++) {
        const pal = letterColors[i % letterColors.length];
        drawPixelText(ctx, heroTitle[i], titleStartX + i * charStep, titleY, {
          scale: titleScale,
          color: pal.color,
          topColor: pal.top,
          shadow: '#140929',
          outline: true,
          align: 'left',
        });
      }

      // Chapter / Subtitle Ribbon Plaque cleanly underneath: "SUNBURST ISLES"
      const subText = 'SUNBURST ISLES';
      const subScale = 2;
      const subTextW = (subText.length * 6 - 1) * subScale;
      const ribbonW = subTextW + 34;
      const ribbonH = 24;
      const ribbonX = Math.round(W / 2 - ribbonW / 2);
      const ribbonY = 67 + logoBob;

      drawOverlayBox(ctx, ribbonX, ribbonY, ribbonW, ribbonH, '#ffd23f');
      ctx.fillStyle = '#1b1442';
      ctx.fillRect(ribbonX + 2, ribbonY + 2, ribbonW - 4, ribbonH - 4);
      ctx.fillStyle = '#31256b';
      ctx.fillRect(ribbonX + 2, ribbonY + 2, ribbonW - 4, 4);

      // Decorative sunburst diamond pips flanking the chapter subtitle
      const drawPip = (px, py) => {
        ctx.fillStyle = '#ffd23f';
        ctx.fillRect(px - 2, py, 5, 1);
        ctx.fillRect(px - 1, py - 1, 3, 3);
        ctx.fillStyle = '#fff9c4';
        ctx.fillRect(px, py - 2, 1, 5);
      };
      drawPip(ribbonX + 10, ribbonY + Math.floor(ribbonH / 2));
      drawPip(ribbonX + ribbonW - 11, ribbonY + Math.floor(ribbonH / 2));

      drawPixelText(ctx, subText, W / 2, ribbonY + 5, {
        scale: subScale,
        color: '#ff9c2a',
        topColor: '#fff59e',
        shadow: '#100824',
        outline: true,
        align: 'center',
      });

      // Subtle iridescent star glints around the logo!
      const sparkPositions = [
        [titleStartX - 18, 28],
        [titleStartX + titleW + 18, 32],
        [ribbonX - 14, 78],
        [ribbonX + ribbonW + 14, 76],
        [titleStartX - 30, 56],
        [titleStartX + titleW + 30, 58],
      ];
      for (let s = 0; s < sparkPositions.length; s++) {
        if (Math.floor(time * 5 + s) % 3 === 0) {
          const [sx, sy] = sparkPositions[s];
          ctx.fillStyle = s >= 4 ? NEON_PALETTE[(s + Math.floor(time * 4)) % NEON_PALETTE.length] : '#ffffff';
          ctx.fillRect(sx - 3, sy + logoBob, 7, 1);
          ctx.fillRect(sx, sy - 3 + logoBob, 1, 7);
        }
      }

      if (highScore > 0) {
        drawPixelText(
          ctx,
          `BEST SCORE  ${String(Math.floor(highScore)).padStart(7, '0')}`,
          W / 2,
          104,
          {
            color: '#fff4a3',
            outline: true,
            align: 'center',
          }
        );
      }

      if (Math.floor(time * 2.4) % 2 === 0) {
        const startLabel = showKeyboardBar ? 'PRESS START OR TAP TO PLAY' : 'TAP TO PLAY';
        const startBoxW = Math.min(showKeyboardBar ? 260 : 148, W - 20);
        drawOverlayBox(ctx, Math.round(W / 2 - startBoxW / 2), 124, startBoxW, 22, '#ffe04d');
        drawPixelText(ctx, startLabel, W / 2, 132, {
          color: '#ffffff',
          topColor: '#fff6b0',
          outline: true,
          align: 'center',
        });
      }

      if (showKeyboardBar) {
        ctx.fillStyle = 'rgba(14, 10, 32, 0.84)';
        ctx.fillRect(0, H - 18, W, 18);
        ctx.fillStyle = '#ffd23f';
        ctx.fillRect(0, H - 18, W, 1);
        const controlsHint =
          W < 390
            ? 'MOVE:ARROWS  JUMP:Z  RUN:X  SPIN:C  ITEM:TAB'
            : 'ARROWS/WASD:MOVE  Z/SPACE:JUMP  X/F:RUN+FIRE  C:SPIN  TAB:ITEM';
        drawPixelText(
          ctx,
          controlsHint,
          W / 2,
          H - 12,
          {
            color: '#d9ecff',
            shadow: '#0c081c',
            align: 'center',
          }
        );
      }

      ctx.restore();
    },

    renderPauseOverlay(selectedIndex = 0) {
      if (!ctx) return;
      const W = VIEWPORT.width;
      const H = VIEWPORT.height;
      ctx.save();
      ctx.imageSmoothingEnabled = false;

      ctx.fillStyle = 'rgba(10, 8, 24, 0.68)';
      ctx.fillRect(0, 0, W, H);

      const bx = Math.round(W / 2 - 120);
      const by = Math.round(H / 2 - 74);
      drawOverlayBox(ctx, bx, by, 240, 148, '#ffd23f');
      drawPixelText(ctx, 'PAUSED', W / 2, by + 14, {
        scale: 2,
        color: '#ffd23f',
        topColor: '#fff7b0',
        outline: true,
        align: 'center',
      });

      const items = [
        { label: 'RESUME', hint: 'P / ESC' },
        { label: 'RESTART STAGE', hint: 'R' },
        { label: 'QUIT TO MAP', hint: 'Q' },
        { label: 'QUIT TO TITLE', hint: '' },
      ];

      for (let i = 0; i < items.length; i++) {
        const iy = by + 46 + i * 20;
        const selected = i === selectedIndex;
        if (selected) {
          ctx.fillStyle = 'rgba(255, 210, 63, 0.2)';
          ctx.fillRect(bx + 14, iy - 3, 212, 15);
          ctx.fillStyle = '#ffd23f';
          ctx.fillRect(bx + 14, iy - 3, 2, 15);
        }
        drawPixelText(ctx, selected ? `> ${items[i].label}` : `  ${items[i].label}`, bx + 22, iy, {
          color: selected ? '#fff6a8' : '#d5dcf7',
          outline: true,
        });
        if (items[i].hint) {
          drawPixelText(ctx, items[i].hint, bx + 222, iy, {
            color: selected ? '#8cf0ff' : '#8a94ba',
            outline: true,
            align: 'right',
          });
        }
      }

      drawPixelText(ctx, 'UP/DOWN:MOVE  ENTER:OK  M:MUTE', W / 2, by + 132, {
        color: '#9fb0e0',
        outline: true,
        align: 'center',
      });

      ctx.restore();
    },

    renderLevelClearOverlay(stats = {}, time = 0) {
      if (!ctx) return;
      const W = VIEWPORT.width;
      const H = VIEWPORT.height;
      ctx.save();
      ctx.imageSmoothingEnabled = false;

      ctx.fillStyle = 'rgba(12, 10, 28, 0.56)';
      ctx.fillRect(0, 0, W, H);

      const bx = Math.round(W / 2 - 134);
      const by = 48;
      drawOverlayBox(ctx, bx, by, 268, 168, '#ffd23f');

      drawPixelText(ctx, 'COURSE CLEAR!', W / 2, by + 14, {
        scale: 2,
        color: '#ffd23f',
        topColor: '#fff8b8',
        outline: true,
        align: 'center',
      });

      const title = `${stats?.levelCode || '1-1'}  ${stats?.levelName || ''}`;
      drawPixelText(ctx, title, W / 2, by + 36, {
        color: '#7cf0ff',
        outline: true,
        align: 'center',
      });

      const rowX = bx + 22;
      const valX = bx + 246;
      const goalBonusLabel = stats?.goalHitOrb ? 'SUN ORB HIT BONUS' : 'SHRINE CLEAR BONUS';
      drawPixelText(ctx, goalBonusLabel, rowX, by + 58, { color: '#e2e8ff', outline: true });
      drawPixelText(ctx, `+${stats?.goalBonus ?? 0}`, valX, by + 58, {
        color: '#ffe04d',
        outline: true,
        align: 'right',
      });

      const speedMult = stats?.speedMult ?? 1;
      const timeFormula =
        speedMult !== 1
          ? `TIME BONUS (${stats?.timeLeft ?? 0}×10×${speedMult})`
          : `TIME BONUS (${stats?.timeLeft ?? 0}×10)`;
      drawPixelText(ctx, timeFormula, rowX, by + 74, {
        color: '#e2e8ff',
        outline: true,
      });
      drawPixelText(ctx, `+${stats?.timeBonus ?? 0}`, valX, by + 74, {
        color: '#6ef29e',
        outline: true,
        align: 'right',
      });

      drawPixelText(ctx, 'SUN MEDALLIONS', rowX, by + 94, { color: '#e2e8ff', outline: true });
      const earned = Math.max(0, Math.min(3, stats?.medallions ?? 0));
      const medFull = atlas.getHudIcon('medallion_full');
      const medEmpty = atlas.getHudIcon('medallion_empty');
      for (let i = 0; i < 3; i++) {
        const icon = i < earned ? medFull : medEmpty;
        if (icon) ctx.drawImage(icon, valX - 42 + i * 14, by + 92);
      }

      ctx.fillStyle = '#4c467a';
      ctx.fillRect(rowX, by + 112, 224, 1);

      drawPixelText(ctx, 'TOTAL SCORE', rowX, by + 122, { color: '#ffffff', outline: true });
      drawPixelText(ctx, String(stats?.score ?? 0).padStart(7, '0'), valX, by + 122, {
        color: '#fff59e',
        outline: true,
        align: 'right',
      });

      if (time >= 0.45 && Math.floor(time * 2.5) % 2 === 0) {
        drawPixelText(ctx, 'PRESS ENTER OR SPACE TO CONTINUE', W / 2, by + 146, {
          color: '#6ef29e',
          outline: true,
          align: 'center',
        });
      }

      ctx.restore();
    },

    renderGameOverOverlay(stats = {}, time = 0) {
      if (!ctx) return;
      const W = VIEWPORT.width;
      const H = VIEWPORT.height;
      ctx.save();
      ctx.imageSmoothingEnabled = false;

      ctx.fillStyle = 'rgba(14, 6, 20, 0.78)';
      ctx.fillRect(0, 0, W, H);

      const bx = Math.round(W / 2 - 122);
      const by = 66;
      drawOverlayBox(ctx, bx, by, 244, 134, '#ff5460');

      drawPixelText(ctx, 'GAME OVER', W / 2, by + 18, {
        scale: 2,
        color: '#ff4d5e',
        topColor: '#ffb8a3',
        outline: true,
        align: 'center',
      });

      drawPixelText(
        ctx,
        `FINAL SCORE  ${String(stats?.score ?? 0).padStart(7, '0')}`,
        W / 2,
        by + 54,
        {
          color: '#ffffff',
          outline: true,
          align: 'center',
        }
      );
      drawPixelText(
        ctx,
        `BEST SCORE   ${String(stats?.bestScore ?? 0).padStart(7, '0')}`,
        W / 2,
        by + 72,
        {
          color: '#ffe04d',
          outline: true,
          align: 'center',
        }
      );

      if (time >= 0.45 && Math.floor(time * 2.4) % 2 === 0) {
        drawPixelText(ctx, 'PRESS ENTER OR SPACE TO RETRY', W / 2, by + 104, {
          color: '#7cf0ff',
          outline: true,
          align: 'center',
        });
      }

      ctx.restore();
    },

    renderVictoryOverlay(stats = {}, time = 0) {
      if (!ctx) return;
      const W = VIEWPORT.width;
      const H = VIEWPORT.height;
      ctx.save();
      ctx.imageSmoothingEnabled = false;

      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, '#1e2f80');
      sky.addColorStop(0.55, '#4c7de8');
      sky.addColorStop(1, '#ffd07a');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);

      const bursts = [
        { cx: Math.round(W * 0.18), cy: 62, phase: 0, col: '#ffe459' },
        { cx: Math.round(W * 0.82), cy: 56, phase: 0.4, col: '#6ef29e' },
        { cx: Math.round(W * 0.30), cy: 112, phase: 0.8, col: '#ff6b8b' },
        { cx: Math.round(W * 0.72), cy: 108, phase: 1.2, col: '#7cf0ff' },
      ];
      for (let b = 0; b < bursts.length; b++) {
        const fw = bursts[b];
        const t = (time * 0.9 + fw.phase) % 1.4;
        if (t < 1.0) {
          const r = t * 34;
          ctx.globalAlpha = Math.max(0, 1 - t);
          for (let k = 0; k < 10; k++) {
            const ang = (Math.PI * 2 * k) / 10;
            const px = Math.round(fw.cx + Math.cos(ang) * r);
            const py = Math.round(fw.cy + Math.sin(ang) * r + t * t * 10);
            ctx.fillStyle = k % 2 === 0 ? fw.col : '#ffffff';
            ctx.fillRect(px, py, 3, 3);
          }
          ctx.globalAlpha = 1;
        }
      }

      const boxW = Math.min(308, W - 16);
      const bx = Math.round(W / 2 - boxW / 2);
      const by = 40;
      drawOverlayBox(ctx, bx, by, boxW, 190, '#ffd23f');

      drawPixelText(ctx, 'CONGRATULATIONS!', W / 2, by + 16, {
        scale: 2,
        color: '#ffd23f',
        topColor: '#fff9bd',
        outline: true,
        align: 'center',
      });
      drawPixelText(ctx, 'YOU SAVED SUNBURST ISLES!', W / 2, by + 38, {
        color: '#6ef29e',
        outline: true,
        align: 'center',
      });

      const hop = Math.abs(Math.sin(time * 5)) * 8;
      const kipImg = atlas.getKip(POWER_STATES.BREEZE, 'victory', 0, 1, stats?.hero || 'stefi');
      if (kipImg) {
        ctx.drawImage(
          kipImg,
          Math.round(W / 2) - Math.floor(kipImg.width / 2),
          Math.round(by + 86 - kipImg.height - hop)
        );
      }

      const medImg = atlas.getItem('medallion', Math.floor(time * 6) % 4);
      if (medImg) {
        ctx.drawImage(medImg, Math.round(W / 2) - 66, by + 58);
        ctx.drawImage(medImg, Math.round(W / 2) + 42, by + 58);
      }

      drawPixelText(
        ctx,
        `FINAL SCORE  ${String(stats?.score ?? 0).padStart(7, '0')}`,
        W / 2,
        by + 102,
        {
          color: '#ffffff',
          outline: true,
          align: 'center',
        }
      );
      drawPixelText(
        ctx,
        `SUN MEDALLIONS  ${stats?.totalMedallions ?? 0} / ${stats?.maxMedallions ?? 12}`,
        W / 2,
        by + 120,
        {
          color: '#ffe04d',
          outline: true,
          align: 'center',
        }
      );
      drawPixelText(
        ctx,
        `BEST SCORE   ${String(stats?.bestScore ?? 0).padStart(7, '0')}`,
        W / 2,
        by + 138,
        {
          color: '#8cf0ff',
          outline: true,
          align: 'center',
        }
      );

      if (time >= 0.65 && Math.floor(time * 2.4) % 2 === 0) {
        drawPixelText(ctx, 'PRESS ENTER OR SPACE FOR TITLE', W / 2, by + 164, {
          color: '#fff59e',
          outline: true,
          align: 'center',
        });
      }

      ctx.restore();
    },
  };
}
