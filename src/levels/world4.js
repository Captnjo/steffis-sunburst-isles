import { TILES, TILE_SIZE } from '../constants.js';

const T = TILE_SIZE;

function createGrid(w, h) {
  return Array.from({ length: h }, () => new Array(w).fill(TILES.EMPTY));
}

function setTile(grid, col, row, tile) {
  if (row >= 0 && row < grid.length && col >= 0 && col < grid[0].length) {
    grid[row][col] = tile;
  }
}

function addFloatingIsland(grid, c1, c2, topRow, thickness = 2, tile = TILES.STONE) {
  for (let c = c1; c <= c2; c++) {
    for (let r = topRow; r < topRow + thickness; r++) {
      setTile(grid, c, r, tile);
    }
  }
}

function addBridge(grid, c1, c2, row) {
  for (let c = c1; c <= c2; c++) {
    setTile(grid, c, row, TILES.BRIDGE);
  }
}

function addCoinLine(grid, c1, c2, row) {
  for (let c = c1; c <= c2; c++) {
    setTile(grid, c, row, TILES.COIN);
  }
}

function addCoinArc(grid, startCol, baseRow, count, peakLift = 1) {
  const mid = (count - 1) / 2;
  for (let i = 0; i < count; i++) {
    const norm = mid === 0 ? 0 : (i - mid) / mid;
    const lift = Math.round((1 - norm * norm) * peakLift);
    setTile(grid, startCol + i, baseRow - lift, TILES.COIN);
  }
}

// ============================================================================
// STAGE 4-1: Prism Drift (Bramblewing + Fuzzmote + Phaseling, 10 enemies)
// ============================================================================
function buildStage4_1() {
  const WIDTH = 154;
  const HEIGHT = 20;
  const tiles = createGrid(WIDTH, HEIGHT);
  const enemies = [];
  const platforms = [];
  const decor = [];

  const addEnemy = (type, col, row, props) => {
    const entry = { type, x: col * T, y: row * T };
    if (props) entry.props = props;
    enemies.push(entry);
  };
  const addPlatform = (col, row, wTiles, vx = 0, vy = 0, rangeXTiles = 0, rangeYTiles = 0) => {
    platforms.push({
      x: col * T,
      y: row * T,
      w: wTiles * T,
      h: 12,
      vx,
      vy,
      rangeX: rangeXTiles * T,
      rangeY: rangeYTiles * T,
    });
  };
  const addDecor = (type, col, groundRow) => {
    decor.push({ type, x: col * T, y: groundRow * T });
  };

  // Section A: Star-Road Launchpad (cols 0..32)
  addFloatingIsland(tiles, 0, 14, 16, 2);
  addDecor('crystal', 2, 16);
  addDecor('sign', 4, 16);
  addDecor('torch', 7, 16);
  addDecor('crystal', 12, 16);

  setTile(tiles, 8, 12, TILES.Q_COIN);
  setTile(tiles, 9, 12, TILES.BRICK);
  setTile(tiles, 10, 12, TILES.Q_POWER);
  setTile(tiles, 11, 12, TILES.BRICK);
  setTile(tiles, 13, 14, TILES.PRISM_BLOOM);
  addCoinArc(tiles, 14, 13, 4, 1);

  // Floating island 2 (2-tile gap 15..16)
  addFloatingIsland(tiles, 17, 23, 15, 2);
  addDecor('crystal', 18, 15);
  addDecor('torch', 22, 15);
  addEnemy('fuzzmote', 20, 11);

  // Floating island 3 (2-tile gap 24..25) with Bounce Shroom launch
  addFloatingIsland(tiles, 26, 32, 14, 2);
  addDecor('crystal', 27, 14);
  setTile(tiles, 28, 10, TILES.Q_COIN);
  setTile(tiles, 29, 10, TILES.TURN_BLOCK);
  setTile(tiles, 31, 13, TILES.BOUNCE);

  // Section B: Bounce-Shroom Sky-Chain & Medallion #1 (cols 33..63)
  // Upper route
  addFloatingIsland(tiles, 35, 38, 10, 2);
  addCoinLine(tiles, 35, 36, 9);
  setTile(tiles, 37, 9, TILES.BOUNCE);
  addEnemy('bramblewing', 36, 12);

  addBridge(tiles, 42, 49, 7);
  addCoinLine(tiles, 43, 44, 6);
  setTile(tiles, 46, 5, TILES.MEDALLION);
  addEnemy('phaseling', 49, 6, { leash: 144 });

  // Lower safety islands & horizontal prism platform (every static gap <= 3 tiles)
  addFloatingIsland(tiles, 35, 40, 16, 2);
  addDecor('torch', 36, 16);
  addBridge(tiles, 43, 47, 16);
  addCoinArc(tiles, 43, 14, 5, 1);
  addPlatform(49, 14, 3, 44, 0, 4, 0);

  addFloatingIsland(tiles, 52, 60, 16, 2);
  addDecor('crystal', 53, 16);
  addDecor('torch', 59, 16);
  addEnemy('bramblewing', 57, 12);

  // Section C: Vertical Prism Lift & Drift Skyway (cols 61..98)
  addBridge(tiles, 63, 66, 15);
  addFloatingIsland(tiles, 68, 76, 16, 2);
  addDecor('crystal', 70, 16);
  setTile(tiles, 70, 12, TILES.Q_POWER);
  setTile(tiles, 74, 15, TILES.BOUNCE);
  addEnemy('fuzzmote', 72, 11);

  // Upper skyway -> Q_1UP, Prism Bloom #2 & Medallion #2
  addBridge(tiles, 76, 86, 8);
  setTile(tiles, 78, 4, TILES.Q_1UP);
  setTile(tiles, 80, 6, TILES.PRISM_BLOOM);
  addCoinLine(tiles, 81, 82, 7);
  setTile(tiles, 84, 6, TILES.MEDALLION);
  addEnemy('phaseling', 85, 9, { leash: 144 });

  // Mid Turn-Block crossing + vertical prism elevator
  for (let c = 79; c <= 82; c++) {
    setTile(tiles, c, 15, TILES.TURN_BLOCK);
  }
  addCoinLine(tiles, 79, 82, 13);

  addFloatingIsland(tiles, 85, 90, 16, 2);
  addDecor('crystal', 87, 16);

  // Vertical prism elevator sweeping rows 10..14 in cols 92..94 (clear air!)
  addPlatform(92, 14, 3, 0, -38, 0, 4);
  addBridge(tiles, 93, 96, 16);
  addEnemy('bramblewing', 91, 11);

  // Section D: Checkpoint Island, Final Cosmic Drift & Goal (cols 99..153)
  addFloatingIsland(tiles, 99, 110, 16, 2);
  addDecor('torch', 100, 16);
  addDecor('sign', 102, 16);
  addDecor('crystal', 108, 16);
  setTile(tiles, 105, 12, TILES.Q_POWER);
  setTile(tiles, 106, 12, TILES.Q_COIN);
  setTile(tiles, 108, 14, TILES.PRISM_BLOOM);

  // Drift islands (cols 112..135)
  addFloatingIsland(tiles, 113, 118, 15, 2);
  addDecor('crystal', 114, 15);
  setTile(tiles, 117, 14, TILES.BOUNCE);
  addEnemy('fuzzmote', 115, 11);

  // High Medallion #3 ribbon
  addBridge(tiles, 119, 127, 8);
  addCoinLine(tiles, 120, 122, 7);
  setTile(tiles, 125, 6, TILES.MEDALLION);

  // Lower drift path
  addPlatform(120, 14, 3, 44, 0, 4, 0);
  addBridge(tiles, 122, 125, 16);
  addEnemy('bramblewing', 123, 10);

  addFloatingIsland(tiles, 128, 134, 16, 2);
  addDecor('torch', 129, 16);
  addEnemy('phaseling', 131, 11, { leash: 144 });

  // Victory Star-Road Island & Goal Gate (cols 137..153)
  addFloatingIsland(tiles, 137, 153, 16, 2);
  addDecor('crystal', 139, 16);
  addDecor('torch', 143, 16);
  addDecor('crystal', 147, 16);
  addDecor('torch', 151, 16);

  return {
    id: 10,
    world: 4,
    stage: 1,
    code: '4-1',
    name: 'Prism Drift',
    theme: 'vortex',
    timeLimit: 340,
    width: WIDTH,
    height: HEIGHT,
    tiles,
    spawn: { x: 3 * T, y: 14 * T },
    checkpoint: { x: 103 * T, y: 16 * T },
    goal: { x: 141 * T, y: 16 * T },
    enemies,
    platforms,
    decor,
    isBossStage: false,
  };
}

// ============================================================================
// STAGE 4-2: Vortex Gauntlet (Spikepuff + Fuzzmote + Phaseling, 11 enemies)
// ============================================================================
function buildStage4_2() {
  const WIDTH = 164;
  const HEIGHT = 20;
  const tiles = createGrid(WIDTH, HEIGHT);
  const enemies = [];
  const platforms = [];
  const decor = [];

  const addEnemy = (type, col, row, props) => {
    const entry = { type, x: col * T, y: row * T };
    if (props) entry.props = props;
    enemies.push(entry);
  };
  const addPlatform = (col, row, wTiles, vx = 0, vy = 0, rangeXTiles = 0, rangeYTiles = 0) => {
    platforms.push({
      x: col * T,
      y: row * T,
      w: wTiles * T,
      h: 12,
      vx,
      vy,
      rangeX: rangeXTiles * T,
      rangeY: rangeYTiles * T,
    });
  };
  const addDecor = (type, col, groundRow) => {
    decor.push({ type, x: col * T, y: groundRow * T });
  };

  // Section A: Cosmic Launchpad & Spikepuff Island (cols 0..34)
  addFloatingIsland(tiles, 0, 14, 16, 2);
  addDecor('crystal', 2, 16);
  addDecor('sign', 4, 16);
  addDecor('torch', 7, 16);
  addDecor('crystal', 12, 16);

  setTile(tiles, 8, 12, TILES.Q_COIN);
  setTile(tiles, 9, 12, TILES.BRICK);
  setTile(tiles, 10, 12, TILES.Q_POWER);
  setTile(tiles, 11, 12, TILES.BRICK);
  setTile(tiles, 13, 14, TILES.PRISM_BLOOM);

  addFloatingIsland(tiles, 17, 24, 15, 2);
  addDecor('crystal', 18, 15);
  addEnemy('spikepuff', 20, 14);
  addCoinArc(tiles, 18, 12, 5, 1);

  // Turn-block sky-steps + Fuzzmote (cols 27..35)
  for (let c = 27; c <= 29; c++) {
    setTile(tiles, c, 15, TILES.TURN_BLOCK);
  }
  addEnemy('fuzzmote', 31, 11);
  for (let c = 32; c <= 34; c++) {
    setTile(tiles, c, 14, TILES.TURN_BLOCK);
  }
  addCoinLine(tiles, 27, 34, 12);

  // Section B: Precision Islands & Medallion #1 (cols 37..65)
  addFloatingIsland(tiles, 37, 44, 15, 2);
  addDecor('torch', 38, 15);
  setTile(tiles, 42, 14, TILES.BOUNCE);
  addEnemy('phaseling', 45, 11, { leash: 144 });

  // Upper Medallion #1 bridge
  addBridge(tiles, 44, 52, 8);
  addCoinLine(tiles, 45, 47, 7);
  setTile(tiles, 50, 6, TILES.MEDALLION);

  // Lower path
  addPlatform(46, 14, 3, 46, 0, 3, 0);
  addFloatingIsland(tiles, 51, 58, 16, 2);
  addDecor('crystal', 52, 16);
  addEnemy('spikepuff', 53, 15);

  addBridge(tiles, 61, 65, 15);
  addCoinLine(tiles, 61, 65, 14);
  addEnemy('fuzzmote', 64, 11);

  // Section C: Wall-Kick Prism Chimney & Gauntlet (cols 67..107)
  addFloatingIsland(tiles, 67, 79, 16, 2);
  addDecor('torch', 68, 16);
  addDecor('crystal', 78, 16);
  setTile(tiles, 69, 12, TILES.Q_POWER);

  // Wall-Kick Prism Chimney (cols 71 & 76, rows 6..12 -> 3 full tiles [13..15] open below!)
  for (let r = 6; r <= 12; r++) {
    setTile(tiles, 71, r, TILES.STONE);
    setTile(tiles, 76, r, TILES.STONE);
  }
  setTile(tiles, 73, 15, TILES.BOUNCE);
  setTile(tiles, 72, 11, TILES.COIN);
  setTile(tiles, 75, 9, TILES.COIN);
  setTile(tiles, 72, 7, TILES.COIN);

  // Upper Prism Skyway: Q_1UP, Prism Bloom #2, Medallion #2 & Phaseling sentinel
  addBridge(tiles, 77, 87, 7);
  setTile(tiles, 79, 3, TILES.Q_1UP);
  setTile(tiles, 81, 5, TILES.PRISM_BLOOM);
  addCoinLine(tiles, 82, 83, 6);
  setTile(tiles, 85, 5, TILES.MEDALLION);
  addEnemy('phaseling', 83, 6, { leash: 144 });

  // Lower Turn-Block + Spikepuff island + Vertical elevator
  for (let c = 81; c <= 83; c++) {
    setTile(tiles, c, 15, TILES.TURN_BLOCK);
  }
  addFloatingIsland(tiles, 86, 93, 15, 2);
  addDecor('crystal', 87, 15);
  addEnemy('spikepuff', 88, 14);

  addPlatform(95, 14, 3, 0, -40, 0, 4);
  addBridge(tiles, 96, 99, 16);
  addEnemy('phaseling', 99, 11, { leash: 144 });

  addBridge(tiles, 102, 106, 15);
  addCoinArc(tiles, 102, 13, 4, 1);

  // Section D: Checkpoint Island, Final Vortex Sprint & Goal (cols 109..163)
  addFloatingIsland(tiles, 109, 119, 16, 2);
  addDecor('torch', 110, 16);
  addDecor('sign', 111, 16);
  addDecor('crystal', 117, 16);
  setTile(tiles, 114, 12, TILES.Q_POWER);
  setTile(tiles, 115, 12, TILES.Q_COIN);
  setTile(tiles, 117, 14, TILES.PRISM_BLOOM);

  // Final gauntlet islands (cols 122..145)
  addFloatingIsland(tiles, 122, 129, 15, 2);
  addDecor('crystal', 123, 15);
  addEnemy('spikepuff', 125, 14);
  setTile(tiles, 128, 14, TILES.BOUNCE);

  // Upper sky-ribbon -> Sun Medallion #3
  addBridge(tiles, 130, 138, 8);
  addCoinLine(tiles, 131, 133, 7);
  setTile(tiles, 136, 6, TILES.MEDALLION);

  // Lower crossing
  addPlatform(131, 14, 3, 46, 0, 4, 0);
  addBridge(tiles, 133, 136, 16);
  addEnemy('fuzzmote', 133, 11);

  addFloatingIsland(tiles, 139, 144, 15, 2);
  addDecor('torch', 140, 15);
  addEnemy('phaseling', 142, 10, { leash: 144 });

  // Victory Island & Goal Gate (cols 147..163)
  addFloatingIsland(tiles, 147, 163, 16, 2);
  addDecor('crystal', 149, 16);
  addDecor('torch', 153, 16);
  addDecor('crystal', 157, 16);
  addDecor('torch', 161, 16);

  return {
    id: 11,
    world: 4,
    stage: 2,
    code: '4-2',
    name: 'Vortex Gauntlet',
    theme: 'vortex',
    timeLimit: 360,
    width: WIDTH,
    height: HEIGHT,
    tiles,
    spawn: { x: 3 * T, y: 14 * T },
    checkpoint: { x: 112 * T, y: 16 * T },
    goal: { x: 151 * T, y: 16 * T },
    enemies,
    platforms,
    decor,
    isBossStage: false,
  };
}

// ============================================================================
// STAGE 4-3: Final Boss Sanctum (6 regular enemies + Prism King Clackback hp:4)
// ============================================================================
function buildStage4_3() {
  const WIDTH = 170;
  const HEIGHT = 20;
  const tiles = createGrid(WIDTH, HEIGHT);
  const enemies = [];
  const platforms = [];
  const decor = [];

  const addEnemy = (type, col, row, props) => {
    const entry = { type, x: col * T, y: row * T };
    if (props) entry.props = props;
    enemies.push(entry);
  };
  const addPlatform = (col, row, wTiles, vx = 0, vy = 0, rangeXTiles = 0, rangeYTiles = 0) => {
    platforms.push({
      x: col * T,
      y: row * T,
      w: wTiles * T,
      h: 12,
      vx,
      vy,
      rangeX: rangeXTiles * T,
      rangeY: rangeYTiles * T,
    });
  };
  const addDecor = (type, col, groundRow) => {
    decor.push({ type, x: col * T, y: groundRow * T });
  };

  // Section A: Star-Road Launchpad (cols 0..33)
  addFloatingIsland(tiles, 0, 14, 16, 2);
  addDecor('crystal', 2, 16);
  addDecor('sign', 4, 16);
  addDecor('torch', 7, 16);
  addDecor('crystal', 12, 16);

  setTile(tiles, 8, 12, TILES.Q_COIN);
  setTile(tiles, 9, 12, TILES.BRICK);
  setTile(tiles, 10, 12, TILES.Q_POWER);
  setTile(tiles, 11, 12, TILES.BRICK);
  setTile(tiles, 13, 14, TILES.PRISM_BLOOM);
  addCoinArc(tiles, 14, 13, 4, 1);

  addFloatingIsland(tiles, 17, 24, 15, 2);
  addDecor('crystal', 18, 15);
  addEnemy('spikepuff', 20, 14);

  addFloatingIsland(tiles, 27, 33, 14, 2);
  addDecor('torch', 28, 14);
  setTile(tiles, 29, 10, TILES.Q_COIN);
  setTile(tiles, 31, 13, TILES.BOUNCE);

  // Section B: Cosmic Sky-Chain & Medallion #1 (cols 34..62)
  addFloatingIsland(tiles, 36, 39, 10, 2);
  setTile(tiles, 38, 9, TILES.BOUNCE);
  addEnemy('bramblewing', 38, 12);

  addBridge(tiles, 43, 52, 7);
  addCoinLine(tiles, 44, 46, 6);
  setTile(tiles, 49, 5, TILES.MEDALLION);
  addEnemy('phaseling', 53, 8, { leash: 144 });

  // Lower safety islands & horizontal prism platform
  addFloatingIsland(tiles, 36, 41, 16, 2);
  addDecor('crystal', 37, 16);
  addBridge(tiles, 44, 48, 16);
  addPlatform(50, 14, 3, 46, 0, 4, 0);
  addFloatingIsland(tiles, 55, 61, 16, 2);
  addDecor('torch', 57, 16);

  // Section C: Final Gauntlet Approach & Medallion #2 (cols 63..101)
  addFloatingIsland(tiles, 64, 73, 15, 2);
  addDecor('crystal', 65, 15);
  setTile(tiles, 66, 11, TILES.Q_POWER);
  addEnemy('spikepuff', 69, 14);
  setTile(tiles, 72, 14, TILES.BOUNCE);

  // Upper prism vault -> Q_1UP, Prism Bloom #2 & Medallion #2
  addBridge(tiles, 74, 84, 8);
  setTile(tiles, 76, 4, TILES.Q_1UP);
  setTile(tiles, 79, 6, TILES.PRISM_BLOOM);
  addCoinLine(tiles, 80, 81, 7);
  setTile(tiles, 83, 6, TILES.MEDALLION);

  // Lower Turn-Block crossing + vertical prism elevator
  for (let c = 76; c <= 79; c++) {
    setTile(tiles, c, 15, TILES.TURN_BLOCK);
  }
  addCoinLine(tiles, 76, 79, 13);

  addFloatingIsland(tiles, 82, 89, 16, 2);
  addDecor('crystal', 84, 16);
  addEnemy('bramblewing', 85, 11);

  addPlatform(91, 14, 3, 0, -40, 0, 4);
  addBridge(tiles, 92, 95, 16);
  addEnemy('phaseling', 96, 12, { leash: 144 });

  addBridge(tiles, 98, 101, 15);
  addCoinArc(tiles, 98, 13, 4, 1);

  // Section D: Pre-Boss Checkpoint Island & Cosmic Bridge (cols 104..120, ZERO enemies!)
  addFloatingIsland(tiles, 104, 115, 16, 2);
  addDecor('torch', 105, 16);
  addDecor('sign', 106, 16);
  addDecor('crystal', 110, 16);
  addDecor('torch', 114, 16);

  setTile(tiles, 110, 12, TILES.Q_POWER);
  setTile(tiles, 111, 12, TILES.Q_COIN);
  setTile(tiles, 113, 14, TILES.PRISM_BLOOM);

  // Dramatic Star-Road entrance bridge into the Grand Prism Arena
  addBridge(tiles, 117, 119, 15);
  addCoinArc(tiles, 117, 13, 3, 1);

  // Section E: Grand Prism Arena — PRISM KING CLACKBACK (cols 121..147, 25-tile arena)
  const ARENA_LEFT_COL = 122;
  const ARENA_RIGHT_COL = 147;
  addFloatingIsland(tiles, 121, 147, 16, 2);

  // 2-tile crystal-stone arena curbs
  setTile(tiles, 121, 14, TILES.STONE);
  setTile(tiles, 121, 15, TILES.STONE);
  setTile(tiles, 147, 14, TILES.STONE);
  setTile(tiles, 147, 15, TILES.STONE);

  addDecor('crystal', 123, 16);
  addDecor('torch', 126, 16);
  addDecor('crystal', 130, 16);
  addDecor('torch', 134, 16);
  addDecor('crystal', 138, 16);
  addDecor('torch', 142, 16);
  addDecor('crystal', 145, 16);

  // Side tactical bridges + central royal bridge + mid Q_POWER + high prism platform
  addBridge(tiles, 124, 128, 13);
  addBridge(tiles, 140, 144, 13);
  addBridge(tiles, 131, 136, 10);
  setTile(tiles, 134, 12, TILES.Q_POWER);

  // High moving prism platform (sweeps cols 132..140 at row 7, clear of all solid tiles)
  addPlatform(132, 7, 3, 38, 0, 5, 0);

  // SUN MEDALLION #3 hovering atop the royal bridge
  setTile(tiles, 134, 8, TILES.MEDALLION);

  // FINAL BOSS: Prism King Clackback (hp: 4, prism: true, sparks: true, flush on row 16)
  enemies.push({
    type: 'king_clackback',
    x: 138 * T,
    y: 16 * T - 36,
    props: {
      arenaLeft: ARENA_LEFT_COL * T,
      arenaRight: ARENA_RIGHT_COL * T,
      hp: 4,
      sparks: true,
      prism: true,
    },
  });

  // Section F: Star-Road Victory Sanctuary & Final Goal Gate (cols 148..169)
  addFloatingIsland(tiles, 148, 169, 16, 2);
  addDecor('torch', 149, 16);
  addDecor('crystal', 152, 16);
  addDecor('torch', 155, 16);
  addDecor('crystal', 160, 16);
  addDecor('torch', 164, 16);
  addDecor('crystal', 167, 16);
  addCoinArc(tiles, 150, 14, 5, 2);

  return {
    id: 12,
    world: 4,
    stage: 3,
    code: '4-3',
    name: 'Final Boss Sanctum',
    theme: 'vortex',
    timeLimit: 380,
    width: WIDTH,
    height: HEIGHT,
    tiles,
    spawn: { x: 3 * T, y: 14 * T },
    checkpoint: { x: 107 * T, y: 16 * T },
    goal: { x: 157 * T, y: 16 * T },
    enemies,
    platforms,
    decor,
    isBossStage: true,
    bossArena: { left: ARENA_LEFT_COL * T, right: ARENA_RIGHT_COL * T },
  };
}

export const stage4_1 = buildStage4_1();
export const stage4_2 = buildStage4_2();
export const stage4_3 = buildStage4_3();

export const WORLD4_LEVELS = [stage4_1, stage4_2, stage4_3];
