// The world: one run of the game. A keyboard press is one turn: the climber moves,
// then every beast in the region takes a step. Gear gates danger, the quest has one
// objective, and the pass changes behind the climber once they climb deep enough.
import { MAP, PLAYER_START_HP, MAX_HP, GEAR, REGIONS } from './config.js';
import { createRandom } from './random.js';
import { pickQuest, makeClue } from './quest.js';
import { emptyPack, addGear, spendGear, hasGear } from './gear.js';
import { generateRegion, glyphAt, setGlyph } from './regions.js';
import { makeBeast, stepBeast, adjacentBeast } from './beasts.js';
import { encounterChoices, resolveChoice } from './encounter.js';

const BLOCKING = new Set(['#', 'T', 'o', '~', 'X']);
const BEAST_GLYPHS = new Set(['W', 'S', 'B', 'M']);

/** A fresh run on a seed. */
export function createWorld(seed) {
  const rng = createRandom(seed);
  const quest = pickQuest(rng);
  const world = {
    seed,
    rng,
    quest,
    clue: makeClue(quest),
    clueFound: false,
    regionIndex: 1,
    regions: {},
    player: { x: 4, y: 3, hp: PLAYER_START_HP },
    pack: emptyPack(),
    turns: 0,
    log: [],
    encounter: null,
    objectiveDone: false,
    dead: false,
    won: false,
    cause: '',
    outcome: null,
    gearFound: 0,
    furthest: 1,
    visited: new Set([1]),
    changedRegions: new Set(),
    changedTriggered: false,
    bossDriven: false,
  };
  enterRegion(world, 1, 'start');
  world.player.y = world.regions[1].gate ? world.regions[1].gate.y : 3;
  world.player.x = 4;
  say(world, `Seed ${seed}. Quest: ${quest.title} — ${quest.target}.`);
  say(world, 'A tablet stands somewhere in the Low Gate. Read it.');
  return world;
}

function say(world, text) {
  world.log.unshift(text);
  if (world.log.length > 6) world.log.length = 6;
}

/** Load (or rebuild, when changed) the region the climber is entering. */
function enterRegion(world, index, from) {
  const key = String(index);
  const wasChanged = world.changedRegions.has(index);
  if (!world.regions[key] || (wasChanged && !world.regions[key].changed)) {
    world.regions[key] = generateRegion(world.seed, index, world.quest, wasChanged);
    if (wasChanged) say(world, `Region ${index} — ${REGIONS[index - 1].name} — has CHANGED. The old stair is buried.`);
  }
  const region = world.regions[key];
  // Beasts are stored as objects; the grid carries their glyphs.
  for (const b of region.beasts) {
    if (!b.object) b.object = makeBeast(b.kind, b.x, b.y);
  }
  if (from === 'down') {
    world.player.x = region.up ? region.up.x + 1 : 3;
    world.player.y = region.up ? region.up.y : 3;
  } else if (from === 'up') {
    world.player.x = region.down ? region.down.x - 1 : MAP.cols - 4;
    world.player.y = region.down ? region.down.y : 3;
  }
  world.regionIndex = index;
  world.furthest = Math.max(world.furthest, index);
  world.visited.add(index);
  say(world, `Region ${index}/9 — ${region.name}. ${region.blurb}`);
  // Climbing deep enough shifts the mountain behind the climber.
  if (index >= 6 && !world.changedTriggered) {
    world.changedTriggered = true;
    for (let i = 1; i < index; i += 1) world.changedRegions.add(i);
    say(world, 'THE MOUNTAIN SHIFTS. The pass behind you has changed.');
  }
  if (region.dark && !hasGear(world.pack, 'torch')) {
    say(world, 'It is dark here. Without a torch you can barely see.');
  }
}

function region(world) {
  return world.regions[String(world.regionIndex)];
}

function beastsHere(world) {
  return region(world).beasts.map((b) => b.object).filter(Boolean);
}

function beastAt(world, x, y) {
  return beastsHere(world).find((b) => b.x === x && b.y === y) || null;
}

function clearBeastGlyph(world, beast) {
  const r = region(world);
  if (glyphAt(r, beast.x, beast.y) === beast.glyph) setGlyph(r, beast.x, beast.y, '.');
}

function placeBeastGlyph(world, beast) {
  setGlyph(region(world), beast.x, beast.y, beast.glyph);
}

/** The beasts take their step after the climber's turn. */
function beastsStep(world) {
  const r = region(world);
  const list = beastsHere(world);
  for (const beast of list) {
    clearBeastGlyph(world, beast);
    stepBeast(
      beast,
      world.player,
      (x, y) => {
        const g = glyphAt(r, x, y);
        return g === '.' || g === ',' || g === 'C' || g === 'x';
      },
      (x, y) => beastAt(world, x, y) !== null,
      world.rng,
    );
    placeBeastGlyph(world, beast);
  }
  const near = adjacentBeast(list, world.player);
  if (near && !world.encounter) openEncounter(world, near);
}

function openEncounter(world, beast) {
  world.encounter = { beast, choices: encounterChoices(beast, world.pack) };
  say(world, `A ${beast.name} bars the way! Choose: 1 fight · 2 lure · 3 slip past.`);
}

function hurt(world, amount, cause) {
  world.player.hp -= amount;
  if (world.player.hp <= 0) {
    world.player.hp = 0;
    die(world, cause);
  }
}

function die(world, cause) {
  world.dead = true;
  world.cause = cause;
  world.encounter = null;
  world.outcome = makeOutcome(world, 'dead');
  say(world, `You died — ${cause}.`);
}

function win(world) {
  world.won = true;
  world.outcome = makeOutcome(world, 'won');
  say(world, world.quest.winLine);
}

function makeOutcome(world, result) {
  return {
    result,
    cause: result === 'won' ? world.quest.winLine : world.cause,
    quest: `${world.quest.title}: ${world.quest.target}`,
    questDone: world.objectiveDone,
    regions: world.furthest,
    visited: world.visited.size,
    turns: world.turns,
    gearFound: world.gearFound,
    hp: world.player.hp,
    seed: world.seed,
  };
}

/** Check the altar for the curse quest: standing beside it with a ward breaks it. */
function checkAltar(world) {
  const r = region(world);
  if (world.quest.key !== 'curse' || world.objectiveDone || !r.altar) return;
  const near = Math.abs(world.player.x - r.altar.x) + Math.abs(world.player.y - r.altar.y) <= 1;
  if (!near) return;
  if (!hasGear(world.pack, 'ward')) {
    say(world, 'The altar hums. A ward is needed to break the curse.');
    return;
  }
  spendGear(world.pack, 'ward');
  world.objectiveDone = true;
  say(world, 'The ward flares — the curse breaks! Now get back to the Low Gate.');
}

/** One turn of the game: a move (dx, dy), a wait (0, 0), or a herb use. */
export function takeTurn(world, dx, dy) {
  if (world.dead || world.won || world.encounter) return;
  const r = region(world);
  const nx = world.player.x + dx;
  const ny = world.player.y + dy;
  const waiting = dx === 0 && dy === 0;

  if (!waiting) {
    const glyph = glyphAt(r, nx, ny);
    if (BLOCKING.has(glyph)) {
      say(world, glyph === '~' ? 'Black water. You cannot swim it.' : 'Blocked.');
      return;
    }
    const beast = BEAST_GLYPHS.has(glyph) ? beastAt(world, nx, ny) : null;
    if (beast) {
      openEncounter(world, beast);
      return;
    }
    if (glyph === '=') {
      if (!hasGear(world.pack, 'rope')) {
        say(world, 'A chasm. You need a rope to cross it.');
        return;
      }
      spendGear(world.pack, 'rope');
      say(world, 'You rope across the chasm (1 rope).');
    }
    if (glyph === '%') {
      if (!hasGear(world.pack, 'pick')) {
        say(world, 'Rubble blocks the way. You need a pick to clear it.');
        return;
      }
      spendGear(world.pack, 'pick');
      setGlyph(r, nx, ny, '.');
      say(world, 'You pick through the rubble (1 pick).');
    }
    if (glyph === 'C' && !hasGear(world.pack, 'ward')) {
      say(world, 'The curse tile bites (-2 HP). A ward would have stopped it.');
      world.player.x = nx;
      world.player.y = ny;
      world.turns += 1;
      hurt(world, 2, 'The curse tiles took you.');
      if (!world.dead) {
        beastsStep(world);
        checkAltar(world);
      }
      return;
    }
    // Step onto the tile.
    world.player.x = nx;
    world.player.y = ny;
    world.turns += 1;

    if (Object.values(GEAR).some((g) => g.glyph === glyph)) {
      const kind = Object.keys(GEAR).find((k) => GEAR[k].glyph === glyph);
      addGear(world.pack, kind);
      world.gearFound += 1;
      setGlyph(r, nx, ny, '.');
      say(world, `Picked up: ${GEAR[kind].name}. ${GEAR[kind].use}`);
    }
    if (glyph === '!') {
      world.clueFound = true;
      say(world, world.clue);
    }
    if (glyph === '>' && world.regionIndex < 9) {
      enterRegion(world, world.regionIndex + 1, 'down');
      return;
    }
    if (glyph === '<' && world.regionIndex > 1) {
      enterRegion(world, world.regionIndex - 1, 'up');
      return;
    }
    if (glyph === 'G') {
      if (world.objectiveDone) {
        win(world);
        return;
      }
      say(world, 'The gate waits. Finish the quest first, then come home.');
    }
    if (glyph === '*' && world.quest.key === 'relic' && r.relic && r.relic.x === nx && r.relic.y === ny) {
      world.objectiveDone = true;
      setGlyph(r, nx, ny, '.');
      say(world, 'The Sunstone of Khar is yours! Now get back to the Low Gate.');
    }
    if (glyph === 'A') say(world, 'The altar. Cold candles. Something old sits on it.');
    if (glyph === '*' && world.regionIndex === 9) say(world, 'The shrine. The whole pass lies below you.');
  } else {
    world.turns += 1;
    say(world, 'You wait, listening to the mountain.');
  }

  if (!world.dead && !world.won) {
    beastsStep(world);
    checkAltar(world);
  }
}

/** Answer the open encounter with key '1', '2' or '3'. */
export function answerEncounter(world, key) {
  if (!world.encounter) return;
  const { beast } = world.encounter;
  const roll = world.rng.next();
  const result = resolveChoice(key, beast, world.pack, roll);
  say(world, result.text);
  world.player.hp -= result.hpLost;
  world.turns += result.turnsLost;
  const r = region(world);
  if (result.beastGone) {
    clearBeastGlyph(world, beast);
    r.beasts = r.beasts.filter((b) => b.object !== beast);
    if (beast.kind === 'boss' && world.quest.key === 'beast') {
      world.objectiveDone = true;
      world.bossDriven = true;
      say(world, 'Ghorrmaw is driven out! Now get back to the Low Gate.');
    }
  }
  world.encounter = null;
  if (world.player.hp <= 0) {
    world.player.hp = 0;
    die(world, `Slain by a ${beast.name}.`);
    return;
  }
  beastsStep(world);
}

/** Use one herb to heal 4 HP. */
export function useHerbs(world) {
  if (world.dead || world.won || world.encounter) return;
  if (!spendGear(world.pack, 'herbs')) {
    say(world, 'No herbs to use.');
    return;
  }
  world.player.hp = Math.min(MAX_HP, world.player.hp + 4);
  world.turns += 1;
  say(world, `You chew the herbs. +4 HP (now ${world.player.hp}).`);
  beastsStep(world);
}

/** The one-line status the HUD and the screenshots lean on. */
export function statusLine(world) {
  const r = region(world);
  return {
    seed: world.seed,
    region: world.regionIndex,
    regionName: r.name,
    hp: world.player.hp,
    maxHp: MAX_HP,
    turns: world.turns,
    quest: world.quest,
    clue: world.clue,
    clueFound: world.clueFound,
    objectiveDone: world.objectiveDone,
    changed: r.changed,
    dark: r.dark,
    log: world.log,
  };
}
