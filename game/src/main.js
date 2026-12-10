// Boot and the one loop: one key press is one turn. The game moves between three
// screens: title, play, and over. ?seed=N fixes the mountain. ?shot=cover|return|
// end|choice (with &seed=N) stages that scene instead of running the loop, paints
// it twice and sets window.__shotReady for a screenshot.
import { createRandom, seedFrom } from './random.js';
import { createWorld, takeTurn, answerEncounter, useHerbs } from './world.js';
import { createInput, ACTION_CONFIRM, ACTION_RESTART, ACTION_SAME_SEED } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
let world = createWorld(seed);
const renderer = createRenderer(canvas);

// Exposed for play-testing: the live run, its seed and its screens.
window.__game = {
  get world() { return world; },
  get seed() { return seed; },
  newWorld(nextSeed) {
    world = createWorld(nextSeed);
    return world;
  },
};

function announce(message) {
  status.textContent = message;
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world, scene.screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput();
  let screen = SCREEN_TITLE;

  function startGame() {
    screen = SCREEN_PLAY;
    announce(`Playing. Region 1 of 9: ${world.regions['1'].name}. Quest: ${world.quest.title}.`);
  }

  function endGame() {
    screen = SCREEN_OVER;
    announce(world.won ? `Victory. ${world.quest.winLine}` : `You died — ${world.cause}.`);
  }

  function restart(newSeed) {
    world = createWorld(newSeed);
    screen = SCREEN_TITLE;
    announce('A new mountain. Press Enter to climb.');
  }

  function frame() {
    requestAnimationFrame(frame);
    const actions = input.takeActions();
    if (screen === SCREEN_TITLE) {
      if (actions & ACTION_CONFIRM) startGame();
      renderer.draw(world, SCREEN_TITLE);
      return;
    }
    if (screen === SCREEN_OVER) {
      if (actions & ACTION_RESTART) restart(Math.floor(Math.random() * 4294967296));
      else if (actions & ACTION_SAME_SEED) restart(seed);
      renderer.draw(world, SCREEN_OVER);
      return;
    }
    // Play screen.
    if (world.dead || world.won) {
      endGame();
      renderer.draw(world, SCREEN_OVER);
      return;
    }
    if (world.encounter) {
      const choice = input.takeChoice();
      if (choice) {
        answerEncounter(world, choice);
        if (world.dead || world.won) endGame();
      }
      renderer.draw(world, SCREEN_PLAY);
      return;
    }
    if (input.takeHerb()) useHerbs(world);
    const move = input.takeMove();
    if (move) {
      takeTurn(world, move[0], move[1]);
      if (world.dead || world.won) endGame();
    }
    renderer.draw(world, SCREEN_PLAY);
  }

  announce('When the Mountain Calls. Press Enter to climb.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
