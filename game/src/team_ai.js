// team_ai.js — both teams' brains: positioning, pressing, the line, the keeper.
// One job: opponents who press as a STATE with a cost, not ball-chasers.
// The team in possession spreads into its shape; the team out of possession
// holds a line, the nearest man presses, and the keeper guards his line.
import { moveToward, nearestTo } from './player.js';
import { drain, recover, speedFactor } from './stamina.js';
import { PITCH, PITCH_CX, PITCH_CY } from './pitch.js';
import { kickBall } from './ball.js';
import { crowdEvent } from './crowd.js';

const PRESS_RANGE = 170; // px: inside this, the nearest defender presses
const PRESS_WIN_DIST = 15; // px: this close, the press wins the ball

export function updateAI(state, dt) {
  const ball = state.ball;
  const owner = ball.owner ? state.players.find((p) => p.id === ball.owner) : null;
  const ballTeam = owner ? owner.team : null;
  const ballX = ball.x, ballY = ball.y;
  // No pressing straight off a restart: the kicking team gets a yard.
  if (state.pressGraceT > 0) state.pressGraceT -= dt;

  for (const p of state.players) {
    if (p.id === state.selectedId) continue; // human-controlled
    if (owner && p.id === owner.id) {
      // The AI carrier dribbles at the goal, passes under pressure, shoots close.
      aiCarrier(state, p, dt, ball);
      continue;
    }
    // The intended receiver runs to meet a pass in flight.
    if (state.pendingReceiver === p.id && !ball.owner) {
      moveToward(p, ball.x, ball.y, dt, true);
      p.pressing = false;
      continue;
    }
    const myTeam = p.team;
    const hasBall = ballTeam === myTeam;

    if (p.role === 'GK') {
      keeperMove(state, p, dt);
      continue;
    }

    if (hasBall) {
      // Teammates of the carrier: hold shape, drift toward the ball's lane.
      const shiftX = (ballX - PITCH_CX) * 0.22;
      const shiftY = (ballY - PITCH_CY) * 0.18;
      const tx = clampX(p.homeX + shiftX);
      const ty = clampY(p.homeY + shiftY);
      moveToward(p, tx, ty, dt);
      recover(p, dt);
      p.pressing = false;
    } else {
      // Out of possession: the nearest outfield man presses; the rest hold.
      // The human-selected man never counts here — a teammate must press
      // when the human is the nearest man, or nobody ever presses back.
      const nearest = nearestTo(
        state.players.filter((q) => q.id !== state.selectedId),
        ballX, ballY, myTeam,
      );
      const isPresser = nearest && nearest.id === p.id && p.role !== 'GK';
      const dist = Math.hypot(p.x - ballX, p.y - ballY);
      const grace = (state.pressGraceT ?? 0) > 0;
      if (isPresser && dist < PRESS_RANGE && !grace && p.stamina > 25) {
        p.pressing = true;
        p.pressTime += dt;
        // Close the gap fast, then hold the press at the carrier's pace —
        // the presser must earn the ball, not sprint it down from kickoff.
        // A sprinting carrier is harder to rob.
        moveToward(p, ballX, ballY, dt, dist > 45);
        drain(p, dt, 'press');
        const carrierSpeed = owner ? Math.hypot(owner.vx, owner.vy) : 0;
        const winTime = carrierSpeed > 200 ? 1.2 : 0.6;
        // The press wins the ball when it gets tight and stays tight.
        if (dist < PRESS_WIN_DIST && p.pressTime > winTime && ball.owner) {
          winBall(state, p, owner);
        }
      } else {
        p.pressing = false;
        p.pressTime = 0;
        // Hold the defensive line, shifted toward the ball.
        const lineX = p.homeX + (ballX - PITCH_CX) * 0.3;
        const lineY = p.homeY + (ballY - PITCH_CY) * 0.25;
        moveToward(p, clampX(lineX), clampY(lineY), dt);
        recover(p, dt);
      }
    }
  }
}

// The AI ball carrier: dribble toward the goal the team attacks, pass when a
// defender gets tight, shoot when close. The ball stays at his feet.
function aiCarrier(state, carrier, dt, ball) {
  const attackingRight = carrier.team === 'MER';
  const goalX = attackingRight ? PITCH.x + PITCH.w : PITCH.x;
  const distGoal = Math.hypot(goalX - carrier.x, PITCH_CY - carrier.y);
  // Weave slightly so the run is not a straight line. The carrier dribbles
  // a touch slower than a presser closing in, so the press can catch him.
  const weave = Math.sin((state.clock + carrier.num * 7) * 0.7) * 40;
  moveToward(carrier, goalX + (attackingRight ? -30 : 30), PITCH_CY + weave, dt * 0.85, false);
  drain(carrier, dt, 'dribble');
  const dirX = attackingRight ? 1 : -1;
  ball.x = carrier.x + dirX * 16;
  ball.y = carrier.y;
  carrier.decideT = (carrier.decideT ?? 0.6) - dt;
  if (carrier.decideT > 0) return;
  carrier.decideT = 0.9;
  const nearestFoe = nearestTo(state.players, carrier.x, carrier.y, carrier.team === 'MER' ? 'NTH' : 'MER');
  const foeDist = nearestFoe ? Math.hypot(nearestFoe.x - carrier.x, nearestFoe.y - carrier.y) : 999;
  if (distGoal < 240) {
    // Shoot at the far corner.
    const targetY = carrier.y < PITCH_CY ? PITCH_CY + 42 : PITCH_CY - 42;
    kickBall(ball, goalX + dirX * 10, targetY, 0.65, 0.6);
    ball.lastKicker = carrier.id;
    state.shotInFlight = { shooter: carrier.id, team: carrier.team, power: 0.65, targetY, resolved: false };
    state.stats.shots[carrier.team].total += 1;
    crowdEvent(state.crowd, 'shot');
    carrier.hasBall = false;
  } else if (foeDist < 60) {
    // Under pressure: pass to the teammate furthest upfield.
    let best = null, bestX = attackingRight ? -Infinity : Infinity;
    for (const p of state.players) {
      if (p.team !== carrier.team || p.id === carrier.id) continue;
      if (attackingRight ? p.x > bestX : p.x < bestX) { bestX = p.x; best = p; }
    }
    if (best) {
      kickBall(ball, best.x, best.y, 0.6, 0.1);
      ball.lastKicker = carrier.id;
      state.pendingReceiver = best.id;
      state.stats.passes[carrier.team].att += 1;
      carrier.hasBall = false;
    }
  }
}

// The keeper: stays on his line, shuffles with the ball, dives at shots.
function keeperMove(state, keeper, dt) {
  const ball = state.ball;
  const myGoalX = keeper.team === 'MER' ? PITCH.x : PITCH.x + PITCH.w;
  const dir = keeper.team === 'MER' ? 1 : -1;
  if (state.shotInFlight && !state.shotInFlight.resolved) {
    // Dive toward the shot's target height on the line.
    const targetY = state.shotInFlight.targetY;
    const diveSpeed = 400 * speedFactor(keeper);
    keeper.y += Math.sign(targetY - keeper.y) * Math.min(Math.abs(targetY - keeper.y), diveSpeed * dt);
    keeper.x = myGoalX + dir * 14;
    return;
  }
  // Shuffle along the line with the ball's height.
  const targetY = PITCH_CY + (ball.y - PITCH_CY) * 0.28;
  keeper.y += (targetY - keeper.y) * Math.min(1, dt * 3);
  keeper.x = myGoalX + dir * 12;
  recover(keeper, dt);
}

// A press (or a tackle) wins the ball: possession flips, stats note it.
export function winBall(state, winner, loser) {
  state.ball.owner = winner.id;
  state.ball.x = winner.x;
  state.ball.y = winner.y;
  state.ball.vx = 0;
  state.ball.vy = 0;
  state.ball.vz = 0;
  state.ball.z = 0;
  state.ball.trail = [];
  state.pendingReceiver = null;
  if (loser) loser.hasBall = false;
  winner.hasBall = true;
  state.stats.tackles[winner.team] = (state.stats.tackles[winner.team] || 0) + 1;
  state.selectedId = state.humanTeam === winner.team ? winner.id : state.selectedId;
  // The human's team just lost the ball: re-select the nearest man to it.
  if (state.humanTeam === loser?.team) {
    const near = nearestTo(state.players, state.ball.x, state.ball.y, state.humanTeam);
    if (near) state.selectedId = near.id;
  }
}

function clampX(x) {
  return Math.max(PITCH.x + 14, Math.min(PITCH.x + PITCH.w - 14, x));
}
function clampY(y) {
  return Math.max(PITCH.y + 14, Math.min(PITCH.y + PITCH.h - 14, y));
}
