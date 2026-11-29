import {
  TILE_SIZE,
  TILES,
  SOLID_TILES,
  ONEWAY_TILES,
  POWER_STATES,
  DREAM_EFFECTS,
  SPEED_PRESETS,
  DEFAULT_SPEED_INDEX,
} from './constants.js';
import { damagePlayer } from './player.js';

const BUMP_DURATION = 0.16;
const TURN_BLOCK_SPIN_TIME = 3.5;
const DREAM_CYCLE = [
  DREAM_EFFECTS.MOONBOUNCE,
  DREAM_EFFECTS.HYPER,
  DREAM_EFFECTS.CHRONO,
];
const RAINBOW_COLORS = ['#ff5cf0', '#5cf0ff', '#ffe85c', '#66ff99', '#ff7b54', '#b47cff'];

let nextItemId = 1;

export function getScoreMultiplier(world) {
  const speedMult = Number.isFinite(world?.speedScoreMult) ? world.speedScoreMult : 1;
  const dreamMult = world?.dreamEffect === DREAM_EFFECTS.HYPER ? 2 : 1;
  return speedMult * dreamMult;
}

export function createWorld(levelDef) {
  const srcTiles = Array.isArray(levelDef?.tiles) ? levelDef.tiles : [];
  const tiles = srcTiles.map((row) => row.slice());
  const tileHeight = tiles.length || levelDef?.height || 17;
  const tileWidth = (tiles[0] ? tiles[0].length : levelDef?.width) || 150;

  let totalMedallions = 0;
  for (let r = 0; r < tiles.length; r++) {
    for (let c = 0; c < tiles[r].length; c++) {
      if (tiles[r][c] === TILES.MEDALLION) totalMedallions++;
    }
  }

  const platforms = (levelDef?.platforms || []).map((p) => {
    const startX = p.x ?? 0;
    const startY = p.y ?? 0;
    return {
      x: startX,
      y: startY,
      prevX: startX,
      prevY: startY,
      dx: 0,
      dy: 0,
      startX,
      startY,
      w: p.w ?? 48,
      h: p.h ?? 12,
      vx: p.vx ?? 0,
      vy: p.vy ?? 0,
      rangeX: p.rangeX ?? 0,
      rangeY: p.rangeY ?? 0,
      phase: p.phase ?? 0,
      phaseY: p.phaseY ?? p.phase ?? 0,
    };
  });

  let bossArena = null;
  if (
    levelDef?.bossArena &&
    Number.isFinite(levelDef.bossArena.left) &&
    Number.isFinite(levelDef.bossArena.right)
  ) {
    bossArena = {
      left: levelDef.bossArena.left,
      right: levelDef.bossArena.right,
    };
  } else if (Array.isArray(levelDef?.enemies)) {
    const bossDef = levelDef.enemies.find(
      (e) =>
        e &&
        e.type === 'king_clackback' &&
        Number.isFinite(e.props?.arenaLeft) &&
        Number.isFinite(e.props?.arenaRight),
    );
    if (bossDef) {
      bossArena = {
        left: bossDef.props.arenaLeft,
        right: bossDef.props.arenaRight,
      };
    }
  }
  const bossRequired = Boolean(levelDef?.isBossStage || bossArena);

  return {
    level: levelDef,
    id: levelDef?.id ?? 1,
    code: levelDef?.code ?? '1-1',
    name: levelDef?.name ?? '',
    theme: levelDef?.theme ?? 'meadow',
    tiles,
    tileWidth,
    tileHeight,
    widthPx: tileWidth * TILE_SIZE,
    heightPx: tileHeight * TILE_SIZE,
    spawn: levelDef?.spawn
      ? { x: levelDef.spawn.x, y: levelDef.spawn.y }
      : { x: 2 * TILE_SIZE, y: (tileHeight - 2) * TILE_SIZE },
    checkpoint: levelDef?.checkpoint ? { x: levelDef.checkpoint.x, y: levelDef.checkpoint.y } : null,
    goal: levelDef?.goal ? { x: levelDef.goal.x, y: levelDef.goal.y } : null,
    bossArena,
    bossRequired,
    bossArenaLocked: false,
    bossDefeated: false,
    decor: (levelDef?.decor || []).map((d) => ({ ...d })),
    platforms,
    bumpedBlocks: [],
    spinningBlocks: new Map(),
    items: [],
    particles: [],
    scorePopups: [],
    sparks: [],
    projectiles: [],
    dreamEffect: DREAM_EFFECTS.NONE,
    dreamTimer: 0,
    dreamDuration: 14,
    dreamCycleIndex: 0,
    hitStopTimer: 0,
    trippyFxEnabled: true,
    speedPreset: SPEED_PRESETS[DEFAULT_SPEED_INDEX],
    speedScoreMult: SPEED_PRESETS[DEFAULT_SPEED_INDEX].scoreMult,
    checkpointReached: false,
    goalReached: false,
    goalHitOrb: false,
    goalImpactY: null,
    goalFlashTimer: 0,
    goalBarY: 0.5,
    goalBarDir: 1,
    goalBonus: 0,
    medallionsCollected: new Set(),
    totalMedallions,
    timeLeft: levelDef?.timeLimit ?? 300,
    tick: 0,
    cameraShake: 0,
    _enemies: null,
  };
}

export function getTile(world, col, row) {
  if (!world || row < 0 || row >= world.tileHeight || col < 0 || col >= world.tileWidth) {
    return TILES.EMPTY;
  }
  return world.tiles[row][col];
}

export function setTile(world, col, row, id) {
  if (!world || row < 0 || row >= world.tileHeight || col < 0 || col >= world.tileWidth) {
    return;
  }
  world.tiles[row][col] = id;
}

export function isSpinningBlock(world, col, row) {
  return Boolean(world?.spinningBlocks?.has(`${col},${row}`));
}

export function isSolidTile(world, col, row) {
  if (!world || row < 0 || row >= world.tileHeight || col < 0 || col >= world.tileWidth) {
    return false;
  }
  const id = world.tiles[row][col];
  if (id === TILES.TURN_BLOCK && world.spinningBlocks.has(`${col},${row}`)) {
    return false;
  }
  return SOLID_TILES.has(id);
}

export function isOneWayTile(world, col, row) {
  const id = getTile(world, col, row);
  return ONEWAY_TILES.has(id);
}

export function spawnParticle(world, p) {
  if (!world || !p) return;
  const maxLife = p.maxLife ?? p.life ?? 0.5;
  world.particles.push({
    x: p.x ?? 0,
    y: p.y ?? 0,
    vx: p.vx ?? 0,
    vy: p.vy ?? 0,
    life: p.life ?? maxLife,
    maxLife,
    color: p.color ?? '#fff5c0',
    size: p.size ?? 3,
    gravity: p.gravity ?? 0,
    type: p.type ?? 'dot',
    rotation: p.rotation ?? 0,
    vrot: p.vrot ?? 0,
  });
}

export function spawnScorePopup(world, x, y, text, color = '#ffffff') {
  if (!world) return;
  world.scorePopups.push({
    x,
    y,
    vy: -36,
    text: String(text),
    life: 0.85,
    maxLife: 0.85,
    color,
  });
}

export function spawnSpark(world, spark) {
  if (!world || !spark) return;
  const life = spark.life ?? 3.2;
  world.sparks.push({
    x: spark.x ?? 0,
    y: spark.y ?? 0,
    vx: spark.vx ?? 120,
    vy: spark.vy ?? 0,
    w: spark.w ?? 8,
    h: spark.h ?? 8,
    gravity: spark.gravity ?? 680,
    bounceVy: spark.bounceVy ?? 0,
    prism: Boolean(spark.prism),
    life,
    maxLife: life,
    age: 0,
  });
}

export function triggerDreamSurge(world, player, audio, forcedEffect) {
  if (!world) return null;

  let effect;
  if (
    forcedEffect === DREAM_EFFECTS.MOONBOUNCE ||
    forcedEffect === DREAM_EFFECTS.HYPER ||
    forcedEffect === DREAM_EFFECTS.ELASTIC
  ) {
    effect = forcedEffect;
  } else {
    effect = DREAM_CYCLE[world.dreamCycleIndex % DREAM_CYCLE.length];
    world.dreamCycleIndex += 1;
  }

  world.dreamEffect = effect;
  world.dreamTimer = world.dreamDuration || 14;

  const cx = player ? player.x + (player.w ?? 12) / 2 : 120;
  const cy = player ? player.y + (player.h ?? 18) / 2 : 120;

  if (player) {
    const speedMult = Number.isFinite(world?.speedScoreMult) ? world.speedScoreMult : 1;
    player.score = (player.score ?? 0) + Math.round(500 * speedMult);
  }

  let label = 'MOONBOUNCE!';
  let popupColor = '#78f0ff';
  if (effect === DREAM_EFFECTS.HYPER) {
    label = 'HYPER PULSE!';
    popupColor = '#ff6bf0';
  } else if (effect === DREAM_EFFECTS.CHRONO) {
    label = 'CHRONO DRIFT!';
    popupColor = '#5cf0ff';
  }

  spawnScorePopup(world, cx, cy - 16, label, popupColor);

  for (let i = 0; i < 18; i++) {
    const a = (Math.PI * 2 * i) / 18;
    const spd = 65 + (i % 3) * 38;
    spawnParticle(world, {
      x: cx,
      y: cy,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd - 20,
      life: 0.65,
      color: RAINBOW_COLORS[i % RAINBOW_COLORS.length],
      size: i % 2 === 0 ? 4 : 3,
      gravity: 110,
      type: 'star',
    });
  }

  world.cameraShake = Math.max(world.cameraShake, 3);
  audio?.playSfx?.('prismBloom');
  return effect;
}

export function awardOneUp(world, player, x, y, audio) {
  if (player) {
    player.lives = (player.lives ?? 0) + 1;
  }
  spawnScorePopup(world, x, y, '1-UP', '#55ff88');
  for (let i = 0; i < 8; i++) {
    const angle = (Math.PI * 2 * i) / 8;
    spawnParticle(world, {
      x,
      y,
      vx: Math.cos(angle) * 65,
      vy: Math.sin(angle) * 65 - 30,
      life: 0.45,
      color: i % 2 === 0 ? '#55ff88' : '#fff5a0',
      size: 3,
      gravity: 160,
      type: 'sparkle',
    });
  }
  audio?.playSfx?.('oneUp');
}

export function awardCoin(world, player, x, y, audio) {
  const mult = getScoreMultiplier(world);
  if (player) {
    player.coins = (player.coins ?? 0) + 1;
    player.score = (player.score ?? 0) + Math.round(100 * mult);
    if (player.coins >= 100) {
      player.coins -= 100;
      awardOneUp(world, player, x, y - 10, audio);
      return;
    }
  }
  audio?.playSfx?.('coin');
}

function addBumpVisual(world, col, row) {
  const existing = world.bumpedBlocks.find((b) => b.col === col && b.row === row);
  if (existing) {
    existing.timer = 0;
    existing.offsetY = 0;
  } else {
    world.bumpedBlocks.push({
      col,
      row,
      timer: 0,
      duration: BUMP_DURATION,
      offsetY: 0,
    });
  }
}

function spawnEmergingItem(world, type, col, row) {
  const x = col * TILE_SIZE + 1;
  const startY = row * TILE_SIZE;
  const targetY = (row - 1) * TILE_SIZE + 2;
  world.items.push({
    id: nextItemId++,
    type,
    x,
    y: startY,
    w: 14,
    h: 14,
    vx: 0,
    vy: 0,
    emerging: true,
    targetY,
    fromReserve: false,
    age: 0,
    baseX: x,
    collected: false,
  });
}

export function dropReserveItem(world, player, audio) {
  if (!world || !player || !player.reserveItem) return false;
  const type = player.reserveItem;
  player.reserveItem = null;
  const dropX = Math.max(16, Math.min(world.widthPx - 30, player.x + (player.w ?? 12) / 2 - 7));
  const dropY = Math.max(8, player.y - 110);
  world.items.push({
    id: nextItemId++,
    type,
    x: dropX,
    y: dropY,
    w: 14,
    h: 14,
    vx: 0,
    vy: 72,
    emerging: false,
    targetY: dropY,
    fromReserve: true,
    age: 0,
    baseX: dropX,
    collected: false,
  });
  audio?.playSfx?.('reserve');
  return true;
}

function hitEntitiesAboveBlock(world, col, row, player, audio, enemies) {
  const tileLeft = col * TILE_SIZE - 2;
  const tileRight = (col + 1) * TILE_SIZE + 2;
  const tileTop = row * TILE_SIZE;

  for (const item of world.items) {
    if (item.collected || item.emerging || item.fromReserve) continue;
    const itemBottom = item.y + item.h;
    if (
      item.x + item.w > tileLeft &&
      item.x < tileRight &&
      itemBottom >= tileTop - 6 &&
      itemBottom <= tileTop + 4
    ) {
      item.vy = -190;
      if (item.vx !== 0) item.vx = -item.vx;
    }
  }

  const list = enemies || world._enemies;
  if (!Array.isArray(list)) return;

  const mult = getScoreMultiplier(world);
  const tileCenterX = col * TILE_SIZE + TILE_SIZE / 2;
  for (const enemy of list) {
    if (!enemy || !enemy.alive) continue;
    if (
      enemy.type === 'snapbulb' ||
      enemy.type === 'king_clackback' ||
      enemy.type === 'fuzzmote'
    ) {
      continue;
    }
    if (enemy.state === 'carried') continue;

    const enemyBottom = enemy.y + enemy.h;
    const horizOverlap = enemy.x + enemy.w > tileLeft && enemy.x < tileRight;
    const standingOnBlock = enemyBottom >= tileTop - 6 && enemyBottom <= tileTop + 5;

    if (horizOverlap && standingOnBlock) {
      const dir = enemy.x + enemy.w / 2 < tileCenterX ? -1 : 1;
      enemy.alive = false;
      enemy.state = 'flipped';
      enemy.vx = dir * 68;
      enemy.vy = -230;
      const pts = 100 * mult;
      if (player) {
        player.score = (player.score ?? 0) + pts;
      }
      spawnScorePopup(world, enemy.x + enemy.w / 2, enemy.y, String(pts));
      audio?.playSfx?.('stomp', { combo: 0 });
    }
  }
}

export function bumpBlock(world, col, row, player, audio, enemies) {
  const tile = getTile(world, col, row);
  if (tile === TILES.EMPTY) return false;

  const cx = col * TILE_SIZE + TILE_SIZE / 2;
  const topY = row * TILE_SIZE;
  const mult = getScoreMultiplier(world);

  if (tile === TILES.USED) {
    audio?.playSfx?.('bump');
    return false;
  }

  hitEntitiesAboveBlock(world, col, row, player, audio, enemies);

  if (tile === TILES.Q_COIN) {
    setTile(world, col, row, TILES.USED);
    addBumpVisual(world, col, row);
    awardCoin(world, player, cx, topY - 8, audio);
    spawnParticle(world, {
      x: cx,
      y: topY - 4,
      vx: 0,
      vy: -225,
      life: 0.42,
      color: '#ffd84d',
      size: 6,
      gravity: 780,
      type: 'coinPop',
    });
    spawnScorePopup(
      world,
      cx,
      topY - 12,
      String(Math.round(100 * mult)),
      mult > 1 ? '#ff77ff' : '#ffffff',
    );
    return true;
  }

  if (tile === TILES.Q_POWER) {
    setTile(world, col, row, TILES.USED);
    addBumpVisual(world, col, row);
    const power = player?.power ?? POWER_STATES.SMALL;
    let itemType = 'sunberry';
    if (power === POWER_STATES.SUPER || power === POWER_STATES.BREEZE) {
      itemType = 'solar_bloom';
    } else if (power === POWER_STATES.SOLAR) {
      itemType = 'windleaf';
    }
    spawnEmergingItem(world, itemType, col, row);
    audio?.playSfx?.('powerupAppear');
    return true;
  }

  if (tile === TILES.Q_1UP) {
    setTile(world, col, row, TILES.USED);
    addBumpVisual(world, col, row);
    spawnEmergingItem(world, 'oneup', col, row);
    audio?.playSfx?.('powerupAppear');
    return true;
  }

  if (tile === TILES.BRICK) {
    if (player && (player.power ?? POWER_STATES.SMALL) > POWER_STATES.SMALL) {
      setTile(world, col, row, TILES.EMPTY);
      const debris = [
        { vx: -88, vy: -245, vrot: -10 },
        { vx: 88, vy: -245, vrot: 10 },
        { vx: -58, vy: -175, vrot: -8 },
        { vx: 58, vy: -175, vrot: 8 },
      ];
      for (const d of debris) {
        spawnParticle(world, {
          x: cx + Math.sign(d.vx) * 3,
          y: topY + 8,
          vx: d.vx,
          vy: d.vy,
          life: 0.8,
          color:
            world.theme === 'vortex'
              ? '#b47cff'
              : world.theme === 'ruins'
                ? '#8c7a9b'
                : '#c86432',
          size: 5,
          gravity: 900,
          type: 'brick',
          vrot: d.vrot,
        });
      }
      player.score = (player.score ?? 0) + Math.round(50 * mult);
      world.cameraShake = Math.max(world.cameraShake, 2.5);
      audio?.playSfx?.('break');
    } else {
      addBumpVisual(world, col, row);
      audio?.playSfx?.('bump');
    }
    return true;
  }

  if (tile === TILES.TURN_BLOCK) {
    world.spinningBlocks.set(`${col},${row}`, {
      col,
      row,
      timer: TURN_BLOCK_SPIN_TIME,
      duration: TURN_BLOCK_SPIN_TIME,
    });
    addBumpVisual(world, col, row);
    audio?.playSfx?.('bump');
    return true;
  }

  if (tile === TILES.BOUNCE) {
    addBumpVisual(world, col, row);
    return true;
  }

  audio?.playSfx?.('bump');
  return false;
}

function updatePlatforms(world, dt) {
  for (const p of world.platforms) {
    p.prevX = p.x;
    p.prevY = p.y;

    if (p.rangeX > 0) {
      const speedX = Math.abs(p.vx) || 48;
      const dirX = p.vx < 0 ? -1 : 1;
      p.phase += dt * (speedX / Math.max(1, p.rangeX * 0.5));
      p.x = p.startX + dirX * 0.5 * (1 - Math.cos(p.phase)) * p.rangeX;
    } else if (p.vx !== 0) {
      p.x += p.vx * dt;
    }

    if (p.rangeY > 0) {
      const speedY = Math.abs(p.vy) || 40;
      const dirY = p.vy < 0 ? -1 : 1;
      p.phaseY += dt * (speedY / Math.max(1, p.rangeY * 0.5));
      p.y = p.startY + dirY * 0.5 * (1 - Math.cos(p.phaseY)) * p.rangeY;
    } else if (p.vy !== 0) {
      p.y += p.vy * dt;
    }

    p.dx = p.x - p.prevX;
    p.dy = p.y - p.prevY;
  }
}

function resolveItemTileCollisions(world, item, dt) {
  item.x += item.vx * dt;
  const topRow = Math.floor((item.y + 1) / TILE_SIZE);
  const bottomRow = Math.floor((item.y + item.h - 1) / TILE_SIZE);

  if (item.vx > 0) {
    const rightCol = Math.floor((item.x + item.w) / TILE_SIZE);
    for (let r = topRow; r <= bottomRow; r++) {
      if (isSolidTile(world, rightCol, r)) {
        item.x = rightCol * TILE_SIZE - item.w - 0.01;
        item.vx = -Math.abs(item.vx);
        break;
      }
    }
  } else if (item.vx < 0) {
    const leftCol = Math.floor(item.x / TILE_SIZE);
    for (let r = topRow; r <= bottomRow; r++) {
      if (isSolidTile(world, leftCol, r)) {
        item.x = (leftCol + 1) * TILE_SIZE + 0.01;
        item.vx = Math.abs(item.vx);
        break;
      }
    }
  }

  if (item.x < 0) {
    item.x = 0;
    item.vx = Math.abs(item.vx);
  } else if (item.x + item.w > world.widthPx) {
    item.x = world.widthPx - item.w;
    item.vx = -Math.abs(item.vx);
  }

  const prevBottom = item.y + item.h;
  item.vy = Math.min(item.vy + 780 * dt, 340);
  item.y += item.vy * dt;

  const leftCol = Math.floor((item.x + 1) / TILE_SIZE);
  const rightCol = Math.floor((item.x + item.w - 1) / TILE_SIZE);

  if (item.vy >= 0) {
    const footRow = Math.floor((item.y + item.h) / TILE_SIZE);
    for (let c = leftCol; c <= rightCol; c++) {
      const solid = isSolidTile(world, c, footRow);
      const oneWay = isOneWayTile(world, c, footRow) && prevBottom <= footRow * TILE_SIZE + 4;
      if (solid || oneWay) {
        item.y = footRow * TILE_SIZE - item.h;
        item.vy = 0;
        break;
      }
    }
  } else {
    const headRow = Math.floor(item.y / TILE_SIZE);
    for (let c = leftCol; c <= rightCol; c++) {
      if (isSolidTile(world, c, headRow)) {
        item.y = (headRow + 1) * TILE_SIZE;
        item.vy = 0;
        break;
      }
    }
  }
}

function collectPowerupItem(world, item, player, audio) {
  item.collected = true;
  const cx = item.x + item.w / 2;
  const cy = item.y;
  const mult = getScoreMultiplier(world);

  if (item.type === 'oneup') {
    awardOneUp(world, player, cx, cy, audio);
    return;
  }

  const pts = Math.round(1000 * mult);
  player.score = (player.score ?? 0) + pts;
  spawnScorePopup(world, cx, cy - 6, String(pts), '#ffe878');

  for (let i = 0; i < 10; i++) {
    const angle = (Math.PI * 2 * i) / 10;
    spawnParticle(world, {
      x: cx,
      y: item.y + item.h / 2,
      vx: Math.cos(angle) * 75,
      vy: Math.sin(angle) * 75 - 20,
      life: 0.45,
      color:
        item.type === 'windleaf'
          ? '#58f0a0'
          : item.type === 'solar_bloom'
            ? '#ffd83d'
            : '#ff7b54',
      size: 3,
      gravity: 140,
      type: 'sparkle',
    });
  }

  const growToTall = () => {
    const targetH = 26;
    if (player.h < targetH) {
      player.y -= targetH - player.h;
      player.h = targetH;
    }
  };

  if (item.type === 'sunberry') {
    if (player.power === POWER_STATES.SMALL) {
      player.power = POWER_STATES.SUPER;
      growToTall();
      audio?.playSfx?.('powerup');
    } else {
      if (player.reserveItem !== 'windleaf' && player.reserveItem !== 'solar_bloom') {
        player.reserveItem = 'sunberry';
      }
      audio?.playSfx?.('reserve');
    }
  } else if (item.type === 'windleaf') {
    if (player.power === POWER_STATES.SMALL) {
      player.power = POWER_STATES.BREEZE;
      growToTall();
      audio?.playSfx?.('powerup');
    } else if (player.power === POWER_STATES.SUPER) {
      player.power = POWER_STATES.BREEZE;
      growToTall();
      if (player.reserveItem !== 'windleaf' && player.reserveItem !== 'solar_bloom') {
        player.reserveItem = 'sunberry';
      }
      audio?.playSfx?.('powerup');
    } else if (player.power === POWER_STATES.SOLAR) {
      player.power = POWER_STATES.BREEZE;
      growToTall();
      player.reserveItem = 'solar_bloom';
      audio?.playSfx?.('powerup');
    } else {
      player.reserveItem = 'windleaf';
      audio?.playSfx?.('reserve');
    }
  } else if (item.type === 'solar_bloom') {
    if (player.power === POWER_STATES.SMALL) {
      player.power = POWER_STATES.SOLAR;
      growToTall();
      audio?.playSfx?.('powerup');
    } else if (player.power === POWER_STATES.SUPER) {
      player.power = POWER_STATES.SOLAR;
      growToTall();
      if (player.reserveItem !== 'windleaf' && player.reserveItem !== 'solar_bloom') {
        player.reserveItem = 'sunberry';
      }
      audio?.playSfx?.('powerup');
    } else if (player.power === POWER_STATES.BREEZE) {
      player.power = POWER_STATES.SOLAR;
      growToTall();
      player.reserveItem = 'windleaf';
      audio?.playSfx?.('powerup');
    } else {
      player.reserveItem = 'solar_bloom';
      audio?.playSfx?.('reserve');
    }
  }
}

function updateItems(world, dt, player, audio) {
  for (let i = world.items.length - 1; i >= 0; i--) {
    const item = world.items[i];
    if (item.collected) {
      world.items.splice(i, 1);
      continue;
    }

    item.age += dt;

    if (item.emerging) {
      item.y -= 44 * dt;
      if (item.y <= item.targetY) {
        item.y = item.targetY;
        item.emerging = false;
        item.age = 0;
        item.baseX = item.x;
        if (item.type === 'sunberry') {
          item.vx = 54;
          item.vy = 0;
        } else if (item.type === 'oneup') {
          item.vx = 78;
          item.vy = 0;
        } else if (item.type === 'windleaf') {
          item.vx = 0;
          item.vy = -52;
        } else if (item.type === 'solar_bloom') {
          item.vx = 0;
          item.vy = 0;
        }
      }
    } else if (item.fromReserve) {
      item.y += item.vy * dt;
    } else if (item.type === 'windleaf') {
      item.vy = Math.min(item.vy + 180 * dt, 34);
      item.y += item.vy * dt;
      item.x = item.baseX + Math.sin(item.age * 4.2) * 20;
    } else if (item.type === 'solar_bloom') {
      // Gently hovers & glows atop its ? block like a crystal sun-flower
      item.y = item.targetY + Math.sin(item.age * 3.8) * 1.5;
    } else {
      resolveItemTileCollisions(world, item, dt);
    }

    if (
      player &&
      player.alive &&
      !player.dead &&
      (!item.emerging || item.y <= item.targetY + 8)
    ) {
      const overlap =
        player.x < item.x + item.w &&
        player.x + player.w > item.x &&
        player.y < item.y + item.h &&
        player.y + player.h > item.y;
      if (overlap) {
        collectPowerupItem(world, item, player, audio);
        world.items.splice(i, 1);
        continue;
      }
    }

    if (item.y > world.heightPx + 48) {
      world.items.splice(i, 1);
    }
  }
}

function updateSparks(world, dt, player, audio) {
  for (let i = world.sparks.length - 1; i >= 0; i--) {
    const s = world.sparks[i];
    s.life -= dt;
    s.age += dt;
    if (s.life <= 0) {
      world.sparks.splice(i, 1);
      continue;
    }

    // Horizontal motion + wall check (clear on solid wall)
    s.x += s.vx * dt;
    if (s.x < 0 || s.x + s.w > world.widthPx) {
      world.sparks.splice(i, 1);
      continue;
    }

    const midRow = Math.floor((s.y + s.h * 0.5) / TILE_SIZE);
    const checkCol = s.vx >= 0
      ? Math.floor((s.x + s.w) / TILE_SIZE)
      : Math.floor(s.x / TILE_SIZE);

    if (isSolidTile(world, checkCol, midRow)) {
      for (let k = 0; k < 4; k++) {
        spawnParticle(world, {
          x: s.x + s.w / 2,
          y: s.y + s.h / 2,
          vx: -Math.sign(s.vx) * (30 + k * 15),
          vy: -30 - k * 12,
          life: 0.22,
          color: s.prism ? RAINBOW_COLORS[k % RAINBOW_COLORS.length] : '#ff9944',
          size: 2,
          type: 'sparkle',
        });
      }
      world.sparks.splice(i, 1);
      continue;
    }

    // Vertical gravity + floor slide / bounce
    const prevBottom = s.y + s.h;
    s.vy = Math.min(s.vy + s.gravity * dt, 360);
    s.y += s.vy * dt;

    if (s.y > world.heightPx + 32) {
      world.sparks.splice(i, 1);
      continue;
    }

    if (s.vy >= 0) {
      const footRow = Math.floor((s.y + s.h) / TILE_SIZE);
      const col = Math.floor((s.x + s.w / 2) / TILE_SIZE);
      const solid = isSolidTile(world, col, footRow);
      const oneWay = isOneWayTile(world, col, footRow) && prevBottom <= footRow * TILE_SIZE + 5;
      if (solid || oneWay) {
        s.y = footRow * TILE_SIZE - s.h;
        s.vy = s.bounceVy < 0 ? s.bounceVy : 0;
      }
    }

    // Occasional spark trail
    if (world.tick % 4 === 0) {
      spawnParticle(world, {
        x: s.x + s.w / 2,
        y: s.y + s.h / 2,
        vx: -s.vx * 0.15,
        vy: -12,
        life: 0.18,
        color: s.prism
          ? RAINBOW_COLORS[(world.tick + i) % RAINBOW_COLORS.length]
          : '#ffbe4d',
        size: 2,
        type: 'sparkle',
      });
    }

    // Hurt player on touch
    if (player && player.alive && !player.dead && !player.victory) {
      const overlap =
        player.x < s.x + s.w - 1 &&
        player.x + player.w > s.x + 1 &&
        player.y < s.y + s.h - 1 &&
        player.y + player.h > s.y + 1;
      if (overlap) {
        damagePlayer(player, world, audio);
        world.sparks.splice(i, 1);
      }
    }
  }
}

function updateDreamAmbient(world, dt, player, audio) {
  if (world.dreamTimer > 0) {
    world.dreamTimer = Math.max(0, world.dreamTimer - dt);
    if (world.dreamTimer === 0) {
      world.dreamEffect = DREAM_EFFECTS.NONE;
    }
  }

  if (!world.dreamEffect || !player || !player.alive || player.dead) return;

  if (world.dreamEffect === DREAM_EFFECTS.HYPER) {
    // Gently attract nearby TILES.COIN within ~3.5 tiles (56px) of Kip
    const px = player.x + player.w / 2;
    const py = player.y + player.h / 2;
    const minC = Math.max(0, Math.floor((px - 56) / TILE_SIZE));
    const maxC = Math.min(world.tileWidth - 1, Math.floor((px + 56) / TILE_SIZE));
    const minR = Math.max(0, Math.floor((py - 56) / TILE_SIZE));
    const maxR = Math.min(world.tileHeight - 1, Math.floor((py + 56) / TILE_SIZE));

    for (let r = minR; r <= maxR; r++) {
      for (let c = minC; c <= maxC; c++) {
        if (world.tiles[r][c] === TILES.COIN) {
          const cx = c * TILE_SIZE + 8;
          const cy = r * TILE_SIZE + 8;
          const dist = Math.hypot(px - cx, py - cy);
          if (dist <= 52) {
            setTile(world, c, r, TILES.EMPTY);
            awardCoin(world, player, cx, cy, audio);
            spawnScorePopup(world, cx, cy - 6, String(Math.round(100 * getScoreMultiplier(world))), '#ff77ff');
            spawnParticle(world, {
              x: cx,
              y: cy,
              vx: (px - cx) * 4,
              vy: (py - cy) * 4,
              life: 0.25,
              color: '#ffe85c',
              size: 3,
              type: 'sparkle',
            });
          }
        }
      }
    }

    if (world.tick % 6 === 0) {
      spawnParticle(world, {
        x: px + (Math.random() - 0.5) * 18,
        y: py + (Math.random() - 0.5) * 20,
        vx: -player.vx * 0.25,
        vy: -18,
        life: 0.28,
        color: RAINBOW_COLORS[world.tick % RAINBOW_COLORS.length],
        size: 2,
        type: 'sparkle',
      });
    }
  } else if (world.dreamEffect === DREAM_EFFECTS.MOONBOUNCE) {
    if (world.tick % 7 === 0) {
      spawnParticle(world, {
        x: player.x + player.w / 2 + (Math.random() - 0.5) * 32,
        y: player.y + player.h,
        vx: (Math.random() - 0.5) * 18,
        vy: -36 - Math.random() * 24,
        life: 0.5,
        color: world.tick % 14 === 0 ? '#78f0ff' : '#e8c4ff',
        size: 2,
        type: 'sparkle',
      });
    }
  }
}

export function spawnSolarSplitSparks(world, x, y, dir = 1) {
  if (!world || !Array.isArray(world.projectiles)) return;
  const dirs = [
    { vx: dir * 185, vy: -135 },
    { vx: -dir * 135, vy: -155 },
  ];
  for (let i = 0; i < dirs.length; i++) {
    world.projectiles.push({
      type: 'solar_bolt',
      isSplit: true,
      x: x - 3,
      y: y - 3,
      w: 6,
      h: 6,
      vx: dirs[i].vx,
      vy: dirs[i].vy,
      bouncesLeft: 0,
      life: 0.3,
      age: 0,
    });
  }
}

export function spawnSolarBolt(world, player, audio) {
  if (!world || !player) return false;
  if (!Array.isArray(world.projectiles)) world.projectiles = [];
  const activePrimary = world.projectiles.filter((p) => !p.isSplit).length;
  if (activePrimary >= 2) return false;

  const dir = player.facing >= 0 ? 1 : -1;
  const startX = dir > 0 ? player.x + player.w + 1 : player.x - 9;
  const startY = player.y + Math.floor(player.h * 0.35);

  world.projectiles.push({
    type: 'solar_bolt',
    isSplit: false,
    x: startX,
    y: startY,
    w: 8,
    h: 8,
    vx: dir * 265 + (player.vx || 0) * 0.25,
    vy: -40,
    bouncesLeft: 2,
    life: 2.2,
    age: 0,
  });

  for (let i = 0; i < 5; i++) {
    spawnParticle(world, {
      x: startX + 4,
      y: startY + 4,
      vx: dir * (40 + i * 24),
      vy: (Math.random() - 0.5) * 60,
      life: 0.2,
      color: i % 2 === 0 ? '#ffe85c' : '#5cf0ff',
      size: 2,
      type: 'sparkle',
    });
  }
  audio?.playSfx?.('solarShot');
  return true;
}

function updateProjectiles(world, dt) {
  if (!Array.isArray(world.projectiles)) return;
  for (let i = world.projectiles.length - 1; i >= 0; i--) {
    const p = world.projectiles[i];
    p.life -= dt;
    p.age += dt;
    if (p.life <= 0) {
      world.projectiles.splice(i, 1);
      continue;
    }

    p.x += p.vx * dt;
    if (p.x < 0 || p.x + p.w > world.widthPx) {
      world.projectiles.splice(i, 1);
      continue;
    }

    // Horizontal solid tile collision -> burst + split into 2 prism sparks!
    const midRow = Math.floor((p.y + p.h * 0.5) / TILE_SIZE);
    const hitCol = p.vx >= 0 ? Math.floor((p.x + p.w) / TILE_SIZE) : Math.floor(p.x / TILE_SIZE);
    if (isSolidTile(world, hitCol, midRow)) {
      const cx = p.x + p.w / 2;
      const cy = p.y + p.h / 2;
      for (let k = 0; k < 6; k++) {
        const a = (Math.PI * 2 * k) / 6;
        spawnParticle(world, {
          x: cx,
          y: cy,
          vx: Math.cos(a) * 70,
          vy: Math.sin(a) * 70,
          life: 0.24,
          color: k % 2 === 0 ? '#ffd83d' : '#5cf0ff',
          size: 2,
          type: 'sparkle',
        });
      }
      if (!p.isSplit) {
        spawnSolarSplitSparks(world, cx, cy, p.vx >= 0 ? -1 : 1);
      }
      world.projectiles.splice(i, 1);
      continue;
    }

    // Vertical arc + bouncy floor skips
    const prevBottom = p.y + p.h;
    p.vy = Math.min(p.vy + (p.isSplit ? 420 : 680) * dt, 340);
    p.y += p.vy * dt;

    if (p.y > world.heightPx + 32 || p.y < -32) {
      world.projectiles.splice(i, 1);
      continue;
    }

    if (p.vy >= 0) {
      const footRow = Math.floor((p.y + p.h) / TILE_SIZE);
      const col = Math.floor((p.x + p.w * 0.5) / TILE_SIZE);
      const solid = isSolidTile(world, col, footRow);
      const oneWay = isOneWayTile(world, col, footRow) && prevBottom <= footRow * TILE_SIZE + 5;
      if (solid || oneWay) {
        p.y = footRow * TILE_SIZE - p.h;
        if (p.bouncesLeft > 0) {
          p.bouncesLeft -= 1;
          p.vy = -175;
          for (let k = -1; k <= 1; k += 2) {
            spawnParticle(world, {
              x: p.x + p.w / 2,
              y: p.y + p.h,
              vx: k * 42,
              vy: -24,
              life: 0.2,
              color: '#ffe85c',
              size: 2,
              type: 'sparkle',
            });
          }
        } else {
          if (!p.isSplit) {
            spawnSolarSplitSparks(world, p.x + p.w / 2, p.y + p.h / 2, p.vx >= 0 ? 1 : -1);
          }
          world.projectiles.splice(i, 1);
          continue;
        }
      }
    }

    if (world.tick % 3 === 0) {
      spawnParticle(world, {
        x: p.x + p.w / 2,
        y: p.y + p.h / 2,
        vx: -p.vx * 0.12,
        vy: -10,
        life: 0.16,
        color: p.isSplit ? '#5cf0ff' : '#ffd83d',
        size: 2,
        type: 'sparkle',
      });
    }
  }
}

export function updateWorld(world, dt, player, enemies, audio, realDt = dt) {
  if (!world) return;
  world.tick += 1;
  if (enemies) world._enemies = enemies;

  const isChrono = world.dreamEffect === DREAM_EFFECTS.CHRONO;
  const hazardDt = isChrono ? dt * 0.42 : dt;

  updatePlatforms(world, hazardDt);
  updateDreamAmbient(world, dt, player, audio);

  // Update bumped block animations
  for (let i = world.bumpedBlocks.length - 1; i >= 0; i--) {
    const b = world.bumpedBlocks[i];
    b.timer += dt;
    if (b.timer >= b.duration) {
      world.bumpedBlocks.splice(i, 1);
    } else {
      b.offsetY = -Math.sin((b.timer / b.duration) * Math.PI) * 6;
    }
  }

  // Update spinning SMW turn blocks (non-solid for 3.5s, anti-softlock overlap guard)
  for (const [key, entry] of world.spinningBlocks.entries()) {
    entry.timer -= dt;
    if (entry.timer <= 0) {
      let playerInside = false;
      if (player && player.alive) {
        const bx = entry.col * TILE_SIZE;
        const by = entry.row * TILE_SIZE;
        playerInside =
          player.x < bx + TILE_SIZE &&
          player.x + player.w > bx &&
          player.y < by + TILE_SIZE &&
          player.y + player.h > by;
      }
      if (playerInside) {
        entry.timer = 0.05;
      } else {
        world.spinningBlocks.delete(key);
      }
    }
  }

  // Oscillate Goal Gate Sun-Crystal Orb (0..1) or animate post-clear burst timer
  if (!world.goalReached) {
    world.goalBarY += world.goalBarDir * dt * 0.85;
    if (world.goalBarY >= 1) {
      world.goalBarY = 1;
      world.goalBarDir = -1;
    } else if (world.goalBarY <= 0) {
      world.goalBarY = 0;
      world.goalBarDir = 1;
    }
  } else if (world.goalFlashTimer > 0) {
    world.goalFlashTimer = Math.max(0, world.goalFlashTimer - dt);
  }

  updateItems(world, dt, player, audio);
  updateProjectiles(world, dt);
  updateSparks(world, hazardDt, player, audio);

  // Update particles
  for (let i = world.particles.length - 1; i >= 0; i--) {
    const p = world.particles[i];
    p.life -= dt;
    if (p.life <= 0) {
      world.particles.splice(i, 1);
      continue;
    }
    p.vy += p.gravity * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.rotation += p.vrot * dt;
  }

  // Update floating score popups
  for (let i = world.scorePopups.length - 1; i >= 0; i--) {
    const s = world.scorePopups[i];
    s.life -= dt;
    if (s.life <= 0) {
      world.scorePopups.splice(i, 1);
      continue;
    }
    s.y += s.vy * dt;
  }

  // Countdown stage timer in real time (unaffected by game speed preset)
  if (!world.goalReached && player && player.alive && !player.dead && !player.victory) {
    world.timeLeft = Math.max(0, world.timeLeft - realDt);
  }
}
