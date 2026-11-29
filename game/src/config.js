// Cinder Clash: the stage, the fighters and every move's numbers.
// One screen, two fighters, fixed 1280x720 playfield. All distances are in
// playfield pixels; all times are in 60 Hz frames.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const GROUND_Y = 612;
export const STAGE_LEFT = 70;
export const STAGE_RIGHT = 1210;
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;

// How far apart the fighters stand when a round starts.
export const SPAWN_GAP = 340;

// A move: how far it reaches from the attacker's centre, how much it hurts,
// how long it takes to come out, how long it stays dangerous, and how long
// the attacker is stuck afterwards. Reach is the whole point of the game:
// the jab is fast and short, the kick is the mid-range tool, the heavy is
// slow and long, and the special spends meter for the longest reach of all.
export const MOVES = {
  jab: { name: 'Jab', range: 78, damage: 5, chip: 1, startup: 4, active: 3, recovery: 10, hitstop: 4, push: 6, meter: 8 },
  kick: { name: 'Kick', range: 108, damage: 8, chip: 2, startup: 8, active: 4, recovery: 16, hitstop: 5, push: 10, meter: 12 },
  heavy: { name: 'Heavy', range: 138, damage: 13, chip: 3, startup: 14, active: 4, recovery: 26, hitstop: 7, push: 18, meter: 18 },
};

// Specials cost meter and are different per fighter: Fenn dashes through
// the gap with an ember strike, Mira throws a gale bolt that flies across
// the stage. Both are the longest-reaching tools in the game.
export const SPECIAL_COST = 50;
export const SPECIALS = {
  fenn: { name: 'Ember Dash', range: 170, damage: 15, chip: 3, startup: 10, active: 6, recovery: 24, hitstop: 8, push: 22, dash: 340 },
  mira: { name: 'Gale Bolt', range: 90, damage: 14, chip: 3, startup: 12, active: 4, recovery: 28, hitstop: 8, push: 16, projectile: true },
};

export const PROJECTILE_SPEED = 11;
export const PROJECTILE_RANGE = 900;

// The two fighters. Same health, same walk speed, different silhouettes,
// colours and specials — the match-up is in the reach, not the stats.
export const FIGHTERS = {
  fenn: {
    id: 'fenn',
    name: 'FENN',
    title: 'the Ember Brawler',
    body: '#e8632c',
    dark: '#8f2f10',
    trim: '#ffc53d',
    accent: '#ff7a1a',
    skin: '#f2c094',
    hair: '#3a1c0d',
    height: 168,
    width: 56,
    walkSpeed: 3.4,
    jumpSpeed: 13.5,
    special: 'fenn',
  },
  mira: {
    id: 'mira',
    name: 'MIRA',
    title: 'the Gale Duelist',
    body: '#1f8a8a',
    dark: '#0d4d4d',
    trim: '#9be8d8',
    accent: '#39c5d6',
    skin: '#e8b98d',
    hair: '#12262e',
    height: 176,
    width: 52,
    walkSpeed: 3.2,
    jumpSpeed: 13.5,
    special: 'mira',
  },
};

// The rooftop at dusk: lantern posts, a paper-lantern string, the city
// behind. The stage never moves; the fighters move across it.
export const STAGE = {
  skyTop: '#2b1d4e',
  skyMid: '#7a2e4d',
  skyLow: '#e8632c',
  sunX: 640,
  sunY: 300,
  sunR: 74,
  roofTop: GROUND_Y,
  roofBottom: 700,
  roofFace: '#3a2a3f',
  roofEdge: '#241a2e',
  tile: '#4a3345',
  lanternX: [150, 420, 860, 1130],
};
