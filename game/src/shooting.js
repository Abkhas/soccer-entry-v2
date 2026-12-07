// shooting.js — charged shooting: hold to power, release to shoot.
// One job: a shot that rises. Power sets speed and elevation; the keeper
// reacts, and hard shots beat him more often than weak ones.
import { kickBall } from './ball.js';
import { PITCH, PITCH_CY, GOAL } from './pitch.js';
import { drawPowerMeter } from './passing.js';

export function startShotCharge(state) {
  if (!state.ball.owner) return;
  state.shotCharge = 0;
  state.shotCharging = true;
}

export function updateShotCharge(state, dt) {
  if (!state.shotCharging) return;
  state.shotCharge = Math.min(1, state.shotCharge + dt * 1.1);
}

// Aim at the far goal: mouse aim picks the height on the goal line, else aim
// at the far corner. Returns the shot; the keeper decides the outcome.
export function releaseShot(state, aimY) {
  if (!state.shotCharging || !state.ball.owner) return null;
  const shooter = state.players.find((p) => p.id === state.ball.owner);
  if (!shooter) {
    state.shotCharging = false;
    state.shotCharge = 0;
    return null;
  }
  const attackingRight = shooter.team === 'MER';
  const goalX = attackingRight ? PITCH.x + PITCH.w + 10 : PITCH.x - 10;
  // Aim point on the goal line: mouse height, or the far corner.
  const farCorner = shooter.y < PITCH_CY ? PITCH_CY + GOAL.mouth / 2 - 18 : PITCH_CY - GOAL.mouth / 2 + 18;
  const targetY = aimY !== null && aimY !== undefined
    ? Math.max(PITCH_CY - GOAL.mouth / 2 + 8, Math.min(PITCH_CY + GOAL.mouth / 2 - 8, aimY))
    : farCorner;
  const power = 0.3 + state.shotCharge * 0.7;
  // Elevation grows with power: a full-power shot rises off the ground.
  const height = 0.15 + state.shotCharge * 0.85;
  kickBall(state.ball, goalX, targetY, power, height);
  state.ball.lastKicker = shooter.id;
  state.shotInFlight = { shooter: shooter.id, team: shooter.team, power, targetY, resolved: false };
  state.stats.shots[shooter.team].total += 1;
  state.shotCharging = false;
  state.shotCharge = 0;
  return { power, targetY };
}

// Keeper reaction: the keeper dives toward the shot line. Hard shots carry
// dive error; weak shots are caught; hot shots are parried wide.
export function keeperSaveChance(power, keeperStamina) {
  // power 0.3..1.0; a full-power shot leaves the keeper ~35% to save.
  const base = 0.95 - power * 0.6;
  const tired = Math.max(0, 80 - keeperStamina) / 100; // tired keeper saves less
  return Math.max(0.08, Math.min(0.9, base - tired * 0.25));
}

export function drawShotMeter(ctx, state) {
  if (!state.shotCharging || !state.ball.owner) return;
  const shooter = state.players.find((p) => p.id === state.ball.owner);
  if (!shooter) return;
  drawPowerMeter(ctx, shooter.x, shooter.y - 34, state.shotCharge, 'SHOT', '#f7b731');
  // Aim arrow toward the goal.
  const attackingRight = shooter.team === 'MER';
  const gx = attackingRight ? PITCH.x + PITCH.w : PITCH.x;
  ctx.save();
  ctx.strokeStyle = 'rgba(247,183,49,0.9)';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 5]);
  ctx.beginPath();
  ctx.moveTo(shooter.x, shooter.y);
  ctx.lineTo(gx, shooter.y + (shooter.y < PITCH_CY ? 40 : -40) * state.shotCharge);
  ctx.stroke();
  ctx.restore();
}
