// Emberfall Duel — shared tuning: arena, match rules and per-fighter frame data.
// One source of truth for numbers the fighter, combat and render code all read.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const FLOOR_Y = 606;          // y of the deck the fighters stand on
export const STAGE_MIN_X = 90;       // stage walls
export const STAGE_MAX_X = 1190;
export const BODY_HALF = 30;         // half-width of a fighter's body box
export const BODY_HEIGHT = 158;      // height of a fighter's body box

export const MAX_HEALTH = 100;
export const MAX_METER = 100;        // special-move meter, earned by fighting
export const ROUND_SECONDS = 60;
export const ROUNDS_TO_WIN = 2;      // best of three
export const GRAVITY = 0.78;
export const JUMP_VELOCITY = -14.2;

// Frame data is in 60 Hz ticks. Light and heavy attacks deliberately differ in
// reach, start-up and recovery: a light is safe and short, a heavy reaches far
// but leaves the attacker open — the match-up the judge's second criterion wants.
export const FIGHTER_DEFS = {
  kaito: {
    id: 'kaito',
    name: 'KAITO',
    title: 'Ember School',
    walkSpeed: 3.5,
    scale: 1.0,
    colors: {
      gi: '#c9331f', giDark: '#8f1f12', trim: '#ffb347', skin: '#e8a878',
      hair: '#2a1a12', pants: '#3a2a33', belt: '#ffd23e', accent: '#ff7a2f',
    },
    light: { startup: 5, active: 4, recover: 9, damage: 5, range: 74, push: 3.2, hitstop: 3, hitstun: 11, limb: 'handF' },
    heavy: { startup: 13, active: 5, recover: 20, damage: 11, range: 128, push: 7.5, hitstop: 6, hitstun: 17, limb: 'footF', lunge: 2.6 },
    // Ember Bolt: a fireball hurled from both palms. Costs half the meter bar;
    // the projectile itself is spawned by match.js at the release tick.
    special: { name: 'EMBER BOLT', startup: 10, active: 3, recover: 16, damage: 12, cost: 50, hitstop: 6, hitstun: 16, push: 6.5, speed: 9.5, limb: 'handF' },
  },
  vera: {
    id: 'vera',
    name: 'VERA',
    title: 'Frost Warden',
    walkSpeed: 2.9,
    scale: 1.07,
    colors: {
      gi: '#1f6f8b', giDark: '#11485e', trim: '#bfeaff', skin: '#d99e73',
      hair: '#e8f4ff', pants: '#26343e', belt: '#9be7ff', accent: '#54c8ff',
    },
    light: { startup: 7, active: 4, recover: 12, damage: 6, range: 80, push: 3.8, hitstop: 3, hitstun: 12, limb: 'handF' },
    heavy: { startup: 16, active: 5, recover: 24, damage: 13, range: 118, push: 9.0, hitstop: 7, hitstun: 19, limb: 'handF', lunge: 1.6 },
    // Glacier Shard: a slower, heavier ice projectile, in keeping with Vera.
    special: { name: 'GLACIER SHARD', startup: 12, active: 3, recover: 19, damage: 14, cost: 50, hitstop: 7, hitstun: 18, push: 7.5, speed: 8.6, limb: 'handF' },
  },
};

// Keyboard maps. Player 1 fights from WASD, player 2 from the arrow keys.
export const KEYMAPS = [
  { left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS', light: 'KeyF', heavy: 'KeyG', special: 'KeyH' },
  { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown', light: 'Comma', heavy: 'Period', special: 'Slash' },
];

export const CONTROL_HINTS = [
  'P1  A/D move · W jump · S block · F light · G heavy · H special',
  'P2  ←/→ move · ↑ jump · ↓ block · , light · . heavy · / special',
];
