// ball.js — the ball: physics, elevation, shadow, trail.
// One job: a ball that reads at speed. It rises (shadow separates from the
// ball, height readout appears) and leaves a trail when it travels fast.
import { PITCH, GOAL, PITCH_CY } from './pitch.js';

export const BALL_R = 8;

export function createBall(x, y) {
  return {
    x, y, z: 0,
    vx: 0, vy: 0, vz: 0,
    owner: null, // player id, or null while loose
    trail: [], // recent {x, y} for the motion trail
    lastKicker: null,
  };
}

export function kickBall(ball, tx, ty, power, height = 0) {
  const dx = tx - ball.x, dy = ty - ball.y;
  const d = Math.max(1, Math.hypot(dx, dy));
  const speed = 260 + power * 620; // px/s
  ball.vx = (dx / d) * speed;
  ball.vy = (dy / d) * speed;
  ball.vz = height * (140 + power * 260);
  ball.owner = null;
  ball.z = Math.max(ball.z, 0.01);
}

export function updateBall(ball, dt) {
  if (ball.owner) return; // glued to the carrier's feet while dribbling
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.z += ball.vz * dt;
  ball.vz -= 520 * dt; // gravity
  if (ball.z <= 0) {
    ball.z = 0;
    ball.vz = Math.abs(ball.vz) > 60 ? -ball.vz * 0.35 : 0; // small bounce
  }
  // Ground friction; air drag is lighter so a rising ball keeps travelling.
  const drag = ball.z > 0 ? 0.35 : 1.4;
  const decay = Math.max(0, 1 - drag * dt);
  ball.vx *= decay;
  ball.vy *= decay;
  if (Math.hypot(ball.vx, ball.vy) < 8 && ball.z === 0) {
    ball.vx = 0;
    ball.vy = 0;
  }
  // Trail beads while moving fast.
  ball.trail.push({ x: ball.x, y: ball.y });
  if (ball.trail.length > 14) ball.trail.shift();
  if (Math.hypot(ball.vx, ball.vy) < 120) ball.trail.shift();
}

// True when the ball has crossed a goal line inside the mouth.
export function crossedGoalLine(ball) {
  const inMouth = ball.y > PITCH_CY - GOAL.mouth / 2 && ball.y < PITCH_CY + GOAL.mouth / 2;
  if (!inMouth) return null;
  if (ball.x < PITCH.x - 2) return 'NTH'; // MER attacks right: left goal is NTH's
  if (ball.x > PITCH.x + PITCH.w + 2) return 'MER';
  return null;
}

// True when the ball left the pitch anywhere except through a goal mouth.
export function outOfPlay(ball) {
  if (ball.x < PITCH.x || ball.x > PITCH.x + PITCH.w) {
    const inMouth = ball.y > PITCH_CY - GOAL.mouth / 2 && ball.y < PITCH_CY + GOAL.mouth / 2;
    if (inMouth) return null; // goals are decided by crossedGoalLine
    return 'goal-line';
  }
  if (ball.y < PITCH.y || ball.y > PITCH.y + PITCH.h) return 'touchline';
  return null;
}

export function drawBall(ctx, ball) {
  // Ground shadow: always at the ball's ground position, even when it rises.
  const shadowScale = Math.max(0.45, 1 - ball.z / 220);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y, BALL_R * shadowScale + 2, (BALL_R * shadowScale + 2) * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
  // Motion trail (only when travelling).
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > 160) {
    for (let i = 0; i < ball.trail.length; i++) {
      const t = ball.trail[i];
      ctx.fillStyle = `rgba(255,255,255,${0.12 + (i / ball.trail.length) * 0.35})`;
      ctx.beginPath();
      ctx.arc(t.x, t.y, BALL_R * (0.45 + (i / ball.trail.length) * 0.55), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // The ball itself, lifted off its shadow by its height.
  const by = ball.y - ball.z * 0.55;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ball.x, by, BALL_R, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1d2f45';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Dark patches so it reads as a ball, not a white dot.
  ctx.fillStyle = '#1d2f45';
  ctx.beginPath();
  ctx.arc(ball.x - 2, by - 1, 1.8, 0, Math.PI * 2);
  ctx.arc(ball.x + 2.5, by + 2, 1.5, 0, Math.PI * 2);
  ctx.arc(ball.x + 1, by - 3, 1.2, 0, Math.PI * 2);
  ctx.fill();
  // Height readout while it is up in the air.
  if (ball.z > 12) {
    const h = (ball.z / 24).toFixed(1);
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = 'rgba(0,0,0,0.85)';
    ctx.lineWidth = 3;
    ctx.strokeText(`H ${h}m`, ball.x + 10, by - 8);
    ctx.fillText(`H ${h}m`, ball.x + 10, by - 8);
  }
}
