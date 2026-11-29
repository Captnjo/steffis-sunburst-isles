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

function fillGround(grid, c1, c2, topRow) {
  for (let c = c1; c <= c2; c++) {
    setTile(grid, c, topRow, TILES.GROUND_TOP);
    for (let r = topRow + 1; r < grid.length; r++) {
      setTile(grid, c, r, TILES.GROUND_FILL);
    }
  }
}

function addBridge(grid, c1, c2, row) {
  for (let c = c1; c <= c2; c++) {
    setTile(grid, c, row, TILES.BRIDGE);
  }
}

function addPipe(grid, col, topRow, bottomRow) {
  setTile(grid, col, topRow, TILES.PIPE_TL);
  setTile(grid, col + 1, topRow, TILES.PIPE_TR);
  for (let r = topRow + 1; r <= bottomRow; r++) {
    setTile(grid, col, r, TILES.PIPE_BL);
    setTile(grid, col + 1, r, TILES.PIPE_BR);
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
// STAGE 1-1: Sunlit Meadow (Warmup, Puffcaps + Clackbacks, 6 enemies total)
// ============================================================================
function buildStage1_1() {
  const WIDTH = 128;
  const HEIGHT = 18;
  const tiles = createGrid(WIDTH, HEIGHT);
  const enemies = [];
  const platforms = [];
  const decor = [];

  const addEnemy = (type, col, row, props) => {
    const entry = { type, x: col * T, y: row * T };
    if (props) entry.props = props;
    enemies.push(entry);
  };
  const addDecor = (type, col, groundRow) => {
    decor.push({ type, x: col * T, y: groundRow * T });
  };

  // Section A: Joyful opening meadow & shell-bowling lane (cols 0..39)
  fillGround(tiles, 0, 39, 14);
  addDecor('flower', 2, 14);
  addDecor('bush', 4, 14);
  addDecor('sign', 5, 14);
  addDecor('flower', 8, 14);
  addDecor('tree', 10, 14);
  addDecor('bush', 19, 14);
  addDecor('tree', 26, 14);
  addDecor('flower', 32, 14);
  addDecor('bush', 37, 14);

  addCoinArc(tiles, 6, 12, 5, 1);

  // Classic opening ? block row with early Sunberry
  setTile(tiles, 12, 10, TILES.Q_COIN);
  setTile(tiles, 13, 10, TILES.BRICK);
  setTile(tiles, 14, 10, TILES.Q_POWER);
  setTile(tiles, 15, 10, TILES.BRICK);
  setTile(tiles, 16, 10, TILES.Q_COIN);

  // Enemy 1: Friendly Puffcap (14 tiles from spawn)
  addEnemy('puffcap', 17, 13);

  // Scenic one-way wooden bridge overlook
  addBridge(tiles, 20, 24, 11);
  addCoinLine(tiles, 21, 23, 10);

  // Clackback shell-bowling lane + overhead Turn-Block run
  for (let c = 30; c <= 35; c++) {
    setTile(tiles, c, 10, TILES.TURN_BLOCK);
  }
  addCoinLine(tiles, 31, 34, 9);
  addEnemy('clackback', 28, 13);
  addEnemy('puffcap', 34, 13);

  // Section B: First gentle 2-tile gap, stepped plateaus & Medallion #1 (cols 40..70)
  addCoinArc(tiles, 40, 12, 2, 1);

  fillGround(tiles, 42, 51, 13);
  addDecor('flower', 43, 13);
  addDecor('bush', 48, 13);
  setTile(tiles, 44, 11, TILES.PRISM_BLOOM);
  setTile(tiles, 46, 9, TILES.Q_COIN);
  setTile(tiles, 47, 9, TILES.BRICK);

  fillGround(tiles, 52, 60, 12);
  addDecor('tree', 59, 12);
  addEnemy('puffcap', 55, 11);

  // Bridge step + roof to Sun Medallion #1
  addBridge(tiles, 50, 52, 9);
  setTile(tiles, 55, 7, TILES.BRICK);
  setTile(tiles, 56, 7, TILES.Q_COIN);
  setTile(tiles, 57, 7, TILES.BRICK);
  setTile(tiles, 56, 5, TILES.MEDALLION);

  fillGround(tiles, 61, 70, 14);
  addDecor('flower', 63, 14);
  addDecor('bush', 68, 14);
  addCoinLine(tiles, 64, 67, 12);

  // Section C: Turn-Block bridge, High-Road Skyway & Medallion #2 (cols 71..98)
  for (let c = 71; c <= 73; c++) {
    setTile(tiles, c, 14, TILES.TURN_BLOCK);
  }
  addCoinLine(tiles, 71, 73, 12);

  fillGround(tiles, 74, 86, 14);
  addDecor('bush', 75, 14);
  addDecor('tree', 80, 14);
  setTile(tiles, 76, 10, TILES.BRICK);
  setTile(tiles, 77, 10, TILES.Q_POWER);
  setTile(tiles, 78, 10, TILES.BRICK);
  addEnemy('clackback', 82, 13);

  // Bounce Shroom to High-Road Skyway
  setTile(tiles, 84, 13, TILES.BOUNCE);
  addBridge(tiles, 86, 96, 8);
  setTile(tiles, 88, 4, TILES.Q_1UP);
  addCoinLine(tiles, 89, 91, 7);
  addCoinLine(tiles, 93, 95, 7);
  setTile(tiles, 92, 6, TILES.MEDALLION);

  // Low road 3-tile gap -> Checkpoint Meadow
  addCoinArc(tiles, 87, 12, 3, 1);
  fillGround(tiles, 90, 98, 14);
  addDecor('sign', 90, 14);
  addDecor('flower', 93, 14);
  addDecor('bush', 97, 14);
  setTile(tiles, 94, 10, TILES.Q_POWER);
  setTile(tiles, 95, 10, TILES.Q_COIN);
  setTile(tiles, 96, 12, TILES.PRISM_BLOOM);

  // Section D: Final Sprint, Medallion #3 & Goal Gate (cols 99..127)
  addCoinArc(tiles, 99, 12, 3, 1);
  fillGround(tiles, 102, 127, 14);
  addDecor('flower', 103, 14);
  addDecor('tree', 109, 14);
  addDecor('bush', 117, 14);
  addDecor('tree', 121, 14);
  addDecor('flower', 125, 14);

  addEnemy('puffcap', 104, 13);

  // Multi-tier climb to Sun Medallion #3
  setTile(tiles, 107, 13, TILES.BOUNCE);
  addBridge(tiles, 108, 110, 11);
  addBridge(tiles, 111, 113, 8);
  addCoinLine(tiles, 111, 111, 7);
  setTile(tiles, 112, 6, TILES.MEDALLION);

  return {
    id: 1,
    world: 1,
    stage: 1,
    code: '1-1',
    name: 'Sunlit Meadow',
    theme: 'meadow',
    timeLimit: 300,
    width: WIDTH,
    height: HEIGHT,
    tiles,
    spawn: { x: 3 * T, y: 12 * T },
    checkpoint: { x: 91 * T, y: 14 * T },
    goal: { x: 115 * T, y: 14 * T },
    enemies,
    platforms,
    decor,
    isBossStage: false,
  };
}

// ============================================================================
// STAGE 1-2: Meadow Pipes (Introduces Pipes + Snapbulbs, 8 enemies, 3 types)
// ============================================================================
function buildStage1_2() {
  const WIDTH = 136;
  const HEIGHT = 18;
  const tiles = createGrid(WIDTH, HEIGHT);
  const enemies = [];
  const platforms = [];
  const decor = [];

  const addEnemy = (type, col, row, props) => {
    const entry = { type, x: col * T, y: row * T };
    if (props) entry.props = props;
    enemies.push(entry);
  };
  const addSnapbulb = (col, pipeTopRow) => {
    enemies.push({ type: 'snapbulb', x: (col + 1) * T, y: pipeTopRow * T });
  };
  const addDecor = (type, col, groundRow) => {
    decor.push({ type, x: col * T, y: groundRow * T });
  };

  // Section A: Pipe-lined meadow opening (cols 0..30)
  fillGround(tiles, 0, 30, 14);
  addDecor('flower', 2, 14);
  addDecor('sign', 5, 14);
  addDecor('tree', 9, 14);
  addDecor('bush', 18, 14);
  addDecor('flower', 26, 14);

  setTile(tiles, 11, 10, TILES.Q_COIN);
  setTile(tiles, 12, 10, TILES.Q_POWER);
  setTile(tiles, 13, 10, TILES.BRICK);
  setTile(tiles, 14, 10, TILES.Q_COIN);

  addEnemy('puffcap', 16, 13);

  // First Snapbulb pipe (2 tiles tall) + coin arc + taller safe pipe
  addPipe(tiles, 22, 12, 13);
  addSnapbulb(22, 12);
  addCoinArc(tiles, 24, 10, 3, 1);
  addPipe(tiles, 27, 11, 13);

  // Section B: Shell-Bowling Pipe Garden & Medallion #1 (cols 31..50)
  addCoinArc(tiles, 31, 12, 3, 1);
  fillGround(tiles, 34, 47, 14);
  addDecor('bush', 35, 14);
  addDecor('tree', 41, 14);
  addDecor('flower', 46, 14);

  addEnemy('clackback', 36, 13);
  setTile(tiles, 39, 12, TILES.PRISM_BLOOM);
  addEnemy('puffcap', 42, 13);

  // Upper bridge climb to Sun Medallion #1
  addBridge(tiles, 37, 43, 10);
  addCoinLine(tiles, 38, 42, 9);
  addBridge(tiles, 44, 48, 7);
  setTile(tiles, 46, 5, TILES.MEDALLION);

  // Turn-Block valley crossing (cols 48..50)
  for (let c = 48; c <= 50; c++) {
    setTile(tiles, c, 14, TILES.TURN_BLOCK);
  }
  addCoinLine(tiles, 48, 50, 12);

  // Section C: Twin-Pipe Terrace & High-Road Skyway (cols 51..84)
  fillGround(tiles, 51, 66, 14);
  addDecor('flower', 52, 14);
  addDecor('bush', 60, 14);

  addPipe(tiles, 55, 11, 13);
  addSnapbulb(55, 11);
  addCoinArc(tiles, 57, 9, 4, 1);
  addPipe(tiles, 61, 12, 13);
  setTile(tiles, 65, 13, TILES.BOUNCE);

  // High-Road Skyway (cols 67..83) with Q_1UP & Medallion #2
  addBridge(tiles, 67, 74, 8);
  setTile(tiles, 71, 4, TILES.Q_1UP);
  addCoinLine(tiles, 68, 73, 7);
  setTile(tiles, 75, 8, TILES.TURN_BLOCK);
  setTile(tiles, 76, 8, TILES.TURN_BLOCK);
  addBridge(tiles, 77, 83, 7);
  addCoinLine(tiles, 78, 79, 6);
  addCoinLine(tiles, 81, 82, 6);
  setTile(tiles, 80, 5, TILES.MEDALLION);

  // Low road beneath skyway (3-tile gap 67..69 -> meadow 70..84)
  addCoinArc(tiles, 67, 12, 3, 1);
  fillGround(tiles, 70, 84, 14);
  addDecor('tree', 71, 14);
  addDecor('flower', 83, 14);
  setTile(tiles, 72, 10, TILES.BRICK);
  setTile(tiles, 73, 10, TILES.Q_POWER);
  setTile(tiles, 74, 10, TILES.BRICK);
  addEnemy('clackback', 76, 13);
  addPipe(tiles, 80, 12, 13);

  // Section D: Checkpoint Plaza, Elevated Pipe Mesa & Goal (cols 85..135)
  fillGround(tiles, 85, 94, 14);
  addDecor('sign', 86, 14);
  addDecor('bush', 91, 14);
  setTile(tiles, 90, 10, TILES.Q_POWER);
  setTile(tiles, 91, 10, TILES.Q_COIN);
  setTile(tiles, 92, 12, TILES.PRISM_BLOOM);

  // Elevated Pipe Mesa (cols 95..106, row 13)
  fillGround(tiles, 95, 106, 13);
  addDecor('flower', 96, 13);
  addDecor('bush', 104, 13);
  addPipe(tiles, 98, 11, 12);
  addSnapbulb(98, 11);
  addCoinArc(tiles, 101, 9, 3, 1);

  // 3-tile sprint gap (cols 107..109)
  addCoinArc(tiles, 107, 11, 3, 1);

  // Final meadow stretch & Goal Gate (cols 110..135)
  fillGround(tiles, 110, 135, 14);
  addDecor('flower', 111, 14);
  addDecor('tree', 116, 14);
  addDecor('bush', 125, 14);
  addDecor('tree', 129, 14);
  addDecor('flower', 133, 14);

  addEnemy('puffcap', 112, 13);

  // Final Bounce Shroom ascent to Sun Medallion #3
  setTile(tiles, 115, 13, TILES.BOUNCE);
  addBridge(tiles, 116, 120, 9);
  addCoinLine(tiles, 116, 117, 8);
  setTile(tiles, 119, 7, TILES.MEDALLION);

  return {
    id: 2,
    world: 1,
    stage: 2,
    code: '1-2',
    name: 'Meadow Pipes',
    theme: 'meadow',
    timeLimit: 300,
    width: WIDTH,
    height: HEIGHT,
    tiles,
    spawn: { x: 3 * T, y: 12 * T },
    checkpoint: { x: 87 * T, y: 14 * T },
    goal: { x: 123 * T, y: 14 * T },
    enemies,
    platforms,
    decor,
    isBossStage: false,
  };
}

// ============================================================================
// STAGE 1-3: Meadow Boss Fortress (5 regular enemies + King Clackback hp:2)
// ============================================================================
function buildStage1_3() {
  const WIDTH = 144;
  const HEIGHT = 18;
  const tiles = createGrid(WIDTH, HEIGHT);
  const enemies = [];
  const platforms = [];
  const decor = [];

  const addEnemy = (type, col, row, props) => {
    const entry = { type, x: col * T, y: row * T };
    if (props) entry.props = props;
    enemies.push(entry);
  };
  const addDecor = (type, col, groundRow) => {
    decor.push({ type, x: col * T, y: groundRow * T });
  };

  // Section A: Sunlit Fortress Entry (cols 0..22)
  fillGround(tiles, 0, 22, 14);
  addDecor('sign', 4, 14);
  addDecor('flower', 7, 14);
  addDecor('tree', 10, 14);
  addDecor('bush', 20, 14);

  setTile(tiles, 11, 10, TILES.Q_COIN);
  setTile(tiles, 12, 10, TILES.Q_POWER);
  setTile(tiles, 13, 10, TILES.BRICK);
  setTile(tiles, 14, 10, TILES.Q_COIN);

  addEnemy('puffcap', 16, 13);

  // Turn-Block moat (cols 23..25)
  for (let c = 23; c <= 25; c++) {
    setTile(tiles, c, 14, TILES.TURN_BLOCK);
  }
  addCoinLine(tiles, 23, 25, 12);

  // Section B: Outer Courtyard & Medallion #1 (cols 26..53)
  fillGround(tiles, 26, 39, 14);
  addDecor('flower', 27, 14);
  addDecor('bush', 35, 14);

  addEnemy('clackback', 29, 13);
  setTile(tiles, 33, 12, TILES.PRISM_BLOOM);
  setTile(tiles, 37, 13, TILES.BOUNCE);

  // Upper battlement bridge -> Sun Medallion #1
  addBridge(tiles, 38, 45, 8);
  addCoinLine(tiles, 39, 41, 7);
  setTile(tiles, 43, 6, TILES.MEDALLION);

  // 3-tile moat (cols 40..42)
  addCoinArc(tiles, 40, 12, 3, 1);

  // Stepped stone-trimmed rampart (cols 43..53, row 13)
  fillGround(tiles, 43, 53, 13);
  addDecor('tree', 51, 13);
  addEnemy('puffcap', 46, 12);
  setTile(tiles, 48, 9, TILES.BRICK);
  setTile(tiles, 49, 9, TILES.Q_COIN);
  setTile(tiles, 50, 9, TILES.BRICK);

  // Section C: Inner Bastion & Medallion #2 (cols 54..83)
  addCoinArc(tiles, 54, 11, 3, 1);
  fillGround(tiles, 57, 83, 14);
  addDecor('flower', 58, 14);
  addDecor('bush', 67, 14);
  addDecor('tree', 80, 14);

  setTile(tiles, 59, 10, TILES.BRICK);
  setTile(tiles, 60, 10, TILES.Q_POWER);
  setTile(tiles, 61, 10, TILES.BRICK);
  addEnemy('clackback', 64, 13);
  addEnemy('puffcap', 75, 13);

  // Twin-step high bridge to Q_1UP & Sun Medallion #2
  addBridge(tiles, 66, 72, 10);
  setTile(tiles, 69, 6, TILES.Q_1UP);
  addCoinLine(tiles, 67, 71, 9);
  addBridge(tiles, 74, 79, 7);
  setTile(tiles, 77, 5, TILES.MEDALLION);

  // Section D: Pre-Boss Checkpoint Sanctuary (cols 84..98, ZERO enemies!)
  fillGround(tiles, 84, 98, 14);
  addDecor('sign', 86, 14);
  addDecor('flower', 90, 14);
  addDecor('bush', 96, 14);

  setTile(tiles, 92, 10, TILES.Q_POWER);
  setTile(tiles, 93, 10, TILES.Q_COIN);
  setTile(tiles, 95, 12, TILES.PRISM_BLOOM);

  // Section E: Meadow Boss Arena — KING CLACKBACK (cols 99..122, 22-tile arena)
  const ARENA_LEFT_COL = 100;
  const ARENA_RIGHT_COL = 122;
  fillGround(tiles, 99, 122, 14);

  // 2-tile stone curbs framing the boss arena
  setTile(tiles, 99, 12, TILES.STONE);
  setTile(tiles, 99, 13, TILES.STONE);
  setTile(tiles, 122, 12, TILES.STONE);
  setTile(tiles, 122, 13, TILES.STONE);

  addDecor('flower', 102, 14);
  addDecor('bush', 108, 14);
  addDecor('flower', 114, 14);
  addDecor('bush', 119, 14);

  // Tactical side bridges + mid-arena power-up + royal Medallion #3
  addBridge(tiles, 103, 107, 11);
  addBridge(tiles, 114, 118, 11);
  setTile(tiles, 111, 10, TILES.Q_POWER);
  addBridge(tiles, 109, 112, 8);
  setTile(tiles, 111, 6, TILES.MEDALLION);

  // BOSS: King Clackback (hp: 2, sparks: false, flush on row 14)
  enemies.push({
    type: 'king_clackback',
    x: 115 * T,
    y: 14 * T - 36,
    props: {
      arenaLeft: ARENA_LEFT_COL * T,
      arenaRight: ARENA_RIGHT_COL * T,
      hp: 2,
      sparks: false,
      prism: false,
    },
  });

  // Section F: Victory Meadow & Goal Gate (cols 123..143)
  fillGround(tiles, 123, 143, 14);
  addDecor('flower', 124, 14);
  addDecor('tree', 128, 14);
  addDecor('bush', 134, 14);
  addDecor('tree', 138, 14);
  addDecor('flower', 141, 14);
  addCoinArc(tiles, 125, 12, 5, 1);

  return {
    id: 3,
    world: 1,
    stage: 3,
    code: '1-3',
    name: 'Meadow Boss Fortress',
    theme: 'meadow',
    timeLimit: 330,
    width: WIDTH,
    height: HEIGHT,
    tiles,
    spawn: { x: 3 * T, y: 12 * T },
    checkpoint: { x: 88 * T, y: 14 * T },
    goal: { x: 131 * T, y: 14 * T },
    enemies,
    platforms,
    decor,
    isBossStage: true,
    bossArena: { left: ARENA_LEFT_COL * T, right: ARENA_RIGHT_COL * T },
  };
}

export const stage1_1 = buildStage1_1();
export const stage1_2 = buildStage1_2();
export const stage1_3 = buildStage1_3();

export const WORLD1_LEVELS = [stage1_1, stage1_2, stage1_3];
