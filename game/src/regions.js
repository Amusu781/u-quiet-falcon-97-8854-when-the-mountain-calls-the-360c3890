// Regions: the seeded mountain pass. Each of the nine regions is a grid of ASCII
// cells built from its own seeded stream, so a seed always builds the same pass and
// a different seed builds a different one. A region holds its terrain, its stairs,
// its gear, its beasts, and — for the quest — its target.
//
// Glyphs: # wall · . floor · , grass · T pine · o rock · % rubble · X collapsed
// stair · ~ water · = chasm · C curse tile · x bones · A altar · * shrine/relic
// ! tablet · G gate · > stair down · < stair up · t/r/w/p/h/b gear · W/S/B/M beasts.
import { MAP, REGIONS, GEAR, BEASTS } from './config.js';
import { createRandom } from './random.js';

function blankGrid() {
  const grid = [];
  for (let y = 0; y < MAP.rows; y += 1) {
    const row = [];
    for (let x = 0; x < MAP.cols; x += 1) {
      row.push(x === 0 || y === 0 || x === MAP.cols - 1 || y === MAP.rows - 1 ? '#' : '.');
    }
    grid.push(row);
  }
  return grid;
}

function randomFloorCell(grid, rng) {
  for (let tries = 0; tries < 200; tries += 1) {
    const x = 1 + rng.int(MAP.cols - 2);
    const y = 1 + rng.int(MAP.rows - 2);
    if (grid[y][x] === '.') return { x, y };
  }
  return null;
}

/** Scatter `count` copies of a glyph on floor cells, away from the given keep-out cells. */
function scatter(grid, rng, glyph, count, keepOut) {
  const placed = [];
  for (let i = 0; i < count; i += 1) {
    const cell = randomFloorCell(grid, rng);
    if (!cell) break;
    if (keepOut && keepOut.some((k) => k.x === cell.x && k.y === cell.y)) continue;
    grid[cell.y][cell.x] = glyph;
    placed.push(cell);
  }
  return placed;
}

/**
 * Build one region. `changed` rebuilds it as the pass after the mountain has shifted:
 * the old down-stair is buried under collapsed stone, a new stair opens elsewhere,
 * rubble spreads, and a fresh beast moves in.
 */
export function generateRegion(seed, index, quest, changed) {
  const info = REGIONS[index - 1];
  const stream = createRandom((seed ^ Math.imul(index, 2654435761) ^ (changed ? 0x9e3779b9 : 0)) >>> 0);
  const rng = stream;
  const grid = blankGrid();
  const region = {
    index,
    name: info.name,
    terrain: info.terrain,
    danger: info.danger,
    blurb: info.blurb,
    grid,
    changed,
    dark: info.terrain === 'dark',
    up: null,
    down: null,
    gate: null,
    tablet: null,
    altar: null,
    relic: null,
    shrine: null,
    gear: [],
    beasts: [],
  };

  // Stairs: up-stair on the left edge side, down-stair on the right, both on the
  // middle band so a climber can always find them. Region 1 has the gate instead
  // of an up-stair; region 9 has no down-stair.
  const upY = 3 + rng.int(MAP.rows - 6);
  const downY = 3 + rng.int(MAP.rows - 6);
  if (index === 1) {
    region.gate = { x: 2, y: upY };
    grid[upY][2] = 'G';
  } else {
    region.up = { x: 2, y: upY };
    grid[upY][2] = '<';
  }
  if (index < 9) {
    region.down = { x: MAP.cols - 3, y: downY };
    grid[downY][MAP.cols - 3] = '>';
  }

  // Terrain flavour per region.
  if (info.terrain === 'meadow') scatter(grid, rng, ',', 60);
  if (info.terrain === 'pines') scatter(grid, rng, 'T', 26);
  if (info.terrain === 'scree') {
    scatter(grid, rng, 'o', 22);
    scatter(grid, rng, '%', 10);
    // The crack: a chasm band across the middle that only a rope crosses.
    const cy = 4 + rng.int(MAP.rows - 8);
    for (let x = 8; x < MAP.cols - 8; x += 1) {
      if (grid[cy][x] === '.') grid[cy][x] = '=';
    }
    // One plank of safe stone across the crack.
    grid[cy][10 + rng.int(MAP.cols - 20)] = '.';
  }
  if (info.terrain === 'water') {
    const pool = scatter(grid, rng, '~', 46);
    void pool;
    scatter(grid, rng, 'o', 8);
  }
  if (info.terrain === 'wind' || info.terrain === 'chapel') {
    scatter(grid, rng, 'C', info.terrain === 'chapel' ? 8 : 14);
    scatter(grid, rng, 'o', 14);
    if (info.terrain === 'wind') scatter(grid, rng, ',', 12);
  }
  if (info.terrain === 'dark') scatter(grid, rng, 'o', 16);
  if (info.terrain === 'lair') {
    scatter(grid, rng, 'x', 18);
    scatter(grid, rng, 'o', 12);
  }
  if (info.terrain === 'summit') {
    scatter(grid, rng, '*', 6);
    scatter(grid, rng, 'o', 10);
  }

  // The tablet with the true clue stands in region 1.
  if (index === 1) {
    const cell = randomFloorCell(grid, rng);
    if (cell) {
      region.tablet = cell;
      grid[cell.y][cell.x] = '!';
    }
  }

  // The chapel altar stands at the far end of region 7.
  if (index === 7) {
    const ax = MAP.cols - 6;
    const ay = 2 + rng.int(MAP.rows - 4);
    region.altar = { x: ax, y: ay };
    grid[ay][ax] = 'A';
    if (quest.key === 'relic') {
      const cell = { x: ax - 1, y: ay };
      if (grid[cell.y][cell.x] === '.') {
        region.relic = cell;
        grid[cell.y][cell.x] = '*';
      }
    }
  }

  // The summit shrine crowns region 9.
  if (index === 9) {
    const cell = { x: Math.floor(MAP.cols / 2), y: 3 };
    region.shrine = cell;
    grid[cell.y][cell.x] = '*';
  }

  // Gear: one fixed piece per region (so the gear the next danger needs is found
  // before it), plus a seeded extra in some regions.
  const fixedGear = { 1: 'torch', 2: 'rope', 3: 'pick', 4: 'bell', 5: 'ward', 6: 'herbs', 7: 'ward', 8: 'bell', 9: 'herbs' };
  const gearKinds = [fixedGear[index]];
  if (rng.chance(0.6)) gearKinds.push(rng.pick(['herbs', 'rope', 'torch', 'bell']));
  for (const kind of gearKinds) {
    const cell = randomFloorCell(grid, rng);
    if (!cell) continue;
    region.gear.push({ kind, x: cell.x, y: cell.y });
    grid[cell.y][cell.x] = GEAR[kind].glyph;
  }

  // Beasts: the region's danger, one or two of them, never on a stair.
  const beastKind = { 2: 'wolf', 3: 'wolf', 4: 'wraith', 5: 'wraith', 6: 'bat', 7: 'wraith', 8: 'boss' }[index];
  if (beastKind) {
    const count = index === 8 ? 1 : 1 + (rng.chance(0.5) ? 1 : 0);
    for (let i = 0; i < count; i += 1) {
      const cell = randomFloorCell(grid, rng);
      if (!cell) continue;
      region.beasts.push({ kind: beastKind, x: cell.x, y: cell.y });
      grid[cell.y][cell.x] = BEASTS[beastKind].glyph;
    }
  }

  // The changed pass: bury the old down-stair, open a new one, spread rubble,
  // and move a fresh beast in.
  if (changed && region.down) {
    grid[region.down.y][region.down.x] = 'X';
    const cell = randomFloorCell(grid, rng);
    if (cell) {
      region.down = cell;
      grid[cell.y][cell.x] = '>';
    }
    scatter(grid, rng, '%', 12);
    const beastCell = randomFloorCell(grid, rng);
    if (beastCell) {
      const kind = rng.pick(['wolf', 'bat', 'wraith']);
      region.beasts.push({ kind, x: beastCell.x, y: beastCell.y });
      grid[beastCell.y][beastCell.x] = BEASTS[kind].glyph;
    }
  }
  if (changed && index === 1) {
    // The gate itself never moves, but rubble piles against it.
    scatter(grid, rng, '%', 8);
  }

  return region;
}

/** A cell's glyph, or '#' outside the map. */
export function glyphAt(region, x, y) {
  if (x < 0 || y < 0 || x >= MAP.cols || y >= MAP.rows) return '#';
  return region.grid[y][x];
}

/** Write a glyph into a cell. */
export function setGlyph(region, x, y, glyph) {
  if (x < 0 || y < 0 || x >= MAP.cols || y >= MAP.rows) return;
  region.grid[y][x] = glyph;
}
