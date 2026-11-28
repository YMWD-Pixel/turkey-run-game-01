// Gobble Run — the game loop, the screens, and the wiring between input,
// world, sound and renderer. Title, play, pause and end all live here.

import { STEP, BEST_KEY } from './config.js';
import { createWorld, resetWorld, stepWorld, EVENT_HIT, EVENT_CAUGHT, EVENT_ESCAPED, EVENT_PICKUP, EVENT_STAGE, EVENT_HIDE } from './world.js';
import { createRenderer, SCREEN_TITLE, SCREEN_PLAY, SCREEN_PAUSED, SCREEN_OVER } from './render.js';
import { createInput, ACTION_JUMP, ACTION_HIDE, ACTION_CONFIRM, ACTION_PAUSE, ACTION_MUTE, ACTION_DASH } from './input.js';
import { sounds, unlockAudio, toggleMute, isMuted } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const statusLine = document.getElementById('status');
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || 7) || 7;

function loadBest() {
  try {
    return Number(window.localStorage.getItem(BEST_KEY) || 0) || 0;
  } catch {
    return 0;
  }
}

function saveBest(best) {
  try {
    window.localStorage.setItem(BEST_KEY, String(best));
  } catch {
    // Best score is a nicety; a browser without storage still plays.
  }
}

function announce(message) {
  statusLine.textContent = message;
}

function runShot(name) {
  const { world, screen } = stageShot(name, seed);
  const renderer = createRenderer(canvas);
  renderer.resize();
  const best = Math.max(loadBest(), world.state.score);
  // Keep repainting the same staged frame so the screenshot is stable.
  const paint = () => {
    renderer.draw(world, screen, best, isMuted(), 0);
    requestAnimationFrame(paint);
  };
  requestAnimationFrame(paint);
  announce(
    screen === SCREEN_TITLE
      ? 'Gobble Run. Press Space or click to start.'
      : screen === SCREEN_OVER
        ? `Game over. Score ${world.state.score}.`
        : `Playing. Score ${world.state.score}.`,
  );
}

function runGame() {
  const world = createWorld(seed);
  const renderer = createRenderer(canvas);
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = loadBest();
  let last = performance.now();
  let accumulator = 0;
  let muted = isMuted();
  const MAX_FRAME = 0.1;

  renderer.resize();
  window.addEventListener('resize', () => renderer.resize());

  function startGame() {
    resetWorld(world, (seed + Date.now()) % 2147483647);
    screen = SCREEN_PLAY;
    announce('Playing. Run for the woods — 1000 metres to freedom!');
    sounds.click();
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (world.state.score > best) {
      best = world.state.score;
      saveBest(best);
    }
    if (world.state.escaped) {
      sounds.escaped();
      announce(`Escaped! Score ${world.state.score}. Best ${best}.`);
    } else {
      sounds.caught();
      announce(`Caught. Score ${world.state.score}. Best ${best}.`);
    }
  }

  /** Screen changes driven by one frame's queued actions. */
  function handleScreenActions(actions) {
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
      if (actions & (ACTION_CONFIRM | ACTION_JUMP)) startGame();
      return;
    }
    if (screen === SCREEN_PAUSED) {
      if (actions & (ACTION_PAUSE | ACTION_CONFIRM | ACTION_JUMP)) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
      return;
    }
    if (actions & ACTION_PAUSE) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  }

  /** One fixed simulation step, driven by one frame's queued actions. */
  function playStep(actions) {
    let stepActions = 0;
    if (actions & ACTION_JUMP) stepActions |= 1;
    if (input.isHiding() || actions & ACTION_HIDE) stepActions |= 2;
    if (actions & ACTION_DASH) stepActions |= 32;
    const events = stepWorld(world, stepActions);
    if (events & EVENT_PICKUP) sounds.pickup();
    if (events & EVENT_HIDE) sounds.hide();
    if (events & EVENT_STAGE) sounds.stage();
    if (events & EVENT_HIT) {
      sounds.stumble();
      renderer.setShake(10);
      setTimeout(() => renderer.setShake(0), 200);
      if (!(events & EVENT_CAUGHT)) {
        announce(world.state.lives === 1 ? 'Stumble! 1 life left — the farmer is close!' : `Stumble! ${world.state.lives} lives left.`);
      }
    }
    if (events & (EVENT_CAUGHT | EVENT_ESCAPED)) endGame();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    // The action queue is taken once per frame and shared by both handlers.
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      muted = toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (actions & ACTION_JUMP) unlockAudio();
    handleScreenActions(actions);
    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        playStep(actions);
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world, screen, best, muted, now / 1000);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Gobble Run. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shotName) runShot(shotName);
else runGame();
