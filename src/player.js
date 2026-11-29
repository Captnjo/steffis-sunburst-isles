import {
  TILE_SIZE,
  TILES,
  POWER_STATES,
  PHYSICS,
  DREAM_EFFECTS,
} from './constants.js';
import {
  getTile,
  setTile,
  isSolidTile,
  isOneWayTile,
  bumpBlock,
  spawnParticle,
  spawnScorePopup,
  awardCoin,
  awardOneUp,
  dropReserveItem,
  triggerDreamSurge,
  getScoreMultiplier,
  spawnSolarBolt,
} from './world.js';

const PLAYER_WIDTH = 12;
const SMALL_HEIGHT = 15;
const CROUCH_HEIGHT = 15;
const TALL_HEIGHT = 26;
const RAINBOW_COLORS = ['#ff5cf0', '#5cf0ff', '#ffe85c', '#66ff99', '#ff7b54', '#b47cff'];

function isHeld(input, key) {
  if (!input) return false;
  if (input.held) return Boolean(input.held[key]);
  return Boolean(input[key]);
}

function isJustPressed(input, key) {
  if (!input) return false;
  if (input.justPressed) return Boolean(input.justPressed[key]);
  return false;
}

export function createPlayer(spawn, carryOver = {}) {
  const power = carryOver.power ?? POWER_STATES.SMALL;
  const h = power > POWER_STATES.SMALL ? TALL_HEIGHT : SMALL_HEIGHT;
  const spawnX = spawn?.x ?? 32;
  const spawnY = spawn?.y ?? 200;

  return {
    x: spawnX + 2,
    y: spawnY - (h - SMALL_HEIGHT),
    w: PLAYER_WIDTH,
    h,
    vx: 0,
    vy: 0,
    facing: 1,
    onGround: false,
    crouching: false,
    skidding: false,
    spinning: false,
    gliding: false,
    sprinting: false,
    wantsCarry: false,
    pMeter: 0,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    spinBufferTimer: 0,
    jumpCutApplied: false,
    invulnTimer: 0,
    hurtFlashTimer: 0,
    skidSfxTimer: 0,
    sparkTimer: 0,
    glideParticleTimer: 0,
    kickAnimTimer: 0,
    fireCooldown: 0,
    dizzyTimer: 0,
    dizzyBubbleTimer: 0,
    wallSliding: 0,
    wallSlideParticleTimer: 0,
    wallKickLockTimer: 0,
    afterimages: [],
    afterimageTimer: 0,
    comboStreak: 0,
    animTimer: 0,
    animState: 'idle',
    stompCombo: 0,
    carryingShell: null,
    ridingPlatform: null,
    power,
    reserveItem: carryOver.reserveItem ?? null,
    lives: carryOver.lives ?? 5,
    coins: carryOver.coins ?? 0,
    score: carryOver.score ?? 0,
    alive: true,
    dead: false,
    deathTimer: 0,
    victory: false,
    victoryTimer: 0,
    victoryLanded: false,
    victoryLandedTimer: 0,
    victoryStartX: 0,
    jumpHeld: false,
  };
}

export function killPlayer(player, world, audio) {
  if (!player || player.dead) return;
  player.alive = false;
  player.dead = true;
  player.deathTimer = 0;
  player.vx = 0;
  player.vy = -295;
  player.onGround = false;
  player.spinning = false;
  player.gliding = false;
  player.wallSliding = 0;
  player.dizzyTimer = 0;
  player.animState = 'hurt';

  if (player.carryingShell) {
    player.carryingShell.state = 'shell_idle';
    player.carryingShell = null;
  }

  if (world) {
    world.cameraShake = Math.max(world.cameraShake, 5);
  }
  audio?.playSfx?.('hurt');
}

export function damagePlayer(player, world, audio) {
  if (!player || !player.alive || player.dead || player.victory) return false;
  if (player.invulnTimer > 0) return false;

  if (player.power > POWER_STATES.SMALL) {
    const oldH = player.h;
    player.power = POWER_STATES.SMALL;
    player.h = SMALL_HEIGHT;
    player.y += oldH - SMALL_HEIGHT;
    player.invulnTimer = 1.8;
    player.hurtFlashTimer = 0.4;
    player.gliding = false;
    player.spinning = false;
    player.wallSliding = 0;
    player.vy = Math.min(player.vy, -170);

    if (world) {
      world.cameraShake = Math.max(world.cameraShake, 4);
      for (let i = 0; i < 8; i++) {
        const a = (Math.PI * 2 * i) / 8;
        spawnParticle(world, {
          x: player.x + player.w / 2,
          y: player.y + player.h / 2,
          vx: Math.cos(a) * 65,
          vy: Math.sin(a) * 65,
          life: 0.35,
          color: '#ffffff',
          size: 3,
          type: 'sparkle',
        });
      }
      if (player.reserveItem) {
        dropReserveItem(world, player, audio);
      }
    }
    audio?.playSfx?.('hurt');
    return true;
  }

  killPlayer(player, world, audio);
  return true;
}

export function bouncePlayer(player, velY, keepSpin = false) {
  if (!player) return;
  player.vy = velY;
  player.onGround = false;
  player.wallSliding = 0;
  player.coyoteTimer = 0;
  player.jumpCutApplied = false;
  if (!keepSpin) {
    player.gliding = false;
  }
}

function canStandUp(world, player) {
  if (!player || player.h >= TALL_HEIGHT) return true;
  const newY = player.y - (TALL_HEIGHT - player.h);
  const leftCol = Math.floor((player.x + 1) / TILE_SIZE);
  const rightCol = Math.floor((player.x + player.w - 1) / TILE_SIZE);
  const topRow = Math.floor((newY + 0.5) / TILE_SIZE);
  const curTopRow = Math.floor(player.y / TILE_SIZE);
  for (let r = topRow; r <= curTopRow; r++) {
    for (let c = leftCol; c <= rightCol; c++) {
      if (isSolidTile(world, c, r)) {
        return false;
      }
    }
  }
  return true;
}

function isTouchingWall(world, player, dir) {
  if (player.onGround || player.carryingShell) return false;
  const probeX = dir < 0 ? player.x - 1.5 : player.x + player.w + 1.5;
  if (probeX < 0 || probeX >= world.widthPx) return false;
  const col = Math.floor(probeX / TILE_SIZE);
  const upperRow = Math.floor((player.y + 3) / TILE_SIZE);
  const lowerRow = Math.floor((player.y + player.h - 4) / TILE_SIZE);
  return isSolidTile(world, col, upperRow) || isSolidTile(world, col, lowerRow);
}

function updateCarriedShell(player, input, world, enemies, audio) {
  const shell = player.carryingShell;
  if (!shell) return;

  if (!shell.alive || shell.state !== 'carried') {
    player.carryingShell = null;
    return;
  }

  const runHeld = isHeld(input, 'run');
  if (!runHeld) {
    const upHeld = isHeld(input, 'up');
    const downHeld = isHeld(input, 'down');

    if (upHeld) {
      shell.state = 'shell_idle';
      shell.x = player.x + (player.w - shell.w) / 2;
      shell.y = player.y - shell.h - 2;
      shell.vx = player.vx * 0.45;
      shell.vy = -315;
      shell.kickGraceTimer = 0.25;
      shell.kickCombo = 0;
      audio?.playSfx?.('kick');
    } else if (downHeld) {
      shell.state = 'shell_idle';
      shell.x = player.facing > 0 ? player.x + player.w + 2 : player.x - shell.w - 2;
      shell.y = player.y + player.h - shell.h;
      shell.vx = player.facing * 26;
      shell.vy = 0;
      shell.kickGraceTimer = 0.28;
      shell.kickCombo = 0;
    } else {
      shell.state = 'shell_slide';
      shell.x = player.facing > 0 ? player.x + player.w + 2 : player.x - shell.w - 2;
      shell.y = player.y + player.h - shell.h;
      shell.vx = player.facing * 240;
      shell.vy = 0;
      shell.kickGraceTimer = 0.22;
      shell.kickCombo = 0;
      player.kickAnimTimer = 0.16;
      audio?.playSfx?.('kick');
    }

    player.carryingShell = null;
    return;
  }

  shell.x = player.facing > 0 ? player.x + player.w - 1 : player.x - shell.w + 1;
  shell.y = player.y + player.h - shell.h - 2;
  shell.vx = player.vx;
  shell.vy = player.vy;
  shell.facing = player.facing;

  if (Array.isArray(enemies)) {
    const mult = getScoreMultiplier(world);
    for (const other of enemies) {
      if (!other || other === shell || !other.alive) continue;
      if (other.type === 'king_clackback') continue;
      const overlap =
        shell.x < other.x + other.w &&
        shell.x + shell.w > other.x &&
        shell.y < other.y + other.h &&
        shell.y + shell.h > other.y;
      if (overlap) {
        other.alive = false;
        other.state = 'flipped';
        other.vx = player.facing * 90;
        other.vy = -220;
        shell.alive = false;
        shell.state = 'flipped';
        shell.vx = -player.facing * 70;
        shell.vy = -200;
        player.carryingShell = null;
        const pts = Math.round(200 * mult);
        player.score += pts;
        spawnScorePopup(world, other.x + other.w / 2, other.y, String(pts));
        audio?.playSfx?.('kick');
        break;
      }
    }
  }
}

function checkCollectiblesAndHazards(player, world, audio) {
  const leftCol = Math.floor(player.x / TILE_SIZE);
  const rightCol = Math.floor((player.x + player.w - 0.01) / TILE_SIZE);
  const topRow = Math.floor(player.y / TILE_SIZE);
  const bottomRow = Math.floor((player.y + player.h - 0.01) / TILE_SIZE);
  const mult = getScoreMultiplier(world);

  for (let r = topRow; r <= bottomRow; r++) {
    for (let c = leftCol; c <= rightCol; c++) {
      const tile = getTile(world, c, r);
      if (tile === TILES.COIN) {
        setTile(world, c, r, TILES.EMPTY);
        const cx = c * TILE_SIZE + TILE_SIZE / 2;
        const cy = r * TILE_SIZE + TILE_SIZE / 2;
        awardCoin(world, player, cx, cy, audio);
        for (let i = 0; i < 4; i++) {
          const a = (Math.PI * 2 * i) / 4 + 0.4;
          spawnParticle(world, {
            x: cx,
            y: cy,
            vx: Math.cos(a) * 45,
            vy: Math.sin(a) * 45,
            life: 0.25,
            color: mult > 1 ? '#ff77ff' : '#ffe566',
            size: 2,
            type: 'sparkle',
          });
        }
      } else if (tile === TILES.MEDALLION) {
        setTile(world, c, r, TILES.EMPTY);
        const cx = c * TILE_SIZE + TILE_SIZE / 2;
        const cy = r * TILE_SIZE + TILE_SIZE / 2;
        world.medallionsCollected.add(`${c},${r}`);
        const pts = Math.round(1000 * mult);
        player.score += pts;
        spawnScorePopup(world, cx, cy - 8, String(pts), '#ffe04d');
        for (let i = 0; i < 12; i++) {
          const a = (Math.PI * 2 * i) / 12;
          spawnParticle(world, {
            x: cx,
            y: cy,
            vx: Math.cos(a) * 85,
            vy: Math.sin(a) * 85 - 20,
            life: 0.55,
            color: i % 2 === 0 ? '#ffd83d' : '#ffffff',
            size: 3,
            gravity: 160,
            type: 'star',
          });
        }
        audio?.playSfx?.('medallion');
      } else if (tile === TILES.PRISM_BLOOM) {
        setTile(world, c, r, TILES.EMPTY);
        triggerDreamSurge(world, player, audio);
      } else if (tile === TILES.HAZARD) {
        const hx = c * TILE_SIZE + 3;
        const hy = r * TILE_SIZE + 4;
        const hw = TILE_SIZE - 6;
        const hh = TILE_SIZE - 4;
        const overlap =
          player.x < hx + hw &&
          player.x + player.w > hx &&
          player.y < hy + hh &&
          player.y + player.h > hy;
        if (overlap) {
          damagePlayer(player, world, audio);
          if (!player.alive) return;
        }
      }
    }
  }
}

function checkCheckpointAndGoal(player, world, audio) {
  if (world.checkpoint && !world.checkpointReached) {
    const cp = world.checkpoint;
    const crossedX = player.x + player.w >= cp.x && player.x <= cp.x + 20;
    const nearY = player.y + player.h >= cp.y - 44 && player.y <= cp.y + 8;
    if (crossedX && nearY) {
      world.checkpointReached = true;
      if (player.power === POWER_STATES.SMALL) {
        player.power = POWER_STATES.SUPER;
        player.y -= TALL_HEIGHT - player.h;
        player.h = TALL_HEIGHT;
      }
      spawnScorePopup(world, cp.x + 8, cp.y - 36, 'MIDWAY!', '#ffe878');
      for (let i = 0; i < 10; i++) {
        const a = (Math.PI * 2 * i) / 10;
        spawnParticle(world, {
          x: cp.x + 8,
          y: cp.y - 20,
          vx: Math.cos(a) * 70,
          vy: Math.sin(a) * 70 - 25,
          life: 0.5,
          color: i % 2 === 0 ? '#ffffff' : '#ffd84d',
          size: 3,
          gravity: 120,
          type: 'sparkle',
        });
      }
      audio?.playSfx?.('checkpoint');
    }
  }

  if (world.goal && !world.goalReached && !(world.bossRequired && !world.bossDefeated)) {
    const g = world.goal;
    // Trigger as Kip crosses the shrine center beam (g.x + 12..36) so passthrough is clearly visible
    if (player.x + player.w >= g.x + 12 && player.x <= g.x + 36) {
      world.goalReached = true;
      const bar = world.goalBarY ?? 0.5;
      const orbY = g.y - 20 - bar * 56;
      const hitOrb =
        player.y - 8 <= orbY + 12 && player.y + player.h + 4 >= orbY - 12;

      let bonus = 100;
      if (hitOrb) {
        if (bar >= 0.85) {
          bonus = 5000;
          awardOneUp(world, player, g.x + 18, orbY - 12, audio);
        } else if (bar >= 0.65) {
          bonus = 2000;
        } else if (bar >= 0.4) {
          bonus = 1000;
        } else {
          bonus = 500;
        }
      }

      const speedMult = Number.isFinite(world?.speedScoreMult) ? world.speedScoreMult : 1;
      const scaledBonus = Math.round(bonus * speedMult);
      world.goalBonus = scaledBonus;
      world.goalHitOrb = hitOrb;
      world.goalImpactY = orbY;
      world.goalFlashTimer = 1.1;

      player.victory = true;
      player.victoryTimer = 0;
      player.victoryLanded = Boolean(player.onGround);
      player.victoryLandedTimer = 0;
      player.victoryStartX = g.x + 18;
      player.facing = 1;
      player.spinning = false;
      player.gliding = false;
      player.wallSliding = 0;
      player.crouching = false;
      // Preserve Kip's natural flight/forward arc so he visibly sails through the shrine archway
      player.vx = Math.max(96, Math.min(165, player.vx > 20 ? player.vx : 112));
      if (player.carryingShell) {
        player.carryingShell.alive = false;
        player.carryingShell = null;
      }

      // Gently puff away remaining enemies so nothing lingers past the goal shrine
      if (Array.isArray(world._enemies)) {
        for (let i = 0; i < world._enemies.length; i++) {
          const e = world._enemies[i];
          if (e && e.alive) {
            e.alive = false;
            e.state = 'shattered';
            spawnParticle(world, {
              x: e.x + (e.w ?? 16) / 2,
              y: e.y + (e.h ?? 16) / 2,
              vx: 0,
              vy: -30,
              life: 0.35,
              color: '#fff5a3',
              size: 3,
              type: 'sparkle',
            });
          }
        }
      }

      if (hitOrb) {
        world.cameraShake = Math.max(world.cameraShake || 0, 4);
        spawnScorePopup(world, g.x + 18, orbY - 12, `ORB HIT! ${scaledBonus}`, '#ffe04d');
        for (let i = 0; i < 24; i++) {
          const a = (Math.PI * 2 * i) / 24;
          spawnParticle(world, {
            x: g.x + 18,
            y: orbY,
            vx: Math.cos(a) * (75 + (i % 3) * 40),
            vy: Math.sin(a) * (75 + (i % 3) * 40) - 35,
            life: 0.85,
            color: i % 3 === 0 ? '#ffd83d' : i % 3 === 1 ? '#6ef4ff' : '#ffffff',
            size: 3,
            gravity: 160,
            type: 'star',
          });
        }
      } else {
        spawnScorePopup(world, g.x + 18, player.y - 10, `CLEAR +${scaledBonus}`, '#8cf0ff');
        for (let i = 0; i < 12; i++) {
          const a = (Math.PI * 2 * i) / 12;
          spawnParticle(world, {
            x: g.x + 18,
            y: player.y + player.h / 2,
            vx: Math.cos(a) * 55,
            vy: Math.sin(a) * 55 - 20,
            life: 0.55,
            color: i % 2 === 0 ? '#8cf0ff' : '#fff5a3',
            size: 2,
            gravity: 120,
            type: 'sparkle',
          });
        }
      }
      audio?.playSfx?.('goal');
    }
  }
}

function updateAfterimages(player, world, dt) {
  for (let i = player.afterimages.length - 1; i >= 0; i--) {
    player.afterimages[i].alpha -= dt * 2.5;
    if (player.afterimages[i].alpha <= 0) {
      player.afterimages.splice(i, 1);
    }
  }

  const shouldTrail =
    Boolean(world?.dreamEffect) ||
    player.dizzyTimer > 0 ||
    player.pMeter >= 0.9 ||
    player.stompCombo >= 2 ||
    player.comboStreak >= 2;

  if (!shouldTrail) {
    player.afterimageTimer = 0;
    return;
  }

  player.afterimageTimer -= dt;
  if (player.afterimageTimer <= 0) {
    player.afterimageTimer = 0.045;
    player.afterimages.push({
      x: player.x,
      y: player.y,
      facing: player.facing,
      animState: player.animState,
      animFrame: Math.floor(player.animTimer * 10) % 4,
      power: player.power,
      alpha: 0.72,
      hue: ((world?.tick ?? 0) * 14) % 360,
    });
    while (player.afterimages.length > 6) {
      player.afterimages.shift();
    }
  }
}

function updateAnimState(player, dt) {
  player.animTimer += dt;
  if (!player.alive || player.dead) {
    player.animState = 'hurt';
  } else if (player.victory) {
    if (!player.onGround) {
      player.animState = player.vy < 0 ? 'jump' : 'fall';
    } else if (Math.abs(player.vx) > 8) {
      player.animState = 'run';
    } else {
      player.animState = 'victory';
    }
  } else if (player.hurtFlashTimer > 0) {
    player.animState = 'hurt';
  } else if (player.spinning) {
    player.animState = 'spin';
  } else if (player.wallSliding !== 0) {
    player.animState = 'wall_slide';
  } else if (player.gliding) {
    player.animState = 'glide';
  } else if (!player.onGround) {
    player.animState = player.vy < 0 ? 'jump' : 'fall';
  } else if (player.crouching) {
    player.animState = 'crouch';
  } else if (player.skidding) {
    player.animState = 'skid';
  } else if (player.carryingShell) {
    player.animState = 'carry';
  } else if (Math.abs(player.vx) > 8) {
    player.animState = player.sprinting ? 'sprint' : 'run';
  } else {
    player.animState = 'idle';
  }
}

export function updatePlayer(player, input, world, enemies, audio, dt) {
  if (!player || !world) {
    return { died: false, reachedGoal: false, goalBonus: 0, cameraShake: 0 };
  }
  if (enemies) world._enemies = enemies;

  if (player.dead || !player.alive) {
    player.deathTimer += dt;
    player.vy = Math.min(player.vy + PHYSICS.GRAVITY * dt, PHYSICS.MAX_FALL);
    player.y += player.vy * dt;
    updateAnimState(player, dt);
    const shake = world.cameraShake;
    world.cameraShake = 0;
    return { died: true, reachedGoal: false, goalBonus: 0, cameraShake: shake };
  }

  if (player.victory) {
    player.victoryTimer += dt;
    player.facing = 1;

    // Once Kip lands on the ground past the shrine, trot briefly clear of the pillars then pose!
    if (player.victoryLanded) {
      player.victoryLandedTimer += dt;
      const clearedPillar = player.x >= (player.victoryStartX || 0) + 34;
      player.vx = player.victoryLandedTimer < 0.45 || !clearedPillar ? 68 : 0;
    } else if (world.tick % 4 === 0) {
      spawnParticle(world, {
        x: player.x + player.w / 2,
        y: player.y + player.h / 2,
        vx: -24,
        vy: -12,
        life: 0.25,
        color: world.goalHitOrb ? '#ffe459' : '#8cf0ff',
        size: 2,
        type: 'sparkle',
      });
    }

    const prevBottom = player.y + player.h;
    player.vy = Math.min(player.vy + PHYSICS.GRAVITY * dt, PHYSICS.MAX_FALL);
    player.x = Math.min(world.widthPx - player.w - 4, player.x + player.vx * dt);
    player.y += player.vy * dt;

    if (player.vy >= 0) {
      const footRow = Math.floor((player.y + player.h) / TILE_SIZE);
      const c1 = Math.floor((player.x + 1) / TILE_SIZE);
      const c2 = Math.floor((player.x + player.w - 1) / TILE_SIZE);
      const hitSolid = isSolidTile(world, c1, footRow) || isSolidTile(world, c2, footRow);
      const hitOneWay =
        (isOneWayTile(world, c1, footRow) || isOneWayTile(world, c2, footRow)) &&
        prevBottom <= footRow * TILE_SIZE + 5;
      if (hitSolid || hitOneWay) {
        const justLanded = !player.victoryLanded;
        player.y = footRow * TILE_SIZE - player.h;
        player.vy = 0;
        player.onGround = true;
        player.victoryLanded = true;
        if (justLanded) {
          for (let d = -1; d <= 1; d += 2) {
            spawnParticle(world, {
              x: player.x + player.w / 2,
              y: player.y + player.h - 1,
              vx: d * 36,
              vy: -22,
              life: 0.28,
              color: '#fff5d6',
              size: 3,
              type: 'dust',
            });
          }
        }
      } else {
        player.onGround = false;
      }
    } else {
      player.onGround = false;
    }

    updateAnimState(player, dt);
    const shake = world.cameraShake;
    world.cameraShake = 0;
    return {
      died: false,
      reachedGoal: true,
      goalBonus: world.goalBonus,
      cameraShake: shake,
    };
  }

  // Active Dream Surge flags
  const isMoonbounce = world.dreamEffect === DREAM_EFFECTS.MOONBOUNCE;
  const isHyper = world.dreamEffect === DREAM_EFFECTS.HYPER;

  // Timers
  if (player.invulnTimer > 0) player.invulnTimer = Math.max(0, player.invulnTimer - dt);
  if (player.hurtFlashTimer > 0) player.hurtFlashTimer = Math.max(0, player.hurtFlashTimer - dt);
  if (player.skidSfxTimer > 0) player.skidSfxTimer = Math.max(0, player.skidSfxTimer - dt);
  if (player.kickAnimTimer > 0) player.kickAnimTimer = Math.max(0, player.kickAnimTimer - dt);
  if (player.fireCooldown > 0) player.fireCooldown = Math.max(0, player.fireCooldown - dt);
  if (player.wallKickLockTimer > 0) {
    player.wallKickLockTimer = Math.max(0, player.wallKickLockTimer - dt);
  }

  // Dizzy Prism countdown & playful floating bubble particles
  if (player.dizzyTimer > 0) {
    player.dizzyTimer = Math.max(0, player.dizzyTimer - dt);
    player.dizzyBubbleTimer -= dt;
    if (player.dizzyBubbleTimer <= 0) {
      player.dizzyBubbleTimer = 0.16;
      spawnParticle(world, {
        x: player.x + player.w / 2 + (Math.random() - 0.5) * 14,
        y: player.y + 4,
        vx: (Math.random() - 0.5) * 24,
        vy: -28 - Math.random() * 18,
        life: 0.55,
        color: RAINBOW_COLORS[Math.floor(Math.random() * RAINBOW_COLORS.length)],
        size: 3,
        type: 'bubble',
      });
    }
  }

  // Reserve Item Box manual drop
  if (isJustPressed(input, 'reserve') && player.reserveItem) {
    dropReserveItem(world, player, audio);
  }

  // Solar Kip projectile launch (F or tap Run/X/Shift when not carrying a shell)
  if (
    player.power === POWER_STATES.SOLAR &&
    !player.carryingShell &&
    !player.crouching &&
    (player.fireCooldown ?? 0) <= 0 &&
    isJustPressed(input, 'fire')
  ) {
    if (spawnSolarBolt(world, player, audio)) {
      player.fireCooldown = 0.24;
      player.kickAnimTimer = 0.12;
    }
  }

  const leftHeld = isHeld(input, 'left');
  const rightHeld = isHeld(input, 'right');
  const downHeld = isHeld(input, 'down');
  const runHeld = isHeld(input, 'run');
  const jumpHeld = isHeld(input, 'jump');
  const spinHeld = isHeld(input, 'spin');

  player.jumpHeld = jumpHeld || spinHeld;
  player.wantsCarry = runHeld;

  const moveDir = (rightHeld ? 1 : 0) - (leftHeld ? 1 : 0);

  // Smooth crouch hitbox reduction & ceiling-clearance check when standing back up
  const wantsCrouch = player.onGround && downHeld && !player.carryingShell;
  let forcedCrouch = false;
  if (player.power > POWER_STATES.SMALL) {
    if (wantsCrouch) {
      if (player.h > CROUCH_HEIGHT) {
        player.y += player.h - CROUCH_HEIGHT;
        player.h = CROUCH_HEIGHT;
      }
      player.crouching = true;
    } else if (player.h < TALL_HEIGHT) {
      if (canStandUp(world, player)) {
        player.y -= TALL_HEIGHT - player.h;
        player.h = TALL_HEIGHT;
        player.crouching = false;
      } else {
        player.crouching = true;
        forcedCrouch = true;
      }
    } else {
      player.crouching = false;
    }
  } else {
    player.crouching = wantsCrouch;
  }

  // Horizontal velocity, acceleration, friction, dizzy floatiness & Hyper boost
  const speedMult = isHyper ? 1.22 : 1;
  const accelMult = isHyper ? 1.3 : 1;
  const frictionMult = player.dizzyTimer > 0 ? 0.62 : 1;
  const maxSpeed = (runHeld ? PHYSICS.RUN_SPEED : PHYSICS.WALK_SPEED) * speedMult;

  if (player.onGround) {
    if (moveDir !== 0 && forcedCrouch) {
      // Gentle crawl so Kip can always exit a 1-tile low ceiling cleanly
      player.skidding = false;
      player.facing = moveDir;
      const crawlSpeed = 58 * speedMult;
      player.vx += moveDir * PHYSICS.ACCEL * 0.75 * dt;
      if (Math.abs(player.vx) > crawlSpeed) {
        player.vx = Math.sign(player.vx) * crawlSpeed;
      }
    } else if (moveDir !== 0 && !player.crouching) {
      const reversing =
        Math.sign(player.vx) !== 0 &&
        Math.sign(player.vx) !== moveDir &&
        Math.abs(player.vx) > 42;

      if (reversing) {
        player.skidding = true;
        player.facing = moveDir;
        const delta = PHYSICS.SKID_DECEL * frictionMult * dt;
        if (Math.abs(player.vx) <= delta) {
          player.vx = 0;
        } else {
          player.vx -= Math.sign(player.vx) * delta;
        }
        if (player.skidSfxTimer <= 0) {
          audio?.playSfx?.('skid');
          player.skidSfxTimer = 0.14;
          spawnParticle(world, {
            x: player.x + player.w / 2,
            y: player.y + player.h - 2,
            vx: -moveDir * 35,
            vy: -24,
            life: 0.25,
            color: '#efe7d2',
            size: 3,
            type: 'dust',
          });
        }
      } else {
        player.skidding = false;
        player.facing = moveDir;
        if (Math.abs(player.vx) > maxSpeed && Math.sign(player.vx) === moveDir) {
          player.vx -=
            Math.sign(player.vx) *
            Math.min(Math.abs(player.vx) - maxSpeed, PHYSICS.FRICTION * 0.5 * dt);
        } else {
          player.vx += moveDir * PHYSICS.ACCEL * accelMult * dt;
          if (Math.abs(player.vx) > maxSpeed) {
            player.vx = Math.sign(player.vx) * maxSpeed;
          }
        }
      }
    } else {
      player.skidding = false;
      const fric = PHYSICS.FRICTION * frictionMult * dt;
      if (Math.abs(player.vx) <= fric) {
        player.vx = 0;
      } else {
        player.vx -= Math.sign(player.vx) * fric;
      }
    }
  } else {
    player.skidding = false;
    if (moveDir !== 0 && player.wallKickLockTimer <= 0) {
      player.facing = moveDir;
      const airCap = Math.max(maxSpeed, Math.abs(player.vx));
      player.vx += moveDir * PHYSICS.AIR_ACCEL * accelMult * dt;
      if (Math.abs(player.vx) > airCap) {
        player.vx = Math.sign(player.vx) * airCap;
      }
    }
  }

  // Gentle sinusoidal dizzy drift nudge (fun & controllable, never reverses controls)
  if (player.dizzyTimer > 0 && (!player.onGround || Math.abs(player.vx) > 5)) {
    const sway = Math.sin(player.animTimer * 4.5) * 44 * dt;
    player.vx += sway;
  }

  // P-Meter charging (2x faster during Hyper!) & sprint sparks
  const pChargeRate = isHyper ? 1.7 : 0.85;
  if (
    player.onGround &&
    runHeld &&
    !player.skidding &&
    !player.crouching &&
    Math.abs(player.vx) >= PHYSICS.RUN_SPEED * 0.85
  ) {
    player.pMeter = Math.min(1, player.pMeter + pChargeRate * dt);
  } else if (player.onGround) {
    player.pMeter = Math.max(0, player.pMeter - 0.55 * dt);
  } else if (Math.abs(player.vx) < PHYSICS.WALK_SPEED) {
    player.pMeter = Math.max(0, player.pMeter - 0.22 * dt);
  }

  player.sprinting = player.pMeter >= 0.99;
  if (player.sprinting && player.onGround && Math.abs(player.vx) > 140) {
    player.sparkTimer -= dt;
    if (player.sparkTimer <= 0) {
      player.sparkTimer = 0.08;
      spawnParticle(world, {
        x: player.x + (player.facing > 0 ? 0 : player.w),
        y: player.y + player.h - 3,
        vx: -player.facing * 45,
        vy: -18 - Math.random() * 18,
        life: 0.24,
        color: isHyper ? '#ff77ff' : '#ffe55c',
        size: 2,
        type: 'sparkle',
      });
    }
  }

  // Coyote time & jump/spin buffers
  if (player.onGround) {
    player.coyoteTimer = PHYSICS.COYOTE_TIME;
  } else {
    player.coyoteTimer = Math.max(0, player.coyoteTimer - dt);
  }

  if (isJustPressed(input, 'jump')) {
    player.jumpBufferTimer = PHYSICS.JUMP_BUFFER;
  } else if (typeof input?.jumpBuffer === 'number' && input.jumpBuffer > player.jumpBufferTimer) {
    player.jumpBufferTimer = input.jumpBuffer;
  } else {
    player.jumpBufferTimer = Math.max(0, player.jumpBufferTimer - dt);
  }

  if (isJustPressed(input, 'spin')) {
    player.spinBufferTimer = PHYSICS.JUMP_BUFFER;
  } else if (typeof input?.spinBuffer === 'number' && input.spinBuffer > player.spinBufferTimer) {
    player.spinBufferTimer = input.spinBuffer;
  } else {
    player.spinBufferTimer = Math.max(0, player.spinBufferTimer - dt);
  }

  // Detect wall contact while airborne for Wall-Slide & Wall-Kick
  const touchingLeftWall = isTouchingWall(world, player, -1);
  const touchingRightWall = isTouchingWall(world, player, 1);

  if (!player.onGround && player.vy > 0) {
    if (touchingLeftWall && leftHeld) {
      player.wallSliding = -1;
    } else if (touchingRightWall && rightHeld) {
      player.wallSliding = 1;
    } else {
      player.wallSliding = 0;
    }
  } else {
    player.wallSliding = 0;
  }

  // Execute Ground Jump / Spin Jump / Wall-Kick
  // Running momentum smoothly boosts jump height as Kip accelerates above walk speed (plus full P-Meter kicker!)
  const jumpMult = isMoonbounce ? 1.12 : 1;
  const absVx = Math.abs(player.vx);
  const momentumFloor = PHYSICS.WALK_SPEED * 0.85;
  const momentumRatio = Math.max(
    0,
    Math.min(1, (absVx - momentumFloor) / Math.max(1, PHYSICS.RUN_SPEED - momentumFloor))
  );
  const sprintKicker = player.pMeter >= 0.95 ? (PHYSICS.SPRINT_JUMP_BONUS ?? -14) : 0;
  const runBonus = PHYSICS.RUN_JUMP_BONUS * momentumRatio + sprintKicker;

  if (player.spinBufferTimer > 0 && player.coyoteTimer > 0) {
    player.vy = (PHYSICS.SPIN_JUMP_VEL + runBonus * 0.65) * jumpMult;
    player.onGround = false;
    player.ridingPlatform = null;
    player.wallSliding = 0;
    player.spinning = true;
    player.gliding = false;
    player.coyoteTimer = 0;
    player.spinBufferTimer = 0;
    player.jumpBufferTimer = 0;
    input?.consumeSpinBuffer?.();
    input?.consumeJumpBuffer?.();
    player.jumpCutApplied = false;
    audio?.playSfx?.('spinJump');
    for (let i = -1; i <= 1; i += 2) {
      spawnParticle(world, {
        x: player.x + player.w / 2,
        y: player.y + player.h - 2,
        vx: i * 48,
        vy: -16,
        life: 0.24,
        color: isMoonbounce ? '#78f0ff' : '#ffffff',
        size: 3,
        type: 'dust',
      });
    }
  } else if (player.jumpBufferTimer > 0 && player.coyoteTimer > 0) {
    player.vy = (PHYSICS.JUMP_VEL + runBonus) * jumpMult;
    player.onGround = false;
    player.ridingPlatform = null;
    player.wallSliding = 0;
    player.spinning = false;
    player.gliding = false;
    player.coyoteTimer = 0;
    player.jumpBufferTimer = 0;
    input?.consumeJumpBuffer?.();
    player.jumpCutApplied = false;
    audio?.playSfx?.('jump');
    if (momentumRatio >= 0.65) {
      for (let i = -1; i <= 1; i += 2) {
        spawnParticle(world, {
          x: player.x + player.w / 2,
          y: player.y + player.h - 2,
          vx: i * 38 - player.vx * 0.15,
          vy: -18,
          life: 0.24,
          color: player.pMeter >= 0.95 ? '#ffe459' : '#fff5d6',
          size: 2,
          type: 'sparkle',
        });
      }
    }
    spawnParticle(world, {
      x: player.x + player.w / 2,
      y: player.y + player.h - 1,
      vx: -player.vx * 0.15,
      vy: -12,
      life: 0.2,
      color: isMoonbounce ? '#78f0ff' : '#efe7d2',
      size: 3,
      type: 'dust',
    });
  } else if (
    !player.onGround &&
    player.coyoteTimer <= 0 &&
    (player.jumpBufferTimer > 0 || player.spinBufferTimer > 0) &&
    (player.wallSliding !== 0 || touchingLeftWall || touchingRightWall)
  ) {
    // Crisp Wall-Kick!
    const wallDir =
      player.wallSliding !== 0 ? player.wallSliding : touchingLeftWall ? -1 : 1;
    const isSpinKick = player.spinBufferTimer > 0 && player.jumpBufferTimer <= 0;
    player.vx = -wallDir * PHYSICS.WALL_KICK_VX;
    player.vy = PHYSICS.WALL_KICK_VY * jumpMult;
    player.facing = -wallDir;
    player.wallSliding = 0;
    player.wallKickLockTimer = 0.11;
    player.spinning = isSpinKick;
    player.gliding = false;
    player.jumpBufferTimer = 0;
    player.spinBufferTimer = 0;
    input?.consumeJumpBuffer?.();
    input?.consumeSpinBuffer?.();
    player.jumpCutApplied = false;
    audio?.playSfx?.('wallKick');
    const wx = wallDir < 0 ? player.x : player.x + player.w;
    const wy = player.y + player.h * 0.5;
    for (let i = 0; i < 6; i++) {
      spawnParticle(world, {
        x: wx,
        y: wy + (Math.random() - 0.5) * 10,
        vx: -wallDir * (45 + Math.random() * 55),
        vy: -35 - Math.random() * 35,
        life: 0.25,
        color: i % 2 === 0 ? '#ffffff' : '#78f0ff',
        size: 3,
        type: 'sparkle',
      });
    }
  }

  // Variable jump height
  if (!player.onGround && player.vy < -50 && !jumpHeld && !spinHeld && !player.jumpCutApplied) {
    player.vy *= PHYSICS.JUMP_CUT_MULT;
    player.jumpCutApplied = true;
  }

  // Gravity, Breeze Glide, and Wall-Slide fall cap
  const gravity = PHYSICS.GRAVITY * (isMoonbounce ? 0.58 : 1);
  player.vy += gravity * dt;

  if (player.wallSliding !== 0) {
    player.gliding = false;
    player.vy = Math.min(player.vy, PHYSICS.WALL_SLIDE_MAX_FALL);
    player.wallSlideParticleTimer -= dt;
    if (player.wallSlideParticleTimer <= 0) {
      player.wallSlideParticleTimer = 0.09;
      spawnParticle(world, {
        x: player.wallSliding < 0 ? player.x : player.x + player.w,
        y: player.y + player.h * 0.6,
        vx: -player.wallSliding * 18,
        vy: -14,
        life: 0.22,
        color: '#e8e0cc',
        size: 2,
        type: 'dust',
      });
    }
  } else if (
    player.power === POWER_STATES.BREEZE &&
    !player.onGround &&
    !player.spinning &&
    player.vy > 0 &&
    jumpHeld
  ) {
    player.gliding = true;
    player.vy = Math.min(player.vy, PHYSICS.GLIDE_MAX_FALL);
    player.glideParticleTimer -= dt;
    if (player.glideParticleTimer <= 0) {
      player.glideParticleTimer = 0.09;
      spawnParticle(world, {
        x: player.x + player.w / 2 + (Math.random() * 10 - 5),
        y: player.y + 8,
        vx: -player.vx * 0.2,
        vy: -14,
        life: 0.28,
        color: '#66f2aa',
        size: 2,
        type: 'sparkle',
      });
    }
  } else {
    player.gliding = false;
    player.vy = Math.min(player.vy, PHYSICS.MAX_FALL);
  }

  // Carry along moving platform before integrating player velocity
  if (player.ridingPlatform) {
    player.x += player.ridingPlatform.dx;
    player.y += player.ridingPlatform.dy;
  }

  // Horizontal movement & AABB tile collision
  player.x += player.vx * dt;
  if (player.x < 0) {
    player.x = 0;
    player.vx = 0;
  } else if (player.x + player.w > world.widthPx) {
    player.x = world.widthPx - player.w;
    player.vx = 0;
  }

  const topRowX = Math.floor((player.y + 1) / TILE_SIZE);
  const bottomRowX = Math.floor((player.y + player.h - 1) / TILE_SIZE);

  if (player.vx > 0 || (player.ridingPlatform && player.ridingPlatform.dx > 0)) {
    const rightCol = Math.floor((player.x + player.w) / TILE_SIZE);
    for (let r = topRowX; r <= bottomRowX; r++) {
      if (isSolidTile(world, rightCol, r)) {
        player.x = rightCol * TILE_SIZE - player.w - 0.001;
        player.vx = 0;
        break;
      }
    }
  } else if (player.vx < 0 || (player.ridingPlatform && player.ridingPlatform.dx < 0)) {
    const leftCol = Math.floor(player.x / TILE_SIZE);
    for (let r = topRowX; r <= bottomRowX; r++) {
      if (isSolidTile(world, leftCol, r)) {
        player.x = (leftCol + 1) * TILE_SIZE + 0.001;
        player.vx = 0;
        break;
      }
    }
  }

  // Boss Arena sealing: strictly clamp Kip inside [left + 2, right - w - 2] regardless of Y (no jumping over!)
  if (world.bossArenaLocked && world.bossArena) {
    const minArenaX = world.bossArena.left + 2;
    const maxArenaX = world.bossArena.right - player.w - 2;
    if (maxArenaX >= minArenaX) {
      if (player.x < minArenaX) {
        player.x = minArenaX;
        if (player.vx < 0) player.vx = 0;
      } else if (player.x > maxArenaX) {
        player.x = maxArenaX;
        if (player.vx > 0) player.vx = 0;
      }
    }
  }

  // Vertical movement & AABB tile / one-way / moving platform collision
  const prevBottom = player.y + player.h;
  const landingVy = player.vy;
  player.y += player.vy * dt;
  player.onGround = false;
  player.ridingPlatform = null;

  const leftColY = Math.floor((player.x + 1) / TILE_SIZE);
  const rightColY = Math.floor((player.x + player.w - 1) / TILE_SIZE);

  if (player.vy < 0) {
    const headRow = Math.floor(player.y / TILE_SIZE);
    const hitCols = [];
    for (let c = leftColY; c <= rightColY; c++) {
      if (isSolidTile(world, c, headRow)) {
        hitCols.push(c);
      }
    }
    if (hitCols.length > 0) {
      player.y = (headRow + 1) * TILE_SIZE + 0.001;
      player.vy = 0;
      const centerX = player.x + player.w / 2;
      let bestCol = hitCols[0];
      let bestDist = Infinity;
      for (const c of hitCols) {
        const dist = Math.abs(c * TILE_SIZE + TILE_SIZE / 2 - centerX);
        if (dist < bestDist) {
          bestDist = dist;
          bestCol = c;
        }
      }
      bumpBlock(world, bestCol, headRow, player, audio, enemies);
    }
  } else {
    const footRow = Math.floor((player.y + player.h) / TILE_SIZE);
    let landedSolid = false;
    let bounceCol = -1;
    let spinBrickCol = -1;

    for (let c = leftColY; c <= rightColY; c++) {
      const solid = isSolidTile(world, c, footRow);
      const oneWay = isOneWayTile(world, c, footRow) && prevBottom <= footRow * TILE_SIZE + 4;
      if (solid || oneWay) {
        landedSolid = true;
        const tileId = getTile(world, c, footRow);
        if (tileId === TILES.BOUNCE) {
          bounceCol = c;
        } else if (
          tileId === TILES.BRICK &&
          player.spinning &&
          player.power > POWER_STATES.SMALL
        ) {
          spinBrickCol = c;
        }
      }
    }

    if (landedSolid) {
      if (bounceCol !== -1) {
        player.y = footRow * TILE_SIZE - player.h;
        player.vy = jumpHeld || spinHeld ? PHYSICS.BOUNCE_VEL * 1.08 : PHYSICS.BOUNCE_VEL;
        player.onGround = false;
        player.wallSliding = 0;
        player.spinning = false;
        player.gliding = false;
        player.stompCombo = 0;
        player.comboStreak = 0;
        player.jumpCutApplied = true;
        bumpBlock(world, bounceCol, footRow, player, audio, enemies);
        audio?.playSfx?.('bounce');
        for (let i = 0; i < 6; i++) {
          spawnParticle(world, {
            x: bounceCol * TILE_SIZE + 8,
            y: footRow * TILE_SIZE,
            vx: (Math.random() - 0.5) * 130,
            vy: -60 - Math.random() * 70,
            life: 0.35,
            color: '#ff6b6b',
            size: 3,
            type: 'sparkle',
          });
        }
      } else if (spinBrickCol !== -1) {
        bumpBlock(world, spinBrickCol, footRow, player, audio, enemies);
        player.y = footRow * TILE_SIZE - player.h - 1;
        player.vy = -180;
        player.onGround = false;
        player.wallSliding = 0;
        player.jumpCutApplied = false;
      } else {
        player.y = footRow * TILE_SIZE - player.h;
        player.vy = 0;
        player.onGround = true;
        player.wallSliding = 0;
        player.spinning = false;
        player.gliding = false;
        player.stompCombo = 0;
        player.comboStreak = 0;
        player.jumpCutApplied = false;
      }
    }

    // Moving platform one-way landing
    if (!player.onGround && player.vy >= 0) {
      for (const plat of world.platforms) {
        const horiz = player.x + player.w > plat.x && player.x < plat.x + plat.w;
        const crossedTop = prevBottom <= plat.prevY + 6 && player.y + player.h >= plat.y;
        if (horiz && crossedTop) {
          player.y = plat.y - player.h;
          player.vy = 0;
          player.onGround = true;
          player.ridingPlatform = plat;
          player.wallSliding = 0;
          player.spinning = false;
          player.gliding = false;
          player.stompCombo = 0;
          player.comboStreak = 0;
          player.jumpCutApplied = false;
          break;
        }
      }
    }
  }

  // Re-evaluate wallSliding cleanly after collision resolution
  if (player.onGround) {
    player.wallSliding = 0;
  }

  updateCarriedShell(player, input, world, enemies, audio);
  checkCollectiblesAndHazards(player, world, audio);

  if (player.alive && (player.y > world.heightPx + 32 || world.timeLeft <= 0)) {
    killPlayer(player, world, audio);
  }

  if (player.alive) {
    checkCheckpointAndGoal(player, world, audio);
  }

  updateAnimState(player, dt);
  updateAfterimages(player, world, dt);

  const shake = world.cameraShake;
  world.cameraShake = 0;

  return {
    died: !player.alive || player.dead,
    reachedGoal: world.goalReached,
    goalBonus: world.goalBonus,
    cameraShake: shake,
  };
}
