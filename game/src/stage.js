// stage.js — the three arenas. Each stage is a palette plus a skyline drawn in
// code: torches on pillars, a frozen bridge, or a lantern garden. The floor line
// is the same everywhere so the fight always reads.

export const STAGES = [
  {
    id: 'cinder',
    name: 'Cinder Colosseum',
    tagline: 'Torches ring the old fighting pit.',
    skyTop: '#2b0f3d',
    skyBottom: '#7a2a1a',
    floor: '#3a2418',
    floorLine: '#ffb347',
    accent: '#ff7a1a',
    moteColor: '#ffb347',
    silhouette: '#1c0a24',
  },
  {
    id: 'frostfall',
    name: 'Frostfall Bridge',
    tagline: 'A duel above the frozen gorge.',
    skyTop: '#0b2536',
    skyBottom: '#2e6f8e',
    floor: '#22384a',
    floorLine: '#7fe3ff',
    accent: '#37c8f5',
    moteColor: '#cfeeff',
    silhouette: '#0a1a26',
  },
  {
    id: 'lantern',
    name: 'Lantern Garden',
    tagline: 'Paper lanterns over the midnight pond.',
    skyTop: '#160b2e',
    skyBottom: '#4a2358',
    floor: '#2c1c33',
    floorLine: '#ff5e8a',
    accent: '#ff5e8a',
    moteColor: '#ffd23f',
    silhouette: '#12081f',
  },
];

/** Paint the backdrop: sky gradient, distant silhouette, floor and torches. */
export function drawStage(ctx, stage, frame, groundY) {
  const W = 1280;
  const H = 720;
  const sky = ctx.createLinearGradient(0, 0, 0, groundY);
  sky.addColorStop(0, stage.skyTop);
  sky.addColorStop(1, stage.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, groundY + 4);

  // Distant arena silhouette: pillars and arches that never fight the sprites.
  ctx.fillStyle = stage.silhouette;
  ctx.fillRect(0, 250, W, 360);
  for (let i = 0; i < 7; i++) {
    const x = 40 + i * 180;
    ctx.fillRect(x, 180 + (i % 2) * 40, 54, 430);
    ctx.beginPath();
    ctx.arc(x + 27, 180 + (i % 2) * 40, 42, Math.PI, 0);
    ctx.fill();
  }
  // A pale moon / sun disc behind the fighters.
  ctx.globalAlpha = 0.85;
  ctx.fillStyle = stage.accent;
  ctx.beginPath();
  ctx.arc(640, 210, 74, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 0.25;
  ctx.beginPath();
  ctx.arc(640, 210, 108, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Floor: solid slabs with a glowing edge where the fighters stand.
  ctx.fillStyle = stage.floor;
  ctx.fillRect(0, groundY, W, H - groundY);
  ctx.fillStyle = stage.floorLine;
  ctx.fillRect(0, groundY, W, 4);
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = '#000000';
  for (let x = 0; x < W; x += 160) ctx.fillRect(x, groundY + 4, 2, H - groundY - 4);
  ctx.globalAlpha = 1;

  // Torch flames flickering on the two front pillars.
  for (const x of [90, 1190]) {
    ctx.fillStyle = '#241a12';
    ctx.fillRect(x - 8, groundY - 120, 16, 120);
    const flick = Math.sin(frame * 0.25 + x) * 4;
    ctx.fillStyle = stage.accent;
    ctx.beginPath();
    ctx.moveTo(x, groundY - 158 + flick);
    ctx.quadraticCurveTo(x + 14, groundY - 132, x, groundY - 118);
    ctx.quadraticCurveTo(x - 14, groundY - 132, x, groundY - 158 + flick);
    ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.arc(x, groundY - 132, 5, 0, Math.PI * 2);
    ctx.fill();
  }
}
