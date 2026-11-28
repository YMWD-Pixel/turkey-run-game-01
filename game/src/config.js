// Gobble Run — every tuning number, stage and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720, groundY: 620 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

/** Distance, in metres, the turkey must cover to reach the woods and escape. */
export const ESCAPE_DISTANCE = 1000;

/** One metre of run is this many scrolled pixels. */
export const PIXELS_PER_METRE = 50;

export const TURKEY = {
  x: 280,
  width: 62,
  height: 58,
  /** Pixels per second the world scrolls past at the start. */
  baseSpeed: 280,
  jumpVelocity: -1000,
  gravity: 2000,
  /** Seconds of mercy after a stumble, during which hits do not count. */
  invulnerable: 1.4,
  /** Seconds a hide inside a haystack lasts. */
  hideTime: 1.5,
};

export const LIVES = 3;

/** How the farmer's gap (pixels behind the turkey) behaves. */
export const FARMER = {
  startGap: 260,
  /** Gap the farmer drifts back toward while the turkey runs clean. */
  restGap: 240,
  recoverPerSecond: 14,
  /** Gap lost on a stumble, and gained by a successful hide. */
  stumbleLoss: 75,
  hideGain: 95,
  /** Below this gap the farmer sprints and the screen warns the player. */
  sprintGap: 130,
  sprintClosePerSecond: 26,
  /** Caught when the gap reaches this. */
  caughtGap: 36,
};

/** Stages of the escape, in order, each with its own look and dangers. */
export const STAGES = [
  {
    name: 'FARMYARD',
    from: 0,
    speedBonus: 0,
    skyTop: '#f7b733',
    skyBottom: '#fceabb',
    ground: '#8a5a2b',
    grass: '#7da05c',
    label: 'The Farmyard — run!',
  },
  {
    name: 'BARN',
    from: 300,
    speedBonus: 45,
    skyTop: '#e07840',
    skyBottom: '#f6d365',
    ground: '#6e4520',
    grass: '#8a7a3c',
    label: 'The Barn — he is gaining!',
  },
  {
    name: 'KITCHEN',
    from: 650,
    speedBonus: 90,
    skyTop: '#5a3a5a',
    skyBottom: '#c96f4a',
    ground: '#4a2c2a',
    grass: '#7a4a3a',
    label: 'The Kitchen — dodge the oven!',
  },
];

/** Obstacle kinds: height the turkey must clear, width, and where they appear. */
export const OBSTACLES = {
  fence: { width: 46, height: 74, points: 0 },
  haybale: { width: 84, height: 62, points: 0 },
  puddle: { width: 110, height: 14, points: 0, slip: true },
  knife: { width: 40, height: 108, points: 0 },
  oven: { width: 100, height: 96, points: 0 },
  rollingpin: { width: 70, height: 34, points: 0, rolls: true },
  pot: { width: 66, height: 58, points: 0 },
};

/** Pickups: what they are worth and what they do. */
export const PICKUPS = {
  corn: { size: 26, points: 10 },
  pie: { size: 30, points: 25 },
  feather: { size: 26, points: 15, shield: true },
};

/** Spawn pacing, in seconds between spawns, tightening as the run goes on. */
export const SPAWN = {
  minInterval: 0.95,
  maxInterval: 1.5,
  tightenPerMetre: 0.00045,
  minGapPx: 260,
};

/** How many obstacles, pickups and haystacks can exist at once. */
export const POOL_SIZE = 48;

export const PALETTE = {
  text: '#fff7e6',
  darkText: '#3a2410',
  panel: 'rgba(58, 36, 16, 0.82)',
  accent: '#e5534b',
  gold: '#f2c94c',
  turkeyBody: '#8a5230',
  turkeyWing: '#6e3f22',
  tail: ['#b34724', '#d2691e', '#e8a33c', '#a83226'],
  head: '#f4ede1',
  wattle: '#e5534b',
  beak: '#f2994a',
  leg: '#f2994a',
  farmerShirt: '#b8452e',
  farmerOveralls: '#3b5b8c',
  farmerHat: '#d9b36c',
  farmerSkin: '#e8b98a',
  heart: '#e5534b',
  heartEmpty: '#5a4632',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'gobble-run.best';
