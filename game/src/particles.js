// particles.js — hit sparks, embers, frost motes and dust. Pure canvas shapes;
// nothing is loaded, everything is spawned, moved and drawn from numbers.

export function createParticleSystem() {
  return { list: [] };
}

export function spawnHitSpark(system, x, y, color, size) {
  const big = size === 'big';
  const count = big ? 16 : size === 'medium' ? 10 : 6;
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const speed = 2 + Math.random() * (big ? 7 : 4.5);
    system.list.push({
      kind: 'spark',
      x, y,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed - 1,
      life: 14 + Math.random() * 10,
      maxLife: 24,
      color,
      size: big ? 3.4 : 2.4,
    });
  }
  // A bright core flash that sells the impact on the very first frame.
  system.list.push({
    kind: 'flash', x, y, vx: 0, vy: 0,
    life: 5, maxLife: 5, color: '#ffffff', size: big ? 34 : 20,
  });
}

export function spawnBlockSpark(system, x, y) {
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.6;
    system.list.push({
      kind: 'spark', x, y,
      vx: Math.cos(a) * (2 + Math.random() * 3),
      vy: Math.sin(a) * (2 + Math.random() * 3),
      life: 10 + Math.random() * 6, maxLife: 16,
      color: '#ffe9a8', size: 2,
    });
  }
}

export function spawnDust(system, x, y, count = 5) {
  for (let i = 0; i < count; i++) {
    system.list.push({
      kind: 'dust',
      x: x + (Math.random() - 0.5) * 30,
      y: y - Math.random() * 6,
      vx: (Math.random() - 0.5) * 2.4,
      vy: -0.4 - Math.random() * 1.2,
      life: 18 + Math.random() * 10, maxLife: 28,
      color: '#b9a58c', size: 3 + Math.random() * 3,
    });
  }
}

export function spawnKoBurst(system, x, y, color) {
  for (let i = 0; i < 40; i++) {
    const a = Math.random() * Math.PI * 2;
    const speed = 3 + Math.random() * 9;
    system.list.push({
      kind: 'spark', x, y,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed - 2,
      life: 30 + Math.random() * 25, maxLife: 55,
      color: i % 3 === 0 ? '#ffffff' : color,
      size: 3 + Math.random() * 2.5,
    });
  }
}

export function spawnAmbientEmber(system, stage, frame) {
  // A slow drifting ember or snow mote, tinted by the stage, a few per second.
  if (frame % 9 !== 0) return;
  system.list.push({
    kind: 'mote',
    x: 60 + Math.random() * 1160,
    y: -10,
    vx: (Math.random() - 0.5) * 0.6,
    vy: 0.5 + Math.random() * 0.9,
    life: 320, maxLife: 320,
    color: stage.moteColor,
    size: 1.5 + Math.random() * 2,
  });
}

export function updateParticles(system) {
  for (const p of system.list) {
    p.x += p.vx;
    p.y += p.vy;
    if (p.kind === 'spark') p.vy += 0.25;
    if (p.kind === 'dust') p.vy += 0.03;
    p.life--;
  }
  system.list = system.list.filter((p) => p.life > 0 && p.y < 760);
}

export function drawParticles(ctx, system) {
  for (const p of system.list) {
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.globalAlpha = alpha;
    if (p.kind === 'flash') {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'spark') {
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    } else if (p.kind === 'dust') {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}
