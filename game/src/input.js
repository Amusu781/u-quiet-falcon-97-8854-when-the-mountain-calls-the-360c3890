// Keyboard input. One press is one turn: held keys do not repeat a turn, so each
// move is a deliberate step on the pass. Choice keys and herb use are one-shot.
export const ACTION_CONFIRM = 1;
export const ACTION_RESTART = 2;
export const ACTION_SAME_SEED = 4;

const MOVES = {
  ArrowUp: [0, -1], KeyW: [0, -1],
  ArrowDown: [0, 1], KeyS: [0, 1],
  ArrowLeft: [-1, 0], KeyA: [-1, 0],
  ArrowRight: [1, 0], KeyD: [1, 0],
  Period: [0, 0], Numpad5: [0, 0],
};
const CONFIRM = new Set(['Enter', 'Space']);
const RESTART = new Set(['KeyR']);
const SAME_SEED = new Set(['KeyN']);

export function createInput() {
  const moves = [];
  const choices = [];
  let actions = 0;
  let herb = false;

  window.addEventListener('keydown', (event) => {
    if (MOVES[event.code]) {
      if (!event.repeat) moves.push(MOVES[event.code]);
    } else if (['Digit1', 'Digit2', 'Digit3'].includes(event.code)) {
      if (!event.repeat) choices.push(event.code.slice(-1));
    } else if (event.code === 'KeyH') {
      if (!event.repeat) herb = true;
    } else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (RESTART.has(event.code)) {
      if (!event.repeat) actions |= ACTION_RESTART;
    } else if (SAME_SEED.has(event.code)) {
      if (!event.repeat) actions |= ACTION_SAME_SEED;
    } else return;
    event.preventDefault();
  });

  return {
    /** The next queued move, or null. */
    takeMove() {
      return moves.shift() ?? null;
    },
    /** The next queued encounter choice ('1' | '2' | '3'), or null. */
    takeChoice() {
      return choices.shift() ?? null;
    },
    /** True once when H was pressed since the last call. */
    takeHerb() {
      const taken = herb;
      herb = false;
      return taken;
    },
    /** The one-shot actions since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
