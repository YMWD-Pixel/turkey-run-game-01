// The world: the turkey's run, the obstacles and pickups it meets, the
// stages it runs through, and the rules that end the run caught or escaped.
// Everything here is pure simulation on a fixed step; drawing lives in
// render.js and the farmer's brain in farmer.js.

import {
  FIELD,
  STEP,
  TURKEY,
  LIVES,
  STAGES,
  OBSTACLES,
  PICKUPS,
  SPAWN,
  ESCAPE_DISTANCE,
  PIXELS_PER_METRE,
  POOL_SIZE,
} from './config.js';
import { makeRandom, floatRange, pick } from './random.js';
import {
  createFarmer,
  resetFarmer,
  farmerOnStumble,
  farmerOnHide,
  farmerOnReveal,
  stepFarmer,
  farmerHasCaught,
} from './farmer.js';

export const EVENT_NONE = 0;
export const EVENT_HIT = 1;
export const EVENT_CAUGHT = 2;
export const EVENT_ESCAPED = 4;
export const EVENT_PICKUP = 8;
export const EVENT_STAGE = 16;
export const EVENT_HIDE = 32;

/** Which obstacles each stage throws at the turkey. */
const STAGE_OBSTACLES = [
  ['fence', 'fence', 'haybale', 'puddle', 'fence', 'haybale'],
  ['fence', 'haybale', 'knife', 'puddle', 'haybale', 'knife'],
  ['oven', 'knife', 'rollingpin', 'pot', 'oven', 'knife', 'rollingpin'],
];

/** Which pickups each stage offers. */
const STAGE_PICKUPS = [
  ['corn', 'corn', 'corn', 'feather'],
  ['corn', 'corn', 'pie', 'feather'],
  ['corn', 'pie', 'pie', 'feather'],
];

function blankThing() {
  return { active: false, kind: '', x: 0, y: 0, width: 0, height: 0, speed: 0, passed: false, bob: 0 };
}

export function createWorld(seed) {
  const world = {
    random: makeRandom(seed),
    state: null,
    farmer: createFarmer(),
    things: [],
    haystacks: [],
    /** Seconds until the next spawn. */
    spawnIn: 0.8,
    /** Seconds of slowdown left after a puddle slip. */
    slowTime: 0,
    /** Seconds left on the feather shield. */
    shieldTime: 0,
    /** Seconds left of the dash speed boost. */
    dashTime: 0,
    /** Banner text shown when a stage begins, with its remaining time. */
    banner: '',
    bannerTime: 0,
    /** Distance, in pixels, scrolled since the run began. */
    scrolled: 0,
  };
  for (let i = 0; i < POOL_SIZE; i += 1) world.things.push(blankThing());
  for (let i = 0; i < 6; i += 1) world.haystacks.push({ active: false, x: 0, passed: false });
  world.state = freshState();
  return world;
}

function freshState() {
  return {
    running: false,
    distance: 0,
    score: 0,
    /** Points from pickups and cleared obstacles; score is this plus distance. */
    pickupScore: 0,
    lives: LIVES,
    stageIndex: 0,
    turkey: {
      x: TURKEY.x,
      y: FIELD.groundY - TURKEY.height,
      vy: 0,
      onGround: true,
      hidden: false,
      hideTime: 0,
      invulnerable: 0,
      runCycle: 0,
      ducking: false,
    },
    over: false,
    escaped: false,
    cause: '',
    /** Best combo: pickups gathered without a stumble. */
    combo: 0,
    bestCombo: 0,
  };
}

export function resetWorld(world, seed) {
  world.random = makeRandom(seed);
  world.state = freshState();
  world.state.running = true;
  resetFarmer(world.farmer);
  for (const thing of world.things) thing.active = false;
  for (const stack of world.haystacks) stack.active = false;
  world.spawnIn = 0.9;
  world.slowTime = 0;
  world.shieldTime = 0;
  world.dashTime = 0;
  world.banner = STAGES[0].label;
  world.bannerTime = 2.2;
  world.scrolled = 0;
}

export function stageOf(distance) {
  let index = 0;
  for (let i = 0; i < STAGES.length; i += 1) {
    if (distance >= STAGES[i].from) index = i;
  }
  return index;
}

/** Current scroll speed in pixels per second. */
export function runSpeed(world) {
  const s = world.state;
  let speed = TURKEY.baseSpeed + STAGES[s.stageIndex].speedBonus + s.distance * 0.12;
  if (world.slowTime > 0) speed *= 0.55;
  if (world.dashTime > 0) speed *= 1.35;
  return Math.min(speed, 620);
}

function spawnThing(world, kind, isPickup) {
  const thing = world.things.find((t) => !t.active);
  if (!thing) return;
  const spec = isPickup ? PICKUPS[kind] : OBSTACLES[kind];
  thing.active = true;
  thing.kind = kind;
  thing.x = FIELD.width + 40;
  thing.passed = false;
  thing.bob = world.random() * Math.PI * 2;
  if (isPickup) {
    thing.width = spec.size;
    thing.height = spec.size;
    thing.y = FIELD.groundY - 96 - world.random() * 60;
    thing.speed = 0;
  } else {
    thing.width = spec.width;
    thing.height = spec.height;
    thing.y = FIELD.groundY - spec.height;
    thing.speed = spec.rolls ? 140 : 0;
  }
}

function spawnHaystack(world) {
  const stack = world.haystacks.find((h) => !h.active);
  if (!stack) return;
  stack.active = true;
  stack.x = FIELD.width + 40;
  stack.passed = false;
}

function maybeSpawn(world) {
  world.spawnIn -= STEP;
  if (world.spawnIn > 0) return;
  const s = world.state;
  const interval = Math.max(
    SPAWN.minInterval,
    floatRange(world.random, SPAWN.minInterval, SPAWN.maxInterval) - s.distance * SPAWN.tightenPerMetre,
  );
  world.spawnIn = interval;
  const roll = world.random();
  if (roll < 0.16) {
    spawnHaystack(world);
    return;
  }
  if (roll < 0.38) {
    spawnThing(world, pick(world.random, STAGE_PICKUPS[s.stageIndex]), true);
    return;
  }
  spawnThing(world, pick(world.random, STAGE_OBSTACLES[s.stageIndex]), false);
  // Sometimes a pickup rides just past an obstacle, as a reward for the jump.
  if (world.random() < 0.35) spawnThing(world, 'corn', true);
}

function overlaps(ax, ay, aw, ah, bx, by, bw, bh) {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

function stumble(world, cause) {
  const s = world.state;
  if (s.turkey.invulnerable > 0 || world.shieldTime > 0) {
    if (world.shieldTime > 0) world.shieldTime = 0;
    s.turkey.invulnerable = TURKEY.invulnerable;
    return EVENT_HIT;
  }
  s.lives -= 1;
  s.combo = 0;
  s.turkey.invulnerable = TURKEY.invulnerable;
  farmerOnStumble(world.farmer);
  if (s.lives <= 0) {
    s.over = true;
    s.cause = cause;
    return EVENT_HIT | EVENT_CAUGHT;
  }
  return EVENT_HIT;
}

function collectPickup(world, thing) {
  const s = world.state;
  const spec = PICKUPS[thing.kind];
  s.pickupScore += spec.points;
  s.combo += 1;
  if (s.combo > s.bestCombo) s.bestCombo = s.combo;
  if (spec.shield) world.shieldTime = 8;
  return EVENT_PICKUP;
}

/**
 * Advance the world one fixed step.
 * `actions` is a bitmask: bit 0 jump, bit 1 hide, bit 5 dash (see input.js).
 * Returns a bitmask of events (EVENT_*).
 */
export function stepWorld(world, actions) {
  const s = world.state;
  if (!s.running || s.over) return EVENT_NONE;
  let events = EVENT_NONE;
  const t = s.turkey;

  // --- stage changes -------------------------------------------------------
  const stageIndex = stageOf(s.distance);
  if (stageIndex !== s.stageIndex) {
    s.stageIndex = stageIndex;
    world.banner = STAGES[stageIndex].label;
    world.bannerTime = 2.4;
    events |= EVENT_STAGE;
  }
  if (world.bannerTime > 0) world.bannerTime -= STEP;

  // --- turkey controls -----------------------------------------------------
  if ((actions & 1) && t.onGround && !t.hidden) {
    t.vy = TURKEY.jumpVelocity;
    t.onGround = false;
  }
  if ((actions & 32) && world.dashTime <= 0 && !t.hidden) {
    world.dashTime = 0.45;
    events |= EVENT_PICKUP; // reused as a "whoosh" cue by the caller
  }
  const nearStack = world.haystacks.some(
    (h) => h.active && Math.abs(h.x - t.x) < 110,
  );
  if ((actions & 2) && nearStack && t.onGround && !t.hidden) {
    t.hidden = true;
    t.hideTime = TURKEY.hideTime;
    farmerOnHide(world.farmer);
    events |= EVENT_HIDE;
  }
  t.ducking = (actions & 2) !== 0 && !t.hidden;

  // --- timers ---------------------------------------------------------------
  if (t.invulnerable > 0) t.invulnerable -= STEP;
  if (world.slowTime > 0) world.slowTime -= STEP;
  if (world.shieldTime > 0) world.shieldTime -= STEP;
  if (world.dashTime > 0) world.dashTime -= STEP;

  // --- hiding ---------------------------------------------------------------
  if (t.hidden) {
    t.hideTime -= STEP;
    if (t.hideTime <= 0) {
      t.hidden = false;
      farmerOnReveal(world.farmer);
    }
  }

  // --- vertical physics -----------------------------------------------------
  if (!t.onGround) {
    t.vy += TURKEY.gravity * STEP;
    t.y += t.vy * STEP;
    if (t.y >= FIELD.groundY - TURKEY.height) {
      t.y = FIELD.groundY - TURKEY.height;
      t.vy = 0;
      t.onGround = true;
    }
  }

  // --- scroll, distance, score ----------------------------------------------
  const speed = runSpeed(world);
  const scroll = t.hidden ? 0 : speed * STEP;
  world.scrolled += scroll;
  s.distance = world.scrolled / PIXELS_PER_METRE;
  s.score = Math.floor(s.distance) + s.pickupScore;
  t.runCycle += (t.hidden ? 0 : speed * STEP) / 28;

  if (s.distance >= ESCAPE_DISTANCE) {
    s.over = true;
    s.escaped = true;
    s.cause = 'escaped';
    return events | EVENT_ESCAPED;
  }

  // --- spawns ---------------------------------------------------------------
  maybeSpawn(world);

  // --- move things left -----------------------------------------------------
  for (const thing of world.things) {
    if (!thing.active) continue;
    thing.x -= (speed + thing.speed) * STEP;
    thing.bob += STEP * 3;
    if (thing.x + thing.width < -80) {
      thing.active = false;
      continue;
    }
    if (!thing.passed && thing.x + thing.width < t.x) {
      thing.passed = true;
      if (!PICKUPS[thing.kind]) s.pickupScore += 2; // cleared it: small reward
    }
  }
  for (const stack of world.haystacks) {
    if (!stack.active) continue;
    stack.x -= speed * STEP;
    if (stack.x < -160) stack.active = false;
  }

  // --- collisions -----------------------------------------------------------
  if (!t.hidden && t.invulnerable <= 0) {
    for (const thing of world.things) {
      if (!thing.active) continue;
      const isPickup = Boolean(PICKUPS[thing.kind]);
      // A low, forgiving hitbox: the turkey's feet and beak may graze.
      const hit = overlaps(
        t.x + 8, t.y + 8, TURKEY.width - 16, TURKEY.height - 10,
        thing.x, thing.y, thing.width, thing.height,
      );
      if (!hit) continue;
      if (isPickup) {
        thing.active = false;
        events |= collectPickup(world, thing);
      } else if (OBSTACLES[thing.kind].slip) {
        thing.active = false;
        world.slowTime = 1.0;
        farmerOnStumble(world.farmer);
        events |= EVENT_HIT;
      } else {
        thing.active = false;
        events |= stumble(world, `hit a ${thing.kind}`);
      }
    }
  } else if (!t.hidden) {
    // Invulnerable: still collect pickups, just don't take hits.
    for (const thing of world.things) {
      if (!thing.active || !PICKUPS[thing.kind]) continue;
      if (overlaps(t.x + 8, t.y + 8, TURKEY.width - 16, TURKEY.height - 10, thing.x, thing.y, thing.width, thing.height)) {
        thing.active = false;
        events |= collectPickup(world, thing);
      }
    }
  }

  // --- the farmer ------------------------------------------------------------
  stepFarmer(world.farmer, STEP, t.hidden);
  if (farmerHasCaught(world.farmer)) {
    s.over = true;
    s.cause = 'caught by the farmer';
    return events | EVENT_CAUGHT;
  }
  return events;
}
