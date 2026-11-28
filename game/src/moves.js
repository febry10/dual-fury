// moves.js — every attack in DUAL FURY. Each move is a small table: how far it
// reaches, how long it takes to come out, how long it stays active, how long the
// fighter is stuck afterwards, and what it does on hit. Reach and recovery are
// what make the match-up worth learning.

export const MOVES = {
  jab: {
    id: 'jab',
    name: 'Jab',
    startup: 5,
    active: 3,
    recovery: 8,
    range: 78,
    damage: 5,
    hitstun: 11,
    blockstun: 7,
    knockback: 2.2,
    height: 'mid',
    spark: 'small',
  },
  heavy: {
    id: 'heavy',
    name: 'Heavy Blow',
    startup: 11,
    active: 4,
    recovery: 16,
    range: 96,
    damage: 11,
    hitstun: 18,
    blockstun: 11,
    knockback: 5.5,
    height: 'mid',
    spark: 'big',
  },
  sweep: {
    id: 'sweep',
    name: 'Low Sweep',
    startup: 9,
    active: 4,
    recovery: 18,
    range: 104,
    damage: 8,
    hitstun: 20,
    blockstun: 10,
    knockback: 4.0,
    height: 'low',
    spark: 'medium',
    knocksDown: true,
  },
  jumpKick: {
    id: 'jumpKick',
    name: 'Jump Kick',
    startup: 2,
    active: 10,
    recovery: 6,
    range: 88,
    damage: 9,
    hitstun: 16,
    blockstun: 10,
    knockback: 4.5,
    height: 'mid',
    spark: 'medium',
    air: true,
  },
  uppercut: {
    id: 'uppercut',
    name: 'Rising Uppercut',
    startup: 8,
    active: 6,
    recovery: 20,
    range: 82,
    damage: 12,
    hitstun: 22,
    blockstun: 12,
    knockback: 6.0,
    height: 'mid',
    spark: 'big',
    launcher: true,
  },
  projectile: {
    id: 'projectile',
    name: 'Projectile',
    startup: 13,
    active: 2,
    recovery: 18,
    range: 0, // the travelling bolt carries the range instead
    damage: 7,
    hitstun: 14,
    blockstun: 9,
    knockback: 3.0,
    height: 'mid',
    spark: 'medium',
    cooldown: 55,
  },
};

/** Pick the move a button press means, given what the fighter is doing. */
export function resolveMove(kind, fighter) {
  if (kind === 'light') {
    if (fighter.airborne) return MOVES.jumpKick;
    if (fighter.crouching) return MOVES.sweep;
    return MOVES.jab;
  }
  if (kind === 'heavy') {
    if (fighter.airborne) return MOVES.jumpKick;
    return MOVES.heavy;
  }
  if (kind === 'uppercut') return MOVES.uppercut;
  if (kind === 'projectile') return MOVES.projectile;
  return null;
}

/** Frames of a move: 'startup' | 'active' | 'recovery' | 'done'. */
export function movePhase(move, elapsed) {
  if (elapsed < move.startup) return 'startup';
  if (elapsed < move.startup + move.active) return 'active';
  if (elapsed < move.startup + move.active + move.recovery) return 'recovery';
  return 'done';
}

export function moveTotalFrames(move) {
  return move.startup + move.active + move.recovery;
}
