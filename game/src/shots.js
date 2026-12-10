// The screenshot scenes behind ?shot=cover|return|end|choice. Each one plays the real
// rules forward from a fresh world on a fixed seed, steered by a small autopilot that
// walks the pass with breadth-first pathfinding, picks up gear, and answers encounters
// with the cheapest safe choice — so every frame is what a real run looks like, and
// the same seed always gives the same frame.
import { MAP } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY } from './render.js';
import { glyphAt } from './regions.js';
import { takeTurn, answerEncounter } from './world.js';

const SHOT_SEED = 20261210;
const BLOCKING = new Set(['#', 'T', 'o', '~', 'X']);

/** Breadth-first path from the player to a cell the player can stand on. */
function findPath(world, tx, ty) {
  const region = world.regions[String(world.regionIndex)];
  const start = { x: world.player.x, y: world.player.y };
  const key = (x, y) => `${x},${y}`;
  const prev = new Map([[key(start.x, start.y), null]]);
  const queue = [start];
  const walkable = (x, y) => {
    if (x < 0 || y < 0 || x >= MAP.cols || y >= MAP.rows) return false;
    const g = glyphAt(region, x, y);
    if (BLOCKING.has(g)) return false;
    // Never path THROUGH a stair on the way to something else: stepping on one
    // changes region, which would send the autopilot backwards forever.
    if ((g === '>' || g === '<') && !(x === tx && y === ty)) return false;
    if (g === '=' && (world.pack.rope ?? 0) <= 0) return false;
    if (g === '%' && (world.pack.pick ?? 0) <= 0) return false;
    if (g === 'C' && (world.pack.ward ?? 0) <= 0 && world.player.hp <= 2) return false;
    return true;
  };
  while (queue.length > 0) {
    const cur = queue.shift();
    if (cur.x === tx && cur.y === ty) {
      const path = [];
      let node = cur;
      while (node && !(node.x === start.x && node.y === start.y)) {
        path.unshift(node);
        node = prev.get(key(node.x, node.y));
      }
      return path;
    }
    for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      if (!walkable(nx, ny) || prev.has(key(nx, ny))) continue;
      prev.set(key(nx, ny), cur);
      queue.push({ x: nx, y: ny });
    }
  }
  return null;
}

/** Walk the path one step a turn, answering any encounter on the way (unless told
 * to leave it open, so a screenshot can show the choice panel). */
function walkPath(world, path, answer = true) {
  for (const step of path) {
    if (world.dead || world.won) return false;
    const regionIndex = world.regionIndex;
    const dx = step.x - world.player.x;
    const dy = step.y - world.player.y;
    takeTurn(world, dx, dy);
    if (world.regionIndex !== regionIndex) return true; // Stepped through a stair: path is done.
    if (world.encounter) {
      if (!answer) return true; // Leave the encounter open for the screenshot.
      // Cheapest safe choice: lure with a bell when carried, else fight with a
      // torch when carried, else slip past.
      const key = (world.pack.bell ?? 0) > 0 ? '2' : (world.pack.torch ?? 0) > 0 ? '1' : '3';
      answerEncounter(world, key);
    }
    if (world.dead || world.won) return false;
  }
  return true;
}

/** Step onto the beast's cell so the encounter opens, and leave it open. The beast
 * moves every turn, so re-aim at its current cell every few steps. */
function openEncounterWith(world, beast) {
  for (let attempt = 0; attempt < 80 && !world.encounter && !world.dead; attempt += 1) {
    const path = findPath(world, beast.object.x, beast.object.y);
    if (!path) return false;
    if (!walkPath(world, path.slice(0, 6), false)) return false;
  }
  return !!world.encounter;
}

/** Step toward a goal cell (gear, stair, tablet) and stand on it. */
function goTo(world, cell) {
  const path = findPath(world, cell.x, cell.y);
  if (!path) return false;
  return walkPath(world, path);
}

/** Pick up every gear in the current region before moving on. */
function collectGear(world) {
  const region = world.regions[String(world.regionIndex)];
  for (const gear of [...region.gear]) {
    goTo(world, gear);
    if (world.dead) return false;
  }
  return true;
}

/** Climb to a region, collecting gear and reading the tablet on the way. */
function climbTo(world, targetRegion) {
  while (world.regionIndex < targetRegion) {
    if (world.regionIndex === 1 && world.regions['1'].tablet && !world.clueFound) {
      goTo(world, world.regions['1'].tablet);
    }
    if (!collectGear(world)) return false;
    const region = world.regions[String(world.regionIndex)];
    if (!region.down) return false;
    if (!goTo(world, region.down)) return false;
    if (world.dead || world.won) return false;
  }
  return true;
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * cover: mid-run in region 5, an encounter open with its choice panel.
 * return: region 4 on the way back, after the pass has changed.
 * end: the run's death, with its outcome report.
 * choice: a second ordinary encounter, in region 3, with its choice panel.
 */
export function stageShot(name, world) {
  if (name === 'cover') {
    climbTo(world, 5);
    collectGear(world);
    // Walk onto the nearest beast so the encounter opens — and leave the choice
    // panel open for the frame.
    const region = world.regions['5'];
    const beast = region.beasts[0];
    if (beast && beast.object) openEncounterWith(world, beast);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'return') {
    climbTo(world, 6);
    // Turn back: walk down through the changed regions to region 4.
    while (world.regionIndex > 4) {
      const region = world.regions[String(world.regionIndex)];
      if (!region.up) break;
      if (!goTo(world, region.up)) break;
      if (world.dead) break;
    }
    return { screen: SCREEN_PLAY };
  }
  if (name === 'end') {
    climbTo(world, 4);
    // A hurried climber: fight bare-handed until the mountain wins. With 1 HP a
    // wraith's bite (3, or 1 even with a torch) is always fatal, so the ending
    // is certain whatever the seed does.
    world.player.hp = 1;
    for (let i = 0; i < 200 && !world.dead; i += 1) {
      const region = world.regions[String(world.regionIndex)];
      const beast = region.beasts.find((b) => b.object && b.object.kind === 'wraith')
        || region.beasts.find((b) => b.object);
      if (!beast) {
        if (!region.down) break;
        if (!goTo(world, region.down)) break;
        continue;
      }
      if (openEncounterWith(world, beast)) {
        answerEncounter(world, '1');
      } else if (!region.down || !goTo(world, region.down)) {
        break;
      }
    }
    return { screen: world.dead ? SCREEN_OVER : SCREEN_PLAY };
  }
  // choice: region 3, a scree-wolf encounter with the choice panel open.
  climbTo(world, 3);
  collectGear(world);
  const region = world.regions['3'];
  const beast = region.beasts[0];
  if (beast && beast.object) openEncounterWith(world, beast);
  return { screen: SCREEN_PLAY };
}
