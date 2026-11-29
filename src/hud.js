import { VIEWPORT } from './constants.js';
import { createSpriteAtlas, drawPixelText, measurePixelText } from './sprites.js';
import { drawColorblindItemBadge } from './colorblind.js';

let sharedAtlas = null;
function getAtlas() {
  if (!sharedAtlas) {
    sharedAtlas = createSpriteAtlas();
  }
  return sharedAtlas;
}

// Optional boss snapshot updated by renderer when renderGameplay runs
let lastRenderedBoss = null;
export function setActiveBossForHud(boss) {
  lastRenderedBoss = boss || null;
}

const RAINBOW_STEPS = ['#ff4fd8', '#ff944d', '#ffe459', '#6ef29e', '#4ceeff', '#b366ff'];

function drawBezelPanel(ctx, x, y, w, h, borderCol = '#f7be2b', bgCol = 'rgba(18, 14, 38, 0.78)') {
  ctx.fillStyle = '#140c24';
  ctx.fillRect(x - 1, y, w + 2, h);
  ctx.fillRect(x, y - 1, w, h + 2);
  ctx.fillStyle = bgCol;
  ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
  ctx.fillStyle = borderCol;
  ctx.fillRect(x + 1, y, w - 2, 1);
  ctx.fillRect(x + 1, y + h - 1, w - 2, 1);
  ctx.fillRect(x, y + 1, 1, h - 2);
  ctx.fillRect(x + w - 1, y + 1, 1, h - 2);
  // Top highlight corner pixels
  ctx.fillStyle = '#fff5a3';
  ctx.fillRect(x + 2, y, Math.max(2, w - 4), 1);
}

function drawStatusPill(ctx, label, ratio, y, tick, accentCol, topTextCol) {
  const W = VIEWPORT.width;
  const clamped = Math.max(0, Math.min(1, ratio));
  const textW = measurePixelText(label, 1);
  const w = Math.max(96, textW + 16);
  const h = 16;
  const x = Math.floor((W - w) / 2);
  const borderCol = RAINBOW_STEPS[Math.floor(tick / 6) % RAINBOW_STEPS.length];

  drawBezelPanel(ctx, x, y, w, h, borderCol, 'rgba(16, 10, 36, 0.86)');
  drawPixelText(ctx, label, W / 2, y + 3, {
    color: accentCol,
    topColor: topTextCol,
    outline: true,
    align: 'center',
  });

  // Rainbow-cycling progress bar along bottom inside pill
  const barX = x + 4;
  const barY = y + h - 4;
  const barW = w - 8;
  ctx.fillStyle = '#120a24';
  ctx.fillRect(barX, barY, barW, 2);
  const fillW = Math.max(1, Math.round(barW * clamped));
  const segCount = Math.min(6, fillW);
  for (let i = 0; i < segCount; i++) {
    const sx = barX + Math.floor((i * fillW) / segCount);
    const sw = Math.max(1, Math.floor(((i + 1) * fillW) / segCount) - Math.floor((i * fillW) / segCount));
    ctx.fillStyle = RAINBOW_STEPS[(i + Math.floor(tick / 5)) % RAINBOW_STEPS.length];
    ctx.fillRect(sx, barY, sw, 2);
  }
}

function findActiveBoss(world, player, enemiesArg) {
  const list = Array.isArray(enemiesArg)
    ? enemiesArg
    : Array.isArray(world?._enemies)
    ? world._enemies
    : null;
  if (list) {
    for (let i = 0; i < list.length; i++) {
      const e = list[i];
      if (e && e.type === 'king_clackback' && e.alive !== false && !e.dead && (e.hp ?? 0) > 0) {
        const dx = player ? Math.abs((e.x ?? 0) - (player.x ?? 0)) : 0;
        if (e.active || dx < 420) return e;
      }
    }
    return null;
  }
  if (
    lastRenderedBoss &&
    lastRenderedBoss.alive !== false &&
    !lastRenderedBoss.dead &&
    (lastRenderedBoss.hp ?? 0) > 0
  ) {
    return lastRenderedBoss;
  }
  return null;
}

export function renderHud(ctx, player, world, levelDef, enemiesArg = null) {
  if (!ctx || !player) return;
  const W = VIEWPORT.width;
  const H = VIEWPORT.height;
  const atlas = getAtlas();
  const tick = world?.tick ?? 0;

  ctx.save();
  ctx.imageSmoothingEnabled = false;

  // Subtle top SNES gradient vignette so HUD text always pops crisply over any sky
  const topGrad = ctx.createLinearGradient(0, 0, 0, 38);
  topGrad.addColorStop(0, 'rgba(12, 8, 28, 0.56)');
  topGrad.addColorStop(1, 'rgba(12, 8, 28, 0)');
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, W, 38);

  // -------------------------------------------------------------------------
  // TOP-LEFT: STEFI x Lives + Sun Medallions (3 slots) + P-Meter
  // -------------------------------------------------------------------------
  const heroIcon = atlas.getHudIcon('stefi_head');
  if (heroIcon) {
    ctx.drawImage(heroIcon, 10, 7);
  }
  drawPixelText(ctx, 'STEFI', 25, 7, {
    color: '#ff7ba3',
    topColor: '#ffe0c4',
    outline: true,
  });
  const livesX = 60;
  const livesStr = `×${String(Math.max(0, player.lives ?? 0)).padStart(2, '0')}`;
  drawPixelText(ctx, livesStr, livesX, 7, {
    color: '#ffffff',
    outline: true,
  });

  // Stage code tag right next to lives
  const stageCode = levelDef?.code || world?.code || '';
  const stageX = 86;
  if (stageCode) {
    drawPixelText(ctx, stageCode, stageX, 7, {
      color: '#8cf0ff',
      outline: true,
    });
  }

  // Pace & score multiplier badge when not on default NORMAL speed
  const speedPreset = world?.speedPreset;
  if (speedPreset && speedPreset.id !== 'normal') {
    const multLabel = `${speedPreset.scoreMult}×`;
    const isFaster = speedPreset.scoreMult > 1;
    const paceCol =
      speedPreset.id === 'turbo'
        ? '#ff7af0'
        : isFaster
          ? '#ffe04d'
          : '#7ef5d4';
    const paceText = W < 360 ? multLabel : `${speedPreset.label} ${multLabel}`;
    drawPixelText(ctx, paceText, stageX + (W < 360 ? 22 : 26), 7, {
      color: paceCol,
      outline: true,
    });
  }

  // 3 Sun Medallion slots
  const collectedCount =
    world?.medallionsCollected instanceof Set
      ? world.medallionsCollected.size
      : Number(world?.medallionsCollected || 0);
  const fullMed = atlas.getHudIcon('medallion_full');
  const emptyMed = atlas.getHudIcon('medallion_empty');
  for (let i = 0; i < 3; i++) {
    const icon = i < collectedCount ? fullMed : emptyMed;
    if (icon) {
      ctx.drawImage(icon, 10 + i * 12, 18);
    }
  }

  // Classic SMW P-Meter (>>>>>> [P]) next to medallions
  const pMeter = Math.max(0, Math.min(1, player.pMeter ?? 0));
  const chevrons = 6;
  const filledChevrons = Math.floor(pMeter * chevrons + 0.001);
  const isMaxP = pMeter >= 0.99;
  const pFlash = isMaxP && Math.floor(tick / 6) % 2 === 0;

  const pmX = 50;
  const pmY = 19;
  for (let i = 0; i < chevrons; i++) {
    const lit = i < filledChevrons;
    const cx = pmX + i * 6;
    ctx.fillStyle = '#140c24';
    ctx.fillRect(cx - 1, pmY, 5, 7);
    ctx.fillStyle = lit ? (pFlash ? '#ffffff' : '#ffe04d') : '#383054';
    ctx.fillRect(cx, pmY + 1, 2, 1);
    ctx.fillRect(cx + 1, pmY + 2, 2, 1);
    ctx.fillRect(cx + 2, pmY + 3, 2, 1);
    ctx.fillRect(cx + 1, pmY + 4, 2, 1);
    ctx.fillRect(cx, pmY + 5, 2, 1);
  }
  // [P] Badge
  const badgeX = pmX + chevrons * 6 + 2;
  ctx.fillStyle = '#140c24';
  ctx.fillRect(badgeX - 1, pmY - 1, 13, 10);
  ctx.fillStyle = isMaxP ? (pFlash ? '#ff5757' : '#ffd23f') : '#2c2545';
  ctx.fillRect(badgeX, pmY, 11, 8);
  drawPixelText(ctx, 'P', badgeX + 3, pmY + 1, {
    color: isMaxP ? (pFlash ? '#ffffff' : '#1c1026') : '#756b9c',
    shadow: null,
  });

  // -------------------------------------------------------------------------
  // TOP-CENTER: Golden-Framed SMW Reserve Item Box + Dream Surge / Dizzy Pill
  // -------------------------------------------------------------------------
  const boxW = 28;
  const boxH = 26;
  const boxX = Math.floor((W - boxW) / 2);
  const boxY = 5;
  drawBezelPanel(ctx, boxX, boxY, boxW, boxH, '#f7be2b', 'rgba(16, 12, 34, 0.85)');
  // Inner subtle bevel
  ctx.fillStyle = '#a8640a';
  ctx.fillRect(boxX + 2, boxY + 2, boxW - 4, 1);
  ctx.fillRect(boxX + 2, boxY + 2, 1, boxH - 4);
  // Corner gold studs
  ctx.fillStyle = '#fff5a3';
  ctx.fillRect(boxX + 1, boxY + 1, 2, 2);
  ctx.fillRect(boxX + boxW - 3, boxY + 1, 2, 2);
  ctx.fillRect(boxX + 1, boxY + boxH - 3, 2, 2);
  ctx.fillRect(boxX + boxW - 3, boxY + boxH - 3, 2, 2);

  if (player.reserveItem) {
    const itemFrame = Math.floor(tick / 14) % 2;
    const itemImg = atlas.getItem(player.reserveItem, itemFrame);
    if (itemImg) {
      const ix = boxX + Math.floor((boxW - itemImg.width) / 2);
      const iy = boxY + Math.floor((boxH - itemImg.height) / 2);
      ctx.drawImage(itemImg, ix, iy);
      if (world?.colorblindMode && world.colorblindMode !== 'off') {
        drawColorblindItemBadge(ctx, player.reserveItem, boxX + 2, boxY + 2, boxW - 4, boxH - 4);
      }
    }
  }

  // Dream Surge & Dizzy Prism animated status pill badges right below Reserve Box!
  let pillY = boxY + boxH + 4;
  if (world?.dreamEffect && (world.dreamTimer ?? 0) > 0) {
    const ratio = (world.dreamTimer ?? 0) / Math.max(1, world.dreamDuration ?? 14);
    let label = '✦ MOONBOUNCE ✦';
    let col = '#7df9ff';
    let topCol = '#ffffff';
    if (world.dreamEffect === 'hyper') {
      label = '⚡ HYPER 2X ⚡';
      col = '#ffe459';
      topCol = '#ffffff';
    } else if (world.dreamEffect === 'chrono' || world.dreamEffect === 'elastic') {
      label = '◎ CHRONO DRIFT ◎';
      col = '#6ef4ff';
      topCol = '#f0dcff';
    }
    drawStatusPill(ctx, label, ratio, pillY, tick, col, topCol);
    pillY += 19;
  }

  if ((player.dizzyTimer ?? 0) > 0) {
    const ratio = (player.dizzyTimer ?? 0) / 6;
    drawStatusPill(ctx, '~ DIZZY ~', ratio, pillY, tick + 12, '#ff8fe6', '#c4fbff');
  }

  // -------------------------------------------------------------------------
  // TOP-RIGHT: Coins, Time, and Score (inset slightly so top-right ⚙ never overlaps)
  // -------------------------------------------------------------------------
  const narrow = W < 420;
  const rightInset = W < 340 ? 28 : narrow ? 48 : 64;
  const coinIconX = narrow ? Math.max(boxX + boxW + 6, W - rightInset - 92) : W - 202;
  const coinTextX = narrow ? coinIconX + 10 : W - 192;
  const timeLabelX = narrow ? W - rightInset - 48 : W - 146;
  const timeValX = narrow ? W - rightInset - 20 : W - 116;
  const scoreLabelX = narrow ? Math.max(boxX + boxW + 6, W - rightInset - 82) : W - 156;
  const scoreValX = W - rightInset;

  const coinIcon = atlas.getHudIcon('coin_mini');
  if (coinIcon) {
    ctx.drawImage(coinIcon, coinIconX, 7);
  }
  const coinStr = `×${String(Math.max(0, player.coins ?? 0)).padStart(2, '0')}`;
  drawPixelText(ctx, coinStr, coinTextX, 7, {
    color: '#ffe04d',
    topColor: '#fff8b0',
    outline: true,
  });

  // TIME
  const timeVal = Math.max(0, Math.ceil(world?.timeLeft ?? 0));
  const lowTime = timeVal > 0 && timeVal <= 60;
  const timeColor = lowTime && Math.floor(tick / 12) % 2 === 0 ? '#ff4d5e' : '#ffe04d';
  drawPixelText(ctx, 'TIME', timeLabelX, 7, {
    color: '#ffd23f',
    outline: true,
  });
  drawPixelText(ctx, String(timeVal).padStart(3, '0'), timeValX, 7, {
    color: timeColor,
    topColor: lowTime ? null : '#fff8c4',
    outline: true,
  });

  // SCORE
  const scoreStr = String(Math.max(0, Math.floor(player.score ?? 0))).padStart(7, '0');
  drawPixelText(ctx, 'SCORE', scoreLabelX, 19, {
    color: '#a3d9ff',
    outline: true,
  });
  drawPixelText(ctx, scoreStr, scoreValX, 19, {
    color: '#ffffff',
    outline: true,
    align: 'right',
  });

  // -------------------------------------------------------------------------
  // BOTTOM-CENTER: Boss HP Bar (King Clackback / Prism King Clackback)
  // -------------------------------------------------------------------------
  const boss = findActiveBoss(world, player, enemiesArg);
  if (boss) {
    const isPrismBoss = Boolean(boss.props?.prism);
    const barW = Math.min(W - 16, isPrismBoss ? 222 : 196);
    const barH = 22;
    const bx = Math.floor((W - barW) / 2);
    const by = H - barH - 8;
    const borderCol = isPrismBoss
      ? RAINBOW_STEPS[Math.floor(tick / 6) % RAINBOW_STEPS.length]
      : '#ffd23f';
    drawBezelPanel(ctx, bx, by, barW, barH, borderCol, 'rgba(22, 10, 32, 0.9)');

    const crown = atlas.getHudIcon('crown');
    if (crown) {
      ctx.drawImage(crown, bx + 6, by + 4);
    }
    drawPixelText(ctx, isPrismBoss ? 'PRISM KING CLACKBACK' : 'KING CLACKBACK', bx + 20, by + 4, {
      color: isPrismBoss ? '#ff7af0' : '#ffd23f',
      topColor: isPrismBoss ? '#9cfaff' : '#fff5b0',
      outline: true,
    });

    const maxHp = Math.max(1, boss.maxHp ?? (isPrismBoss ? 4 : 3));
    const hp = Math.max(0, boss.hp ?? 0);
    const segGap = 3;
    const meterX = bx + 8;
    const meterY = by + 13;
    const meterW = barW - 16;
    const segW = Math.floor((meterW - (maxHp - 1) * segGap) / maxHp);

    for (let i = 0; i < maxHp; i++) {
      const sx = meterX + i * (segW + segGap);
      ctx.fillStyle = '#140818';
      ctx.fillRect(sx - 1, meterY - 1, segW + 2, 7);
      if (i < hp) {
        const flash = (boss.invulnTimer ?? 0) > 0 && Math.floor(tick / 3) % 2 === 0;
        if (isPrismBoss) {
          const prismCol = RAINBOW_STEPS[(i + Math.floor(tick / 8)) % RAINBOW_STEPS.length];
          ctx.fillStyle = flash ? '#ffffff' : prismCol;
          ctx.fillRect(sx, meterY, segW, 5);
          ctx.fillStyle = flash ? '#fff8cc' : '#ffffff';
          ctx.fillRect(sx, meterY, segW, 2);
        } else {
          ctx.fillStyle = flash ? '#ffffff' : '#e6293d';
          ctx.fillRect(sx, meterY, segW, 5);
          ctx.fillStyle = flash ? '#fff8cc' : '#ff7a6b';
          ctx.fillRect(sx, meterY, segW, 2);
        }
      } else {
        ctx.fillStyle = '#381e30';
        ctx.fillRect(sx, meterY, segW, 5);
      }
    }
  }

  ctx.restore();
}
