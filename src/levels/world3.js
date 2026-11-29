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

function fillStoneFloor(grid, c1, c2, topRow) {
  for (let c = c1; c <= c2; c++) {
    for (let r = topRow; r < grid.length; r++) {
      setTile(grid, c, r, TILES.STONE);
    }
  }
}

function fillRect(grid, c1, r1, c2, r2, tile) {
  for (let r = r1; r <= r2; r++) {
    for (let c = c1; c <= c2; c++) {
      setTile(grid, c, r, tile);
    }
  }
}

function addEmberPit(grid, c1, c2) {
  for (let c = c1; c <= c2; c++) {
    setTile(grid, c, 16, TILES.HAZARD);
    setTile(grid, c, 17, TILES.STONE);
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
// STAGE 3-1: Ruins Entry (Clackback + Spikepuff + Snapbulb, 9 enemies)
// ============================================================================
function buildStage3_1() {
  const WIDTH = 146;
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

  // Stone cavern ceiling trim + arch ribs (leaving plenty of headroom)
  fillRect(tiles, 0, 0, 128, 0, TILES.STONE);
  for (const col of [8, 22, 36, 56, 74, 96, 114]) {
    fillRect(tiles, col, 1, col + 1, 2, TILES.STONE);
  }

  // Section A: Torchlit Entry & Spikepuff Training (cols 0..27)
  fillStoneFloor(tiles, 0, 27, 14);
  addDecor('torch', 2, 14);
  addDecor('sign', 5, 14);
  addDecor('crystal', 8, 14);
  addDecor('torch', 15, 14);
  addDecor('torch', 25, 14);

  setTile(tiles, 10, 10, TILES.Q_COIN);
  setTile(tiles, 11, 10, TILES.STONE);
  setTile(tiles, 12, 10, TILES.Q_POWER);
  setTile(tiles, 13, 10, TILES.STONE);
  setTile(tiles, 14, 10, TILES.Q_COIN);

  // Clackback shell-bowling vs Spikepuffs!
  addEnemy('clackback', 16, 13);
  addEnemy('spikepuff', 21, 13);
  addEnemy('spikepuff', 25, 13);

  addBridge(tiles, 19, 25, 11);
  addCoinLine(tiles, 20, 24, 10);

  // Section B: Ember Pit #1, Snapbulb Bastion & Medallion #1 (cols 28..57)
  addEmberPit(tiles, 28, 35);
  setTile(tiles, 29, 14, TILES.TURN_BLOCK);
  setTile(tiles, 30, 14, TILES.TURN_BLOCK);
  setTile(tiles, 32, 13, TILES.TURN_BLOCK);
  setTile(tiles, 33, 13, TILES.TURN_BLOCK);
  setTile(tiles, 34, 13, TILES.TURN_BLOCK);
  addCoinArc(tiles, 30, 11, 4, 1);

  fillStoneFloor(tiles, 36, 48, 14);
  addDecor('torch', 37, 14);
  addDecor('crystal', 46, 14);
  setTile(tiles, 37, 12, TILES.PRISM_BLOOM);
  addPipe(tiles, 40, 12, 13);
  addSnapbulb(40, 12);
  addEnemy('spikepuff', 45, 13);

  // High alcove -> Sun Medallion #1
  addBridge(tiles, 36, 38, 11);
  addBridge(tiles, 40, 45, 8);
  addCoinLine(tiles, 41, 42, 7);
  setTile(tiles, 43, 6, TILES.MEDALLION);

  // Ember Pit #2 with center stone pillar & moving platform (cols 49..58)
  addEmberPit(tiles, 49, 58);
  fillStoneFloor(tiles, 52, 53, 13);
  addDecor('torch', 52, 13);
  addPlatform(54, 12, 2, 36, 0, 2, 0);
  addCoinArc(tiles, 49, 11, 3, 1);

  // Section C: Temple Hall, Snapbulb Crypt & Medallion #2 (cols 59..99)
  fillStoneFloor(tiles, 59, 66, 14);
  addDecor('crystal', 60, 14);
  addDecor('torch', 65, 14);
  setTile(tiles, 61, 10, TILES.BRICK);
  setTile(tiles, 62, 10, TILES.Q_POWER);
  setTile(tiles, 63, 10, TILES.BRICK);
  addEnemy('clackback', 62, 13);

  // Ember Pit #3 (cols 67..74): Turn-Block stepping stones
  addEmberPit(tiles, 67, 74);
  setTile(tiles, 68, 14, TILES.TURN_BLOCK);
  setTile(tiles, 69, 14, TILES.TURN_BLOCK);
  setTile(tiles, 71, 13, TILES.TURN_BLOCK);
  setTile(tiles, 72, 13, TILES.TURN_BLOCK);
  setTile(tiles, 73, 13, TILES.TURN_BLOCK);
  addCoinArc(tiles, 68, 11, 5, 1);

  // Snapbulb Crypt + Upper Crystal Vault (cols 75..90)
  fillStoneFloor(tiles, 75, 90, 14);
  addDecor('torch', 76, 14);
  addDecor('crystal', 82, 14);
  addDecor('torch', 89, 14);

  setTile(tiles, 76, 13, TILES.BOUNCE);
  addBridge(tiles, 78, 88, 8);
  setTile(tiles, 80, 5, TILES.Q_1UP);
  addCoinLine(tiles, 81, 84, 7);
  setTile(tiles, 86, 6, TILES.MEDALLION);

  addPipe(tiles, 78, 12, 13);
  addSnapbulb(78, 12);
  addEnemy('spikepuff', 84, 13);
  addPipe(tiles, 87, 12, 13);

  // Ember Pit #4 with moving platform (cols 91..98)
  addEmberPit(tiles, 91, 98);
  addBridge(tiles, 94, 95, 14);
  addPlatform(92, 12, 3, 40, 0, 3, 0);
  addCoinArc(tiles, 92, 10, 5, 1);

  // Section D: Checkpoint, Final Sprint & Goal Gate (cols 99..145)
  fillStoneFloor(tiles, 99, 111, 14);
  addDecor('torch', 100, 14);
  addDecor('sign', 102, 14);
  addDecor('crystal', 108, 14);
  setTile(tiles, 106, 10, TILES.Q_POWER);
  setTile(tiles, 107, 10, TILES.Q_COIN);
  setTile(tiles, 109, 12, TILES.PRISM_BLOOM);

  // Ember Pit #5 (cols 112..114)
  addEmberPit(tiles, 112, 114);
  addCoinArc(tiles, 112, 12, 3, 1);

  // Final Temple Hall & Goal Gate (cols 115..145)
  fillStoneFloor(tiles, 115, 145, 14);
  addDecor('torch', 117, 14);
  addDecor('crystal', 124, 14);
  addDecor('torch', 131, 14);
  addDecor('crystal', 137, 14);
  addDecor('torch', 142, 14);

  addEnemy('clackback', 116, 13);

  // Bounce Shroom to Sun Medallion #3
  setTile(tiles, 122, 13, TILES.BOUNCE);
  addBridge(tiles, 124, 129, 8);
  addCoinLine(tiles, 124, 126, 7);
  setTile(tiles, 128, 6, TILES.MEDALLION);

  return {
    id: 7,
    world: 3,
    stage: 1,
    code: '3-1',
    name: 'Ruins Entry',
    theme: 'ruins',
    timeLimit: 320,
    width: WIDTH,
    height: HEIGHT,
    tiles,
    spawn: { x: 3 * T, y: 12 * T },
    checkpoint: { x: 103 * T, y: 14 * T },
    goal: { x: 133 * T, y: 14 * T },
    enemies,
    platforms,
    decor,
    isBossStage: false,
  };
}

// ============================================================================
// STAGE 3-2: Ruins Sanctum (Spikepuff + Fuzzmote + Phaseling, 10 enemies)
// ============================================================================
function buildStage3_2() {
  const WIDTH = 156;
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

  fillRect(tiles, 0, 0, 138, 0, TILES.STONE);
  for (const col of [9, 25, 42, 60, 82, 102, 122]) {
    fillRect(tiles, col, 1, col + 1, 2, TILES.STONE);
  }

  // Section A: Sanctum Threshold (cols 0..24)
  fillStoneFloor(tiles, 0, 24, 14);
  addDecor('torch', 2, 14);
  addDecor('sign', 5, 14);
  addDecor('crystal', 9, 14);
  addDecor('torch', 22, 14);

  setTile(tiles, 10, 10, TILES.Q_COIN);
  setTile(tiles, 11, 10, TILES.BRICK);
  setTile(tiles, 12, 10, TILES.Q_POWER);
  setTile(tiles, 13, 10, TILES.BRICK);

  addEnemy('spikepuff', 18, 13);
  addBridge(tiles, 16, 22, 11);
  addCoinLine(tiles, 17, 21, 10);

  // Section B: Fuzzmote Ember Chasm & Phaseling Vault (cols 25..55)
  addEmberPit(tiles, 25, 34);
  setTile(tiles, 26, 14, TILES.TURN_BLOCK);
  setTile(tiles, 27, 14, TILES.TURN_BLOCK);
  addPlatform(29, 12, 3, 42, 0, 3, 0);
  addBridge(tiles, 30, 32, 14);
  addCoinArc(tiles, 28, 9, 5, 1);
  addEnemy('fuzzmote', 31, 10);

  fillStoneFloor(tiles, 35, 53, 14);
  addDecor('torch', 36, 14);
  addDecor('crystal', 44, 14);
  addDecor('torch', 51, 14);
  setTile(tiles, 37, 12, TILES.PRISM_BLOOM);
  addEnemy('phaseling', 43, 11, { leash: 144 });
  addEnemy('spikepuff', 48, 13);

  // High alcove -> Sun Medallion #1
  addBridge(tiles, 38, 41, 11);
  addBridge(tiles, 43, 49, 8);
  addCoinLine(tiles, 44, 45, 7);
  setTile(tiles, 47, 6, TILES.MEDALLION);

  // Section C: Crystal Chimney, Ember Crossing & Medallion #2 (cols 54..104)
  addEmberPit(tiles, 54, 65);
  fillStoneFloor(tiles, 58, 60, 13);
  addDecor('torch', 59, 13);
  addPlatform(61, 12, 2, 38, 0, 2, 0);
  addEnemy('fuzzmote', 63, 10);

  // Twin-Wall Crystal Chimney Chamber (cols 66..88)
  fillStoneFloor(tiles, 66, 88, 14);
  addDecor('crystal', 67, 14);
  addDecor('torch', 76, 14);
  addDecor('crystal', 86, 14);
  setTile(tiles, 68, 10, TILES.Q_POWER);

  // Wall-Kick chimney (cols 70 & 74, rows 6..10 -> 3 full tiles [11..13] open below!)
  for (let r = 6; r <= 10; r++) {
    setTile(tiles, 70, r, TILES.STONE);
    setTile(tiles, 74, r, TILES.STONE);
  }
  setTile(tiles, 72, 13, TILES.BOUNCE);
  setTile(tiles, 71, 9, TILES.COIN);
  setTile(tiles, 73, 7, TILES.COIN);

  // Upper Crystal Vault at top of chimney: Q_1UP, Medallion #2 & Phaseling guard
  addBridge(tiles, 75, 86, 8);
  setTile(tiles, 77, 5, TILES.Q_1UP);
  addCoinLine(tiles, 79, 81, 7);
  setTile(tiles, 83, 6, TILES.MEDALLION);
  addEnemy('phaseling', 76, 6, { leash: 144 });

  // Lower hall guard
  addEnemy('spikepuff', 82, 13);

  // Ember Pit #3 (cols 89..100) with Turn-Blocks + Moving Platform + Fuzzmote
  addEmberPit(tiles, 89, 100);
  setTile(tiles, 90, 14, TILES.TURN_BLOCK);
  setTile(tiles, 91, 14, TILES.TURN_BLOCK);
  addBridge(tiles, 94, 95, 14);
  addPlatform(96, 12, 2, 38, 0, 2, 0);
  addEnemy('fuzzmote', 96, 9);
  addCoinArc(tiles, 91, 10, 5, 1);

  // Section D: Checkpoint, Final Gauntlet & Goal Gate (cols 101..155)
  fillStoneFloor(tiles, 101, 114, 14);
  addDecor('torch', 102, 14);
  addDecor('sign', 107, 14);
  addDecor('crystal', 112, 14);
  setTile(tiles, 111, 10, TILES.Q_POWER);
  setTile(tiles, 112, 10, TILES.Q_COIN);
  setTile(tiles, 113, 12, TILES.PRISM_BLOOM);

  // Ember Pit #4 (cols 115..118)
  addEmberPit(tiles, 115, 118);
  setTile(tiles, 116, 14, TILES.TURN_BLOCK);
  setTile(tiles, 117, 14, TILES.TURN_BLOCK);
  addCoinLine(tiles, 115, 118, 12);

  // Final Sanctum Stretch & Goal Gate (cols 119..155)
  fillStoneFloor(tiles, 119, 155, 14);
  addDecor('torch', 120, 14);
  addDecor('crystal', 128, 14);
  addDecor('torch', 137, 14);
  addDecor('crystal', 146, 14);
  addDecor('torch', 152, 14);

  addEnemy('spikepuff', 121, 13);
  addEnemy('phaseling', 131, 10, { leash: 144 });

  // Bounce Shroom + bridge -> Sun Medallion #3
  setTile(tiles, 126, 13, TILES.BOUNCE);
  addBridge(tiles, 128, 135, 8);
  addCoinLine(tiles, 129, 131, 7);
  setTile(tiles, 133, 6, TILES.MEDALLION);

  return {
    id: 8,
    world: 3,
    stage: 2,
    code: '3-2',
    name: 'Ruins Sanctum',
    theme: 'ruins',
    timeLimit: 340,
    width: WIDTH,
    height: HEIGHT,
    tiles,
    spawn: { x: 3 * T, y: 12 * T },
    checkpoint: { x: 109 * T, y: 14 * T },
    goal: { x: 143 * T, y: 14 * T },
    enemies,
    platforms,
    decor,
    isBossStage: false,
  };
}

// ============================================================================
// STAGE 3-3: Ruins Boss Citadel (6 regular enemies + King Clackback hp:3, sparks:true)
// ============================================================================
function buildStage3_3() {
  const WIDTH = 162;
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

  // Cavern stone ceiling trim + arch ribs
  fillRect(tiles, 0, 0, 142, 0, TILES.STONE);
  for (const col of [8, 24, 42, 62, 82, 102, 114, 140]) {
    fillRect(tiles, col, 1, col + 1, 2, TILES.STONE);
  }

  // Section A: Citadel Entry Hall (cols 0..25)
  fillStoneFloor(tiles, 0, 25, 14);
  addDecor('torch', 2, 14);
  addDecor('sign', 5, 14);
  addDecor('crystal', 8, 14);
  addDecor('torch', 23, 14);

  setTile(tiles, 10, 10, TILES.Q_COIN);
  setTile(tiles, 11, 10, TILES.STONE);
  setTile(tiles, 12, 10, TILES.Q_POWER);
  setTile(tiles, 13, 10, TILES.STONE);
  setTile(tiles, 14, 10, TILES.Q_COIN);

  addEnemy('clackback', 16, 13);
  addEnemy('spikepuff', 22, 13);

  // Section B: Ember Moat #1 & Citadel Alcove (cols 26..55)
  addEmberPit(tiles, 26, 35);
  setTile(tiles, 27, 14, TILES.TURN_BLOCK);
  setTile(tiles, 28, 14, TILES.TURN_BLOCK);
  addPlatform(30, 12, 3, 42, 0, 3, 0);
  addBridge(tiles, 31, 33, 14);
  addCoinArc(tiles, 28, 10, 5, 1);

  fillStoneFloor(tiles, 36, 51, 14);
  addDecor('torch', 37, 14);
  addDecor('crystal', 44, 14);
  addDecor('torch', 50, 14);
  setTile(tiles, 38, 12, TILES.PRISM_BLOOM);
  addEnemy('phaseling', 42, 11, { leash: 144 });

  // High bridge -> Sun Medallion #1
  addBridge(tiles, 39, 42, 11);
  addBridge(tiles, 44, 49, 8);
  addCoinLine(tiles, 45, 46, 7);
  setTile(tiles, 48, 6, TILES.MEDALLION);

  // Section C: Lava Crossing & Inner Keep (cols 52..99)
  addEmberPit(tiles, 52, 58);
  setTile(tiles, 53, 14, TILES.TURN_BLOCK);
  setTile(tiles, 54, 14, TILES.TURN_BLOCK);
  setTile(tiles, 56, 13, TILES.TURN_BLOCK);
  setTile(tiles, 57, 13, TILES.TURN_BLOCK);
  addCoinArc(tiles, 53, 11, 4, 1);

  fillStoneFloor(tiles, 59, 68, 14);
  addDecor('torch', 60, 14);
  addDecor('crystal', 67, 14);
  setTile(tiles, 62, 10, TILES.BRICK);
  setTile(tiles, 63, 10, TILES.Q_POWER);
  setTile(tiles, 64, 10, TILES.BRICK);
  addEnemy('spikepuff', 61, 13);

  addEmberPit(tiles, 69, 76);
  addBridge(tiles, 72, 73, 14);
  addPlatform(70, 12, 3, 42, 0, 3, 0);
  addCoinArc(tiles, 70, 10, 5, 1);

  // Inner Keep (cols 77..95) with Bounce Shroom to Q_1UP & Medallion #2
  fillStoneFloor(tiles, 77, 95, 14);
  addDecor('torch', 78, 14);
  addDecor('crystal', 85, 14);
  addDecor('torch', 93, 14);
  setTile(tiles, 78, 13, TILES.BOUNCE);
  addBridge(tiles, 80, 91, 8);
  setTile(tiles, 82, 5, TILES.Q_1UP);
  addCoinLine(tiles, 83, 86, 7);
  setTile(tiles, 88, 6, TILES.MEDALLION);

  addEnemy('clackback', 80, 13);
  addEnemy('phaseling', 91, 10, { leash: 144 });

  // Short Ember Moat before Checkpoint Sanctuary (cols 96..99)
  addEmberPit(tiles, 96, 99);
  addBridge(tiles, 97, 98, 14);
  addCoinLine(tiles, 96, 99, 12);

  // Section D: Pre-Boss Checkpoint Sanctuary (cols 100..114, ZERO enemies!)
  fillStoneFloor(tiles, 100, 114, 14);
  addDecor('torch', 101, 14);
  addDecor('sign', 103, 14);
  addDecor('crystal', 107, 14);
  addDecor('torch', 113, 14);
  setTile(tiles, 108, 10, TILES.Q_POWER);
  setTile(tiles, 109, 10, TILES.Q_COIN);
  setTile(tiles, 111, 12, TILES.PRISM_BLOOM);

  // Section E: Ruins Boss Citadel — KING CLACKBACK (cols 115..140, 24-tile arena)
  const ARENA_LEFT_COL = 116;
  const ARENA_RIGHT_COL = 140;
  fillStoneFloor(tiles, 115, 140, 14);

  setTile(tiles, 115, 12, TILES.STONE);
  setTile(tiles, 115, 13, TILES.STONE);
  setTile(tiles, 140, 12, TILES.STONE);
  setTile(tiles, 140, 13, TILES.STONE);

  addDecor('torch', 118, 14);
  addDecor('crystal', 123, 14);
  addDecor('torch', 128, 14);
  addDecor('crystal', 133, 14);
  addDecor('torch', 138, 14);

  // Two tactical side bridges + mid-arena Q_POWER + royal Medallion #3
  addBridge(tiles, 119, 123, 11);
  addBridge(tiles, 132, 136, 11);
  setTile(tiles, 128, 10, TILES.Q_POWER);
  addBridge(tiles, 126, 129, 8);
  setTile(tiles, 128, 6, TILES.MEDALLION);

  // BOSS: King Clackback (hp: 3, sparks: true, flush on row 14)
  enemies.push({
    type: 'king_clackback',
    x: 132 * T,
    y: 14 * T - 36,
    props: {
      arenaLeft: ARENA_LEFT_COL * T,
      arenaRight: ARENA_RIGHT_COL * T,
      hp: 3,
      sparks: true,
      prism: false,
    },
  });

  // Section F: Grand Victory Hall & Goal Gate (cols 141..161)
  fillStoneFloor(tiles, 141, 161, 14);
  addDecor('torch', 143, 14);
  addDecor('crystal', 146, 14);
  addDecor('torch', 152, 14);
  addDecor('crystal', 156, 14);
  addDecor('torch', 159, 14);
  addCoinArc(tiles, 143, 12, 5, 2);

  return {
    id: 9,
    world: 3,
    stage: 3,
    code: '3-3',
    name: 'Ruins Boss Citadel',
    theme: 'ruins',
    timeLimit: 360,
    width: WIDTH,
    height: HEIGHT,
    tiles,
    spawn: { x: 3 * T, y: 12 * T },
    checkpoint: { x: 104 * T, y: 14 * T },
    goal: { x: 149 * T, y: 14 * T },
    enemies,
    platforms,
    decor,
    isBossStage: true,
    bossArena: { left: ARENA_LEFT_COL * T, right: ARENA_RIGHT_COL * T },
  };
}

export const stage3_1 = buildStage3_1();
export const stage3_2 = buildStage3_2();
export const stage3_3 = buildStage3_3();

export const WORLD3_LEVELS = [stage3_1, stage3_2, stage3_3];
