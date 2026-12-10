// Every tuning number, name and colour in one place. The playfield is a fixed 1280x720
// logical area; the renderer scales it to the window, so no rule below depends on the
// screen size. The mountain is Khar-Dum, and the pass climbs through nine regions.
export const VIEW = { width: 1280, height: 720 };

// The map grid: 54 columns by 21 rows of ASCII cells.
export const MAP = { cols: 54, rows: 21 };

// One keyboard press is one turn. Waiting is a turn too.
export const PLAYER_START_HP = 12;
export const MAX_HP = 12;

export const PALETTE = {
  backdrop: '#0d0f14',
  panel: '#161a23',
  panelEdge: '#2c3444',
  text: '#e8e4d8',
  muted: '#8b93a3',
  dim: '#5a6272',
  gold: '#e8b64c',
  green: '#7fc97f',
  red: '#e5534b',
  blue: '#6fb3e8',
  purple: '#b48ce8',
  orange: '#e88a4c',
  wall: '#4a5468',
  floor: '#3a4152',
  player: '#ffd94c',
};

export const FONT = '"IBM Plex Mono", "DejaVu Sans Mono", Menlo, Consolas, monospace';

// The nine regions of the pass, in climbing order. Each has its own terrain flavour,
// its own danger, and its own name so the HUD can say where the climber stands.
export const REGIONS = [
  { name: 'The Low Gate', terrain: 'meadow', danger: 'none', blurb: 'Grass, gateposts, and the first tablet.' },
  { name: 'Pine Hollow', terrain: 'pines', danger: 'wolf', blurb: 'Needles underfoot. Something moves between the trunks.' },
  { name: 'The Scree Stair', terrain: 'scree', danger: 'chasm', blurb: 'Loose stone and a crack in the mountain.' },
  { name: "Widow's Tarn", terrain: 'water', danger: 'wraith', blurb: 'Black water. The dead do not rest here.' },
  { name: 'The Howling Col', terrain: 'wind', danger: 'curse', blurb: 'The wind says your name wrong.' },
  { name: 'Ember Gallery', terrain: 'dark', danger: 'bat', blurb: 'No light gets in. Bring a flame.' },
  { name: 'The Pale Chapel', terrain: 'chapel', danger: 'curse', blurb: 'White stone, cold candles, one altar.' },
  { name: "The Beast's Door", terrain: 'lair', danger: 'beast', blurb: 'Bones. A door that breathes.' },
  { name: 'The Summit Shrine', terrain: 'summit', danger: 'none', blurb: 'The top of the world. The mountain listens.' },
];

// Gear: six kinds, each one opening a different danger. Counts are shown in the HUD.
export const GEAR = {
  torch: { glyph: 't', name: 'Torch', plural: 'torches', colour: '#e8b64c', use: 'Lights the dark; fire drives beasts back.' },
  rope: { glyph: 'r', name: 'Rope', plural: 'ropes', colour: '#6fb3e8', use: 'Crosses a chasm (1 charge a crossing).' },
  ward: { glyph: 'w', name: 'Ward', plural: 'wards', colour: '#b48ce8', use: 'Blocks curse tiles and breaks the chapel curse.' },
  pick: { glyph: 'p', name: 'Pick', plural: 'picks', colour: '#c8ccd4', use: 'Clears rubble (1 charge a clearing).' },
  herbs: { glyph: 'h', name: 'Herbs', plural: 'herbs', colour: '#7fc97f', use: 'Press H to heal 4 HP (1 charge).' },
  bell: { glyph: 'b', name: 'Bell', plural: 'bells', colour: '#e88a4c', use: 'Lures a beast away (1 charge a lure).' },
};

// Beasts: three ordinary kinds plus the one beast the beast-quest names.
export const BEASTS = {
  wolf: { glyph: 'W', name: 'Scree-wolf', colour: '#c8ccd4', bite: 2, hp: 1, range: 6 },
  wraith: { glyph: 'S', name: 'Tarn-wraith', colour: '#b48ce8', bite: 3, hp: 1, range: 5 },
  bat: { glyph: 'B', name: 'Ember-bat', colour: '#e88a4c', bite: 2, hp: 1, range: 7 },
  boss: { glyph: 'M', name: 'Ghorrmaw', colour: '#e5534b', bite: 4, hp: 1, range: 8 },
};

// The three quests one seed can set. Each names its target region and its ending.
export const QUESTS = {
  relic: {
    key: 'relic',
    title: 'Recover the Relic',
    target: 'the Sunstone of Khar',
    targetRegion: 7,
    objective: 'Take the Sunstone from the Pale Chapel vault, then return to the Low Gate.',
    winLine: 'The Sunstone burns bright again. The mountain lets you go.',
  },
  curse: {
    key: 'curse',
    title: 'Break the Curse',
    target: 'the Pale Chapel curse',
    targetRegion: 7,
    objective: 'Stand at the chapel altar with a ward and break the curse, then return to the Low Gate.',
    winLine: 'The candles go out all at once. The mountain is quiet.',
  },
  beast: {
    key: 'beast',
    title: 'Drive Out the Beast',
    target: 'Ghorrmaw',
    targetRegion: 8,
    objective: 'Drive Ghorrmaw from the Beast\'s Door, then return to the Low Gate.',
    winLine: 'Ghorrmaw is gone down the far side. The pass is yours again.',
  },
};

// The credits line that is always on screen, so the art credit is visible in play.
export const CREDITS = 'Art: original ASCII drawn for this game · no itch.io pack used · Khar-Dum is an invented mountain';
