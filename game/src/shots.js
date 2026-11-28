// The screenshot scenes behind ?shot=start|play|kitchen|end. Each one plays
// the real rules forward from a fresh world for a fixed number of steps,
// steered by a simple autopilot (jump when an obstacle is close, hide when a
// haystack is near and the farmer is close, grab what is safe), so the frame
// is what a real game looks like and the same seed always gives the same
// frame. The "end" scene uses a clumsy pilot that never jumps, so the
// turkey is caught the way a hurried player is.

import { STEP, TURKEY, PIXELS_PER_METRE } from './config.js';
import { createWorld, resetWorld, stepWorld, EVENT_CAUGHT, EVENT_ESCAPED } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const PLAY_STEPS = 60 * 14;
const KITCHEN_WARP_METRES = 645;
const KITCHEN_STEPS = 60 * 5;
const END_LIMIT_STEPS = 60 * 120;

/** Jump when the nearest obstacle is this close: late enough that the
 * turkey is still high while the obstacle passes underneath. */
const JUMP_RANGE = 110;
/** Hide when a haystack is this close and the farmer is nearer than this. */
const HIDE_RANGE = 130;
const HIDE_GAP = 200;

function autopilot(world, clumsy) {
  const s = world.state;
  const t = s.turkey;
  if (clumsy) return 0;
  let actions = 0;
  if (t.onGround && !t.hidden) {
    // The nearest solid thing ahead of the turkey.
    let nearest = Infinity;
    for (const thing of world.things) {
      if (!thing.active) continue;
      if (thing.kind === 'corn' || thing.kind === 'pie' || thing.kind === 'feather') continue;
      const ahead = thing.x - (t.x + TURKEY.width);
      if (ahead > 0 && ahead < nearest) nearest = ahead;
    }
    if (nearest < JUMP_RANGE) actions |= 1;
  }
  if (t.onGround && !t.hidden && world.farmer.gap < HIDE_GAP) {
    for (const stack of world.haystacks) {
      if (!stack.active) continue;
      if (Math.abs(stack.x - t.x) < HIDE_RANGE) {
        actions |= 2;
        break;
      }
    }
  }
  return actions;
}

function playForward(world, steps, clumsy) {
  for (let i = 0; i < steps; i += 1) {
    const events = stepWorld(world, autopilot(world, clumsy));
    if (events & (EVENT_CAUGHT | EVENT_ESCAPED)) break;
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * Any unknown name is the title scene.
 */
export function stageShot(name, seed) {
  const world = createWorld(seed);
  if (name === 'play' || name === 'kitchen' || name === 'end') {
    resetWorld(world, seed);
    if (name === 'kitchen') {
      // Start the scene where the kitchen stage begins: the run is warped
      // to 645m (the score follows from the distance) and then plays the
      // real rules forward, so the frame is a real kitchen-stage game.
      world.scrolled = KITCHEN_WARP_METRES * PIXELS_PER_METRE;
      world.state.distance = KITCHEN_WARP_METRES;
      world.state.score = KITCHEN_WARP_METRES;
    }
    const steps = name === 'play' ? PLAY_STEPS : name === 'kitchen' ? KITCHEN_STEPS : END_LIMIT_STEPS;
    playForward(world, steps, name === 'end');
    const over = world.state.over;
    return { world, screen: over ? SCREEN_OVER : SCREEN_PLAY };
  }
  resetWorld(world, seed);
  world.state.running = false;
  return { world, screen: SCREEN_TITLE };
}
