// ai.js — the CPU opponent. A small readable brain: walk into range, pick a
// move by distance, block when the other fighter winds up, jump in sometimes,
// and back off after taking a beating. It plays the same intents a human does,
// so it can be swapped in for either side without special-casing combat.

export function createAi() {
  return { thinkTimer: 0, plan: 'approach', planTime: 0, aggression: 0.55 };
}

/** Fill an intent object (same shape as input.js) for the CPU fighter. */
export function aiIntent(ai, me, foe, frame) {
  const intent = {
    left: false, right: false, jump: false, down: false, block: false,
    light: false, heavy: false, special: false, uppercut: false,
    dashLeft: false, dashRight: false,
  };
  const dist = Math.abs(foe.x - me.x);
  const toward = foe.x > me.x ? 1 : -1;
  const foeAttacking = foe.attack && foe.state === 'attack';

  ai.thinkTimer--;
  if (ai.thinkTimer <= 0) {
    ai.thinkTimer = 12 + Math.floor(Math.random() * 14);
    // Re-pick a plan: mostly approach, sometimes retreat, sometimes wait.
    const roll = Math.random();
    if (foeAttacking && Math.random() < 0.45) ai.plan = 'block';
    else if (dist > 320 && Math.random() < 0.3) ai.plan = 'projectile';
    else if (dist < 90) ai.plan = 'attack';
    else if (roll < 0.62) ai.plan = 'approach';
    else if (roll < 0.78) ai.plan = 'jumpIn';
    else ai.plan = 'retreat';
    ai.planTime = 24 + Math.floor(Math.random() * 30);
  }
  ai.planTime--;
  if (ai.planTime <= 0) ai.plan = 'approach';

  if (me.state === 'hit' || me.state === 'ko') return intent;
  if (foeAttacking && dist < 170 && Math.random() < 0.5) {
    intent.block = true;
    intent.down = true;
    return intent;
  }

  if (ai.plan === 'block') {
    intent.block = true;
    intent.down = true;
    return intent;
  }
  if (ai.plan === 'approach') {
    if (toward > 0) intent.right = true; else intent.left = true;
    if (dist < 95 && Math.random() < 0.6) {
      intent.light = Math.random() < 0.7;
      intent.heavy = !intent.light && Math.random() < 0.5;
    }
    if (dist < 130 && Math.random() < 0.12) intent.special = true;
    return intent;
  }
  if (ai.plan === 'retreat') {
    if (toward > 0) intent.left = true; else intent.right = true;
    if (dist > 260 && Math.random() < 0.25) intent.special = true;
    return intent;
  }
  if (ai.plan === 'jumpIn') {
    if (toward > 0) intent.right = true; else intent.left = true;
    if (!me.airborne && Math.random() < 0.4) intent.jump = true;
    if (me.airborne && dist < 120) intent.light = true;
    return intent;
  }
  if (ai.plan === 'projectile') {
    if (me.projectileCooldown <= 0 && dist > 200) intent.special = true;
    if (toward > 0) intent.right = true; else intent.left = true;
    return intent;
  }
  if (ai.plan === 'attack') {
    if (dist > 105 && Math.random() < 0.3) {
      if (toward > 0) intent.right = true; else intent.left = true;
    }
    const r = Math.random();
    if (dist < 80 && r < 0.45) intent.light = true;
    else if (dist < 110 && r < 0.65) intent.heavy = true;
    else if (dist < 120 && r < 0.72) intent.uppercut = true;
    else if (foe.crouching && r < 0.8) intent.light = true;
    else if (r < 0.85) intent.light = true;
    return intent;
  }
  return intent;
}
