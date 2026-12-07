// pitch.js — the pitch, its markings, and the stadium bowl around it.
// One job: draw the place. The canvas is 1280x720; the pitch sits inside a
// bowl of stands on all four sides, with a skyline strip along the top edge
// and corner floodlights, so the frame reads as a stadium, not a diagram.
export const W = 1280;
export const H = 720;

// The pitch rectangle (canvas pixels). Goals sit on the left/right ends.
export const PITCH = { x: 190, y: 92, w: 900, h: 536 };
export const GOAL = { depth: 16, mouth: 120 }; // mouth height in px
export const PITCH_CX = PITCH.x + PITCH.w / 2;
export const PITCH_CY = PITCH.y + PITCH.h / 2;

// Deterministic pseudo-random generator (mulberry32) so the crowd texture
// and every staged screenshot are byte-reproducible.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// --- skyline strip along the top edge: the town of Meridian at daytime ---
export function drawSkyline(ctx) {
  ctx.fillStyle = '#7fa8c9';
  ctx.fillRect(0, 0, W, 30);
  const rng = mulberry32(4107);
  // Distant rooftops, pale against the sky.
  for (let x = 0; x < W; ) {
    const bw = 26 + rng() * 54;
    const bh = 8 + rng() * 16;
    ctx.fillStyle = rng() > 0.5 ? '#5d7f9e' : '#6d8ca8';
    ctx.fillRect(x, 30 - bh, bw, bh);
    // A few lit windows.
    ctx.fillStyle = 'rgba(255,244,200,0.85)';
    for (let i = 0; i < 3; i++) {
      if (rng() > 0.6) ctx.fillRect(x + 4 + rng() * (bw - 8), 30 - bh + 3 + rng() * Math.max(1, bh - 7), 3, 3);
    }
    x += bw + 2;
  }
  // The lantern tower — Meridian's landmark, off-centre so the scoreboard
  // label above it never collides. The town name sits right of the tower.
  ctx.fillStyle = '#3d5a74';
  ctx.fillRect(76, 4, 48, 26);
  ctx.fillStyle = '#f7b731';
  ctx.fillRect(94, 8, 12, 10);
  ctx.fillStyle = '#2c4459';
  ctx.font = 'bold 9px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('MERIDIAN PARK', 134, 20);
}

// --- the stadium bowl: stands on all four sides with crowd texture ---
const CROWD_COLORS = ['#e8e4da', '#c9d4e0', '#f0c96a', '#8fa8c4', '#d98a7a', '#7ab98a', '#e0e0e0', '#5a6b7d'];
function crowdDots(ctx, x0, y0, w, h, seed, step) {
  const rng = mulberry32(seed);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x0, y0, w, h);
  ctx.clip();
  for (let y = y0 + 3; y < y0 + h - 2; y += step) {
    for (let x = x0 + 3 + ((y / step) % 2) * 3; x < x0 + w - 2; x += step) {
      ctx.fillStyle = CROWD_COLORS[Math.floor(rng() * CROWD_COLORS.length)];
      ctx.fillRect(x, y, 3, 3);
    }
  }
  ctx.restore();
}

export function drawStands(ctx) {
  // Stand base: pale concrete with a coloured seat band.
  ctx.fillStyle = '#b9c2cc';
  ctx.fillRect(0, 30, W, 62); // top stand
  ctx.fillRect(0, 628, W, 72); // bottom stand
  ctx.fillRect(0, 92, 190, 536); // left stand
  ctx.fillRect(1090, 92, 190, 536); // right stand
  // Seat bands (the crowd sits in the middle band of each stand).
  ctx.fillStyle = '#8d9aa8';
  ctx.fillRect(0, 44, W, 34);
  ctx.fillRect(0, 642, W, 44);
  ctx.fillRect(14, 106, 162, 508);
  ctx.fillRect(1104, 106, 162, 508);
  crowdDots(ctx, 0, 44, W, 34, 101, 6);
  crowdDots(ctx, 0, 642, W, 44, 202, 6);
  crowdDots(ctx, 14, 106, 162, 508, 303, 6);
  crowdDots(ctx, 1104, 106, 162, 508, 404, 6);
  // Stand edge lines.
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 2;
  ctx.strokeRect(0.5, 30.5, W - 1, 62);
  ctx.strokeRect(0.5, 628.5, W - 1, 72);
  // Banners on the top stand.
  ctx.fillStyle = '#f7b731';
  ctx.fillRect(120, 32, 210, 10);
  ctx.fillStyle = '#1d2f45';
  ctx.font = 'bold 8px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('THE LANTERN CUP — FINAL', 225, 40);
  ctx.fillStyle = '#1d2f45';
  ctx.fillRect(950, 32, 210, 10);
  ctx.fillStyle = '#f7b731';
  ctx.fillText('MERIDIAN PARK', 1055, 40);
}

// --- corner floodlights ---
export function drawFloodlights(ctx) {
  const corners = [
    [176, 78], [1104, 78], [176, 642], [1104, 642],
  ];
  for (const [x, y] of corners) {
    // Pylon.
    ctx.fillStyle = '#4a5a6a';
    ctx.fillRect(x - 3, y - 3, 6, 26);
    // Light head.
    ctx.fillStyle = '#e8eef2';
    ctx.fillRect(x - 14, y - 12, 28, 9);
    ctx.fillStyle = '#fff8d0';
    for (let i = 0; i < 4; i++) ctx.fillRect(x - 11 + i * 7, y - 10, 4, 5);
    // Soft light cone onto the pitch (very subtle, daytime).
    ctx.fillStyle = 'rgba(255,250,220,0.10)';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (x < 640 ? 90 : -90), y + (y < 360 ? 90 : -90));
    ctx.lineTo(x + (x < 640 ? 130 : -130), y + (y < 360 ? 60 : -60));
    ctx.closePath();
    ctx.fill();
  }
}

// --- the pitch itself: stripes, markings, goals ---
export function drawPitch(ctx) {
  const { x, y, w, h } = PITCH;
  // Mowing stripes.
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#3da33d' : '#359636';
    ctx.fillRect(x + (i * w) / 10, y, w / 10, h);
  }
  // Boundary.
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
  // Halfway line + centre circle + spot.
  ctx.beginPath();
  ctx.moveTo(PITCH_CX, y);
  ctx.lineTo(PITCH_CX, y + h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH_CX, PITCH_CY, 62, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(PITCH_CX, PITCH_CY, 3, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes, goal areas, penalty spots, corner arcs (both ends).
  for (const dir of [1, -1]) {
    const bx = dir === 1 ? x : x + w; // goal-line x
    const s = dir; // +1: box extends right from left line; -1: left from right line
    const boxW = 118, boxH = 300, areaW = 52, areaH = 172;
    ctx.strokeRect(dir === 1 ? bx : bx - boxW, PITCH_CY - boxH / 2, boxW, boxH);
    ctx.strokeRect(dir === 1 ? bx : bx - areaW, PITCH_CY - areaH / 2, areaW, areaH);
    ctx.beginPath();
    ctx.arc(bx + s * 82, PITCH_CY, 3, 0, Math.PI * 2);
    ctx.fill();
    // Penalty arc.
    ctx.beginPath();
    ctx.arc(bx + s * 82, PITCH_CY, 52, dir === 1 ? -0.93 : Math.PI - 0.93, dir === 1 ? 0.93 : Math.PI + 0.93);
    ctx.stroke();
    // Corner arcs.
    for (const cy of [y, y + h]) {
      ctx.beginPath();
      ctx.arc(bx, cy, 12, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  // Goals: white frames just outside each goal line, net hint.
  for (const dir of [1, -1]) {
    const gx = dir === 1 ? x - GOAL.depth : x + w;
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(gx, PITCH_CY - GOAL.mouth / 2, GOAL.depth, GOAL.mouth);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.strokeRect(gx, PITCH_CY - GOAL.mouth / 2, GOAL.depth, GOAL.mouth);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(gx, PITCH_CY - GOAL.mouth / 2 + (i * GOAL.mouth) / 4);
      ctx.lineTo(gx + GOAL.depth, PITCH_CY - GOAL.mouth / 2 + (i * GOAL.mouth) / 4);
      ctx.stroke();
    }
  }
}

// Convert pitch-fraction coordinates (0..1 across the pitch) to canvas px.
export function pitchToCanvas(fx, fy) {
  return [PITCH.x + fx * PITCH.w, PITCH.y + fy * PITCH.h];
}
