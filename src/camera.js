import { VIEWPORT } from './constants.js';

function clamp(val, min, max) {
  return val < min ? min : val > max ? max : val;
}

export function createCamera(worldWidthPx, worldHeightPx) {
  const initMaxY = Math.max(0, worldHeightPx - VIEWPORT.height);

  let fx = 0;
  let fy = initMaxY;
  let lookahead = 32;

  let shakeTimer = 0;
  let shakeDuration = 0;
  let shakeIntensity = 0;

  const camera = {
    x: 0,
    y: Math.round(initMaxY),
    shakeX: 0,
    shakeY: 0,
    worldWidthPx,
    worldHeightPx,

    snapTo(player) {
      if (!player) return;
      const vw = VIEWPORT.width;
      const vh = VIEWPORT.height;
      const maxX = Math.max(0, worldWidthPx - vw);
      const maxY = Math.max(0, worldHeightPx - vh);
      const facing = player.facing >= 0 ? 1 : -1;
      lookahead = facing * 32;
      const cx = player.x + (player.w || 14) * 0.5;
      const cy = player.y + (player.h || 20) * 0.5;
      fx = clamp(cx + lookahead - vw * 0.5, 0, maxX);
      fy = clamp(cy - vh * 0.58, 0, maxY);
      this.x = Math.round(fx);
      this.y = Math.round(fy);
      this.shakeX = 0;
      this.shakeY = 0;
    },

    shake(intensity = 3, duration = 0.2) {
      if (intensity <= 0 || duration <= 0) return;
      if (intensity >= shakeIntensity || shakeTimer <= 0) {
        shakeIntensity = intensity;
        shakeDuration = duration;
        shakeTimer = duration;
      }
    },

    update(player, dt = 1 / 60, world = null) {
      const vw = VIEWPORT.width;
      const vh = VIEWPORT.height;
      const maxX = Math.max(0, worldWidthPx - vw);
      const maxY = Math.max(0, worldHeightPx - vh);

      if (player) {
        const facing = player.facing >= 0 ? 1 : -1;
        const speedBoost = Math.abs(player.vx || 0) > 130 ? 16 : 0;
        const targetLookahead = facing * (32 + speedBoost);
        const lookAlpha = 1 - Math.exp(-4.5 * dt);
        lookahead += (targetLookahead - lookahead) * lookAlpha;

        const cx = player.x + (player.w || 14) * 0.5;
        const cy = player.y + (player.h || 20) * 0.5;

        let targetX;
        if (world?.bossArenaLocked && world.bossArena) {
          const arenaCenter = (world.bossArena.left + world.bossArena.right) * 0.5;
          targetX = clamp(arenaCenter - vw * 0.5, 0, maxX);
        } else {
          targetX = clamp(cx + lookahead - vw * 0.5, 0, maxX);
        }
        const xAlpha = 1 - Math.exp(-8.5 * dt);
        fx += (targetX - fx) * xAlpha;

        if (maxY > 0) {
          const screenY = cy - fy;
          let targetY = fy;
          const topDeadzone = vh * 0.34;
          const bottomDeadzone = vh * 0.68;

          if (screenY < topDeadzone) {
            targetY = cy - topDeadzone;
          } else if (screenY > bottomDeadzone) {
            targetY = cy - bottomDeadzone;
          } else if (player.onGround) {
            targetY = cy - vh * 0.58;
          }

          targetY = clamp(targetY, 0, maxY);
          const yRate = player.onGround ? 5.5 : 8.0;
          const yAlpha = 1 - Math.exp(-yRate * dt);
          fy += (targetY - fy) * yAlpha;
        } else {
          fy = 0;
        }

        fx = clamp(fx, 0, maxX);
        fy = clamp(fy, 0, maxY);
        this.x = Math.round(fx);
        this.y = Math.round(fy);
      } else {
        fx = clamp(fx, 0, maxX);
        fy = clamp(fy, 0, maxY);
        this.x = Math.round(fx);
        this.y = Math.round(fy);
      }

      if (shakeTimer > 0) {
        shakeTimer = Math.max(0, shakeTimer - dt);
        const progress = shakeDuration > 0 ? shakeTimer / shakeDuration : 0;
        const mag = shakeIntensity * progress;
        this.shakeX = Math.round((Math.random() * 2 - 1) * mag);
        this.shakeY = Math.round((Math.random() * 2 - 1) * mag);
        if (shakeTimer === 0) {
          shakeIntensity = 0;
          this.shakeX = 0;
          this.shakeY = 0;
        }
      } else {
        this.shakeX = 0;
        this.shakeY = 0;
      }
    },
  };

  return camera;
}
