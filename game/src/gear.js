// Gear: what the climber carries, and what each piece opens. Gear is counted in
// charges: rope, pick, herbs and bells are spent; the torch and the ward are kept
// once found (the ward is spent only when it breaks the chapel curse).
import { GEAR } from './config.js';

/** An empty pack: every gear kind at zero. */
export function emptyPack() {
  const pack = {};
  for (const key of Object.keys(GEAR)) pack[key] = 0;
  return pack;
}

/** Add one of a gear kind to the pack. */
export function addGear(pack, kind) {
  if (pack[kind] === undefined) return false;
  pack[kind] += 1;
  return true;
}

/** Spend one charge; false when none is carried. */
export function spendGear(pack, kind) {
  if (!pack[kind]) return false;
  pack[kind] -= 1;
  return true;
}

/** Does the pack hold at least one of this kind? */
export function hasGear(pack, kind) {
  return (pack[kind] ?? 0) > 0;
}

/** The gear line the HUD shows: "Torch x1 · Rope x2 · Ward x0 ..." */
export function gearLine(pack) {
  return Object.keys(GEAR)
    .map((key) => `${GEAR[key].name} x${pack[key] ?? 0}`)
    .join(' · ');
}

/** The short gear list the side panel shows, with what each piece is for. */
export function gearList(pack) {
  return Object.keys(GEAR).map((key) => ({
    key,
    name: GEAR[key].name,
    count: pack[key] ?? 0,
    use: GEAR[key].use,
    colour: GEAR[key].colour,
  }));
}

/** Which gear opens which danger: the gating table the world consults. */
export const GATES = {
  chasm: { gear: 'rope', need: 'a rope to cross' },
  dark: { gear: 'torch', need: 'a torch to see' },
  curseTile: { gear: 'ward', need: 'a ward to stand on' },
  rubble: { gear: 'pick', need: 'a pick to clear' },
};
