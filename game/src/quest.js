// The quest: one per seed, and the true clue that points at it. The clue is built from
// the quest's real target, so it can never lie: it names the target, the region it waits
// in, and the gear the danger there needs.
import { QUESTS, REGIONS } from './config.js';

/** Pick the seed's one quest: relic, curse or beast. */
export function pickQuest(rng) {
  const keys = Object.keys(QUESTS);
  return QUESTS[keys[rng.int(keys.length)]];
}

/**
 * The true clue, written on the tablet in region 1. It is generated from the quest that
 * was actually picked, so the region number and the gear named are always correct.
 */
export function makeClue(quest) {
  const regionName = REGIONS[quest.targetRegion - 1].name;
  if (quest.key === 'relic') {
    return `TABLET: "The Sunstone sleeps in the vault beneath ${regionName} — region ${quest.targetRegion} of 9. The dark there eats the unlit: carry a torch."`;
  }
  if (quest.key === 'curse') {
    return `TABLET: "The curse sits on the altar of ${regionName} — region ${quest.targetRegion} of 9. Only a ward breaks it. The wind there bites the unwarded."`;
  }
  return `TABLET: "Ghorrmaw nests behind ${regionName} — region ${quest.targetRegion} of 9. Fire drives it back; a bell lures it away. Do not meet it empty-handed."`;
}

/** The one-line quest summary the HUD and the right panel show. */
export function questSummary(quest) {
  return `${quest.title}: ${quest.target}`;
}
