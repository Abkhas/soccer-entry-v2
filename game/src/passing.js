// passing.js — charged passing: hold to power, release to pass.
// One job: a pass that travels. The lane to the receiver is drawn while the
// pass is charged, and completion is counted for the proof screen.
import { kickBall } from './ball.js';
import { passErrorPx } from './stamina.js';

export function startPassCharge(state) {
  if (!state.ball.owner) return;
  state.passCharge = 0;
  state.passCharging = true;
}

export function updatePassCharge(state, dt) {
  if (!state.passCharging) return;
  state.passCharge = Math.min(1, state.passCharge + dt * 1.4);
}

// Pick the receiver: the teammate nearest the aim point (mouse, or the
// carrier's facing direction when no mouse aim is set).
export function pickReceiver(state, aimX, aimY) {
  const carrier = state.players.find((p) => p.id === state.ball.owner);
  if (!carrier) return null;
  let best = null, bestScore = Infinity;
  for (const p of state.players) {
    if (p.team !== carrier.team || p.id === carrier.id) continue;
    // Prefer teammates near the aim line, then near the aim point.
    const dAim = Math.hypot(p.x - aimX, p.y - aimY);
    const dCarrier = Math.hypot(p.x - carrier.x, p.y - carrier.y);
    const score = dAim + dCarrier * 0.25;
    if (score < bestScore) { bestScore = score; best = p; }
  }
  return best;
}

export function releasePass(state, aimX, aimY) {
  if (!state.passCharging || !state.ball.owner) return null;
  const carrier = state.players.find((p) => p.id === state.ball.owner);
  const receiver = pickReceiver(state, aimX, aimY);
  if (!carrier || !receiver) {
    state.passCharging = false;
    state.passCharge = 0;
    return null;
  }
  const power = 0.25 + state.passCharge * 0.75;
  // A drained passer sprays the ball: error grows as stamina falls.
  const err = passErrorPx(carrier);
  const ex = (Math.random() - 0.5) * 2 * err;
  const ey = (Math.random() - 0.5) * 2 * err;
  // Lead the receiver only slightly: he may stop (or be human-controlled)
  // the moment the pass leaves, so a big lead becomes a miss.
  const tx = receiver.x + receiver.vx * 0.15 + ex;
  const ty = receiver.y + receiver.vy * 0.15 + ey;
  kickBall(state.ball, tx, ty, power, 0.12);
  state.ball.lastKicker = carrier.id;
  state.pendingReceiver = receiver.id;
  state.stats.passes[carrier.team].att += 1;
  state.passCharging = false;
  state.passCharge = 0;
  state.passLane = null;
  return receiver;
}

// Called when the ball arrives at a player: counts completion if it reaches
// the intended receiver, gives them the ball.
export function receivePass(state, player) {
  if (state.pendingReceiver === player.id) {
    state.stats.passes[player.team].comp += 1;
  }
  state.pendingReceiver = null;
  state.ball.owner = player.id;
  state.ball.x = player.x;
  state.ball.y = player.y;
  state.ball.vx = 0;
  state.ball.vy = 0;
  state.ball.vz = 0;
  state.ball.z = 0;
  state.ball.trail = [];
  player.hasBall = true;
}

// Draw the pass lane: a dashed line from carrier to receiver + power meter.
export function drawPassLane(ctx, state) {
  if (!state.passCharging || !state.ball.owner) return;
  const carrier = state.players.find((p) => p.id === state.ball.owner);
  const receiver = state.passReceiver;
  if (!carrier || !receiver) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.moveTo(carrier.x, carrier.y);
  ctx.lineTo(receiver.x, receiver.y);
  ctx.stroke();
  ctx.setLineDash([]);
  // Receiver target ring.
  ctx.strokeStyle = '#37d67a';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(receiver.x, receiver.y, 14, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  drawPowerMeter(ctx, carrier.x, carrier.y - 34, state.passCharge, 'PASS', '#37d67a');
}

// Shared charge meter (pass green, shot amber).
export function drawPowerMeter(ctx, x, y, power, label, color) {
  const w = 64, h = 8;
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(x - w / 2 - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = '#333333';
  ctx.fillRect(x - w / 2, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x - w / 2, y, w * power, h);
  ctx.font = 'bold 9px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = 'rgba(0,0,0,0.85)';
  ctx.lineWidth = 3;
  ctx.strokeText(`${label} ${Math.round(power * 100)}%`, x, y - 5);
  ctx.fillText(`${label} ${Math.round(power * 100)}%`, x, y - 5);
}
