// crowd.js — the crowd: a noise meter driven by the match, and the reaction
// when the ball crosses the line. One job: the stands must feel alive.
// The meter rises on shots, spikes on goals, and falls on dull passages.
export function createCrowd() {
  return { level: 35, flash: 0, banner: null, bannerT: 0, confetti: [] };
}

// Event-driven crowd updates. Call on goals, shots, saves, and every tick.
export function crowdEvent(crowd, type) {
  if (type === 'goal') {
    crowd.level = 100;
    crowd.flash = 1;
    crowd.banner = 'GOAL!';
    crowd.bannerT = 2.6;
    spawnConfetti(crowd);
  } else if (type === 'shot') {
    crowd.level = Math.min(100, crowd.level + 14);
    crowd.flash = Math.max(crowd.flash, 0.4);
  } else if (type === 'save') {
    crowd.level = Math.min(100, crowd.level + 10);
    crowd.flash = Math.max(crowd.flash, 0.3);
  } else if (type === 'press') {
    crowd.level = Math.min(100, crowd.level + 2);
  }
}

export function updateCrowd(crowd, dt, playing) {
  // Dull passages let the noise fall back toward a murmur.
  if (playing) crowd.level = Math.max(28, crowd.level - dt * 1.8);
  if (crowd.flash > 0) crowd.flash = Math.max(0, crowd.flash - dt * 0.5);
  if (crowd.bannerT > 0) {
    crowd.bannerT -= dt;
    if (crowd.bannerT <= 0) crowd.banner = null;
  }
  for (const c of crowd.confetti) {
    c.y += c.vy * dt;
    c.x += c.vx * dt;
    c.rot += c.vr * dt;
    c.life -= dt;
  }
  crowd.confetti = crowd.confetti.filter((c) => c.life > 0 && c.y < 720);
}

function spawnConfetti(crowd) {
  const colors = ['#f7b731', '#ffffff', '#1d2f6e', '#37d67a', '#ff6b6b'];
  for (let i = 0; i < 130; i++) {
    crowd.confetti.push({
      x: 190 + Math.random() * 900,
      y: 92 + Math.random() * 120,
      vx: (Math.random() - 0.5) * 40,
      vy: 30 + Math.random() * 60,
      rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 6,
      life: 2.5 + Math.random() * 1.5,
      color: colors[i % colors.length],
      size: 3 + Math.random() * 4,
    });
  }
}

// Crowd meter panel (right stand). Shows the level as a number + bar.
export function drawCrowdMeter(ctx, crowd, x, y, w) {
  ctx.fillStyle = 'rgba(10,20,32,0.82)';
  ctx.fillRect(x, y, w, 86);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, 85);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('CROWD', x + 10, y + 18);
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(String(Math.round(crowd.level)), x + w - 10, y + 46);
  ctx.font = 'bold 10px sans-serif';
  ctx.fillStyle = '#9fb2c4';
  ctx.fillText(crowd.level >= 85 ? 'ROARING' : crowd.level >= 55 ? 'LOUD' : 'MURMUR', x + w - 10, y + 62);
  // Meter bar.
  ctx.fillStyle = '#22384e';
  ctx.fillRect(x + 10, y + 70, w - 20, 8);
  const col = crowd.level >= 85 ? '#ff5a5a' : crowd.level >= 55 ? '#f7b731' : '#37d67a';
  ctx.fillStyle = col;
  ctx.fillRect(x + 10, y + 70, ((w - 20) * crowd.level) / 100, 8);
}

// The GOAL! banner across the middle of the pitch.
export function drawGoalBanner(ctx, crowd) {
  if (!crowd.banner) return;
  const a = Math.min(1, crowd.bannerT);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(10,20,32,0.78)';
  ctx.fillRect(340, 300, 600, 84);
  ctx.strokeStyle = '#f7b731';
  ctx.lineWidth = 3;
  ctx.strokeRect(340, 300, 600, 84);
  ctx.fillStyle = '#f7b731';
  ctx.font = 'bold 52px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(crowd.banner, 640, 360);
  ctx.restore();
}

// Confetti falling over the pitch after a goal.
export function drawConfetti(ctx, crowd) {
  for (const c of crowd.confetti) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot);
    ctx.fillStyle = c.color;
    ctx.fillRect(-c.size / 2, -c.size / 4, c.size, c.size / 2);
    ctx.restore();
  }
}

// Camera-flash dots in the stands when the crowd spikes.
export function drawFlashes(ctx, crowd, seed) {
  if (crowd.flash <= 0.05) return;
  const n = Math.floor(crowd.flash * 26);
  for (let i = 0; i < n; i++) {
    const s = (seed * 7919 + i * 104729) % 100000;
    const side = s % 4;
    let x, y;
    if (side === 0) { x = (s * 13) % 1280; y = 48 + (s % 28); }
    else if (side === 1) { x = (s * 13) % 1280; y = 646 + (s % 40); }
    else if (side === 2) { x = 20 + (s % 150); y = 110 + ((s * 7) % 500); }
    else { x = 1110 + (s % 150); y = 110 + ((s * 7) % 500); }
    ctx.fillStyle = `rgba(255,255,255,${crowd.flash * 0.9})`;
    ctx.fillRect(x, y, 3, 3);
  }
}
