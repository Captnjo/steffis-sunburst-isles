import {
  TILE_SIZE,
  POWER_STATES,
  PHYSICS,
  DREAM_EFFECTS,
} from './constants.js';
import {
  isSolidTile,
  isOneWayTile,
  bumpBlock,
  spawnParticle,
  spawnScorePopup,
  spawnSpark,
  spawnSolarSplitSparks,
  awardOneUp,
  getScoreMultiplier,
} from './world.js';
import { damagePlayer, bouncePlayer } from './player.js';

const ACTIVATION_DIST = 560;
const COMBO_TABLE = [100, 200, 400, 800, 1000, 2000, 4000, '1UP'];
const RAINBOW_COLORS = ['#ff5cf0', '#5cf0ff', '#ffe85c', '#66ff99', '#ff7b54', '#b47cff'];

function awardComboPoints(world, player, x, y, comboIndex, audio, playSfx = true) {
  const idx = Math.min(comboIndex, COMBO_TABLE.length - 1);
  const val = COMBO_TABLE[idx];
  const mult = getScoreMultiplier(world);
  if (val === '1UP') {
    awardOneUp(world, player, x, y, audio);
  } else {
    const pts = Math.round(val * mult);
    if (player) {
      player.score = (player.score ?? 0) + pts;
      player.comboStreak = Math.max(player.comboStreak ?? 0, comboIndex + 1);
    }
    spawnScorePopup(
      world,
      x,
      y,
      String(pts),
      mult > 1 ? '#ff77ff' : idx >= 4 ? '#ffe04d' : '#ffffff',
    );
    if (playSfx) {
      audio?.playSfx?.('stomp', { combo: idx });
    }
  }
}

function spawnChronoShockwave(world, x, y, enemies, player, audio) {
  for (let i = 0; i < 10; i++) {
    const a = (Math.PI * 2 * i) / 10;
    spawnParticle(world, {
      x,
      y,
      vx: Math.cos(a) * 95,
      vy: Math.sin(a) * 65 - 12,
      life: 0.36,
      color: i % 2 === 0 ? '#5cf0ff' : '#d28cff',
      size: 3,
      type: 'sparkle',
    });
  }
  if (!Array.isArray(enemies)) return;
  for (const other of enemies) {
    if (!other || !other.alive || other.type === 'king_clackback') continue;
    if (other.state === 'carried') continue;
    const dist = Math.hypot(other.x + other.w / 2 - x, other.y + other.h / 2 - y);
    if (dist > 4 && dist <= 56) {
      shatterEnemy(other, world, player, audio, '#5cf0ff');
    }
  }
}

export function createEnemies(levelDef) {
  const defs = Array.isArray(levelDef?.enemies) ? levelDef.enemies : [];
  return defs.map((def, idx) => {
    const type = def.type || 'puffcap';
    const props = def.props ? { ...def.props } : {};
    let w = 14;
    let h = 14;
    let state = 'walk';
    let vx = -42;
    let hp = 1;
    let maxHp = 1;

    if (type === 'clackback') {
      w = 16;
      h = 22;
      vx = -46;
    } else if (type === 'bramblewing') {
      w = 18;
      h = 14;
      state = 'fly';
      vx = -48;
    } else if (type === 'snapbulb') {
      w = 16;
      h = 24;
      state = 'hidden';
      vx = 0;
    } else if (type === 'spikepuff') {
      w = 14;
      h = 14;
      vx = -38;
    } else if (type === 'fuzzmote') {
      w = 16;
      h = 16;
      state = 'float';
      vx = 0;
    } else if (type === 'phaseling') {
      w = 16;
      h = 20;
      state = 'shy';
      vx = 0;
    } else if (type === 'king_clackback') {
      w = 40;
      h = 36;
      state = 'idle';
      vx = 0;
      hp = props.hp ?? (props.prism ? 4 : 3);
      maxHp = hp;
    }

    const baseX = def.x ?? 0;
    const baseY = def.y ?? 0;
    const startX = type === 'snapbulb' ? baseX - w / 2 : baseX;
    const startY =
      type === 'puffcap' || type === 'spikepuff' || type === 'clackback'
        ? baseY - (h - TILE_SIZE)
        : baseY;

    return {
      id: idx + 1,
      type,
      x: startX,
      y: startY,
      startX,
      startY,
      baseX: startX,
      baseY: startY,
      pipeTopY: baseY,
      w,
      h,
      vx,
      vy: 0,
      facing: -1,
      alive: true,
      active: false,
      state,
      onGround: false,
      animTimer: 0,
      age: 0,
      squishTimer: 0,
      kickGraceTimer: 0,
      kickCombo: 0,
      dizzyCooldown: 0,
      stunTimer: 0,
      phaseSfxCooldown: 0,
      emergeRatio: 0,
      phaseTimer: 0.8 + (idx % 3) * 0.35,
      hp,
      maxHp,
      invulnTimer: 0,
      stateTimer: 0.5,
      hopCount: 0,
      wallBounces: 0,
      afterimages: [],
      afterimageTimer: 0,
      props,
    };
  });
}

function hasGroundAhead(world, e, dir) {
  const probeX = dir > 0 ? e.x + e.w + 2 : e.x - 2;
  const col = Math.floor(probeX / TILE_SIZE);
  const footRow = Math.floor((e.y + e.h + 2) / TILE_SIZE);
  return isSolidTile(world, col, footRow) || isOneWayTile(world, col, footRow);
}

function moveGroundedEnemy(e, world, dt, turnAtLedges, onWallHit) {
  e.x += e.vx * dt;
  const topRow = Math.floor((e.y + 1) / TILE_SIZE);
  const bottomRow = Math.floor((e.y + e.h - 1) / TILE_SIZE);

  let hitWall = false;
  let wallCol = -1;
  let wallRow = Math.floor((e.y + e.h / 2) / TILE_SIZE);

  if (e.vx > 0) {
    const rightCol = Math.floor((e.x + e.w) / TILE_SIZE);
    for (let r = topRow; r <= bottomRow; r++) {
      if (isSolidTile(world, rightCol, r)) {
        e.x = rightCol * TILE_SIZE - e.w - 0.01;
        hitWall = true;
        wallCol = rightCol;
        wallRow = r;
        break;
      }
    }
  } else if (e.vx < 0) {
    const leftCol = Math.floor(e.x / TILE_SIZE);
    for (let r = topRow; r <= bottomRow; r++) {
      if (isSolidTile(world, leftCol, r)) {
        e.x = (leftCol + 1) * TILE_SIZE + 0.01;
        hitWall = true;
        wallCol = leftCol;
        wallRow = r;
        break;
      }
    }
  }

  if (e.x < 0) {
    e.x = 0;
    hitWall = true;
  } else if (e.x + e.w > world.widthPx) {
    e.x = world.widthPx - e.w;
    hitWall = true;
  }

  if (hitWall) {
    if (onWallHit) {
      onWallHit(wallCol, wallRow);
    }
    e.vx = -e.vx;
    e.facing = Math.sign(e.vx) || -e.facing;
  }

  const prevBottom = e.y + e.h;
  e.vy = Math.min(e.vy + PHYSICS.GRAVITY * dt, PHYSICS.MAX_FALL);
  e.y += e.vy * dt;
  e.onGround = false;

  const leftCol = Math.floor((e.x + 1) / TILE_SIZE);
  const rightCol = Math.floor((e.x + e.w - 1) / TILE_SIZE);

  if (e.vy >= 0) {
    const footRow = Math.floor((e.y + e.h) / TILE_SIZE);
    for (let c = leftCol; c <= rightCol; c++) {
      const solid = isSolidTile(world, c, footRow);
      const oneWay = isOneWayTile(world, c, footRow) && prevBottom <= footRow * TILE_SIZE + 5;
      if (solid || oneWay) {
        e.y = footRow * TILE_SIZE - e.h;
        e.vy = 0;
        e.onGround = true;
        break;
      }
    }
  } else {
    const headRow = Math.floor(e.y / TILE_SIZE);
    for (let c = leftCol; c <= rightCol; c++) {
      if (isSolidTile(world, c, headRow)) {
        e.y = (headRow + 1) * TILE_SIZE;
        e.vy = 0;
        break;
      }
    }
  }

  if (turnAtLedges && e.onGround && e.vx !== 0) {
    const dir = Math.sign(e.vx);
    if (!hasGroundAhead(world, e, dir)) {
      e.vx = -e.vx;
      e.facing = -dir;
    }
  }
}

function shatterEnemy(e, world, player, audio, color = '#ffbe4d') {
  e.alive = false;
  e.state = 'shattered';
  e.squishTimer = 0.01;
  const cx = e.x + e.w / 2;
  const cy = e.y + e.h / 2;
  for (let i = 0; i < 8; i++) {
    const a = (Math.PI * 2 * i) / 8;
    spawnParticle(world, {
      x: cx,
      y: cy,
      vx: Math.cos(a) * 95,
      vy: Math.sin(a) * 95 - 30,
      life: 0.35,
      color: i % 2 === 0 ? color : '#ffffff',
      size: 3,
      gravity: 340,
      type: 'sparkle',
    });
  }
  const combo = player ? player.stompCombo++ : 0;
  awardComboPoints(world, player, cx, e.y, combo, audio, true);
}

function spawnArenaBarrierParticles(world, arena, isPrism, shatter = false) {
  if (!world || !arena) return;
  const maxY = Math.max(160, world.heightPx - 16);
  const count = shatter ? 14 : 10;
  const walls = [arena.left, arena.right];
  for (let wIdx = 0; wIdx < walls.length; wIdx++) {
    const wx = walls[wIdx];
    const dir = wIdx === 0 ? -1 : 1;
    for (let i = 0; i < count; i++) {
      const py = 24 + ((maxY - 24) * i) / Math.max(1, count - 1);
      const color = isPrism
        ? RAINBOW_COLORS[i % RAINBOW_COLORS.length]
        : i % 2 === 0
          ? '#ffd83d'
          : shatter
            ? '#fff5a0'
            : '#b47cff';
      spawnParticle(world, {
        x: wx,
        y: py,
        vx: shatter ? dir * (45 + (i % 4) * 28) : (wIdx === 0 ? 1 : -1) * (18 + (i % 3) * 14),
        vy: shatter ? -55 - (i % 3) * 25 : -24 - (i % 3) * 14,
        life: shatter ? 0.65 : 0.45,
        color,
        size: shatter ? 4 : 3,
        gravity: shatter ? 240 : 40,
        type: shatter ? 'star' : 'sparkle',
      });
    }
  }
}

function damageKingClackback(boss, world, player, audio) {
  if (!boss.alive || boss.invulnTimer > 0) return false;
  const isPrism = Boolean(boss.props?.prism);
  boss.hp -= 1;
  boss.invulnTimer = 0.85;
  world.cameraShake = Math.max(world.cameraShake, 5);
  world.hitStopTimer = Math.max(world.hitStopTimer || 0, 0.04);
  audio?.playSfx?.('bossHit');

  const cx = boss.x + boss.w / 2;
  const cy = boss.y + boss.h / 2;

  for (let i = 0; i < 12; i++) {
    const a = (Math.PI * 2 * i) / 12;
    spawnParticle(world, {
      x: cx,
      y: cy,
      vx: Math.cos(a) * 115,
      vy: Math.sin(a) * 115 - 30,
      life: 0.45,
      color: isPrism
        ? RAINBOW_COLORS[i % RAINBOW_COLORS.length]
        : i % 2 === 0
          ? '#ffd83d'
          : '#ff5252',
      size: 4,
      gravity: 220,
      type: 'star',
    });
  }

  if (boss.hp <= 0) {
    boss.hp = 0;
    boss.alive = false;
    boss.state = 'defeated';
    boss.vx = 0;
    boss.vy = -165;
    world.bossDefeated = true;
    world.bossArenaLocked = false;
    if (world.bossArena) {
      spawnArenaBarrierParticles(world, world.bossArena, isPrism, true);
    }
    const basePts = isPrism ? 10000 : 5000;
    const pts = Math.round(basePts * getScoreMultiplier(world));
    if (player) player.score = (player.score ?? 0) + pts;
    spawnScorePopup(world, cx, boss.y - 6, String(pts), isPrism ? '#ff77ff' : '#ffe04d');
    world.cameraShake = Math.max(world.cameraShake, 8);
    world.hitStopTimer = Math.max(world.hitStopTimer || 0, 0.06);
    const burstCount = isPrism ? 32 : 24;
    for (let i = 0; i < burstCount; i++) {
      const a = (Math.PI * 2 * i) / burstCount;
      const spd = 75 + (i % 4) * 42;
      spawnParticle(world, {
        x: cx,
        y: cy,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 50,
        life: 0.9,
        color: isPrism
          ? RAINBOW_COLORS[i % RAINBOW_COLORS.length]
          : i % 3 === 0
            ? '#ffd83d'
            : i % 3 === 1
              ? '#ff4d4d'
              : '#ffffff',
        size: 4,
        gravity: 250,
        type: 'star',
      });
    }
  } else {
    boss.state = 'idle';
    boss.stateTimer = isPrism ? 0.35 : 0.45;
    boss.vx = 0;
  }

  return true;
}

function updateSnapbulb(e, player, dt) {
  const playerNearPipe =
    player && Math.abs(player.x + player.w / 2 - (e.x + e.w / 2)) < 24;

  if (e.state === 'hidden') {
    e.emergeRatio = 0;
    e.phaseTimer -= dt;
    if (e.phaseTimer <= 0 && !playerNearPipe) {
      e.state = 'rising';
    }
  } else if (e.state === 'rising') {
    e.emergeRatio = Math.min(1, e.emergeRatio + dt * 2.1);
    if (e.emergeRatio >= 1) {
      e.state = 'chomp';
      e.phaseTimer = 1.6;
    }
  } else if (e.state === 'chomp') {
    e.emergeRatio = 1;
    e.phaseTimer -= dt;
    if (e.phaseTimer <= 0) {
      e.state = 'retracting';
    }
  } else if (e.state === 'retracting') {
    e.emergeRatio = Math.max(0, e.emergeRatio - dt * 2.1);
    if (e.emergeRatio <= 0) {
      e.state = 'hidden';
      e.phaseTimer = 1.6;
    }
  }

  e.y = e.pipeTopY - e.h * e.emergeRatio;
}

function updateBramblewing(e, world, dt) {
  if (e.state === 'fly') {
    const patrolRange = e.props.rangeX ?? 72;
    const ampY = e.props.rangeY ?? 18;
    e.x += e.vx * dt;
    if (e.x < e.startX - patrolRange) {
      e.x = e.startX - patrolRange;
      e.vx = Math.abs(e.vx);
      e.facing = 1;
    } else if (e.x > e.startX + patrolRange) {
      e.x = e.startX + patrolRange;
      e.vx = -Math.abs(e.vx);
      e.facing = -1;
    }
    const checkCol = e.vx > 0 ? Math.floor((e.x + e.w) / TILE_SIZE) : Math.floor(e.x / TILE_SIZE);
    const midRow = Math.floor((e.y + e.h / 2) / TILE_SIZE);
    if (isSolidTile(world, checkCol, midRow)) {
      e.vx = -e.vx;
      e.facing = Math.sign(e.vx) || 1;
    }
    e.y = e.baseY + Math.sin(e.age * 3.2) * ampY;
  } else {
    moveGroundedEnemy(e, world, dt, Boolean(e.props.turnAtLedges), null);
  }
}

function updateFuzzmote(e, dt) {
  if (e.dizzyCooldown > 0) {
    e.dizzyCooldown = Math.max(0, e.dizzyCooldown - dt);
  }
  const ampX = e.props.rangeX ?? 26;
  const ampY = e.props.rangeY ?? 14;
  const speed = e.props.speed ?? 1.85;
  const prevAge = Math.max(0, e.age - dt);
  e.x += (Math.sin(e.age * speed) - Math.sin(prevAge * speed)) * ampX;
  e.y += (Math.sin(e.age * speed * 2) - Math.sin(prevAge * speed * 2)) * ampY;
  e.facing = Math.cos(e.age * speed) >= 0 ? 1 : -1;
}

function updatePhaseling(e, world, player, audio, dt) {
  if (e.phaseSfxCooldown > 0) {
    e.phaseSfxCooldown = Math.max(0, e.phaseSfxCooldown - dt);
  }

  if (e.stunTimer > 0) {
    e.stunTimer = Math.max(0, e.stunTimer - dt);
    e.x += e.vx * dt;
    e.y += e.vy * dt;
    e.vx *= Math.pow(0.08, dt);
    e.vy *= Math.pow(0.08, dt);
    return;
  }

  if (!player || !player.alive || player.dead) {
    e.state = 'shy';
    e.vx = 0;
    e.vy = 0;
    return;
  }

  // Home leash: stop chasing & gently drift back to (startX, startY) if Kip or Phaseling leaves leash, or boss arena locks
  const leash = e.props?.leash ?? 144;
  const playerDistFromHome = Math.hypot(player.x - e.startX, player.y - e.startY);
  const selfDistFromHome = Math.hypot(e.x - e.startX, e.y - e.startY);
  if (world?.bossArenaLocked || playerDistFromHome > leash || selfDistFromHome > leash) {
    e.state = 'shy';
    const toHomeX = e.startX - e.x;
    const toHomeY = e.startY - e.y;
    const homeDist = Math.hypot(toHomeX, toHomeY);
    if (homeDist > 1.5) {
      const returnSpeed = 36;
      const step = Math.min(homeDist, returnSpeed * dt);
      e.vx = (toHomeX / homeDist) * returnSpeed;
      e.vy = (toHomeY / homeDist) * returnSpeed;
      e.x += (toHomeX / homeDist) * step;
      e.y += (toHomeY / homeDist) * step;
      e.facing = e.vx >= 0 ? 1 : -1;
    } else {
      e.x = e.startX;
      e.y = e.startY;
      e.vx = 0;
      e.vy = 0;
    }
    return;
  }

  const dx = e.x + e.w / 2 - (player.x + player.w / 2);
  const kipLookingAtMe = dx !== 0 && Math.sign(dx) === (player.facing || 1);

  if (kipLookingAtMe) {
    e.state = 'shy';
    e.vx = 0;
    e.vy = 0;
    e.facing = dx > 0 ? -1 : 1;
  } else {
    if (e.state !== 'chase' && e.phaseSfxCooldown <= 0) {
      audio?.playSfx?.('phase');
      e.phaseSfxCooldown = 1.25;
    }
    e.state = 'chase';
    const dy = player.y + player.h * 0.4 - (e.y + e.h * 0.5);
    const dist = Math.hypot(dx, dy) || 1;
    const speed = e.props.speed ?? 58;
    e.vx = (-dx / dist) * speed;
    e.vy = (dy / dist) * speed;
    e.x += e.vx * dt;
    e.y += e.vy * dt;
    e.facing = e.vx >= 0 ? 1 : -1;
  }
}

function enforceBossArenaBounds(boss, onBounce) {
  const left = boss.props?.arenaLeft;
  const right = boss.props?.arenaRight;
  let bounced = false;
  if (typeof left === 'number' && boss.x < left) {
    boss.x = left;
    if (boss.vx < 0) {
      boss.vx = -boss.vx;
      boss.facing = 1;
      bounced = true;
    }
  }
  if (typeof right === 'number' && boss.x + boss.w > right) {
    boss.x = right - boss.w;
    if (boss.vx > 0) {
      boss.vx = -boss.vx;
      boss.facing = -1;
      bounced = true;
    }
  }
  if (bounced && onBounce) {
    onBounce();
  }
}

function emitBossLandingSparks(boss, world) {
  if (boss.props?.sparks === false) return;
  const isPrism = Boolean(boss.props?.prism);
  const footY = boss.y + boss.h - 8;
  const leftX = boss.x - 4;
  const rightX = boss.x + boss.w - 4;
  const speed = isPrism ? 155 : 112;
  const vy = isPrism ? -165 : 0;
  const bounceVy = isPrism ? -185 : 0;

  spawnSpark(world, {
    x: leftX,
    y: footY,
    vx: -speed,
    vy,
    bounceVy,
    prism: isPrism,
    life: isPrism ? 3.4 : 2.8,
  });
  spawnSpark(world, {
    x: rightX,
    y: footY,
    vx: speed,
    vy,
    bounceVy,
    prism: isPrism,
    life: isPrism ? 3.4 : 2.8,
  });
}

function updateKingClackback(boss, world, player, audio, dt) {
  const isPrism = Boolean(boss.props?.prism);

  if (boss.invulnTimer > 0) {
    boss.invulnTimer = Math.max(0, boss.invulnTimer - dt);
  }

  // Update Prism King Clackback rainbow afterimages
  if (isPrism) {
    for (let i = boss.afterimages.length - 1; i >= 0; i--) {
      boss.afterimages[i].alpha -= dt * 2.6;
      if (boss.afterimages[i].alpha <= 0) {
        boss.afterimages.splice(i, 1);
      }
    }
    if (boss.state === 'charge' || boss.state === 'hop') {
      boss.afterimageTimer -= dt;
      if (boss.afterimageTimer <= 0) {
        boss.afterimageTimer = 0.05;
        boss.afterimages.push({
          x: boss.x,
          y: boss.y,
          facing: boss.facing,
          state: boss.state,
          alpha: 0.65,
          hue: ((world.tick ?? 0) * 18) % 360,
        });
        while (boss.afterimages.length > 5) {
          boss.afterimages.shift();
        }
      }
    }
  }

  const speedMult = isPrism
    ? 1.18 + (boss.maxHp - boss.hp) * 0.24
    : 1 + (boss.maxHp - boss.hp) * 0.22;
  const dirToPlayer =
    player && player.x + player.w / 2 >= boss.x + boss.w / 2 ? 1 : -1;

  if (boss.state === 'idle') {
    boss.facing = dirToPlayer;
    boss.vx = 0;
    boss.stateTimer -= dt;
    moveGroundedEnemy(boss, world, dt, false, null);
    enforceBossArenaBounds(boss, null);
    if (boss.stateTimer <= 0) {
      boss.state = 'hop';
      boss.hopCount = 0;
      boss.vy = isPrism ? -295 : -275;
      boss.vx = boss.facing * 88 * speedMult;
      boss.onGround = false;
    }
  } else if (boss.state === 'hop') {
    const wasInAir = !boss.onGround;
    moveGroundedEnemy(boss, world, dt, false, null);
    enforceBossArenaBounds(boss, null);
    if (wasInAir && boss.onGround) {
      world.cameraShake = Math.max(world.cameraShake, isPrism ? 4.5 : 3.5);
      audio?.playSfx?.('bump');
      emitBossLandingSparks(boss, world);
      for (let i = -1; i <= 1; i += 2) {
        spawnParticle(world, {
          x: boss.x + boss.w / 2 + i * 14,
          y: boss.y + boss.h - 2,
          vx: i * 55,
          vy: -25,
          life: 0.28,
          color: isPrism ? '#ff77ff' : '#d9ccb2',
          size: 4,
          type: 'dust',
        });
      }
      boss.hopCount += 1;
      if (boss.hopCount >= 2) {
        boss.state = 'charge_windup';
        boss.stateTimer = isPrism ? 0.36 : 0.45;
        boss.vx = 0;
        boss.facing = dirToPlayer;
      } else {
        boss.facing = dirToPlayer;
        boss.vy = isPrism ? -300 : -285;
        boss.vx = boss.facing * 92 * speedMult;
        boss.onGround = false;
      }
    }
  } else if (boss.state === 'charge_windup') {
    boss.vx = 0;
    boss.stateTimer -= dt;
    moveGroundedEnemy(boss, world, dt, false, null);
    enforceBossArenaBounds(boss, null);
    if (boss.stateTimer <= 0) {
      boss.state = 'charge';
      boss.stateTimer = isPrism ? 2.4 : 2.2;
      boss.wallBounces = 0;
      boss.vx = boss.facing * (isPrism ? 210 : 192) * speedMult;
      audio?.playSfx?.('kick');
    }
  } else if (boss.state === 'charge') {
    boss.stateTimer -= dt;
    const onChargeBounce = () => {
      boss.wallBounces += 1;
      world.cameraShake = Math.max(world.cameraShake, 4);
      audio?.playSfx?.('bump');
    };
    moveGroundedEnemy(boss, world, dt, false, onChargeBounce);
    enforceBossArenaBounds(boss, onChargeBounce);
    if (boss.stateTimer <= 0 || boss.wallBounces >= (isPrism ? 3 : 2)) {
      boss.state = 'recover';
      boss.stateTimer = isPrism ? 1.15 : 1.35;
      boss.vx = 0;
    }
  } else if (boss.state === 'recover') {
    boss.vx = 0;
    boss.stateTimer -= dt;
    moveGroundedEnemy(boss, world, dt, false, null);
    enforceBossArenaBounds(boss, null);
    if (boss.stateTimer <= 0) {
      boss.state = 'idle';
      boss.stateTimer = isPrism ? 0.3 : 0.4;
    }
  }
}

function handleSlidingShellCollisions(shell, enemies, world, player, audio) {
  for (const other of enemies) {
    if (!other || other === shell || !other.alive) continue;
    if (other.state === 'carried') continue;
    if (other.type === 'snapbulb' && other.emergeRatio < 0.25) continue;

    const overlap =
      shell.x < other.x + other.w &&
      shell.x + shell.w > other.x &&
      shell.y < other.y + other.h &&
      shell.y + shell.h > other.y;

    if (!overlap) continue;

    if (other.type === 'king_clackback') {
      damageKingClackback(other, world, player, audio);
      shell.alive = false;
      shell.state = 'shattered';
      return;
    }

    // Bowl through enemies (including spikepuff, snapbulb, fuzzmote, phaseling!)
    other.alive = false;
    other.state = 'flipped';
    other.vx = Math.sign(shell.vx || 1) * 85;
    other.vy = -225;
    awardComboPoints(world, player, other.x + other.w / 2, other.y, shell.kickCombo, audio, true);
    shell.kickCombo += 1;
    if (shell.kickCombo >= 2) {
      world.hitStopTimer = Math.max(world.hitStopTimer || 0, 0.04);
    }
  }
}

function handlePlayerEnemyInteraction(e, player, world, audio) {
  if (!player || !player.alive || player.dead || player.victory) return;
  if (!e.alive || e.state === 'carried') return;
  if (e.type === 'snapbulb' && e.emergeRatio < 0.22) return;

  const ex = e.x + 1;
  const ey = e.y + 1;
  const ew = Math.max(4, e.w - 2);
  const eh = Math.max(4, e.h - 2);

  const overlap =
    player.x < ex + ew &&
    player.x + player.w > ex &&
    player.y < ey + eh &&
    player.y + player.h > ey;

  if (!overlap) return;

  const isChrono = world.dreamEffect === DREAM_EFFECTS.CHRONO;
  const playerBottom = player.y + player.h;
  const stompThreshold = e.y + Math.min(14, e.h * 0.62);
  const isStomp = player.vy > -10 && playerBottom <= stompThreshold + 4;
  const stompBounceVel = player.jumpHeld ? -280 : -215;

  // Fuzzmote: non-lethal dizzy spore; Spin-Jump bursts for 5 bonus coins + 500 pts!
  if (e.type === 'fuzzmote') {
    if (player.spinning) {
      e.alive = false;
      e.state = 'shattered';
      e.squishTimer = 0.01;
      const cx = e.x + e.w / 2;
      const cy = e.y + e.h / 2;
      const mult = getScoreMultiplier(world);
      player.coins = (player.coins ?? 0) + 5;
      while (player.coins >= 100) {
        player.coins -= 100;
        awardOneUp(world, player, cx, cy - 12, audio);
      }
      const pts = Math.round(500 * mult);
      player.score = (player.score ?? 0) + pts;
      spawnScorePopup(world, cx, e.y - 4, `${pts} +5C`, '#ffe85c');
      for (let i = 0; i < 12; i++) {
        const a = (Math.PI * 2 * i) / 12;
        spawnParticle(world, {
          x: cx,
          y: cy,
          vx: Math.cos(a) * 95,
          vy: Math.sin(a) * 95 - 35,
          life: 0.48,
          color: RAINBOW_COLORS[i % RAINBOW_COLORS.length],
          size: 3,
          gravity: 280,
          type: 'star',
        });
      }
      bouncePlayer(player, -245, true);
      audio?.playSfx?.('coin');
      audio?.playSfx?.('stomp', { combo: 3 });
      return;
    }

    // Normal touch: non-lethal dizzy trigger!
    if (e.dizzyCooldown <= 0) {
      player.dizzyTimer = 6;
      e.dizzyCooldown = 1.5;
      const cx = e.x + e.w / 2;
      const cy = e.y + e.h / 2;
      spawnScorePopup(world, cx, e.y - 8, 'DIZZY!', '#ff77ff');
      for (let i = 0; i < 12; i++) {
        const a = (Math.PI * 2 * i) / 12;
        spawnParticle(world, {
          x: cx,
          y: cy,
          vx: Math.cos(a) * 65,
          vy: Math.sin(a) * 65 - 15,
          life: 0.55,
          color: RAINBOW_COLORS[i % RAINBOW_COLORS.length],
          size: 3,
          type: 'bubble',
        });
      }
      audio?.playSfx?.('dizzy');
    }
    return;
  }

  // Phaseling: Boo-style prism phantom — Spin-Jump banishes it; normal touch hurts!
  if (e.type === 'phaseling') {
    if (player.spinning) {
      shatterEnemy(e, world, player, audio, '#5cf0ff');
      bouncePlayer(player, -265, true);
      if (isChrono) spawnChronoShockwave(world, e.x + e.w / 2, e.y, world._enemies, player, audio);
    } else if (e.stunTimer <= 0) {
      damagePlayer(player, world, audio);
    }
    return;
  }

  // Clackback stationary shell: carry or kick!
  if (e.type === 'clackback' && e.state === 'shell_idle') {
    if (e.kickGraceTimer > 0) return;

    if (player.spinning && isStomp) {
      shatterEnemy(e, world, player, audio, '#ffbe4d');
      bouncePlayer(player, -235, true);
      if (isChrono) spawnChronoShockwave(world, e.x + e.w / 2, e.y, world._enemies, player, audio);
      return;
    }

    if (player.wantsCarry && !player.carryingShell && !isStomp) {
      player.carryingShell = e;
      e.state = 'carried';
      e.vx = 0;
      e.vy = 0;
      return;
    }

    const dir = e.x + e.w / 2 >= player.x + player.w / 2 ? 1 : -1;
    e.state = 'shell_slide';
    e.vx = dir * 240;
    e.facing = dir;
    e.kickCombo = 0;
    e.kickGraceTimer = 0.2;
    player.kickAnimTimer = 0.15;
    audio?.playSfx?.('kick');
    if (isStomp) {
      bouncePlayer(player, -190, player.spinning);
    }
    return;
  }

  // Sliding shell interaction
  if (e.type === 'clackback' && e.state === 'shell_slide') {
    if (e.kickGraceTimer > 0) return;
    if (isStomp) {
      if (player.spinning) {
        shatterEnemy(e, world, player, audio, '#ffbe4d');
        bouncePlayer(player, -235, true);
      } else {
        e.state = 'shell_idle';
        e.vx = 0;
        e.kickGraceTimer = 0.18;
        bouncePlayer(player, stompBounceVel, false);
        audio?.playSfx?.('stomp', { combo: 0 });
      }
      if (isChrono) spawnChronoShockwave(world, e.x + e.w / 2, e.y, world._enemies, player, audio);
    } else {
      damagePlayer(player, world, audio);
    }
    return;
  }

  // Spikepuff & Snapbulb: hurts normal stomp, safely Spin-Jump bounceable!
  if (e.type === 'spikepuff' || e.type === 'snapbulb') {
    if (player.spinning && player.vy >= -40 && playerBottom <= e.y + e.h * 0.72) {
      bouncePlayer(player, -260, true);
      audio?.playSfx?.('stomp', { combo: 2 });
      for (let i = 0; i < 5; i++) {
        spawnParticle(world, {
          x: player.x + player.w / 2,
          y: e.y,
          vx: (Math.random() - 0.5) * 90,
          vy: -40 - Math.random() * 40,
          life: 0.25,
          color: '#ffffff',
          size: 2,
          type: 'sparkle',
        });
      }
      if (isChrono) spawnChronoShockwave(world, e.x + e.w / 2, e.y, world._enemies, player, audio);
    } else {
      damagePlayer(player, world, audio);
    }
    return;
  }

  // King Clackback & Prism King Clackback Mini-Boss
  if (e.type === 'king_clackback') {
    const crownStomp = player.vy > -10 && playerBottom <= e.y + 18;
    if (crownStomp) {
      if (e.state === 'charge') {
        if (player.spinning) {
          bouncePlayer(player, -270, true);
          audio?.playSfx?.('stomp', { combo: 2 });
        } else {
          damagePlayer(player, world, audio);
        }
      } else {
        const hit = damageKingClackback(e, world, player, audio);
        const knockDir = player.x + player.w / 2 < e.x + e.w / 2 ? -1 : 1;
        bouncePlayer(player, -285, player.spinning);
        player.vx = knockDir * 115;
        if (!hit) {
          audio?.playSfx?.('stomp', { combo: 0 });
        }
      }
    } else if (e.invulnTimer <= 0) {
      damagePlayer(player, world, audio);
    }
    return;
  }

  // Standard stomp-able enemies: puffcap, walking clackback, bramblewing
  if (isStomp) {
    if (isChrono) spawnChronoShockwave(world, e.x + e.w / 2, e.y, world._enemies, player, audio);

    if (e.type === 'puffcap') {
      if (player.spinning) {
        shatterEnemy(e, world, player, audio, '#8e7aff');
        bouncePlayer(player, -230, true);
      } else {
        e.alive = false;
        e.state = 'squished';
        e.squishTimer = 0.45;
        e.vx = 0;
        const combo = player.stompCombo++;
        awardComboPoints(world, player, e.x + e.w / 2, e.y, combo, audio, true);
        bouncePlayer(player, stompBounceVel, false);
      }
    } else if (e.type === 'clackback') {
      if (player.spinning) {
        shatterEnemy(e, world, player, audio, '#ffbe4d');
        bouncePlayer(player, -235, true);
      } else {
        e.state = 'shell_idle';
        e.vx = 0;
        if (e.h > 14) {
          e.y += e.h - 14;
          e.h = 14;
        }
        e.kickGraceTimer = 0.14;
        const combo = player.stompCombo++;
        awardComboPoints(world, player, e.x + e.w / 2, e.y, combo, audio, true);
        bouncePlayer(player, stompBounceVel, false);
      }
    } else if (e.type === 'bramblewing') {
      if (e.state === 'fly' && !player.spinning) {
        e.state = 'walk';
        e.vx = (e.facing || -1) * 44;
        e.vy = 0;
        const combo = player.stompCombo++;
        awardComboPoints(world, player, e.x + e.w / 2, e.y, combo, audio, true);
        bouncePlayer(player, player.jumpHeld ? -295 : -235, false);
      } else {
        e.alive = false;
        e.state = 'squished';
        e.squishTimer = 0.4;
        e.vx = 0;
        const combo = player.stompCombo++;
        awardComboPoints(world, player, e.x + e.w / 2, e.y, combo, audio, true);
        bouncePlayer(player, player.spinning ? -240 : stompBounceVel, player.spinning);
      }
    }
  } else {
    damagePlayer(player, world, audio);
  }
}

export function updateEnemies(enemies, world, player, audio, dt) {
  if (!Array.isArray(enemies) || !world) return;
  world._enemies = enemies;

  // Dedicated Boss Arena Instance Lock-In
  if (
    world.bossArena &&
    !world.bossDefeated &&
    !world.bossArenaLocked &&
    player &&
    player.alive &&
    !player.dead &&
    player.x >= world.bossArena.left + 12
  ) {
    world.bossArenaLocked = true;
    world.cameraShake = Math.max(world.cameraShake, 3);
    if (player.carryingShell && player.carryingShell.type !== 'king_clackback') {
      player.carryingShell = null;
    }
    let hasPrismBoss = world.theme === 'vortex';
    for (let k = enemies.length - 1; k >= 0; k--) {
      const candidate = enemies[k];
      if (!candidate || candidate.type !== 'king_clackback') {
        enemies.splice(k, 1);
      } else {
        candidate.active = true;
        if (candidate.props?.prism) hasPrismBoss = true;
      }
    }
    spawnArenaBarrierParticles(world, world.bossArena, hasPrismBoss, false);
  }

  const playerCenterX = player ? player.x + player.w / 2 : 0;
  const enemyDt = world.dreamEffect === DREAM_EFFECTS.CHRONO ? dt * 0.42 : dt;

  // Solar Bolt & Prism Split-Spark projectile hits vs enemies & bosses
  if (Array.isArray(world.projectiles) && world.projectiles.length > 0) {
    for (let pi = world.projectiles.length - 1; pi >= 0; pi--) {
      const bolt = world.projectiles[pi];
      if (!bolt) continue;
      let consumed = false;
      for (let ei = enemies.length - 1; ei >= 0; ei--) {
        const e = enemies[ei];
        if (!e || !e.alive || e.state === 'carried') continue;
        if (e.type === 'snapbulb' && e.emergeRatio < 0.2) continue;

        const hit =
          bolt.x < e.x + e.w &&
          bolt.x + bolt.w > e.x &&
          bolt.y < e.y + e.h &&
          bolt.y + bolt.h > e.y;
        if (!hit) continue;

        const cx = bolt.x + bolt.w / 2;
        const cy = bolt.y + bolt.h / 2;
        if (e.type === 'king_clackback') {
          if (e.state === 'charge') {
            audio?.playSfx?.('bump');
            for (let k = 0; k < 5; k++) {
              spawnParticle(world, {
                x: cx,
                y: cy,
                vx: (Math.random() - 0.5) * 110,
                vy: -40 - Math.random() * 50,
                life: 0.24,
                color: '#ffe85c',
                size: 2,
                type: 'sparkle',
              });
            }
          } else {
            damageKingClackback(e, world, player, audio);
          }
        } else {
          shatterEnemy(e, world, player, audio, '#ffd83d');
        }
        if (!bolt.isSplit) {
          spawnSolarSplitSparks(world, cx, cy, bolt.vx >= 0 ? 1 : -1);
        }
        consumed = true;
        break;
      }
      if (consumed) {
        world.projectiles.splice(pi, 1);
      }
    }
  }

  for (let i = enemies.length - 1; i >= 0; i--) {
    const e = enemies[i];
    if (!e) continue;

    e.animTimer += enemyDt;
    e.age += enemyDt;
    if (e.kickGraceTimer > 0) {
      e.kickGraceTimer = Math.max(0, e.kickGraceTimer - enemyDt);
    }

    if (!e.alive) {
      if (e.state === 'squished' || e.state === 'shattered') {
        e.squishTimer -= dt;
        if (e.squishTimer <= 0) {
          enemies.splice(i, 1);
        }
      } else {
        e.vy = Math.min(e.vy + PHYSICS.GRAVITY * dt, PHYSICS.MAX_FALL);
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        if (e.y > world.heightPx + 80) {
          enemies.splice(i, 1);
        }
      }
      continue;
    }

    if (!e.active) {
      if (e.type === 'king_clackback' && world.bossArena && !world.bossArenaLocked) {
        continue;
      }
      if (Math.abs(e.x + e.w / 2 - playerCenterX) <= ACTIVATION_DIST) {
        e.active = true;
      } else {
        continue;
      }
    }

    if (e.state === 'carried') {
      continue;
    }

    if (e.type === 'puffcap') {
      moveGroundedEnemy(e, world, enemyDt, Boolean(e.props.turnAtLedges), null);
    } else if (e.type === 'spikepuff') {
      moveGroundedEnemy(e, world, enemyDt, e.props.turnAtLedges !== false, null);
    } else if (e.type === 'bramblewing') {
      updateBramblewing(e, world, enemyDt);
    } else if (e.type === 'snapbulb') {
      updateSnapbulb(e, player, enemyDt);
    } else if (e.type === 'fuzzmote') {
      updateFuzzmote(e, enemyDt);
    } else if (e.type === 'phaseling') {
      updatePhaseling(e, world, player, audio, enemyDt);
    } else if (e.type === 'king_clackback') {
      updateKingClackback(e, world, player, audio, enemyDt);
    } else if (e.type === 'clackback') {
      if (e.state === 'walk') {
        moveGroundedEnemy(e, world, enemyDt, e.props.turnAtLedges !== false, null);
      } else if (e.state === 'shell_idle') {
        if (e.onGround && Math.abs(e.vx) > 0) {
          const dec = 480 * enemyDt;
          e.vx = Math.abs(e.vx) <= dec ? 0 : e.vx - Math.sign(e.vx) * dec;
        }
        moveGroundedEnemy(e, world, enemyDt, false, null);
      } else if (e.state === 'shell_slide') {
        moveGroundedEnemy(e, world, enemyDt, false, (wallCol, wallRow) => {
          if (wallCol >= 0) {
            const proxy = player
              ? {
                  ...player,
                  power: Math.max(player.power ?? POWER_STATES.SMALL, POWER_STATES.SUPER),
                }
              : { power: POWER_STATES.SUPER, score: 0, coins: 0, lives: 5 };
            bumpBlock(world, wallCol, wallRow, proxy, audio, enemies);
            if (player) {
              player.score = proxy.score;
              player.coins = proxy.coins;
              player.lives = proxy.lives;
            }
          } else {
            audio?.playSfx?.('bump');
          }
        });
        handleSlidingShellCollisions(e, enemies, world, player, audio);
      }
    }

    if (e.alive && e.type !== 'phaseling' && e.type !== 'fuzzmote' && e.y > world.heightPx + 48) {
      e.alive = false;
      enemies.splice(i, 1);
      continue;
    }

    handlePlayerEnemyInteraction(e, player, world, audio);
  }
}
