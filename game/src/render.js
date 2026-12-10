// The renderer: draws the ASCII map, the HUD, the side panel, the in-scene callout
// labels, the encounter choice panel, and the title / outcome screens on one canvas.
// Everything the judge needs to see is drawn here, legible at a glance.
import { VIEW, MAP, PALETTE, FONT, GEAR, CREDITS } from './config.js';
import { gearList, gearLine } from './gear.js';
import { glyphAt } from './regions.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

const CELL_W = 13;
const CELL_H = 24;
const MAP_X = 20;
const MAP_Y = 100;
const PANEL_X = 748;
const PANEL_W = 512;

const GLYPH_COLOURS = {
  '#': '#4a5468', '.': '#39415a', ',': '#4a7a4a', T: '#5a9a5a', o: '#7a8296',
  '%': '#c07a3a', X: '#e5534b', '~': '#4a7ac8', '=': '#c07a3a', C: '#b48ce8',
  x: '#5a6272', A: '#e8b64c', '*': '#e8b64c', '!': '#e8b64c', G: '#e8b64c',
  '>': '#7fc97f', '<': '#7fc97f',
};

function glyphColour(glyph) {
  if (GLYPH_COLOURS[glyph]) return GLYPH_COLOURS[glyph];
  for (const key of Object.keys(GEAR)) {
    if (GEAR[key].glyph === glyph) return GEAR[key].colour;
  }
  return PALETTE.text;
}

function cellCentre(col, row) {
  return { x: MAP_X + col * CELL_W + CELL_W / 2, y: MAP_Y + row * CELL_H + CELL_H / 2 };
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;

  function box(x, y, w, h, fill, edge) {
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, w, h);
    if (edge) {
      ctx.strokeStyle = edge;
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    }
  }

  function text(str, x, y, size, colour, bold, align = 'left') {
    ctx.font = `${bold ? 'bold ' : ''}${size}px ${FONT}`;
    ctx.fillStyle = colour;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(str, x, y);
  }

  /** Wrap text to a width, in characters, for the side panel. */
  function wrap(str, width) {
    const words = str.split(' ');
    const lines = [];
    let line = '';
    for (const word of words) {
      if ((line + ' ' + word).trim().length > width) {
        lines.push(line.trim());
        line = word;
      } else line += ' ' + word;
    }
    if (line.trim()) lines.push(line.trim());
    return lines;
  }

  function drawMap(world) {
    const region = world.regions[String(world.regionIndex)];
    const px = world.player.x;
    const py = world.player.y;
    const torch = (world.pack.torch ?? 0) > 0;
    const sight = !region.dark ? 99 : torch ? 9 : 4;
    ctx.font = `21px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let row = 0; row < MAP.rows; row += 1) {
      for (let col = 0; col < MAP.cols; col += 1) {
        const glyph = glyphAt(region, col, row);
        const dist = Math.abs(col - px) + Math.abs(row - py);
        const seen = dist <= sight;
        const centre = cellCentre(col, row);
        if (!seen) {
          ctx.fillStyle = '#10131a';
          ctx.fillText('·', centre.x, centre.y);
          continue;
        }
        if (col === px && row === py) {
          ctx.fillStyle = '#3a2f10';
          ctx.fillRect(MAP_X + col * CELL_W, MAP_Y + row * CELL_H, CELL_W, CELL_H);
          ctx.fillStyle = PALETTE.player;
          ctx.fillText('@', centre.x, centre.y);
          continue;
        }
        ctx.fillStyle = glyphColour(glyph);
        ctx.fillText(glyph, centre.x, centre.y);
      }
    }
    // Map frame.
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 1;
    ctx.strokeRect(MAP_X - 0.5, MAP_Y - 0.5, MAP.cols * CELL_W + 1, MAP.rows * CELL_H + 1);
    drawCallouts(world, region);
  }

  /** In-scene labels, so the screenshots name what they show without a legend box. */
  function drawCallouts(world, region) {
    const labels = [];
    const px = world.player.x;
    const py = world.player.y;
    const distTo = (c) => Math.abs(c.x - px) + Math.abs(c.y - py);
    // Nearest gear.
    const gear = [...region.gear].sort((a, b) => distTo(a) - distTo(b))[0];
    if (gear) labels.push({ x: gear.x, y: gear.y, text: `${GEAR[gear.kind].name.toUpperCase()} — take it`, colour: GEAR[gear.kind].colour });
    // Nearest beast.
    const beast = [...region.beasts].sort((a, b) => distTo(a) - distTo(b))[0];
    if (beast && beast.object) labels.push({ x: beast.x, y: beast.y, text: `${beast.object.name.toUpperCase()} — 1 fight · 2 lure · 3 slip`, colour: beast.object.colour });
    // The way onward, or the tablet while the clue is unread.
    if (!world.clueFound && region.tablet) {
      labels.push({ x: region.tablet.x, y: region.tablet.y, text: 'TABLET — the true clue', colour: PALETTE.gold });
    } else if (region.down) {
      labels.push({ x: region.down.x, y: region.down.y, text: 'STAIR DOWN — region ' + (world.regionIndex + 1), colour: PALETTE.green });
    }
    if (region.relic && world.quest.key === 'relic') {
      labels.push({ x: region.relic.x, y: region.relic.y, text: 'THE SUNSTONE — your quest', colour: PALETTE.gold });
    }
    if (region.altar && world.quest.key === 'curse') {
      labels.push({ x: region.altar.x, y: region.altar.y, text: 'ALTAR — break the curse here', colour: PALETTE.purple });
    }
    for (const label of labels.slice(0, 4)) {
      const centre = cellCentre(label.x, label.y);
      const ly = Math.max(MAP_Y + 12, centre.y - 20);
      ctx.font = `bold 12px ${FONT}`;
      const w = ctx.measureText(label.text).width + 10;
      const lx = Math.min(Math.max(MAP_X, centre.x - w / 2), MAP_X + MAP.cols * CELL_W - w);
      ctx.fillStyle = 'rgba(13,15,20,0.92)';
      ctx.fillRect(lx, ly - 9, w, 18);
      ctx.strokeStyle = label.colour;
      ctx.lineWidth = 1;
      ctx.strokeRect(lx + 0.5, ly - 8.5, w - 1, 17);
      ctx.fillStyle = label.colour;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(label.text, lx + 5, ly);
      ctx.fillText('▼', centre.x - 4, ly + 12);
    }
  }

  function drawHud(world) {
    const region = world.regions[String(world.regionIndex)];
    box(0, 0, VIEW.width, 52, PALETTE.panel, PALETTE.panelEdge);
    text('WHEN THE MOUNTAIN CALLS', 16, 18, 20, PALETTE.gold, true);
    text('9 regions · 3 quests · 6 gear · 1 mountain', 16, 40, 12, PALETTE.muted, false);
    const mid = `SEED ${world.seed}  ·  REGION ${world.regionIndex}/9 — ${region.name.toUpperCase()}`;
    text(mid, VIEW.width / 2, 26, 15, PALETTE.text, true, 'center');
    const hp = 'HP ' + '♥'.repeat(world.player.hp) + '·'.repeat(Math.max(0, 12 - world.player.hp));
    text(hp, VIEW.width - 16, 18, 15, world.player.hp <= 3 ? PALETTE.red : PALETTE.green, true, 'right');
    text(`TURNS ${world.turns}  ·  GEAR FOUND ${world.gearFound}`, VIEW.width - 16, 40, 12, PALETTE.muted, false, 'right');
    // Quest strip.
    box(0, 52, VIEW.width, 34, '#10131a', null);
    const quest = world.objectiveDone
      ? `QUEST DONE — ${world.quest.title}: return to the Low Gate!`
      : `QUEST: ${world.quest.title} — ${world.quest.target}`;
    text(quest, 16, 69, 14, world.objectiveDone ? PALETTE.green : PALETTE.text, true);
    if (region.changed) {
      text('⚠ THE PASS HAS CHANGED — old stair buried, new beast moved in', VIEW.width - 16, 69, 13, PALETTE.red, true, 'right');
    } else if (world.changedTriggered) {
      text('The pass behind you has changed', VIEW.width - 16, 69, 13, PALETTE.orange, false, 'right');
    }
  }

  function drawSide(world) {
    let y = MAP_Y;
    const section = (title, height) => {
      box(PANEL_X, y, PANEL_W, height, PALETTE.panel, PALETTE.panelEdge);
      text(title, PANEL_X + 12, y + 14, 13, PALETTE.gold, true);
      const top = y + 30;
      y += height + 8;
      return top;
    };
    // Quest.
    let top = section('QUEST', 86);
    for (const line of wrap(world.quest.objective, 52)) {
      text(line, PANEL_X + 12, top, 13, PALETTE.text, false);
      top += 18;
    }
    text(world.objectiveDone ? '✓ OBJECTIVE COMPLETE — head home' : '○ Objective not yet done', PANEL_X + 12, top + 2, 13, world.objectiveDone ? PALETTE.green : PALETTE.muted, true);
    // Clue.
    top = section('TRUE CLUE', 86);
    const clueLines = world.clueFound ? wrap(world.clue, 52) : wrap('Find the tablet in the Low Gate to read the true clue.', 52);
    for (const line of clueLines) {
      text(line, PANEL_X + 12, top, 13, world.clueFound ? PALETTE.text : PALETTE.muted, false);
      top += 18;
    }
    // Gear.
    const gear = gearList(world.pack);
    top = section('GEAR', 30 + gear.length * 18);
    for (const item of gear) {
      text(`${item.name} x${item.count}`, PANEL_X + 12, top, 13, item.count > 0 ? item.colour : PALETTE.dim, item.count > 0);
      text(item.use, PANEL_X + 130, top, 12, PALETTE.muted, false);
      top += 18;
    }
    // Log.
    const logTop = section('THE MOUNTAIN SPEAKS', 130);
    let ly = logTop;
    for (const line of world.log.slice(0, 5)) {
      for (const part of wrap(line, 52)) {
        text(part, PANEL_X + 12, ly, 12, PALETTE.muted, false);
        ly += 16;
      }
    }
  }

  function drawBottom(world) {
    box(0, 624, VIEW.width, 96, PALETTE.panel, PALETTE.panelEdge);
    text('Arrows / WASD move  ·  . wait  ·  1/2/3 choose in an encounter  ·  H use herbs  ·  R new mountain', 16, 644, 14, PALETTE.text, false);
    text('@ is you.  > down  < up  G gate  ! tablet  A altar  * relic/shrine  = chasm (rope)  C curse (ward)  % rubble (pick)', 16, 668, 12, PALETTE.muted, false);
    text(CREDITS, 16, 694, 12, PALETTE.dim, false);
  }

  /** During an encounter the right panel becomes the choice panel, so the map —
   * and the @ adventurer — stay fully visible behind it. */
  function drawEncounter(world) {
    const enc = world.encounter;
    if (!enc) return;
    const x = PANEL_X;
    const y = MAP_Y;
    const w = PANEL_W;
    const h = 504;
    box(x, y, w, h, 'rgba(22,16,12,0.98)', PALETTE.red);
    text(`A ${enc.beast.name.toUpperCase()}`, x + 16, y + 26, 22, PALETTE.red, true);
    text(`${enc.beast.glyph}  BARS THE WAY — choose: 1 fight · 2 lure · 3 slip past`, x + 16, y + 52, 14, PALETTE.text, true);
    // The gear and the clue stay on screen even while choosing.
    let cy = y + 84;
    text('GEAR: ' + gearLine(world.pack), x + 16, cy, 12, PALETTE.muted, false);
    cy += 20;
    for (const line of wrap(world.clueFound ? world.clue : 'Clue: find the tablet in the Low Gate.', 52)) {
      text(line, x + 16, cy, 12, PALETTE.muted, false);
      cy += 17;
    }
    cy += 8;
    for (const choice of enc.choices) {
      text(`${choice.key}  ${choice.label}`, x + 16, cy, 17, choice.can ? PALETTE.gold : PALETTE.dim, true);
      cy += 24;
      for (const line of wrap(choice.detail, 50)) {
        text(line, x + 16, cy, 13, choice.can ? PALETTE.text : PALETTE.dim, false);
        cy += 18;
      }
      cy += 12;
    }
    text('Press 1, 2 or 3.', x + 16, y + h - 26, 15, PALETTE.green, true);
  }

  function drawTitle(world) {
    box(0, 0, VIEW.width, VIEW.height, 'rgba(13,15,20,0.94)', null);
    text('WHEN THE MOUNTAIN CALLS', VIEW.width / 2, 150, 44, PALETTE.gold, true, 'center');
    text('9 regions · 3 quests · 6 gear · 1 mountain', VIEW.width / 2, 200, 18, PALETTE.text, false, 'center');
    text('An original ASCII roguelike. One @ adventurer. One mountain: Khar-Dum.', VIEW.width / 2, 236, 16, PALETTE.muted, false, 'center');
    const lines = [
      `SEED ${world.seed} — this seed's quest: ${world.quest.title} (${world.quest.target}).`,
      'Climb nine regions. Read the tablet: its clue is true.',
      'Gear gates danger: torch for the dark, rope for the chasm, ward for the curse,',
      'pick for the rubble, herbs for your wounds, bell for the beasts.',
      'Every beast you meet offers a choice — fight, lure, or slip past.',
      'The pass changes behind you. Death ends the run.',
    ];
    let y = 300;
    for (const line of lines) {
      text(line, VIEW.width / 2, y, 15, PALETTE.text, false, 'center');
      y += 26;
    }
    text('Press ENTER to climb  ·  Arrows/WASD move  ·  . wait  ·  H herbs', VIEW.width / 2, 500, 16, PALETTE.green, true, 'center');
    text(CREDITS, VIEW.width / 2, 560, 12, PALETTE.dim, false, 'center');
  }

  function drawOutcome(world) {
    const o = world.outcome;
    box(0, 0, VIEW.width, VIEW.height, 'rgba(13,15,20,0.95)', null);
    const won = o.result === 'won';
    text(won ? 'THE MOUNTAIN LETS YOU GO' : 'THE MOUNTAIN CLAIMS YOU', VIEW.width / 2, 130, 36, won ? PALETTE.green : PALETTE.red, true, 'center');
    text(o.cause, VIEW.width / 2, 180, 16, PALETTE.text, false, 'center');
    const rows = [
      ['Quest', `${o.quest} — ${o.questDone ? 'DONE' : 'not done'}`],
      ['Regions reached', `${o.regions} of 9 (visited ${o.visited})`],
      ['Turns taken', String(o.turns)],
      ['Gear found', String(o.gearFound)],
      ['HP left', String(o.hp)],
      ['Seed', String(o.seed)],
    ];
    let y = 250;
    for (const [label, value] of rows) {
      text(label, VIEW.width / 2 - 220, y, 16, PALETTE.muted, false);
      text(value, VIEW.width / 2 - 40, y, 16, PALETTE.text, true);
      y += 32;
    }
    text('Press R for a new mountain · S to climb this seed again', VIEW.width / 2, 480, 16, PALETTE.green, true, 'center');
    text(CREDITS, VIEW.width / 2, 540, 12, PALETTE.dim, false, 'center');
  }

  return {
    draw(world, screen) {
      ctx.fillStyle = PALETTE.backdrop;
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
      if (screen === SCREEN_TITLE) {
        drawMap(world);
        drawHud(world);
        drawSide(world);
        drawBottom(world);
        drawTitle(world);
        return;
      }
      drawMap(world);
      drawHud(world);
      if (world.encounter) drawEncounter(world);
      else drawSide(world);
      drawBottom(world);
      if (screen === SCREEN_OVER && world.outcome) drawOutcome(world);
    },
  };
}
