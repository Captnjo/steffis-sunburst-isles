export const WIDTH = 480;
export const HEIGHT = 270;
export const VIEWPORT = { width: WIDTH, height: HEIGHT };

export function setViewportSize(w, h = HEIGHT) {
  const nextW = Number.isFinite(w) ? Math.round(w) : WIDTH;
  const nextH = Number.isFinite(h) ? Math.round(h) : HEIGHT;
  VIEWPORT.width = Math.max(280, Math.min(720, nextW));
  VIEWPORT.height = Math.max(240, Math.min(320, nextH));
  return VIEWPORT;
}

export function computeViewportForScreen(screenW, screenH) {
  const height = HEIGHT;
  const valid =
    Number.isFinite(screenW) && Number.isFinite(screenH) && screenW > 0 && screenH > 0;
  const aspect = valid ? screenW / screenH : WIDTH / HEIGHT;
  if (aspect >= 1.15) {
    const width = Math.max(312, Math.min(720, Math.round(height * aspect)));
    return { width, height, fullBleed: true };
  }
  const width = Math.max(280, Math.min(340, Math.round(height * Math.max(aspect, 1.05))));
  return { width, height, fullBleed: false };
}

export const TILE_SIZE = 16;
export const DT = 1 / 60;

export const TILES = {
  EMPTY: 0,
  GROUND_TOP: 1,
  GROUND_FILL: 2,
  BRICK: 3,
  Q_COIN: 4,
  Q_POWER: 5,
  Q_1UP: 6,
  USED: 7,
  TURN_BLOCK: 8,
  BRIDGE: 9,
  PIPE_TL: 10,
  PIPE_TR: 11,
  PIPE_BL: 12,
  PIPE_BR: 13,
  BOUNCE: 14,
  HAZARD: 15,
  STONE: 16,
  COIN: 17,
  MEDALLION: 18,
  PRISM_BLOOM: 19,
};

export const SOLID_TILES = new Set([
  TILES.GROUND_TOP,
  TILES.GROUND_FILL,
  TILES.BRICK,
  TILES.Q_COIN,
  TILES.Q_POWER,
  TILES.Q_1UP,
  TILES.USED,
  TILES.TURN_BLOCK,
  TILES.PIPE_TL,
  TILES.PIPE_TR,
  TILES.PIPE_BL,
  TILES.PIPE_BR,
  TILES.BOUNCE,
  TILES.STONE,
]);

export const ONEWAY_TILES = new Set([TILES.BRIDGE]);

export const POWER_STATES = {
  SMALL: 0,
  SUPER: 1,
  BREEZE: 2,
  SOLAR: 3,
};

export const HEROES = {
  KIP: 'kip',
  STEFI: 'stefi',
};

export const GAME_STATES = {
  TITLE: 'title',
  OVERWORLD: 'overworld',
  PLAYING: 'playing',
  PAUSED: 'paused',
  LEVEL_CLEAR: 'level_clear',
  GAME_OVER: 'game_over',
  VICTORY: 'victory',
};

export const DREAM_EFFECTS = {
  NONE: null,
  MOONBOUNCE: 'moonbounce',
  HYPER: 'hyper',
  CHRONO: 'chrono',
  ELASTIC: 'chrono',
};

export const SPEED_PRESETS = [
  { id: 'chill', label: 'CHILL', timeScale: 0.6, scoreMult: 0.5 },
  { id: 'cruise', label: 'CRUISE', timeScale: 0.7, scoreMult: 0.75 },
  { id: 'normal', label: 'NORMAL', timeScale: 0.8, scoreMult: 1.0 },
  { id: 'fast', label: 'FAST', timeScale: 0.95, scoreMult: 1.5 },
  { id: 'turbo', label: 'TURBO', timeScale: 1.12, scoreMult: 2.0 },
];

export const DEFAULT_SPEED_INDEX = 2;

export const PHYSICS = {
  GRAVITY: 980,
  MAX_FALL: 420,
  WALK_SPEED: 118,
  RUN_SPEED: 192,
  ACCEL: 680,
  AIR_ACCEL: 520,
  FRICTION: 760,
  SKID_DECEL: 1100,
  JUMP_VEL: -378,
  RUN_JUMP_BONUS: -42,
  SPRINT_JUMP_BONUS: -14,
  SPIN_JUMP_VEL: -346,
  JUMP_CUT_MULT: 0.48,
  BOUNCE_VEL: -440,
  GLIDE_MAX_FALL: 72,
  COYOTE_TIME: 0.10,
  JUMP_BUFFER: 0.10,
  WALL_SLIDE_MAX_FALL: 88,
  WALL_KICK_VX: 185,
  WALL_KICK_VY: -335,
};
