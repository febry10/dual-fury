// fighters.js — the two original fighters of DUAL FURY: who they are, how they
// look, and the numbers that make them play differently. No art is loaded from
// anywhere; every silhouette is drawn from these values by render.js.

export const FIGHTERS = {
  kael: {
    id: 'kael',
    name: 'KAEL',
    title: 'Ember Brawler',
    tagline: 'A furnace-forged brawler who answers every blow with a hotter one.',
    primary: '#ff7a1a',
    secondary: '#ffb347',
    dark: '#7a2a00',
    accent: '#ffd23f',
    skin: '#e8a06a',
    cloth: '#5a1f1f',
    height: 196,
    width: 80,
    bulk: 1.18,
    walkSpeed: 3.4,
    jumpPower: 15.5,
    health: 100,
    // Kael hits harder up close, but his fireball is slower and costs more.
    damageMod: 1.15,
    speedMod: 0.95,
    projectileSpeed: 7.5,
    projectileColor: '#ff9a2e',
    projectileName: 'Ember Burst',
    stance: 'brawler',
  },
  sera: {
    id: 'sera',
    name: 'SERA',
    title: 'Frost Duelist',
    tagline: 'A duelist of the frozen pass — quick, precise, and always one step ahead.',
    primary: '#37c8f5',
    secondary: '#a5ecff',
    dark: '#0b3d5c',
    accent: '#e8fbff',
    skin: '#f2d7c4',
    cloth: '#123a5c',
    height: 186,
    width: 68,
    bulk: 0.92,
    walkSpeed: 4.1,
    jumpPower: 16.5,
    health: 100,
    // Sera hits a little lighter, but she is faster and her frost lance flies far.
    damageMod: 0.9,
    speedMod: 1.12,
    projectileSpeed: 10.5,
    projectileColor: '#7fe3ff',
    projectileName: 'Frost Lance',
    stance: 'duelist',
  },
};

export const FIGHTER_LIST = [FIGHTERS.kael, FIGHTERS.sera];

/** A live fighter in a match: position, velocity, health and combat state. */
export function createFighter(def, side, x, groundY) {
  return {
    def,
    side, // 1 = left player, 2 = right player
    x,
    y: groundY,
    vx: 0,
    vy: 0,
    facing: side === 1 ? 1 : -1,
    groundY,
    health: def.health,
    maxHealth: def.health,
    state: 'idle', // idle | walk | jump | crouch | block | attack | hit | ko | win
    stateTime: 0,
    attack: null, // active move record from moves.js while attacking
    attackHasHit: false,
    attackId: 0,
    blocking: false,
    crouching: false,
    airborne: false,
    hitstun: 0,
    blockstun: 0,
    projectileCooldown: 0,
    dashTime: 0,
    dashDir: 0,
    roundsWon: 0,
    flash: 0, // white hit-flash frames
    walkPhase: 0,
    koLaid: false,
  };
}

/** Reset a fighter for a fresh round without losing the rounds-won tally. */
export function resetFighterForRound(f, x) {
  f.x = x;
  f.y = f.groundY;
  f.vx = 0;
  f.vy = 0;
  f.facing = f.side === 1 ? 1 : -1;
  f.health = f.maxHealth;
  f.state = 'idle';
  f.stateTime = 0;
  f.attack = null;
  f.attackHasHit = false;
  f.hitstun = 0;
  f.blockstun = 0;
  f.projectileCooldown = 0;
  f.dashTime = 0;
  f.blocking = false;
  f.crouching = false;
  f.airborne = false;
  f.flash = 0;
  f.koLaid = false;
}
