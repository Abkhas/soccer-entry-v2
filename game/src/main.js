// main.js — boot, game loop, wiring only.
// One job: own the frame. Live play runs the match engine; ?shot=cover|press|
// proof|fulltime renders one deterministic staged state (the screenshots).
// ?fast=1 runs the match clock 40x faster (playtest shortcut to full time).
import { W, H, PITCH, drawSkyline, drawStands, drawPitch, drawFloodlights } from './pitch.js';
import { createBall, updateBall, drawBall, crossedGoalLine, outOfPlay } from './ball.js';
import { buildTeam, applyFormation, substitute, ROSTERS, FORMATIONS } from './formation.js';
import { drawPlayer, moveToward, clampToPitch, nearestTo } from './player.js';
import { updateAI, winBall } from './team_ai.js';
import { startPassCharge, updatePassCharge, releasePass, receivePass, drawPassLane } from './passing.js';
import { startShotCharge, updateShotCharge, releaseShot, keeperSaveChance, drawShotMeter } from './shooting.js';
import { drain, recover } from './stamina.js';
import { createCrowd, crowdEvent, updateCrowd, drawCrowdMeter, drawGoalBanner, drawConfetti, drawFlashes } from './crowd.js';
import { drawScoreboard, drawStaminaStrip, drawControls, drawFormationTag, drawScorers } from './scoreboard.js';
import { createStats, drawProofPanel } from './stats.js';
import { createAudio, unlockAudio, setCrowdLevel, playWhistle, playKick, playCheer } from './audio.js';
import { createInput, moveVector } from './input.js';
import { stagedState } from './staged.js';
import { advanceClock } from './match_clock.js';

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const fastMode = params.get('fast') === '1';
const CLOCK_RATE = fastMode ? 600 : 15;

const canvas = document.getElementById('game');
canvas.width = W;
canvas.height = H;
const ctx = canvas.getContext('2d');

const audio = createAudio();
const input = createInput(canvas);
let state = null;
let staged = false;

function createLiveState() {
  const players = [
    ...buildTeam('MER', '4-3-3', true),
    ...buildTeam('NTH', '4-4-2', false),
  ];
  const ball = createBall(640, 360);
  const marlow = players.find((p) => p.id === 'MER10');
  ball.owner = 'MER10';
  marlow.hasBall = true;
  return {
    phase: 'kickoff',
    clock: 0,
    score: { MER: 0, NTH: 0 },
    scorers: [],
    players,
    ball,
    crowd: createCrowd(),
    stats: createStats(),
    formation: { MER: '4-3-3', NTH: '4-4-2' },
    teamStamina: { MER: 88, NTH: 87 },
    selectedId: 'MER10',
    humanTeam: 'MER',
    passCharging: false,
    passCharge: 0,
    passReceiver: null,
    shotCharging: false,
    shotCharge: 0,
    shotInFlight: null,
    pendingReceiver: null,
    staminaStrip: [
      { id: 'MER8', label: 'ALDERTON' },
      { id: 'MER10', label: 'MARLOW' },
      { id: 'MER7', label: 'KESTREL' },
      { id: 'NTH6', label: 'VOSS' },
    ],
    staminaNumbers: [],
    message: 'KICK-OFF — MERIDIAN',
    setPiece: null,
    goalT: 0,
    halftimeShown: false,
    phaseT: 1.6,
    pressGraceT: 1.5, // no pressing straight off the kick-off
    facing: { x: 1, y: 0 },
  };
}

function teamStaminaAvg(players, team) {
  const list = players.filter((p) => p.team === team);
  return list.reduce((s, p) => s + p.stamina, 0) / list.length;
}

// ---------------- render ----------------
function render(s) {
  drawSkyline(ctx);
  drawStands(ctx);
  drawPitch(ctx);
  drawFloodlights(ctx);

  // Players, then the ball on top.
  for (const p of s.players) {
    drawPlayer(ctx, p, {
      selected: s.phase === 'play' && p.id === s.selectedId && p.team === s.humanTeam,
      pressing: p.pressing,
      showStamina: true,
      showStaminaNumber: s.staminaNumbers.includes(p.id),
      down: p.down,
    });
  }
  drawBall(ctx, s.ball);
  drawPassLane(ctx, s);
  drawShotMeter(ctx, s);

  if (s.phase === 'proof') {
    drawProofPanel(ctx, s);
    return; // the panel IS the frame; no HUD over it
  }

  // HUD: crowd meter (top of the right stand, clear of the keeper and goal),
  // stamina strip (left stand), scoreboard.
  drawCrowdMeter(ctx, s.crowd, 1104, 106, 162);
  drawStaminaStrip(ctx, s);
  drawScoreboard(ctx, s);
  drawControls(ctx);
  drawFormationTag(ctx, s);
  drawConfetti(ctx, s.crowd);
  drawFlashes(ctx, s.crowd, 7);
  drawGoalBanner(ctx, s.crowd);

  // Phase banners.
  if (s.phase === 'kickoff' && s.message) banner(s.message, 'MERIDIAN kick off — first to the ball wins the Cup.');
  if (s.phase === 'goal' && s.message) banner(s.message, s.messageSub || '');
  if (s.phase === 'setpiece' && s.setPiece) banner(s.setPiece, 'Aim with the mouse, SPACE to play it in.');
  if (s.phase === 'halftime') halftimePanel(s);
  if (s.phase === 'fulltime') {
    banner('FULL TIME', `MERIDIAN ${s.score.MER} – ${s.score.NTH} NORTHGATE — THE LANTERN CUP IS MERIDIAN'S`);
    drawScorers(ctx, s);
  }
  if (s.paused) banner('PAUSED', 'Press P to resume.');
}

function banner(title, sub) {
  ctx.fillStyle = 'rgba(10,20,32,0.82)';
  ctx.fillRect(380, 316, 520, 76);
  ctx.strokeStyle = '#f7b731';
  ctx.lineWidth = 2;
  ctx.strokeRect(381, 317, 518, 74);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f7b731';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText(title, 640, 352);
  if (sub) {
    ctx.fillStyle = '#ffffff';
    ctx.font = '13px sans-serif';
    ctx.fillText(sub, 640, 376);
  }
}

function halftimePanel(s) {
  ctx.fillStyle = 'rgba(6,14,24,0.86)';
  ctx.fillRect(0, 30, 1280, 622);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f7b731';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText('HALF TIME', 640, 130);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(`MERIDIAN ${s.score.MER} – ${s.score.NTH} NORTHGATE`, 640, 168);
  ctx.font = '15px sans-serif';
  ctx.fillStyle = '#cfe0ee';
  ctx.fillText('The legs get a breather — stamina +26 across the team. Pick a shape for the second half:', 640, 206);
  Object.keys(FORMATIONS).forEach((key, i) => {
    const y = 240 + i * 52;
    const chosen = s.formation.MER === key;
    ctx.fillStyle = chosen ? '#f7b731' : '#22384e';
    ctx.fillRect(440, y, 400, 42);
    ctx.strokeStyle = chosen ? '#ffffff' : 'rgba(255,255,255,0.25)';
    ctx.lineWidth = chosen ? 2 : 1;
    ctx.strokeRect(440.5, y + 0.5, 399, 41);
    ctx.fillStyle = chosen ? '#1d2f45' : '#cfe0ee';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText(`${i + 1} — ${FORMATIONS[key].label}${chosen ? '  (IN USE)' : ''}`, 640, y + 27);
  });
  ctx.fillStyle = '#cfe0ee';
  ctx.font = '14px sans-serif';
  ctx.fillText('Subs on the bench: DUNN 14 · IBARRA 15 · QUILL 16 — fresh legs at 100 stamina.', 640, 430);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('Press 1 / 2 / 3 to change shape, U to sub the most tired man, ENTER to start the second half.', 640, 470);
}

// ---------------- live update ----------------
function goalScored(s, scoringTeam) {
  const shooter = s.ball.lastKicker ? s.players.find((p) => p.id === s.ball.lastKicker) : null;
  const minute = Math.floor(s.clock / 60) + 1;
  s.score[scoringTeam] += 1;
  if (shooter) s.scorers.push({ team: scoringTeam, name: shooter.name, minute });
  if (s.shotInFlight) {
    s.stats.shots[scoringTeam].onTarget += 1;
    s.stats.shotMap.push({ fx: (s.ball.x - PITCH.x) / PITCH.w, fy: (s.ball.y - PITCH.y) / PITCH.h, team: scoringTeam, goal: true });
  }
  s.shotInFlight = null;
  s.kickoffTeam = scoringTeam === 'MER' ? 'NTH' : 'MER'; // conceding team kicks off
  crowdEvent(s.crowd, 'goal');
  playCheer(audio);
  playWhistle(audio);
  s.phase = 'goal';
  s.goalT = 3;
  s.message = 'GOAL!';
  s.messageSub = shooter ? `${ROSTERS[scoringTeam].name} — ${shooter.name} ${minute}'` : '';
  s.ball.vx = 0; s.ball.vy = 0; s.ball.vz = 0;
}

function restartKickoff(s, kickingTeam) {
  // Everyone back to their shape; the conceding team kicks off.
  for (const p of s.players) {
    p.x = p.homeX; p.y = p.homeY;
    p.pressing = false; p.pressTime = 0; p.hasBall = false; p.down = false;
  }
  const taker = s.players.find((p) => p.team === kickingTeam && p.num === 10) || s.players.find((p) => p.team === kickingTeam && p.role === 'MF');
  // The taker stands at the ball on the centre spot.
  taker.x = 640;
  taker.y = 360;
  s.ball.x = 640; s.ball.y = 360; s.ball.z = 0;
  s.ball.vx = 0; s.ball.vy = 0; s.ball.vz = 0;
  s.ball.owner = taker.id;
  s.ball.trail = [];
  taker.hasBall = true;
  s.selectedId = kickingTeam === s.humanTeam ? taker.id : s.selectedId;
  s.shotInFlight = null;
  s.pendingReceiver = null;
  s.phase = 'kickoff';
  s.phaseT = 1.6;
  s.pressGraceT = 1.5;
  s.message = 'KICK-OFF';
}

function restartSetPiece(s, label, team, x, y) {
  s.ball.x = x; s.ball.y = y; s.ball.z = 0;
  s.ball.vx = 0; s.ball.vy = 0; s.ball.vz = 0;
  s.ball.owner = null;
  s.ball.trail = [];
  const taker = nearestTo(s.players, x, y, team);
  s.setPiece = label;
  s.setPieceTaker = taker ? taker.id : null;
  s.phase = 'setpiece';
  s.phaseT = 1.4;
  s.shotInFlight = null;
  s.pendingReceiver = null;
}

function updateLive(s, dt) {
  // One-shot keys.
  if (input.pressed.has('pause')) s.paused = !s.paused;
  if (input.pressed.has('restart') && s.phase === 'fulltime') {
    state = createLiveState();
    return;
  }
  if (s.paused) { input.pressed.clear(); return; }

  if (s.phase === 'halftime') {
    const keys = ['form1', 'form2', 'form3'];
    const shapes = Object.keys(FORMATIONS);
    keys.forEach((k, i) => {
      if (input.pressed.has(k)) {
        applyFormation(s.players.filter((p) => p.team === 'MER'), shapes[i], true);
        s.formation.MER = shapes[i];
      }
    });
    if (input.pressed.has('confirm')) {
      for (const p of s.players) recover(p, 1, true);
      s.teamStamina = { MER: teamStaminaAvg(s.players, 'MER'), NTH: teamStaminaAvg(s.players, 'NTH') };
      restartKickoff(s, 'NTH');
      playWhistle(audio);
    }
    if (input.pressed.has('sub')) {
      // Bring on a fresh sub for the most tired MERIDIAN outfielder.
      const tired = [...s.players]
        .filter((p) => p.team === 'MER' && p.role !== 'GK')
        .sort((a, b) => a.stamina - b.stamina)[0];
      const sub = ROSTERS.MER.subs.find((sb) => !s.players.some((p) => p.num === sb.num && p.team === 'MER'));
      if (tired && sub) {
        const done = substitute(s.players, 'MER', tired.num, sub);
        if (done) s.message = `${done.out} OFF — ${done.in} ON (100 ST)`;
      }
    }
    input.pressed.clear();
    updateCrowd(s.crowd, dt, false);
    return;
  }

  if (s.phase === 'kickoff' || s.phase === 'setpiece') {
    s.phaseT -= dt;
    if (s.phaseT <= 0) {
      if (s.phase === 'setpiece' && s.setPieceTaker) {
        const taker = s.players.find((p) => p.id === s.setPieceTaker);
        if (taker) {
          // The taker stands at the ball to play the restart.
          taker.x = s.ball.x;
          taker.y = s.ball.y;
          s.ball.owner = taker.id;
          taker.hasBall = true;
          if (taker.team === s.humanTeam) s.selectedId = taker.id;
        }
        s.setPiece = null;
      }
      s.phase = 'play';
      s.message = null;
    }
    updateCrowd(s.crowd, dt, false);
    input.pressed.clear();
    return;
  }

  if (s.phase === 'goal') {
    s.goalT -= dt;
    updateCrowd(s.crowd, dt, false);
    if (s.goalT <= 0) {
      restartKickoff(s, s.kickoffTeam || 'NTH');
    }
    input.pressed.clear();
    return;
  }

  if (s.phase === 'fulltime') {
    updateCrowd(s.crowd, dt, false);
    input.pressed.clear();
    return;
  }

  // --- phase: play ---
  const clockEvent = advanceClock(s, dt, CLOCK_RATE);
  if (clockEvent === 'halftime') {
    playWhistle(audio, true);
    input.pressed.clear();
    return;
  }
  if (clockEvent === 'fulltime') {
    playWhistle(audio, true);
    crowdEvent(s.crowd, 'goal');
    s.teamStamina = { MER: teamStaminaAvg(s.players, 'MER'), NTH: teamStaminaAvg(s.players, 'NTH') };
    input.pressed.clear();
    return;
  }

  // Possession accrues to the ball owner's team.
  const owner = s.ball.owner ? s.players.find((p) => p.id === s.ball.owner) : null;
  if (owner) s.stats.possession[owner.team] += dt;

  // --- human control ---
  const selected = s.players.find((p) => p.id === s.selectedId);
  if (selected && selected.team === s.humanTeam) {
    const mv = moveVector(input);
    const carrying = s.ball.owner === selected.id;
    const foeOwner = s.ball.owner && s.ball.owner !== selected.id
      ? s.players.find((p) => p.id === s.ball.owner)
      : null;
    // SHIFT is contextual: sprint with the ball, PRESS without it. Holding
    // Shift with no keys steers the selected man onto the ball carrier;
    // staying tight wins it back — pressing costs stamina, like the AI's.
    const wantPress = input.keys.has('sprint') && !carrying && foeOwner && foeOwner.team !== s.humanTeam;
    if (wantPress) {
      const dist = Math.hypot(foeOwner.x - selected.x, foeOwner.y - selected.y);
      if (mv.x === 0 && mv.y === 0) {
        moveToward(selected, foeOwner.x, foeOwner.y, dt, true);
      } else {
        moveToward(selected, selected.x + mv.x * 60, selected.y + mv.y * 60, dt, true);
      }
      clampToPitch(selected, PITCH);
      drain(selected, dt, 'press');
      selected.pressing = true;
      selected.pressTime = (selected.pressTime || 0) + dt;
      if (dist < 16 && selected.pressTime > 0.5 && selected.stamina > 5) {
        winBall(s, selected, foeOwner);
        selected.pressing = false;
        selected.pressTime = 0;
      }
    } else if (mv.x !== 0 || mv.y !== 0) {
      selected.pressing = false;
      selected.pressTime = 0;
      s.facing = mv;
      const sprint = input.keys.has('sprint') && selected.stamina > 5;
      moveToward(selected, selected.x + mv.x * 60, selected.y + mv.y * 60, dt, sprint);
      clampToPitch(selected, PITCH);
      if (sprint) drain(selected, dt, 'sprint');
      else if (selected.hasBall) drain(selected, dt, 'dribble');
    } else {
      selected.pressing = false;
      selected.pressTime = 0;
      recover(selected, dt);
    }
    // Ball follows the carrier's feet (offset so it peeks out from the disc).
    if (s.ball.owner === selected.id) {
      s.ball.x = selected.x + s.facing.x * 16;
      s.ball.y = selected.y + s.facing.y * 16;
    }
    // Pass charge: hold Space, release to pass toward the mouse. Only the
    // ball owner can start a charge — never the AI carrier's pass.
    if (input.pressed.has('pass') && s.ball.owner === selected.id) startPassCharge(s);
    if (s.passCharging) {
      updatePassCharge(s, dt);
      const aimX = input.mouse.x, aimY = input.mouse.y;
      // Receiver preview: nearest teammate to the aim point.
      const carrier = selected;
      let best = null, bestScore = Infinity;
      for (const p of s.players) {
        if (p.team !== carrier.team || p.id === carrier.id) continue;
        const score = Math.hypot(p.x - aimX, p.y - aimY) + Math.hypot(p.x - carrier.x, p.y - carrier.y) * 0.25;
        if (score < bestScore) { bestScore = score; best = p; }
      }
      s.passReceiver = best;
      if (!input.keys.has('pass')) {
        const recv = releasePass(s, aimX, aimY);
        if (recv) {
          playKick(audio, 0.5);
          s.selectedId = recv.id;
        }
      }
    }
    // Shot charge: hold X, release to shoot toward the mouse height.
    if (input.pressed.has('shoot') && s.ball.owner === selected.id) startShotCharge(s);
    if (s.shotCharging) {
      updateShotCharge(s, dt);
      if (!input.keys.has('shoot')) {
        const shot = releaseShot(s, input.mouse.y);
        if (shot) {
          playKick(audio, shot.power);
          crowdEvent(s.crowd, 'shot');
        }
      }
    }
    // Switch player to the teammate nearest the ball.
    if (input.pressed.has('switch')) {
      const near = nearestTo(s.players, s.ball.x, s.ball.y, s.humanTeam);
      if (near && near.id !== s.selectedId) s.selectedId = near.id;
    }
    // Click: pass toward the click point.
    if (input.clicked) {
      const c = input.clicked;
      input.clicked = null;
      if (s.ball.owner === selected.id && !s.passCharging) {
        startPassCharge(s);
        s.passCharge = 0.5;
        const recv = releasePass(s, c.x, c.y);
        if (recv) {
          playKick(audio, 0.5);
          s.selectedId = recv.id;
        }
      }
    }
  }

  // --- AI, ball, and the match ---
  updateAI(s, dt);
  updateBall(s.ball, dt);

  // Ball pickup: a loose ball near a player is theirs. The intended receiver
  // can take a pass at full speed and from further out (he runs to meet it);
  // anyone else must wait for it to slow.
  if (!s.ball.owner && s.ball.z < 8) {
    const near = nearestTo(s.players, s.ball.x, s.ball.y);
    const ballSpeed = Math.hypot(s.ball.vx, s.ball.vy);
    const isReceiver = near && near.id === s.pendingReceiver;
    const radius = isReceiver ? 30 : 14;
    if (near && Math.hypot(near.x - s.ball.x, near.y - s.ball.y) < radius &&
        (ballSpeed < 260 || isReceiver)) {
      if (s.pendingReceiver) receivePass(s, near);
      else {
        s.ball.owner = near.id;
        near.hasBall = true;
        s.ball.vx = 0; s.ball.vy = 0; s.ball.vz = 0; s.ball.z = 0;
        if (near.team === s.humanTeam) s.selectedId = near.id;
      }
    }
  }

  // Keeper save: a shot in flight near the keeper gets ONE save roll — the
  // keeper is beaten or he isn't; rolling every frame would save everything.
  if (s.shotInFlight && !s.shotInFlight.resolved) {
    const keeperTeam = s.shotInFlight.team === 'MER' ? 'NTH' : 'MER';
    const keeper = s.players.find((p) => p.team === keeperTeam && p.role === 'GK');
    const goalX = s.shotInFlight.team === 'MER' ? PITCH.x + PITCH.w : PITCH.x;
    const nearGoal = Math.abs(s.ball.x - goalX) < 90;
    const nearKeeper = keeper && Math.hypot(keeper.x - s.ball.x, keeper.y - s.ball.y) < 65;
    if (nearGoal && nearKeeper && !s.shotInFlight.saveDecided) {
      s.shotInFlight.saveDecided = true;
      const chance = keeperSaveChance(s.shotInFlight.power, keeper.stamina);
      if (Math.random() < chance) {
        // Parried wide.
        s.ball.vx = -s.ball.vx * 0.35;
        s.ball.vy = (Math.random() - 0.5) * 420;
        s.ball.vz = 60;
        s.shotInFlight.resolved = true;
        s.stats.shots[s.shotInFlight.team].onTarget += 1;
        s.stats.shotMap.push({ fx: (s.ball.x - PITCH.x) / PITCH.w, fy: (s.ball.y - PITCH.y) / PITCH.h, team: s.shotInFlight.team, goal: false });
        crowdEvent(s.crowd, 'save');
      }
    }
    // A shot that dies without crossing the line is a miss, not a goal.
    if (Math.hypot(s.ball.vx, s.ball.vy) < 20 && s.ball.z === 0 && !s.ball.owner) {
      s.shotInFlight.resolved = true;
      s.stats.shotMap.push({ fx: (s.ball.x - PITCH.x) / PITCH.w, fy: (s.ball.y - PITCH.y) / PITCH.h, team: s.shotInFlight.team, goal: false });
    }
  }

  // Goals and restarts.
  const goalTeam = crossedGoalLine(s.ball);
  if (goalTeam) {
    goalScored(s, goalTeam);
  } else {
    const out = outOfPlay(s.ball);
    if (out === 'touchline') {
      const lastTeam = s.ball.lastKicker ? s.players.find((p) => p.id === s.ball.lastKicker)?.team : 'MER';
      const team = lastTeam === 'MER' ? 'NTH' : 'MER';
      restartSetPiece(s, 'THROW-IN', team, s.ball.x < PITCH.x + PITCH.w / 2 ? PITCH.x + 4 : PITCH.x + PITCH.w - 4, Math.max(PITCH.y + 6, Math.min(PITCH.y + PITCH.h - 6, s.ball.y)));
    } else if (out === 'goal-line') {
      const attackingRight = s.ball.x > PITCH.x + PITCH.w / 2;
      const lastTeam = s.ball.lastKicker ? s.players.find((p) => p.id === s.ball.lastKicker)?.team : 'MER';
      if ((attackingRight && lastTeam === 'MER') || (!attackingRight && lastTeam === 'NTH')) {
        // Attacker put it out: goal kick for the defenders.
        const def = attackingRight ? 'NTH' : 'MER';
        restartSetPiece(s, 'GOAL KICK', def, attackingRight ? PITCH.x + PITCH.w - 90 : PITCH.x + 90, 360);
      } else {
        // Defender put it out: corner for the attackers.
        const att = attackingRight ? 'MER' : 'NTH';
        restartSetPiece(s, 'CORNER', att, attackingRight ? PITCH.x + PITCH.w - 8 : PITCH.x + 8, s.ball.y < 360 ? PITCH.y + 8 : PITCH.y + PITCH.h - 8);
      }
    }
  }

  // Ball carrier housekeeping: only one player has the ball.
  for (const p of s.players) p.hasBall = s.ball.owner === p.id;
  s.teamStamina = { MER: teamStaminaAvg(s.players, 'MER'), NTH: teamStaminaAvg(s.players, 'NTH') };
  updateCrowd(s.crowd, dt, true);
  setCrowdLevel(audio, s.crowd.level);
  input.pressed.clear();
}

// ---------------- boot ----------------
// Debug hook for the local playtest driver (read-only state inspection).
window.__lantern = { getState: () => state, get staged() { return staged; } };

if (shotName) {
  state = stagedState(shotName);
  staged = true;
  if (!state) {
    document.body.innerHTML = `<p style="color:#fff;font:16px sans-serif">Unknown shot: ${shotName}</p>`;
  } else {
    render(state);
    // Staged frames are static: render once, no loop, no clock.
    document.title = `Lantern Cup — ${shotName}`;
  }
} else {
  state = createLiveState();
  let last = performance.now();
  const loop = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    updateLive(state, dt);
    render(state);
    requestAnimationFrame(loop);
  };
  // First gesture unlocks audio (browsers block it before one).
  window.addEventListener('pointerdown', () => unlockAudio(audio), { once: true });
  window.addEventListener('keydown', () => unlockAudio(audio), { once: true });
  playWhistle(audio);
  requestAnimationFrame(loop);
}
