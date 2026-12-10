// Encounters: the tactical choice every ordinary meeting offers. When a beast stands
// next to the climber, the game pauses for a choice, keyed 1 / 2 / 3. Each choice has a
// counted cost and a different ending, and the cost depends on the gear carried —
// that is what makes the choice real instead of a menu.
import { hasGear, spendGear } from './gear.js';

/**
 * The three choices for a beast, with their counted costs worked out from the pack.
 * Returns an array of { key, label, detail, can } where `can` is false when the gear
 * for the choice is missing (the choice is still shown, greyed, so the player sees
 * what the missing gear would have bought).
 */
export function encounterChoices(beast, pack) {
  const torch = hasGear(pack, 'torch');
  const bell = hasGear(pack, 'bell');
  const fightHurt = torch ? Math.max(0, beast.bite - 2) : beast.bite;
  return [
    {
      key: '1',
      label: 'FIGHT',
      detail: torch
        ? `Torch in hand: the beast dies, you lose ${fightHurt} HP.`
        : `No torch: you lose ${beast.bite} HP and the beast slips away wounded.`,
      can: true,
      cost: fightHurt,
    },
    {
      key: '2',
      label: 'LURE',
      detail: bell
        ? 'Ring the bell (1 bell): the beast follows the sound away. No HP lost.'
        : 'Needs a bell — you carry none.',
      can: bell,
      cost: 0,
    },
    {
      key: '3',
      label: 'SLIP PAST',
      detail: 'Creep by in the dark: costs 2 turns. Half the time it notices (-2 HP).',
      can: true,
      cost: 0,
    },
  ];
}

/**
 * Resolve a choice. Returns { text, beastGone, hpLost, turnsLost, died }.
 * `roll` is the encounter's seeded coin flip for the slip-past notice.
 */
export function resolveChoice(choiceKey, beast, pack, roll) {
  if (choiceKey === '2') {
    if (!hasGear(pack, 'bell')) return { text: 'No bell to ring.', beastGone: false, hpLost: 0, turnsLost: 0 };
    spendGear(pack, 'bell');
    return { text: `You ring the bell. The ${beast.name.toLowerCase()} follows the sound away.`, beastGone: true, hpLost: 0, turnsLost: 0 };
  }
  if (choiceKey === '3') {
    if (roll < 0.5) {
      return { text: `You slip past — but the ${beast.name.toLowerCase()} notices and bites (-2 HP).`, beastGone: false, hpLost: 2, turnsLost: 2 };
    }
    return { text: `You slip past unseen. The ${beast.name.toLowerCase()} never knew.`, beastGone: false, hpLost: 0, turnsLost: 2 };
  }
  // Fight.
  const torch = hasGear(pack, 'torch');
  if (torch) {
    const hurt = Math.max(0, beast.bite - 2);
    return { text: `Torchlight drives it back — the ${beast.name.toLowerCase()} dies. You lose ${hurt} HP.`, beastGone: true, hpLost: hurt, turnsLost: 0 };
  }
  return { text: `You fight bare-handed: the ${beast.name.toLowerCase()} flees wounded. You lose ${beast.bite} HP.`, beastGone: true, hpLost: beast.bite, turnsLost: 0 };
}
