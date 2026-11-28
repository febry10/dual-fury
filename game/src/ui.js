// ui.js — every screen that is not the fight itself: the title, the character
// and stage select, the pause overlay and the match-end screen. Mouse clicks
// and keys both work, so the game is playable with keyboard and mouse.

import { FIGHTER_LIST } from './fighters.js';
import { STAGES } from './stage.js';
import { drawFighter } from './render.js';
import { createFighter } from './fighters.js';

export function createSelection() {
  return { p1Pick: 0, p2Pick: 1, stagePick: 0, cpu: false, focus: 'p1' };
}

/** Buttons on the title screen, in canvas coordinates. */
export const TITLE_BUTTONS = {
  start: { x: 490, y: 470, w: 300, h: 64 },
  cpu: { x: 490, y: 550, w: 300, h: 54 },
};

export function drawTitle(ctx, frame) {
  ctx.save();
  ctx.fillStyle = '#0b0714';
  ctx.fillRect(0, 0, 1280, 720);
  // Ember glow top-left, frost glow bottom-right.
  let g = ctx.createRadialGradient(200, 120, 20, 200, 120, 420);
  g.addColorStop(0, 'rgba(255,122,26,0.35)');
  g.addColorStop(1, 'rgba(255,122,26,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1280, 720);
  g = ctx.createRadialGradient(1080, 620, 20, 1080, 620, 420);
  g.addColorStop(0, 'rgba(55,200,245,0.3)');
  g.addColorStop(1, 'rgba(55,200,245,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1280, 720);

  ctx.textAlign = 'center';
  ctx.font = 'bold 110px Arial, sans-serif';
  ctx.fillStyle = '#ffd23f';
  ctx.strokeStyle = '#7a2a00';
  ctx.lineWidth = 12;
  ctx.strokeText('DUAL FURY', 640, 210);
  ctx.fillText('DUAL FURY', 640, 210);
  ctx.font = 'bold 26px Arial, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('TWO-PLAYER FIGHTING — EMBER vs FROST', 640, 262);
  ctx.font = '18px Arial, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText('Best of 3 rounds · health bars · projectiles · blocks · dashes · K.O.', 640, 296);

  // The two fighters facing off under the logo.
  const kael = createFighter(FIGHTER_LIST[0], 1, 470, 430);
  const sera = createFighter(FIGHTER_LIST[1], 2, 810, 430);
  kael.state = 'idle'; sera.state = 'idle';
  drawFighter(ctx, kael, frame);
  drawFighter(ctx, sera, frame);
  ctx.font = 'bold 44px Arial, sans-serif';
  ctx.fillStyle = '#ff5e5e';
  ctx.fillText('VS', 640, 400);

  drawButton(ctx, TITLE_BUTTONS.start, '▶  START — 2 PLAYERS', '#ff7a1a');
  drawButton(ctx, TITLE_BUTTONS.cpu, 'VS CPU (single player)', '#37c8f5');
  ctx.font = '16px Arial, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.fillText('P1: WASD + F jab · G heavy · H fireball · S block    |    P2: Arrows + K jab · L heavy · . lance · ↓ block', 640, 660);
  ctx.fillText('Enter starts · C toggles VS CPU · P pauses · M mutes', 640, 686);
  ctx.restore();
}

export function drawSelect(ctx, sel, frame) {
  ctx.save();
  ctx.fillStyle = '#120a1e';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  ctx.font = 'bold 44px Arial, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('CHOOSE YOUR FIGHTER', 640, 74);
  ctx.font = '18px Arial, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.fillText('P1: A / D to pick, F to lock in      P2: ← / → to pick, K to lock in      Click a card to pick it', 640, 104);

  const cards = fighterCards();
  for (let i = 0; i < FIGHTER_LIST.length; i++) {
    drawFighterCard(ctx, cards[i], FIGHTER_LIST[i], sel, frame);
  }

  // Stage row.
  ctx.font = 'bold 26px Arial, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('CHOOSE YOUR STAGE', 640, 480);
  const stages = stageCards();
  for (let i = 0; i < STAGES.length; i++) {
    const b = stages[i];
    const picked = sel.stagePick === i;
    ctx.fillStyle = picked ? STAGES[i].accent : 'rgba(255,255,255,0.12)';
    ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.strokeStyle = picked ? '#ffffff' : 'rgba(255,255,255,0.35)';
    ctx.lineWidth = picked ? 4 : 2;
    ctx.strokeRect(b.x, b.y, b.w, b.h);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 19px Arial, sans-serif';
    ctx.fillText(STAGES[i].name, b.x + b.w / 2, b.y + 30);
    ctx.font = '15px Arial, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillText(STAGES[i].tagline, b.x + b.w / 2, b.y + 56);
    ctx.font = 'bold 15px Arial, sans-serif';
    ctx.fillStyle = '#ffd23f';
    ctx.fillText(`Press ${i + 1}`, b.x + b.w / 2, b.y + 82);
  }

  const fight = { x: 490, y: 610, w: 300, h: 60 };
  drawButton(ctx, fight, 'FIGHT!', '#ff3b30');
  ctx.font = '16px Arial, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.fillText(sel.cpu ? 'Mode: VS CPU — P2 is played by the computer' : 'Mode: 2 PLAYERS on one keyboard — press C for VS CPU', 640, 700);
  ctx.restore();
}

export function fighterCards() {
  return [
    { x: 220, y: 130, w: 360, h: 320 },
    { x: 700, y: 130, w: 360, h: 320 },
  ];
}

export function stageCards() {
  return [
    { x: 140, y: 500, w: 320, h: 96 },
    { x: 480, y: 500, w: 320, h: 96 },
    { x: 820, y: 500, w: 320, h: 96 },
  ];
}

function drawFighterCard(ctx, box, def, sel, frame) {
  const p1Here = sel.p1Pick === FIGHTER_LIST.indexOf(def);
  const p2Here = sel.p2Pick === FIGHTER_LIST.indexOf(def);
  ctx.fillStyle = 'rgba(255,255,255,0.07)';
  ctx.fillRect(box.x, box.y, box.w, box.h);
  ctx.strokeStyle = p1Here || p2Here ? def.primary : 'rgba(255,255,255,0.3)';
  ctx.lineWidth = p1Here || p2Here ? 5 : 2;
  ctx.strokeRect(box.x, box.y, box.w, box.h);
  // Fighter preview, drawn by the same renderer as the fight.
  const tmp = createFighter(def, 1, box.x + box.w / 2, box.y + 250);
  tmp.state = 'idle';
  drawFighter(ctx, tmp, frame);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px Arial, sans-serif';
  ctx.fillText(def.name, box.x + box.w / 2, box.y + 292);
  ctx.font = '17px Arial, sans-serif';
  ctx.fillStyle = def.secondary;
  ctx.fillText(def.title, box.x + box.w / 2, box.y + 316);
  if (p1Here) {
    ctx.fillStyle = '#ff7a1a';
    ctx.font = 'bold 18px Arial, sans-serif';
    ctx.fillText('◀ P1 ▶', box.x + 70, box.y + 30);
  }
  if (p2Here) {
    ctx.fillStyle = '#37c8f5';
    ctx.font = 'bold 18px Arial, sans-serif';
    ctx.fillText('◀ P2 ▶', box.x + box.w - 70, box.y + 30);
  }
}

export function drawPause(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(5,2,12,0.72)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  ctx.font = 'bold 64px Arial, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('PAUSED', 640, 320);
  ctx.font = '20px Arial, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.fillText('P to resume · Esc back to the title screen · M to mute', 640, 372);
  ctx.restore();
}

export function drawMatchEnd(ctx, winner, loser) {
  ctx.save();
  ctx.fillStyle = 'rgba(5,2,12,0.78)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  ctx.font = 'bold 84px Arial, sans-serif';
  ctx.fillStyle = winner.def.primary;
  ctx.strokeStyle = '#1a0a00';
  ctx.lineWidth = 10;
  ctx.strokeText(`${winner.def.name} WINS!`, 640, 300);
  ctx.fillText(`${winner.def.name} WINS!`, 640, 300);
  ctx.font = 'bold 26px Arial, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${winner.def.name} ${winner.roundsWon} — ${loser.roundsWon} ${loser.def.name} · Best of 3`, 640, 352);
  ctx.font = '19px Arial, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.fillText('Press Enter or click below for a rematch', 640, 400);
  drawButton(ctx, { x: 490, y: 440, w: 300, h: 64 }, 'REMATCH', '#ff7a1a');
  drawButton(ctx, { x: 490, y: 520, w: 300, h: 54 }, 'CHANGE FIGHTERS', '#37c8f5');
  ctx.restore();
}

function drawButton(ctx, b, label, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(b.x, b.y, b.w, b.h, 12);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, b.x + b.w / 2, b.y + b.h / 2 + 8);
}

/** True when a point is inside a button rect. */
export function inside(b, x, y) {
  return x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
}
