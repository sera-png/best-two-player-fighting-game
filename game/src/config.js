// Ember Clash — every tuning number, colour and fighter definition in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720, groundY: 620 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const ROUND = {
  time: 60, // seconds on the clock each round
  winsNeeded: 2, // first to 2 round wins takes the match
  introSeconds: 1.1, // "ROUND 1 — FIGHT!" banner time before fists fly
  endSeconds: 2.2, // how long the KO banner holds before the next round
};

export const FIGHTER = {
  width: 84, // body width used for push-apart and facing
  height: 168,
  gravity: 2400,
  jumpVelocity: -880,
  walkSpeed: 300,
  pushSpeed: 260,
  maxMeter: 100,
  specialCost: 50,
  meterOnHitDealt: 9,
  meterOnHitTaken: 5,
  meterOnBlock: 3,
  chipDamage: 1, // damage that leaks through a block
};

/** Move table: startup/active/recovery in frames at 60fps, reach in px, damage. */
export const MOVES = {
  jab: { startup: 4, active: 3, recovery: 8, reach: 78, damage: 5, hitstun: 13, blockstun: 8, hitstop: 4, knockback: 90, height: 'mid' },
  kick: { startup: 8, active: 4, recovery: 15, reach: 112, damage: 9, hitstun: 17, blockstun: 11, hitstop: 6, knockback: 190, height: 'mid' },
  sweep: { startup: 11, active: 4, recovery: 19, reach: 104, damage: 7, hitstun: 20, blockstun: 11, hitstop: 5, knockback: 150, height: 'low' },
  special: { startup: 12, active: 2, recovery: 22, reach: 60, damage: 4, hitstun: 10, blockstun: 8, hitstop: 4, knockback: 60, height: 'mid' },
};

/** Two original fighters. Same move skeleton, different bodies: speed, reach and
 *  damage trade against each other, and each special is a different projectile. */
export const FIGHTERS = {
  pyra: {
    id: 'pyra',
    name: 'PYRA',
    title: 'the Ember Fox',
    color: '#ff7a2f',
    dark: '#c24e12',
    light: '#ffb347',
    accent: '#ffe08a',
    hp: 100,
    walkSpeed: 340,
    jumpVelocity: -920,
    jab: { ...MOVES.jab, damage: 5, reach: 74 },
    kick: { ...MOVES.kick, damage: 8, reach: 106 },
    sweep: { ...MOVES.sweep, damage: 6, reach: 100 },
    special: { ...MOVES.special, damage: 4 },
    projectile: { kind: 'ember', speed: 620, damage: 12, size: 26, color: '#ff9a3d', arc: false },
    silhouette: 'fox', // pointed ears, tail, slim frame
  },
  grom: {
    id: 'grom',
    name: 'GROM',
    title: 'the Stone Golem',
    color: '#3fae9c',
    dark: '#227263',
    light: '#7fe0cd',
    accent: '#d8fff4',
    hp: 100,
    walkSpeed: 250,
    jumpVelocity: -820,
    jab: { ...MOVES.jab, damage: 7, reach: 84, startup: 5, recovery: 10 },
    kick: { ...MOVES.kick, damage: 12, reach: 122, startup: 10, recovery: 18 },
    sweep: { ...MOVES.sweep, damage: 9, reach: 112, startup: 13 },
    special: { ...MOVES.special, damage: 6, startup: 15, recovery: 26 },
    projectile: { kind: 'quake', speed: 430, damage: 14, size: 30, color: '#8fe8d4', arc: true },
    silhouette: 'golem', // wide shoulders, stone plates, heavy frame
  },
};

export const PALETTE = {
  skyTop: '#2b1a4e',
  skyMid: '#7a2d5e',
  skyLow: '#e2703a',
  sun: '#ffd97a',
  mountainFar: '#4a2a63',
  mountainNear: '#33204e',
  floor: '#5a3d28',
  floorDark: '#41291a',
  plank: '#6e4a30',
  banner: '#8c2f3c',
  panel: '#1a1426',
  text: '#fff3e0',
  muted: '#c9b8a8',
  p1bar: '#ff7a2f',
  p2bar: '#3fae9c',
  meter: '#ffd23d',
  timer: '#fff3e0',
  spark: '#ffe08a',
  block: '#9fd8ff',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the match record is kept between visits (this browser only). */
export const BEST_KEY = 'ember-clash.record';
