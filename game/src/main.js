// Boot and the one loop: a turn-based game, so the loop only reads input and
// repaints; each keypress is one turn. The game moves between three screens:
// title, play and game over.
//
// ?seed=N fixes the mountain. ?shot=start|encounter|return|end (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { createGame, actMove, actWait, actRest, actTorch, actEat, actBandage, actPickaxe } from './game.js';
import { createInput, ACTION } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot, shotSeed } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : (shot ? shotSeed() : Math.floor(Math.random() * 4294967296));

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const game = createGame(seed);
const renderer = createRenderer(canvas);

function announce(message) {
  status.textContent = message;
}

function runShot(name) {
  const scene = stageShot(name, game);
  let painted = 0;
  function paint() {
    renderer.draw(game, scene.screen);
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
    game.screen = SCREEN_PLAY;
    screen = SCREEN_PLAY;
    announce(`Playing. ${game.quest.title}.`);
  }

  function handleAction(action) {
    if (action === ACTION.CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) {
      if (screen === SCREEN_OVER) {
        window.location.search = `?seed=${Math.floor(Math.random() * 4294967296)}`;
        return;
      }
      startGame();
      return;
    }
    if (action === ACTION.NEW && screen === SCREEN_PLAY) {
      window.location.search = `?seed=${Math.floor(Math.random() * 4294967296)}`;
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    if (action === ACTION.UP) actMove(game, 0, -1);
    else if (action === ACTION.DOWN) actMove(game, 0, 1);
    else if (action === ACTION.LEFT) actMove(game, -1, 0);
    else if (action === ACTION.RIGHT) actMove(game, 1, 0);
    else if (action === ACTION.WAIT) actWait(game);
    else if (action === ACTION.REST) actRest(game);
    else if (action === ACTION.TORCH) actTorch(game);
    else if (action === ACTION.EAT) actEat(game);
    else if (action === ACTION.BANDAGE) actBandage(game);
    else if (action === ACTION.PICKAXE) actPickaxe(game);
    if (game.screen === SCREEN_OVER) {
      screen = SCREEN_OVER;
      announce(game.outcome.result === 'victory' ? 'Victory! The quest is home.' : `You died. ${game.outcome.cause}`);
    }
  }

  function frame() {
    requestAnimationFrame(frame);
    const action = input.take();
    if (action) handleAction(action);
    renderer.draw(game, screen);
  }

  announce('When the Mountain Calls. Press Enter to climb.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
