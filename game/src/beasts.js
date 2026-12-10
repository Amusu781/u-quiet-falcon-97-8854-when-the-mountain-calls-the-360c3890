// Beasts: the three ordinary kinds and the one boss. Each beast has a glyph, a bite,
// and a hunting range. Beasts move one step a turn, after the climber moves.
import { BEASTS } from './config.js';

/** Make a beast of a kind at a cell. */
export function makeBeast(kind, x, y) {
  const def = BEASTS[kind];
  return { kind, glyph: def.glyph, name: def.name, colour: def.colour, bite: def.bite, range: def.range, x, y };
}

/** Manhattan distance between two cells. */
function distance(ax, ay, bx, by) {
  return Math.abs(ax - bx) + Math.abs(ay - by);
}

/**
 * One beast step: hunt the climber when close, wander when far. Never steps onto a
 * wall, a chasm, water, another beast, the stair, or the climber's cell (adjacency is
 * where an encounter starts, not a step onto the player).
 */
export function stepBeast(beast, player, isWalkable, occupied, rng) {
  const d = distance(beast.x, beast.y, player.x, player.y);
  // Already next to the climber: hold still, so the encounter opens instead of
  // the beast wandering off at the moment it catches up.
  if (d <= 1) return;
  const moves = [
    [0, -1], [0, 1], [-1, 0], [1, 0],
  ];
  let options = moves.filter(([dx, dy]) => {
    const nx = beast.x + dx;
    const ny = beast.y + dy;
    if (nx === player.x && ny === player.y) return false;
    if (!isWalkable(nx, ny)) return false;
    if (occupied(nx, ny)) return false;
    return true;
  });
  if (options.length === 0) return;
  if (d <= beast.range) {
    // Hunt: keep only the steps that close the distance.
    const closer = options.filter(([dx, dy]) => distance(beast.x + dx, beast.y + dy, player.x, player.y) < d);
    if (closer.length > 0) options = closer;
  } else {
    // Wander: one random step.
    const pick = options[rng.int(options.length)];
    beast.x += pick[0];
    beast.y += pick[1];
    return;
  }
  const pick = options[rng.int(options.length)];
  beast.x += pick[0];
  beast.y += pick[1];
}

/** Is a beast next to the climber (in the four directions)? */
export function adjacentBeast(beasts, player) {
  for (const beast of beasts) {
    if (Math.abs(beast.x - player.x) + Math.abs(beast.y - player.y) === 1) return beast;
  }
  return null;
}
