// render.js — everything the player sees during a fight: the two fighters drawn
// from their definitions, the health bars, the timer, the round pips, the
// projectiles and the big banners. All shapes are canvas paths; no images.

import { movePhase } from './moves.js';

/** Draw one fighter in their current pose: idle, walk, jump, crouch, block,
 *  attack (by move and phase), hit, KO or victory. */
export function drawFighter(ctx, f, frame) {
  const d = f.def;
  const w = d.width;
  const h = d.height;
  const x = f.x;
  const y = f.y; // feet on the ground line
  const dir = f.facing;
  const bob = f.state === 'idle' ? Math.sin(frame * 0.08 + (f.side === 1 ? 0 : 2)) * 2 : 0;
  const flash = f.flash > 0;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);

  // Ground shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 2, w * 0.62, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  if (f.state === 'ko') {
    drawKoFighter(ctx, f, d);
    ctx.restore();
    return;
  }

  const crouch = f.state === 'crouch' || f.state === 'block' || (f.attack && f.attack.id === 'sweep');
  const bodyH = crouch ? h * 0.72 : h;
  const hipY = -bodyH * 0.52 + bob;
  const shoulderY = -bodyH * 0.86 + bob;
  const headY = -bodyH * 0.94 + bob;

  // Legs: walk cycle, jump tuck, or a planted stance.
  const legSwing = f.state === 'walk' ? Math.sin(f.walkPhase) * 12 : 0;
  const airTuck = f.airborne ? 14 : 0;
  ctx.strokeStyle = d.cloth;
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, hipY);
  ctx.lineTo(-10 + legSwing, -6 - airTuck);
  ctx.moveTo(0, hipY);
  ctx.lineTo(12 - legSwing, -6 - airTuck * 0.5);
  ctx.stroke();
  // Boots.
  ctx.fillStyle = d.dark;
  ctx.fillRect(-18 + legSwing, -12 - airTuck, 16, 10);
  ctx.fillRect(4 - legSwing, -12 - airTuck * 0.5, 16, 10);

  // Torso: a broad chest plate for Kael, a slim coat for Sera.
  ctx.fillStyle = d.cloth;
  const chestW = w * 0.52 * d.bulk;
  ctx.beginPath();
  ctx.roundRect(-chestW / 2, shoulderY, chestW, hipY - shoulderY + 8, 8);
  ctx.fill();
  // Belt / sash in the fighter's accent colour.
  ctx.fillStyle = d.accent;
  ctx.fillRect(-chestW / 2, hipY - 4, chestW, 7);

  // Head: skin, hair/hood, and a headband that marks the fighter.
  ctx.fillStyle = d.skin;
  ctx.beginPath();
  ctx.arc(4, headY - 12, 15, 0, Math.PI * 2);
  ctx.fill();
  if (d.id === 'kael') {
    // Spiked ember hair.
    ctx.fillStyle = d.primary;
    ctx.beginPath();
    ctx.moveTo(-12, headY - 18);
    ctx.lineTo(-18, headY - 36);
    ctx.lineTo(-6, headY - 26);
    ctx.lineTo(0, headY - 40);
    ctx.lineTo(8, headY - 26);
    ctx.lineTo(18, headY - 34);
    ctx.lineTo(16, headY - 16);
    ctx.closePath();
    ctx.fill();
  } else {
    // Hood with a frost crest.
    ctx.fillStyle = d.dark;
    ctx.beginPath();
    ctx.arc(2, headY - 14, 19, Math.PI * 0.9, Math.PI * 2.05);
    ctx.lineTo(20, headY - 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = d.secondary;
    ctx.fillRect(-2, headY - 34, 4, 12);
  }
  // Headband.
  ctx.fillStyle = d.accent;
  ctx.fillRect(-11, headY - 24, 30, 5);
  // Eye.
  ctx.fillStyle = '#101018';
  ctx.fillRect(10, headY - 15, 4, 4);

  // Arms: pose depends on the move and its phase.
  drawArms(ctx, f, d, shoulderY, hipY, flash);

  // Hit flash: a translucent white veil over the silhouette, so the fighter
  // still reads as themselves while the impact lands.
  if (flash) {
    ctx.globalAlpha = 0.1 + 0.25 * (f.flash / 5);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(-chestW / 2, shoulderY, chestW, hipY - shoulderY + 8, 8);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(4, headY - 12, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // A glow under a fighter charging a projectile.
  if (f.attack && f.attack.id === 'projectile' && movePhase(f.attack, f.stateTime) === 'startup') {
    ctx.globalAlpha = 0.5 + 0.3 * Math.sin(frame * 0.6);
    ctx.fillStyle = d.projectileColor;
    ctx.beginPath();
    ctx.arc(chestW / 2 + 16, shoulderY + 10, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  ctx.restore();
}

function drawArms(ctx, f, d, shoulderY, hipY, flash) {
  const armColor = d.skin;
  const sleeve = d.primary;
  ctx.strokeStyle = armColor;
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  const guardX = 16;
  const guardY = shoulderY + 22;

  // Rear arm: always up in guard.
  ctx.beginPath();
  ctx.moveTo(-6, shoulderY + 6);
  ctx.lineTo(-16, guardY - 8);
  ctx.stroke();
  ctx.fillStyle = sleeve;
  ctx.beginPath();
  ctx.arc(-16, guardY - 8, 7, 0, Math.PI * 2);
  ctx.fill();

  // Lead arm: the one that throws the move.
  let hx = guardX;
  let hy = guardY;
  let ex = 6;
  let ey = shoulderY + 14;
  const move = f.attack;
  if (f.state === 'attack' && move) {
    const phase = movePhase(move, f.stateTime);
    const ext = phase === 'active' ? 1 : phase === 'startup' ? 0.25 : 0.55;
    if (move.id === 'jab') { hx = guardX + 44 * ext; hy = shoulderY + 8; }
    else if (move.id === 'heavy') { hx = guardX + 58 * ext; hy = shoulderY + 26; ey = shoulderY + 2; }
    else if (move.id === 'sweep') { hx = guardX + 52 * ext; hy = hipY + 18; ey = hipY + 6; }
    else if (move.id === 'jumpKick') { hx = guardX + 30 * ext; hy = shoulderY + 34; }
    else if (move.id === 'uppercut') { hx = guardX + 20 * ext; hy = shoulderY - 42 * ext; }
    else if (move.id === 'projectile') { hx = guardX + 34 * ext; hy = shoulderY + 10; }
  } else if (f.state === 'block') {
    hx = guardX + 4; hy = shoulderY + 26; ex = 2; ey = shoulderY + 4;
  } else if (f.state === 'hit') {
    hx = guardX - 14; hy = shoulderY - 6;
  }
  ctx.beginPath();
  ctx.moveTo(6, shoulderY + 6);
  ctx.lineTo(ex, ey);
  ctx.lineTo(hx, hy);
  ctx.stroke();
  ctx.fillStyle = sleeve;
  ctx.beginPath();
  ctx.arc(hx, hy, 8, 0, Math.PI * 2);
  ctx.fill();

  // A raised leg for the jump kick / sweep.
  if ((move && (move.id === 'jumpKick' || move.id === 'sweep') && f.state === 'attack')
      || f.airborne) {
    ctx.strokeStyle = d.cloth;
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(0, hipY);
    ctx.lineTo(46, hipY - 30);
    ctx.stroke();
    ctx.fillStyle = d.dark;
    ctx.fillRect(42, hipY - 38, 18, 10);
  }
}

function drawKoFighter(ctx, f, d) {
  // Flat on their back, one arm flung out, eyes shut.
  ctx.fillStyle = d.cloth;
  ctx.beginPath();
  ctx.roundRect(-d.height * 0.5, -26, d.height * 0.95, 26, 10);
  ctx.fill();
  ctx.fillStyle = d.skin;
  ctx.beginPath();
  ctx.arc(-d.height * 0.5 - 8, -14, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = d.cloth;
  ctx.lineWidth = 12;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(d.height * 0.4, -8);
  ctx.lineTo(d.height * 0.4 + 26, -22);
  ctx.stroke();
  // Dizzy stars.
  ctx.fillStyle = '#ffd23f';
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.5;
    ctx.beginPath();
    ctx.arc(-d.height * 0.5 + Math.cos(a) * 26, -34 + Math.sin(a) * 10, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Health bars, names, round pips, timer and the move legend at the bottom. */
export function drawHud(ctx, p1, p2, match) {
  const W = 1280;
  ctx.save();
  // Health bar frames.
  drawHealthBar(ctx, 40, 26, 480, 26, p1, false);
  drawHealthBar(ctx, W - 40 - 480, 26, 480, 26, p2, true);
  // Names.
  ctx.font = 'bold 20px Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${p1.def.name} — ${p1.def.title}`, 42, 78);
  ctx.textAlign = 'right';
  ctx.fillText(`${p2.def.name} — ${p2.def.title}`, W - 42, 78);
  // Round-win pips under each name.
  drawPips(ctx, 46, 102, p1.roundsWon, p1.def.primary);
  drawPips(ctx, W - 46, 102, p2.roundsWon, p2.def.primary, true);
  // Timer in the middle.
  ctx.fillStyle = '#14101f';
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(W / 2 - 42, 18, 84, 52, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = match.timer <= 10 ? '#ff5e5e' : '#ffffff';
  ctx.font = 'bold 34px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.max(0, match.timer)), W / 2, 56);
  ctx.font = 'bold 13px Arial, sans-serif';
  ctx.fillStyle = '#ffd23f';
  ctx.fillText(`ROUND ${match.round}`, W / 2, 88);
  ctx.restore();
}

function drawHealthBar(ctx, x, y, w, h, f, flipped) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
  ctx.fillStyle = '#3d0d0d';
  ctx.fillRect(x, y, w, h);
  const frac = Math.max(0, f.health / f.maxHealth);
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, f.def.primary);
  grad.addColorStop(1, f.def.secondary);
  ctx.fillStyle = grad;
  if (flipped) ctx.fillRect(x + w * (1 - frac), y, w * frac, h);
  else ctx.fillRect(x, y, w * frac, h);
  // Low-health pulse.
  if (frac < 0.25) {
    ctx.strokeStyle = `rgba(255,60,60,${0.4 + 0.4 * Math.sin(Date.now() / 120)})`;
    ctx.lineWidth = 3;
    ctx.strokeRect(x - 3, y - 3, w + 6, h + 6);
  }
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.strokeRect(x - 3, y - 3, w + 6, h + 6);
}

function drawPips(ctx, x, y, wins, color, rightAligned = false) {
  for (let i = 0; i < 2; i++) {
    const px = rightAligned ? x - i * 26 : x + i * 26;
    ctx.fillStyle = i < wins ? color : 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.arc(px, y, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

/** Travelling fireballs / frost lances with a glowing trail. */
export function drawProjectiles(ctx, projectiles) {
  for (const pr of projectiles) {
    ctx.save();
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = pr.color;
    ctx.beginPath();
    ctx.ellipse(pr.x, pr.y, 26, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(pr.x + Math.sign(pr.vx) * 8, pr.y, 12, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.35;
    ctx.beginPath();
    ctx.ellipse(pr.x - Math.sign(pr.vx) * 26, pr.y, 22, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

/** The big centre banner: ROUND 1, FIGHT!, K.O., TIME UP, and the winner. */
export function drawBanner(ctx, match) {
  if (!match.banner) return;
  const W = 1280;
  ctx.save();
  ctx.textAlign = 'center';
  const big = match.phase === 'roundEnd' || match.phase === 'matchEnd';
  ctx.font = `bold ${big ? 92 : 64}px Arial, sans-serif`;
  ctx.shadowColor = 'rgba(0,0,0,0.7)';
  ctx.shadowBlur = 18;
  const isKo = match.banner === 'K.O.' || match.banner === 'DOUBLE K.O.';
  ctx.fillStyle = isKo ? '#ff3b30' : '#ffd23f';
  ctx.strokeStyle = '#1a0a00';
  ctx.lineWidth = 10;
  ctx.strokeText(match.banner, W / 2, 300);
  ctx.fillText(match.banner, W / 2, 300);
  ctx.shadowBlur = 0;
  if (match.bannerSub) {
    ctx.font = 'bold 26px Arial, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#1a0a00';
    ctx.lineWidth = 6;
    ctx.strokeText(match.bannerSub, W / 2, 348);
    ctx.fillText(match.bannerSub, W / 2, 348);
  }
  ctx.restore();
}

/** Controls reminder along the bottom of the screen during a fight. */
export function drawControlsHint(ctx) {
  ctx.save();
  ctx.font = '15px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,255,255,0.62)';
  ctx.fillText(
    'P1: A/D move · W jump · S block · F jab · G heavy · H fireball · double-tap A/D dash      P2: ←/→ move · ↑ jump · ↓ block · K jab · L heavy · . lance',
    640, 706,
  );
  ctx.restore();
}
