// main.js — DUAL FURY's entry point: the game loop, the screen state machine
// (title → select → fight → round end → match end), input wiring, pause and
// mute, and the ?shot= modes the screenshots were taken with. No network, no
// build step: the canvas is the whole game.

import { createFighter, FIGHTER_LIST } from './fighters.js';
import { STAGES, drawStage } from './stage.js';
import { createMatchState, startRound, updateFighter, resolveMeleeHit, updateProjectiles, separateFighters, endRound, advanceAfterRound, tickTimer, GROUND_Y } from './combat.js';
import { createInput, readPlayerInput, consumePressed, pressedCode, P1_KEYS, P2_KEYS } from './input.js';
import { createAi, aiIntent } from './ai.js';
import { createParticleSystem, updateParticles, drawParticles, spawnAmbientEmber } from './particles.js';
import { createAudio, ensureAudio, playSelect, playRoundStart, tickMusic } from './audio.js';
import { drawFighter, drawHud, drawProjectiles, drawBanner, drawControlsHint } from './render.js';
import { createSelection, drawTitle, drawSelect, drawPause, drawMatchEnd, fighterCards, stageCards, inside, TITLE_BUTTONS } from './ui.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const input = createInput();
const audio = createAudio();
const particles = createParticleSystem();
const ai = createAi();
const sel = createSelection();

const game = {
  screen: 'title', // title | select | fight | paused | matchEnd
  pausedFrom: 'fight',
  p1: null,
  p2: null,
  match: createMatchState(),
  stage: STAGES[0],
  frame: 0,
  frozen: false, // ?shot= modes freeze the action for a clean screenshot
};

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

// Mouse: canvas coordinates, scaled from the displayed size.
canvas.addEventListener('mousedown', (e) => {
  ensureAudio(audio);
  const rect = canvas.getBoundingClientRect();
  const x = (e.clientX - rect.left) * (1280 / rect.width);
  const y = (e.clientY - rect.top) * (720 / rect.height);
  handleClick(x, y);
});

function handleClick(x, y) {
  if (game.screen === 'title') {
    if (inside(TITLE_BUTTONS.start, x, y)) { sel.cpu = false; goSelect(); }
    else if (inside(TITLE_BUTTONS.cpu, x, y)) { sel.cpu = true; goSelect(); }
    return;
  }
  if (game.screen === 'select') {
    const cards = fighterCards();
    for (let i = 0; i < cards.length; i++) {
      if (inside(cards[i], x, y)) {
        sel.p1Pick = i; sel.p2Pick = 1 - i;
        playSelect(audio);
      }
    }
    const stages = stageCards();
    for (let i = 0; i < stages.length; i++) {
      if (inside(stages[i], x, y)) { sel.stagePick = i; playSelect(audio); }
    }
    if (inside({ x: 490, y: 610, w: 300, h: 60 }, x, y)) startMatch();
    return;
  }
  if (game.screen === 'matchEnd') {
    if (inside({ x: 490, y: 440, w: 300, h: 64 }, x, y)) startMatch();
    else if (inside({ x: 490, y: 520, w: 300, h: 54 }, x, y)) goSelect();
  }
}

function goSelect() {
  game.screen = 'select';
  playSelect(audio);
  announce('Character select. Choose your fighter and stage.');
}

function startMatch() {
  game.stage = STAGES[sel.stagePick];
  game.p1 = createFighter(FIGHTER_LIST[sel.p1Pick], 1, 430, GROUND_Y);
  game.p2 = createFighter(FIGHTER_LIST[sel.p2Pick], 2, 850, GROUND_Y);
  game.match = createMatchState();
  startRound(game.match, game.p1, game.p2);
  game.screen = 'fight';
  audio.musicOn = true;
  announce(`Round 1. ${game.p1.def.name} versus ${game.p2.def.name}. Fight!`);
}

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

function updateFight() {
  const m = game.match;
  m.phaseTime++;

  // Hitstop freezes both fighters for a beat after a heavy blow lands.
  if (m.hitstop > 0) { m.hitstop--; return; }
  if (m.slowmo > 0) m.slowmo--;

  if (m.phase === 'intro') {
    if (m.phaseTime === 1) playRoundStart(audio);
    if (m.phaseTime > 90) {
      m.phase = 'fight';
      m.phaseTime = 0;
      m.banner = 'FIGHT!';
      m.bannerSub = '';
      setTimeout(() => { if (m.phase === 'fight') m.banner = ''; }, 500);
    }
    return;
  }

  if (m.phase === 'roundEnd') {
    updateParticles(particles);
    if (m.slowmo <= 0 && m.phaseTime > 150) {
      const next = advanceAfterRound(m, game.p1, game.p2);
      if (next === 'matchEnd') {
        game.screen = 'matchEnd';
        audio.musicOn = false;
        announce(`${m.winner.def.name} wins the match.`);
      } else {
        startRound(m, game.p1, game.p2);
      }
    }
    return;
  }

  // Live fight.
  const p1Intent = readPlayerInput(input, P1_KEYS);
  const p2Intent = sel.cpu ? aiIntent(ai, game.p2, game.p1, game.frame) : readPlayerInput(input, P2_KEYS);
  updateFighter(game.p1, game.p2, p1Intent, m, particles, audio, game.frame);
  updateFighter(game.p2, game.p1, p2Intent, m, particles, audio, game.frame);
  separateFighters(game.p1, game.p2);
  resolveMeleeHit(game.p1, game.p2, m, particles, audio);
  resolveMeleeHit(game.p2, game.p1, m, particles, audio);
  updateProjectiles(m, game.p1, game.p2, particles, audio);
  updateParticles(particles);
  spawnAmbientEmber(particles, game.stage, game.frame);
  tickMusic(audio, game.frame);

  if (tickTimer(m) === 'time') {
    endRound(m, game.p1, game.p2, 'time', particles, audio);
    return;
  }
  if (game.p1.health <= 0 || game.p2.health <= 0) {
    endRound(m, game.p1, game.p2, 'ko', particles, audio);
  }
}

function update() {
  game.frame++;
  if (game.frozen) return;
  if (game.screen === 'fight') updateFight();
}

function handleKeys() {
  if (pressedCode(input, 'KeyM')) audio.muted = !audio.muted;
  if (game.screen === 'title') {
    if (pressedCode(input, 'Enter') || pressedCode(input, 'Space')) { sel.cpu = false; goSelect(); }
    else if (pressedCode(input, 'KeyC')) { sel.cpu = true; goSelect(); }
    return;
  }
  if (game.screen === 'select') {
    if (pressedCode(input, 'KeyA')) sel.p1Pick = (sel.p1Pick + 1) % 2;
    if (pressedCode(input, 'KeyD')) sel.p1Pick = (sel.p1Pick + 1) % 2;
    if (pressedCode(input, 'ArrowLeft')) sel.p2Pick = (sel.p2Pick + 1) % 2;
    if (pressedCode(input, 'ArrowRight')) sel.p2Pick = (sel.p2Pick + 1) % 2;
    if (pressedCode(input, 'Digit1')) sel.stagePick = 0;
    if (pressedCode(input, 'Digit2')) sel.stagePick = 1;
    if (pressedCode(input, 'Digit3')) sel.stagePick = 2;
    if (pressedCode(input, 'KeyC')) sel.cpu = !sel.cpu;
    if (pressedCode(input, 'Enter') || pressedCode(input, 'Space')) startMatch();
    if (pressedCode(input, 'Escape')) game.screen = 'title';
    return;
  }
  if (game.screen === 'fight') {
    if (pressedCode(input, 'KeyP')) {
      game.pausedFrom = 'fight';
      game.screen = 'paused';
    }
    return;
  }
  if (game.screen === 'paused') {
    if (pressedCode(input, 'KeyP')) game.screen = game.pausedFrom;
    if (pressedCode(input, 'Escape')) { game.screen = 'title'; audio.musicOn = false; }
    return;
  }
  if (game.screen === 'matchEnd') {
    if (pressedCode(input, 'Enter')) startMatch();
    if (pressedCode(input, 'Escape')) goSelect();
  }
}

function render() {
  ctx.save();
  // Screen shake while a heavy hit is landing.
  if (game.match.shake > 0) {
    game.match.shake--;
    ctx.translate((Math.random() - 0.5) * game.match.shake * 2, (Math.random() - 0.5) * game.match.shake * 2);
  }

  if (game.screen === 'title') {
    drawTitle(ctx, game.frame);
  } else if (game.screen === 'select') {
    drawSelect(ctx, sel, game.frame);
  } else if (game.screen === 'fight' || game.screen === 'paused') {
    drawStage(ctx, game.stage, game.frame, GROUND_Y);
    drawProjectiles(ctx, game.match.projectiles);
    // Draw the farther fighter first so the near one overlaps correctly.
    const order = game.p1.x < game.p2.x ? [game.p1, game.p2] : [game.p2, game.p1];
    drawFighter(ctx, order[0], game.frame);
    drawFighter(ctx, order[1], game.frame);
    // Sparks and dust belong in front of the fighters, where the hit lands.
    drawParticles(ctx, particles);
    drawHud(ctx, game.p1, game.p2, game.match);
    drawBanner(ctx, game.match);
    if (game.match.phase === 'fight') drawControlsHint(ctx);
    if (game.screen === 'paused') drawPause(ctx);
  } else if (game.screen === 'matchEnd') {
    drawStage(ctx, game.stage, game.frame, GROUND_Y);
    drawFighter(ctx, game.p1, game.frame);
    drawFighter(ctx, game.p2, game.frame);
    drawMatchEnd(ctx, game.match.winner, game.match.winner === game.p1 ? game.p2 : game.p1);
  }
  ctx.restore();
}

function loop() {
  handleKeys();
  update();
  render();
  consumePressed(input);
  requestAnimationFrame(loop);
}

// ---- Screenshot modes: drive the game into a named moment, then freeze it
// so the shot is the same every time. Used only by the maker's screenshots.
function applyShotMode() {
  if (!shot) return;
  if (shot === 'select') {
    game.screen = 'select';
    game.frozen = true;
    return;
  }
  // Every fight shot starts a real match, then poses the fighters.
  startMatch();
  game.match.phase = 'fight';
  game.match.phaseTime = 30;
  game.match.banner = '';
  if (shot === 'clash') {
    game.p1.x = 560; game.p2.x = 700;
    game.p1.health = 84; game.p2.health = 62;
    game.p1.state = 'attack'; game.p1.stateTime = 12;
    game.p1.attack = { id: 'heavy', name: 'Heavy Blow', startup: 11, active: 4, recovery: 16, range: 96, damage: 11, hitstun: 18, blockstun: 11, knockback: 5.5, height: 'mid', spark: 'big' };
    game.p2.state = 'hit'; game.p2.hitstun = 18; game.p2.flash = 5;
    game.p2.stateTime = 2;
    particles.list.push({ kind: 'flash', x: 690, y: 500, vx: 0, vy: 0, life: 3, maxLife: 5, color: '#ffffff', size: 22 });
    for (let i = 0; i < 14; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 12 + Math.random() * 34;
      particles.list.push({ kind: 'spark', x: 690 + Math.cos(a) * r, y: 500 + Math.sin(a) * r, vx: Math.cos(a) * 5, vy: Math.sin(a) * 5, life: 16, maxLife: 24, color: i % 2 ? '#ff7a1a' : '#ffd23f', size: 4.5 });
    }
    game.frozen = true;
  } else if (shot === 'range') {
    game.p1.x = 380; game.p2.x = 900;
    game.p1.health = 100; game.p2.health = 88;
    game.p2.airborne = true; game.p2.y = GROUND_Y - 120; game.p2.vy = -4;
    game.p2.state = 'jump'; game.p2.stateTime = 8;
    game.match.projectiles.push({
      owner: 1, x: 620, y: GROUND_Y - 105, vx: 7.5, color: '#ff9a2e',
      name: 'Ember Burst', damage: 7, hitstun: 14, blockstun: 9, life: 130,
    });
    game.p1.state = 'attack'; game.p1.stateTime = 15;
    game.p1.attack = { id: 'projectile', name: 'Projectile', startup: 13, active: 2, recovery: 18, range: 0, damage: 7, hitstun: 14, blockstun: 9, knockback: 3, height: 'mid', spark: 'medium', cooldown: 55 };
    game.frozen = true;
  } else if (shot === 'ko') {
    game.p1.x = 560; game.p2.x = 720;
    game.match.round = 2;
    game.match.timer = 23;
    game.p1.roundsWon = 2; game.p2.roundsWon = 0;
    game.p1.health = 58; game.p2.health = 0;
    game.p2.state = 'ko'; game.p2.stateTime = 10;
    game.p1.state = 'win'; game.p1.stateTime = 10;
    game.match.phase = 'roundEnd';
    game.match.phaseTime = 40;
    game.match.banner = 'K.O.';
    game.match.bannerSub = 'KAEL takes Round 2';
    game.match.winner = game.p1;
    for (let i = 0; i < 30; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 10 + Math.random() * 55;
      particles.list.push({ kind: 'spark', x: 720 + Math.cos(a) * r, y: 490 + Math.sin(a) * r, vx: Math.cos(a) * 6, vy: Math.sin(a) * 6, life: 40, maxLife: 55, color: i % 3 ? '#ff7a1a' : '#ffffff', size: 4 });
    }
    game.frozen = true;
  }
}

// Test hooks for the maker's own play-tests (not part of the game UI).
window.__DUAL_FURY__ = {
  game,
  sel,
  startMatch,
  goSelect,
  press: (code) => input.pressed.add(code),
  hold: (code) => input.held.add(code),
  release: (code) => input.held.delete(code),
};

applyShotMode();
requestAnimationFrame(loop);
