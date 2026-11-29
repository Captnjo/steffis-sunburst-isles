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
// STAGE 2-1: Canopy Walk (Puffcaps + Bramblewings, 8 enemies, 2 types)
// ============================================================================
function buildStage2_1() {
  const WIDTH = 138;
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

  // Section A: Treetop Entry & Suspension Bridge (cols 0..30)
  fillGround(tiles, 0, 15, 16);
  addDecor('tree', 2, 16);
  addDecor('sign', 5, 16);
  addDecor('flower', 8, 16);
  addDecor('bush', 12, 16);

  setTile(tiles, 9, 12, TILES.Q_COIN);
  setTile(tiles, 10, 12, TILES.BRICK);
  setTile(tiles, 11, 12, TILES.Q_POWER);
  setTile(tiles, 12, 12, TILES.BRICK);
  setTile(tiles, 13, 12, TILES.Q_COIN);

  // Lush wooden suspension bridge (cols 16..24, row 15)
  addBridge(tiles, 16, 24, 15);
  addCoinArc(tiles, 17, 13, 7, 2);
  addEnemy('puffcap', 19, 14);

  // Mossy bough landing (cols 25..30) with Prism Bloom #1 & Bounce Shroom
  fillGround(tiles, 25, 30, 16);
  addDecor('tree', 26, 16);
  setTile(tiles, 27, 14, TILES.PRISM_BLOOM);
  setTile(tiles, 29, 15, TILES.BOUNCE);

  // Section B: Bramblewing Valley, Moving Platform & Medallion #1 (cols 31..55)
  // Moving platform spans cols 32..39 cleanly in mid-air (row 14), plus lower safety bridge
  addPlatform(32, 14, 3, 36, 0, 4, 0);
  addBridge(tiles, 34, 38, 17);
  addEnemy('bramblewing', 36, 12);

  // Upper canopy branches reachable via Bounce Shroom -> Sun Medallion #1
  addBridge(tiles, 31, 36, 10);
  addCoinLine(tiles, 32, 35, 9);
  addBridge(tiles, 39, 44, 9);
  setTile(tiles, 42, 7, TILES.MEDALLION);

  // Solid mossy bough (cols 42..55, row 16)
  fillGround(tiles, 42, 55, 16);
  addDecor('flower', 44, 16);
  addDecor('tree', 48, 16);
  addDecor('bush', 53, 16);
  setTile(tiles, 46, 12, TILES.BRICK);
  setTile(tiles, 47, 12, TILES.Q_POWER);
  setTile(tiles, 48, 12, TILES.BRICK);
  addEnemy('puffcap', 49, 15);

  // Section C: Twin-Tier Bramblewing Bridges & Medallion #2 (cols 56..92)
  addBridge(tiles, 58, 65, 15);
  addCoinArc(tiles, 59, 13, 5, 1);
  addEnemy('bramblewing', 64, 11);

  fillGround(tiles, 67, 73, 16);
  addDecor('tree', 69, 16);
  setTile(tiles, 71, 15, TILES.BOUNCE);

  // Upper canopy skyway (cols 73..87) with Q_1UP & Medallion #2
  addBridge(tiles, 73, 81, 9);
  setTile(tiles, 76, 5, TILES.Q_1UP);
  addCoinLine(tiles, 77, 80, 8);
  addBridge(tiles, 83, 89, 8);
  setTile(tiles, 86, 6, TILES.MEDALLION);
  addEnemy('bramblewing', 88, 10);

  // Lower bridge & moving platform to Checkpoint
  addBridge(tiles, 74, 81, 15);
  addEnemy('puffcap', 76, 14);
  addPlatform(84, 14, 3, 40, 0, 4, 0);
  addBridge(tiles, 86, 89, 17);

  // Section D: Checkpoint Bough, Final Glide & Goal Gate (cols 93..137)
  fillGround(tiles, 93, 102, 16);
  addDecor('sign', 94, 16);
  addDecor('flower', 97, 16);
  addDecor('tree', 100, 16);
  setTile(tiles, 98, 12, TILES.Q_POWER);
  setTile(tiles, 99, 12, TILES.Q_COIN);
  setTile(tiles, 100, 14, TILES.PRISM_BLOOM);
  setTile(tiles, 101, 15, TILES.BOUNCE);

  // Lower bridge + bough + final bridge
  addBridge(tiles, 104, 111, 16);
  addCoinLine(tiles, 105, 110, 15);
  addEnemy('puffcap', 108, 15);

  addBridge(tiles, 114, 120, 15);
  addEnemy('bramblewing', 117, 12);

  // Upper sky-branch for Sun Medallion #3
  addBridge(tiles, 105, 111, 10);
  addCoinLine(tiles, 106, 110, 9);
  addBridge(tiles, 114, 119, 9);
  setTile(tiles, 117, 7, TILES.MEDALLION);

  // Final sunset bough & Goal Gate (cols 121..137)
  fillGround(tiles, 121, 137, 16);
  addDecor('tree', 123, 16);
  addDecor('flower', 128, 16);
  addDecor('bush', 131, 16);
  addDecor('tree', 135, 16);

  return {
    id: 4,
    world: 2,
    stage: 1,
    code: '2-1',
    name: 'Canopy Walk',
    theme: 'canopy',
    timeLimit: 300,
    width: WIDTH,
    height: HEIGHT,
    tiles,
    spawn: { x: 3 * T, y: 14 * T },
    checkpoint: { x: 95 * T, y: 16 * T },
    goal: { x: 125 * T, y: 16 * T },
    enemies,
    platforms,
    decor,
    isBossStage: false,
  };
}

// ============================================================================
// STAGE 2-2: Canopy Heights (Clackback + Bramblewing + Snapbulb, 9 enemies)
// ============================================================================
function buildStage2_2() {
  const WIDTH = 148;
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
  const addSnapbulb = (col, pipeTopRow) => {
    enemies.push({ type: 'snapbulb', x: (col + 1) * T, y: pipeTopRow * T });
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

  // Section A: Treetop Entry & Wall-Kick Chimney Bough (cols 0..34)
  fillGround(tiles, 0, 15, 16);
  addDecor('tree', 2, 16);
  addDecor('sign', 5, 16);
  addDecor('flower', 9, 16);
  addDecor('bush', 13, 16);

  setTile(tiles, 9, 12, TILES.Q_COIN);
  setTile(tiles, 10, 12, TILES.BRICK);
  setTile(tiles, 11, 12, TILES.Q_POWER);
  setTile(tiles, 12, 12, TILES.BRICK);

  addBridge(tiles, 16, 25, 15);
  addCoinArc(tiles, 17, 13, 7, 2);
  addEnemy('clackback', 20, 14);

  // Mossy bough with optional twin-wall Wall-Kick bonus shaft (3 full tiles open below!)
  fillGround(tiles, 26, 34, 16);
  addDecor('bush', 27, 16);
  addDecor('tree', 31, 16);
  for (let r = 9; r <= 12; r++) {
    setTile(tiles, 27, r, TILES.STONE);
    setTile(tiles, 31, r, TILES.STONE);
  }
  addBridge(tiles, 27, 31, 8);
  addCoinLine(tiles, 28, 30, 7);
  setTile(tiles, 29, 14, TILES.PRISM_BLOOM);
  setTile(tiles, 33, 15, TILES.BOUNCE);

  // Section B: Swooping Valley & Snapbulb Terrace (cols 35..63)
  addPlatform(36, 13, 3, 42, 0, 5, 0);
  addBridge(tiles, 38, 41, 16);
  addBridge(tiles, 44, 47, 16);
  addEnemy('bramblewing', 39, 11);

  // Upper branch -> Sun Medallion #1
  addBridge(tiles, 35, 40, 10);
  addCoinLine(tiles, 36, 39, 9);
  addBridge(tiles, 43, 48, 9);
  setTile(tiles, 46, 7, TILES.MEDALLION);

  // Solid treetop terrace with Snapbulb pipe & Clackback (cols 49..63)
  fillGround(tiles, 49, 63, 16);
  addDecor('flower', 50, 16);
  addDecor('tree', 56, 16);
  addPipe(tiles, 52, 14, 15);
  addSnapbulb(52, 14);
  setTile(tiles, 56, 12, TILES.BRICK);
  setTile(tiles, 57, 12, TILES.Q_POWER);
  setTile(tiles, 58, 12, TILES.BRICK);
  addEnemy('clackback', 59, 15);

  // Section C: Vertical Elevator & Twin Canopy Routes (cols 64..99)
  // Vertical elevator sweeping rows 10..14 cleanly in cols 65..67 (zero solid tiles there!)
  addPlatform(65, 14, 3, 0, -36, 0, 4);

  // Upper Canopy Secret Route (cols 69..98)
  addBridge(tiles, 69, 77, 9);
  addCoinLine(tiles, 70, 75, 8);
  addEnemy('bramblewing', 75, 7);

  addBridge(tiles, 80, 90, 8);
  setTile(tiles, 83, 4, TILES.Q_1UP);
  addCoinLine(tiles, 82, 84, 7);
  addCoinLine(tiles, 87, 89, 7);
  setTile(tiles, 86, 6, TILES.MEDALLION);
  addEnemy('bramblewing', 92, 8);

  addBridge(tiles, 92, 98, 10);
  addCoinLine(tiles, 93, 97, 9);

  // Lower Canopy Route (cols 69..98)
  fillGround(tiles, 69, 82, 16);
  addDecor('bush', 71, 16);
  addDecor('flower', 75, 16);
  addPipe(tiles, 78, 14, 15);
  addSnapbulb(78, 14);

  addBridge(tiles, 83, 88, 15);
  addCoinArc(tiles, 84, 13, 4, 1);

  fillGround(tiles, 89, 93, 16);
  setTile(tiles, 91, 15, TILES.BOUNCE);

  addPlatform(95, 14, 3, 42, 0, 3, 0);
  addBridge(tiles, 96, 98, 17);

  // Section D: Checkpoint, Pipe Heights Finale & Goal Gate (cols 101..147)
  fillGround(tiles, 101, 111, 16);
  addDecor('sign', 102, 16);
  addDecor('tree', 107, 16);
  setTile(tiles, 106, 12, TILES.Q_POWER);
  setTile(tiles, 107, 12, TILES.Q_COIN);
  setTile(tiles, 109, 14, TILES.PRISM_BLOOM);
  setTile(tiles, 110, 15, TILES.BOUNCE);

  // Lower bough run
  fillGround(tiles, 113, 127, 15);
  addDecor('flower', 114, 15);
  addDecor('bush', 120, 15);
  addEnemy('clackback', 115, 14);
  addPipe(tiles, 123, 13, 14);
  addSnapbulb(123, 13);

  addBridge(tiles, 128, 131, 15);

  // Upper sky-bridge route to Sun Medallion #3
  addBridge(tiles, 113, 119, 10);
  addCoinLine(tiles, 114, 118, 9);
  addPlatform(121, 10, 3, 38, 0, 3, 0);
  addBridge(tiles, 127, 131, 9);
  setTile(tiles, 129, 7, TILES.MEDALLION);

  // Final sunset terrace & Goal Gate (cols 132..147)
  fillGround(tiles, 132, 147, 16);
  addDecor('tree', 134, 16);
  addDecor('flower', 139, 16);
  addDecor('bush', 142, 16);
  addDecor('tree', 145, 16);

  return {
    id: 5,
    world: 2,
    stage: 2,
    code: '2-2',
    name: 'Canopy Heights',
    theme: 'canopy',
    timeLimit: 320,
    width: WIDTH,
    height: HEIGHT,
    tiles,
    spawn: { x: 3 * T, y: 14 * T },
    checkpoint: { x: 103 * T, y: 16 * T },
    goal: { x: 135 * T, y: 16 * T },
    enemies,
    platforms,
    decor,
    isBossStage: false,
  };
}

// ============================================================================
// STAGE 2-3: Canopy Boss Crown (6 regular enemies + King Clackback hp:3)
// ============================================================================
function buildStage2_3() {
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

  // Section A: Crown Trail Approach (cols 0..38)
  fillGround(tiles, 0, 14, 16);
  addDecor('tree', 2, 16);
  addDecor('sign', 5, 16);
  addDecor('flower', 10, 16);
  setTile(tiles, 9, 12, TILES.Q_COIN);
  setTile(tiles, 10, 12, TILES.Q_POWER);
  setTile(tiles, 11, 12, TILES.BRICK);

  addBridge(tiles, 15, 23, 15);
  addCoinArc(tiles, 16, 13, 6, 1);
  addEnemy('puffcap', 17, 14);

  fillGround(tiles, 24, 29, 16);
  addDecor('bush', 25, 16);
  setTile(tiles, 26, 14, TILES.PRISM_BLOOM);
  setTile(tiles, 28, 15, TILES.BOUNCE);

  // Moving platform valley (cols 30..40) + Bramblewing + High Medallion #1
  addPlatform(31, 14, 3, 42, 0, 4, 0);
  addBridge(tiles, 33, 37, 17);
  addEnemy('bramblewing', 33, 11);

  addBridge(tiles, 30, 35, 10);
  addCoinLine(tiles, 31, 34, 9);
  addBridge(tiles, 38, 43, 9);
  setTile(tiles, 41, 7, TILES.MEDALLION);

  // Section B: High Bough Clackback Deck (cols 41..62)
  fillGround(tiles, 41, 56, 15);
  addDecor('tree', 43, 15);
  addDecor('flower', 53, 15);
  setTile(tiles, 48, 11, TILES.BRICK);
  setTile(tiles, 49, 11, TILES.Q_POWER);
  setTile(tiles, 50, 11, TILES.BRICK);
  addEnemy('clackback', 46, 14);
  addEnemy('puffcap', 52, 14);

  // Turn-block sky bridge (cols 57..60)
  for (let c = 57; c <= 60; c++) {
    setTile(tiles, c, 15, TILES.TURN_BLOCK);
  }
  addCoinLine(tiles, 57, 60, 13);

  // Section C: Vertical Lift & Crown Gauntlet (cols 61..91)
  fillGround(tiles, 61, 66, 16);
  addDecor('bush', 62, 16);
  setTile(tiles, 64, 15, TILES.BOUNCE);

  // Upper sky-branch for Q_1UP & Medallion #2
  addBridge(tiles, 66, 73, 9);
  setTile(tiles, 69, 5, TILES.Q_1UP);
  addCoinLine(tiles, 70, 72, 8);
  addEnemy('bramblewing', 70, 11);
  addBridge(tiles, 76, 82, 8);
  setTile(tiles, 79, 6, TILES.MEDALLION);

  // Lower bridge & Clackback bough
  addBridge(tiles, 68, 76, 16);
  addCoinLine(tiles, 69, 75, 15);
  fillGround(tiles, 78, 89, 16);
  addDecor('tree', 80, 16);
  addDecor('flower', 87, 16);
  addEnemy('clackback', 83, 15);

  // Section D: Pre-Boss Checkpoint Bough (cols 92..106, ZERO enemies!)
  addBridge(tiles, 90, 91, 16);
  fillGround(tiles, 92, 106, 16);
  addDecor('sign', 94, 16);
  addDecor('flower', 98, 16);
  addDecor('tree', 104, 16);
  setTile(tiles, 100, 12, TILES.Q_POWER);
  setTile(tiles, 101, 12, TILES.Q_COIN);
  setTile(tiles, 103, 14, TILES.PRISM_BLOOM);

  // Section E: Canopy Boss Crown Arena — KING CLACKBACK (cols 107..132, 24-tile arena)
  const ARENA_LEFT_COL = 108;
  const ARENA_RIGHT_COL = 132;
  fillGround(tiles, 107, 132, 16);

  setTile(tiles, 107, 14, TILES.STONE);
  setTile(tiles, 107, 15, TILES.STONE);
  setTile(tiles, 132, 14, TILES.STONE);
  setTile(tiles, 132, 15, TILES.STONE);

  addDecor('tree', 110, 16);
  addDecor('flower', 116, 16);
  addDecor('bush', 120, 16);
  addDecor('flower', 125, 16);
  addDecor('tree', 130, 16);

  // Tactical canopy side bridges + mid-arena Q_POWER + Crown Medallion #3
  addBridge(tiles, 111, 115, 13);
  addBridge(tiles, 124, 128, 13);
  setTile(tiles, 120, 12, TILES.Q_POWER);
  addBridge(tiles, 118, 121, 10);
  setTile(tiles, 120, 8, TILES.MEDALLION);

  // BOSS: King Clackback (hp: 3, sparks: false, flush on row 16)
  enemies.push({
    type: 'king_clackback',
    x: 124 * T,
    y: 16 * T - 36,
    props: {
      arenaLeft: ARENA_LEFT_COL * T,
      arenaRight: ARENA_RIGHT_COL * T,
      hp: 3,
      sparks: false,
      prism: false,
    },
  });

  // Section F: Victory Canopy & Goal Gate (cols 133..153)
  fillGround(tiles, 133, 153, 16);
  addDecor('flower', 135, 16);
  addDecor('tree', 138, 16);
  addDecor('bush', 144, 16);
  addDecor('tree', 148, 16);
  addDecor('flower', 151, 16);
  addCoinArc(tiles, 135, 14, 5, 1);

  return {
    id: 6,
    world: 2,
    stage: 3,
    code: '2-3',
    name: 'Canopy Boss Crown',
    theme: 'canopy',
    timeLimit: 340,
    width: WIDTH,
    height: HEIGHT,
    tiles,
    spawn: { x: 3 * T, y: 14 * T },
    checkpoint: { x: 96 * T, y: 16 * T },
    goal: { x: 141 * T, y: 16 * T },
    enemies,
    platforms,
    decor,
    isBossStage: true,
    bossArena: { left: ARENA_LEFT_COL * T, right: ARENA_RIGHT_COL * T },
  };
}

export const stage2_1 = buildStage2_1();
export const stage2_2 = buildStage2_2();
export const stage2_3 = buildStage2_3();

export const WORLD2_LEVELS = [stage2_1, stage2_2, stage2_3];
