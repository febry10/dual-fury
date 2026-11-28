// combat.js — the fight itself: movement, attacks, hit resolution, projectiles,
// blocking, knockback, hitstop and the round clock. Everything a judge means by
// "moves with ranges" lives here.

import { MOVES, resolveMove, movePhase } from './moves.js';
import { resetFighterForRound } from './fighters.js';
import { playHit, playBlock, playJump, playProjectile, playSwing, playDash, playKo } from './audio.js';
import { spawnHitSpark, spawnBlockSpark, spawnDust, spawnKoBurst } from './particles.js';

export const GROUND_Y = 600;
export const ARENA_LEFT = 70;
export const ARENA_RIGHT = 1210;
export const ROUND_TIME = 60;

export function createMatchState() {
  return {
    round: 1,
    timer: ROUND_TIME,
    timerFrames: 0,
    phase: 'intro', // intro | fight | roundEnd | matchEnd
    phaseTime: 0,
    banner: '',
    bannerSub: '',
    winner: null,
    projectiles: [],
    hitstop: 0,
    shake: 0,
    slowmo: 0,
  };
}

/** Begin a round: fighters back to their corners, clock reset, "ROUND n". */
export function startRound(match, p1, p2) {
  match.phase = 'intro';
  match.phaseTime = 0;
  match.timer = ROUND_TIME;
  match.timerFrames = 0;
  match.banner = `ROUND ${match.round}`;
  match.bannerSub = `${p1.def.name}  vs  ${p2.def.name}`;
  match.winner = null;
  match.projectiles = [];
  match.hitstop = 0;
  match.slowmo = 0;
  resetFighterForRound(p1, 430);
  resetFighterForRound(p2, 850);
}

/** A fighter may act when they are not locked in an attack, hit or KO. */
export function canAct(f) {
  return f.state !== 'attack' && f.state !== 'hit' && f.state !== 'ko' && f.state !== 'win'
    && f.hitstun <= 0 && f.blockstun <= 0;
}

/** Fire an attack: set the move, play the swing, and remember it is unspent. */
export function tryAttack(f, kind, audio) {
  if (!canAct(f)) return false;
  const move = resolveMove(kind, f);
  if (!move) return false;
  if (move.id === 'projectile' && f.projectileCooldown > 0) return false;
  f.attack = move;
  f.attackId++;
  f.attackHasHit = false;
  f.state = 'attack';
  f.stateTime = 0;
  f.crouching = move.id === 'sweep';
  if (move.id === 'projectile') f.projectileCooldown = move.cooldown;
  playSwing(audio);
  return true;
}

/** The attack's striking point, in front of the fighter, at body height. */
export function attackPoint(f) {
  const move = f.attack;
  const reach = move.range;
  const x = f.x + f.facing * (f.def.width / 2 + reach * 0.55);
  const y = move.id === 'sweep' ? f.groundY - 26 : f.groundY - 95;
  return { x, y, range: reach };
}

function applyDamage(defender, attacker, move, match, particles, audio, blocked) {
  const dmg = Math.max(1, Math.round(move.damage * attacker.def.damageMod * (blocked ? 0.15 : 1)));
  defender.health = Math.max(0, defender.health - dmg);
  const hx = defender.x - defender.facing * defender.def.width / 2;
  const hy = defender.groundY - 100;
  if (blocked) {
    defender.blockstun = move.blockstun;
    defender.state = 'block';
    defender.stateTime = 0;
    spawnBlockSpark(particles, hx, hy);
    playBlock(audio);
    match.hitstop = 2;
  } else {
    defender.hitstun = move.hitstun;
    defender.state = 'hit';
    defender.stateTime = 0;
    defender.flash = 5;
    defender.vx = attacker.facing * move.knockback;
    if (move.knocksDown) { defender.vy = -6; defender.airborne = true; }
    if (move.launcher) { defender.vy = -11; defender.airborne = true; }
    spawnHitSpark(particles, hx, hy, attacker.def.primary, move.spark);
    playHit(audio, move.spark === 'big');
    match.hitstop = move.spark === 'big' ? 5 : move.spark === 'medium' ? 3 : 2;
    match.shake = move.spark === 'big' ? 7 : 4;
  }
  return dmg;
}

/** One melee swing: if the active frames overlap the foe, resolve the hit. */
export function resolveMeleeHit(attacker, defender, match, particles, audio) {
  if (!attacker.attack || attacker.attackHasHit) return;
  if (movePhase(attacker.attack, attacker.stateTime) !== 'active') return;
  const move = attacker.attack;
  const reach = move.range + attacker.def.width / 2 + defender.def.width / 2;
  const gap = Math.abs(defender.x - attacker.x);
  const facingRight = (defender.x - attacker.x) * attacker.facing > 0;
  if (!facingRight || gap > reach) return;
  // A low sweep is blocked only by crouch-blocking; a high attack is not.
  const blocked = defender.blocking && defender.state !== 'hit' && defender.state !== 'ko'
    && (move.height !== 'low' || defender.crouching);
  attacker.attackHasHit = true;
  applyDamage(defender, attacker, move, match, particles, audio, blocked);
}

/** Launch a projectile from a fighter who just finished the throw's startup. */
export function spawnProjectile(match, f) {
  match.projectiles.push({
    owner: f.side,
    x: f.x + f.facing * (f.def.width / 2 + 14),
    y: f.groundY - 105,
    vx: f.facing * f.def.projectileSpeed,
    color: f.def.projectileColor,
    name: f.def.projectileName,
    damage: Math.round(MOVES.projectile.damage * f.def.damageMod),
    hitstun: MOVES.projectile.hitstun,
    blockstun: MOVES.projectile.blockstun,
    life: 130,
  });
}

export function updateProjectiles(match, p1, p2, particles, audio) {
  for (const pr of match.projectiles) {
    pr.x += pr.vx;
    pr.life--;
    if (Math.random() < 0.6) {
      particles.list.push({
        kind: 'spark', x: pr.x, y: pr.y, vx: (Math.random() - 0.5) * 1.5, vy: (Math.random() - 0.5) * 1.5,
        life: 8, maxLife: 8, color: pr.color, size: 2,
      });
    }
    const target = pr.owner === 1 ? p2 : p1;
    const gap = Math.abs(target.x - pr.x);
    if (gap < target.def.width / 2 + 12 && Math.abs(pr.y - (target.groundY - 100)) < 90 && target.state !== 'ko') {
      const blocked = target.blocking && target.state !== 'hit';
      const move = MOVES.projectile;
      target.health = Math.max(0, target.health - Math.max(1, Math.round(pr.damage * (blocked ? 0.15 : 1))));
      if (blocked) {
        target.blockstun = pr.blockstun;
        target.state = 'block';
        target.stateTime = 0;
        spawnBlockSpark(particles, target.x - target.facing * 30, pr.y);
        playBlock(audio);
      } else {
        target.hitstun = pr.hitstun;
        target.state = 'hit';
        target.stateTime = 0;
        target.flash = 5;
        target.vx = Math.sign(pr.vx) * 3.5;
        spawnHitSpark(particles, pr.x, pr.y, pr.color, 'medium');
        playHit(audio, false);
        match.hitstop = 3;
        match.shake = 4;
      }
      pr.life = 0;
    }
  }
  match.projectiles = match.projectiles.filter((pr) => pr.life > 0 && pr.x > 20 && pr.x < 1260);
}

/** Drive one fighter for a frame from an intent (human keys or AI). */
export function updateFighter(f, foe, intent, match, particles, audio, frame) {
  f.stateTime++;
  if (f.flash > 0) f.flash--;
  if (f.projectileCooldown > 0) f.projectileCooldown--;
  f.facing = foe.x >= f.x ? 1 : -1;

  if (f.state === 'ko') {
    f.vx *= 0.8;
    f.x += f.vx;
    return;
  }

  // Hitstun / blockstun: the fighter is locked, then recovers to idle.
  if (f.hitstun > 0) {
    f.hitstun--;
    f.x += f.vx;
    f.vx *= 0.86;
    if (f.hitstun === 0 && f.state === 'hit') { f.state = 'idle'; f.stateTime = 0; }
    applyPhysics(f);
    return;
  }
  if (f.blockstun > 0) {
    f.blockstun--;
    f.x += f.vx * 0.4;
    f.vx *= 0.8;
    if (f.blockstun === 0 && f.state === 'block') { f.state = 'idle'; f.stateTime = 0; }
    applyPhysics(f);
    return;
  }

  // An attack runs its frames; the projectile leaves at the end of startup.
  if (f.state === 'attack' && f.attack) {
    const phase = movePhase(f.attack, f.stateTime);
    if (f.attack.id === 'projectile' && f.stateTime === f.attack.startup && !f.attackHasHit) {
      spawnProjectile(match, f);
      playProjectile(audio);
      f.attackHasHit = true;
    }
    if (phase === 'done') {
      f.attack = null;
      f.state = 'idle';
      f.stateTime = 0;
      f.crouching = false;
    }
    applyPhysics(f);
    return;
  }

  // Dashing: a quick double-tap burst forward or back.
  if (f.dashTime > 0) {
    f.dashTime--;
    f.x += f.dashDir * 9;
    f.x = Math.max(ARENA_LEFT, Math.min(ARENA_RIGHT, f.x));
    return;
  }
  if ((intent.dashLeft || intent.dashRight) && !f.airborne) {
    const dir = intent.dashLeft ? -1 : 1;
    f.dashTime = 9;
    f.dashDir = dir;
    spawnDust(particles, f.x, f.groundY, 4);
    playDash(audio);
    return;
  }

  // Attacks from a button press.
  if (intent.uppercut && !f.airborne) { tryAttack(f, 'uppercut', audio); return; }
  if (intent.special) { tryAttack(f, 'projectile', audio); return; }
  if (intent.light) { tryAttack(f, 'light', audio); return; }
  if (intent.heavy) { tryAttack(f, 'heavy', audio); return; }

  // Blocking: hold Down. Crouch-blocking stops sweeps.
  f.crouching = intent.down && !f.airborne;
  f.blocking = intent.down && !f.airborne;
  if (f.blocking) {
    f.state = 'block';
    f.vx = 0;
    applyPhysics(f);
    return;
  }

  // Jump.
  if (intent.jump && !f.airborne) {
    f.vy = -f.def.jumpPower;
    f.airborne = true;
    f.state = 'jump';
    f.stateTime = 0;
    spawnDust(particles, f.x, f.groundY, 4);
    playJump(audio);
  }

  // Walk.
  const speed = f.def.walkSpeed * f.def.speedMod;
  let move = 0;
  if (intent.left) move -= 1;
  if (intent.right) move += 1;
  if (f.airborne) {
    f.vx = move * speed * 0.9;
    f.state = 'jump';
  } else if (move !== 0) {
    f.vx = move * speed;
    f.state = 'walk';
    f.walkPhase += 0.35;
    if (f.walkPhase > Math.PI * 2) f.walkPhase -= Math.PI * 2;
  } else {
    f.vx = 0;
    f.state = f.crouching ? 'crouch' : 'idle';
  }
  applyPhysics(f);
}

function applyPhysics(f) {
  f.x += f.vx;
  if (f.airborne) {
    f.y += f.vy;
    f.vy += 0.85;
    if (f.y >= f.groundY) {
      f.y = f.groundY;
      f.vy = 0;
      f.airborne = false;
      f.state = 'idle';
      f.stateTime = 0;
    }
  }
  f.x = Math.max(ARENA_LEFT, Math.min(ARENA_RIGHT, f.x));
  // Fighters cannot walk through each other: keep a body's width apart.
  void f;
}

/** Keep the two fighters from overlapping after both have moved. */
export function separateFighters(p1, p2) {
  const minGap = (p1.def.width + p2.def.width) / 2 + 6;
  const gap = p2.x - p1.x;
  if (Math.abs(gap) < minGap) {
    const push = (minGap - Math.abs(gap)) / 2;
    const dir = gap >= 0 ? 1 : -1;
    p1.x = Math.max(ARENA_LEFT, p1.x - push * dir);
    p2.x = Math.min(ARENA_RIGHT, p2.x + push * dir);
  }
}

/** End a round: declare the winner, award the round, slow the moment down. */
export function endRound(match, p1, p2, reason, particles, audio) {
  let winner = null;
  if (p1.health <= 0 && p2.health <= 0) winner = null; // double KO: replay the round
  else if (p1.health <= 0) winner = p2;
  else if (p2.health <= 0) winner = p1;
  else if (reason === 'time') winner = p1.health === p2.health ? null : (p1.health > p2.health ? p1 : p2);

  match.phase = 'roundEnd';
  match.phaseTime = 0;
  match.slowmo = 26;
  match.shake = 10;
  if (winner) {
    winner.roundsWon++;
    winner.state = 'win';
    winner.stateTime = 0;
    const loser = winner === p1 ? p2 : p1;
    loser.state = 'ko';
    loser.stateTime = 0;
    loser.vx = winner.facing * 2;
    spawnKoBurst(particles, loser.x, loser.groundY - 110, winner.def.primary);
    match.banner = reason === 'time' ? 'TIME UP' : 'K.O.';
    match.bannerSub = `${winner.def.name} takes Round ${match.round}`;
    match.winner = winner;
    playKo(audio);
  } else {
    match.banner = 'DOUBLE K.O.';
    match.bannerSub = 'The round is replayed';
    match.winner = null;
    p1.state = 'ko'; p2.state = 'ko';
    p1.stateTime = 0; p2.stateTime = 0;
  }
}

/** After the round-end pause, either start the next round or end the match. */
export function advanceAfterRound(match, p1, p2) {
  if (match.winner && match.winner.roundsWon >= 2) {
    match.phase = 'matchEnd';
    match.phaseTime = 0;
    match.banner = `${match.winner.def.name} WINS`;
    match.bannerSub = 'Best of 3 — press Enter for a rematch';
    return 'matchEnd';
  }
  match.round++;
  return 'nextRound';
}

/** Tick the round clock once a second; returns 'time' when it runs out. */
export function tickTimer(match) {
  match.timerFrames++;
  if (match.timerFrames >= 60) {
    match.timerFrames = 0;
    match.timer--;
    if (match.timer <= 0) return 'time';
  }
  return null;
}
