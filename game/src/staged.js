// staged.js — the four deterministic screenshot states.
// One job: one consistent match story, exact numbers, byte-reproducible.
// 08:12 0–0 → 54:37 1–0 → 71:20 1–1 → 90:00 FULL TIME 2–1.
// Scorers: ALDERTON 54' (MER), VOSS 71' (NTH), KESTREL 89' (MER).
// Every number here is hand-set so the HUD, the panels, and the other shots
// agree with each other. Nothing here uses Math.random or the clock.
import { buildTeam } from './formation.js';
import { createBall } from './ball.js';
import { createCrowd } from './crowd.js';
import { createStats } from './stats.js';
import { mulberry32 } from './pitch.js';

function jitterPlayers(players, seed, amount = 18) {
  const rng = mulberry32(seed);
  for (const p of players) {
    if (p.role === 'GK') continue;
    p.x += (rng() - 0.5) * 2 * amount;
    p.y += (rng() - 0.5) * 2 * amount;
    p.homeX = p.x;
    p.homeY = p.y;
  }
}

function baseState(overrides) {
  const state = {
    phase: 'play',
    clock: 0,
    score: { MER: 0, NTH: 0 },
    scorers: [],
    players: [],
    ball: createBall(640, 360),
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
    staminaStrip: [],
    staminaNumbers: [],
    message: null,
    setPiece: null,
    goalT: 0,
    halftimeShown: false,
  };
  return Object.assign(state, overrides);
}

function find(players, id) {
  return players.find((p) => p.id === id);
}

function place(players, id, x, y) {
  const p = find(players, id);
  if (p) {
    p.x = x; p.y = y;
    p.homeX = x; p.homeY = y;
  }
  return p;
}

// Deterministic confetti for the full-time frame (seeded, not Math.random).
function seedConfetti(crowd, seed) {
  const rng = mulberry32(seed);
  const colors = ['#f7b731', '#ffffff', '#1d2f6e', '#37d67a', '#ff6b6b'];
  for (let i = 0; i < 130; i++) {
    crowd.confetti.push({
      x: 190 + rng() * 900,
      y: 92 + rng() * 320,
      vx: (rng() - 0.5) * 40,
      vy: 30 + rng() * 60,
      rot: rng() * Math.PI,
      vr: (rng() - 0.5) * 6,
      life: 2.5 + rng() * 1.5,
      color: colors[i % colors.length],
      size: 3 + rng() * 4,
    });
  }
}

// ---- SHOT 1 — COVER: 08:12, 0–0, 1st half. Ball rising toward the far goal.
function coverState() {
  const players = [
    ...buildTeam('MER', '4-3-3', true, { MER8: 88, MER10: 84, MER7: 92, MER9: 90 }),
    ...buildTeam('NTH', '4-4-2', false, { NTH6: 90, NTH1: 95, NTH9: 89 }),
  ];
  jitterPlayers(players, 8102);
  // The story: KESTREL has just shot; the ball is up in the air, rising
  // toward the NORTHGATE goal, shadow separating below it.
  place(players, 'MER7', 920, 335);
  place(players, 'MER10', 860, 385);
  place(players, 'MER9', 1010, 250);
  place(players, 'NTH1', 1102, 345);
  place(players, 'NTH6', 900, 420);
  const ball = createBall(960, 320);
  ball.z = 70;
  ball.vx = 420;
  ball.vy = -30;
  ball.vz = 90;
  ball.trail = [
    { x: 880, y: 326 }, { x: 900, y: 324 }, { x: 920, y: 322 },
    { x: 940, y: 321 }, { x: 952, y: 320 },
  ];
  ball.lastKicker = 'MER7';
  const state = baseState({
    clock: 8 * 60 + 12,
    players,
    ball,
    selectedId: 'MER7',
    shotInFlight: { shooter: 'MER7', team: 'MER', power: 0.85, targetY: 330, resolved: false },
    staminaStrip: [
      { id: 'MER8', label: 'ALDERTON' },
      { id: 'MER10', label: 'MARLOW' },
      { id: 'MER7', label: 'KESTREL' },
      { id: 'NTH6', label: 'VOSS' },
    ],
  });
  state.crowd.level = 42;
  state.stats.possession = { MER: 266, NTH: 226 }; // 54 / 46
  state.stats.passes = { MER: { att: 28, comp: 24 }, NTH: { att: 24, comp: 20 } };
  state.stats.shots = { MER: { total: 1, onTarget: 1 }, NTH: { total: 0, onTarget: 0 } };
  state.stats.shotMap = [{ fx: 0.78, fy: 0.42, team: 'MER', goal: false }];
  return state;
}

// ---- SHOT 2 — PRESS: 54:37, 1–0, 2nd half. A press, a charged pass, a lane.
function pressState() {
  const players = [
    ...buildTeam('MER', '4-3-3', true, { MER8: 58, MER10: 74, MER7: 71, MER11: 77, MER2: 85 }),
    ...buildTeam('NTH', '4-4-2', false, { NTH6: 66, NTH2: 91, NTH3: 62, NTH1: 88 }),
  ];
  jitterPlayers(players, 5437);
  // MARLOW has the ball, pass charged to 62%, lane to ROWAN. KOVAC presses.
  place(players, 'MER10', 700, 380);
  place(players, 'MER11', 880, 300);
  place(players, 'MER8', 640, 300);
  place(players, 'MER7', 820, 430);
  place(players, 'NTH3', 714, 368);
  place(players, 'NTH6', 780, 430);
  place(players, 'NTH2', 950, 480);
  place(players, 'NTH1', 1102, 360);
  const kovac = find(players, 'NTH3');
  kovac.pressing = true;
  kovac.pressTime = 0.4;
  const ball = createBall(700, 380);
  ball.owner = 'MER10';
  const marlow = find(players, 'MER10');
  marlow.hasBall = true;
  const state = baseState({
    phase: 'play',
    clock: 54 * 60 + 37,
    score: { MER: 1, NTH: 0 },
    scorers: [{ team: 'MER', name: 'ALDERTON', minute: 54 }],
    players,
    ball,
    selectedId: 'MER10',
    passCharging: true,
    passCharge: 0.62,
    passReceiver: find(players, 'MER11'),
    staminaStrip: [
      { id: 'MER8', label: 'ALDERTON' },
      { id: 'MER10', label: 'MARLOW' },
      { id: 'NTH6', label: 'VOSS' },
      { id: 'NTH2', label: 'SLOANE' },
    ],
    staminaNumbers: ['MER8', 'NTH2'], // ST 58 and ST 91, on the players
  });
  state.crowd.level = 58;
  state.stats.possession = { MER: 1835, NTH: 1442 }; // 56 / 44
  state.stats.passes = { MER: { att: 112, comp: 96 }, NTH: { att: 96, comp: 78 } };
  state.stats.shots = { MER: { total: 4, onTarget: 3 }, NTH: { total: 2, onTarget: 1 } };
  state.stats.shotMap = [
    { fx: 0.78, fy: 0.42, team: 'MER', goal: true },
    { fx: 0.72, fy: 0.3, team: 'MER', goal: false },
    { fx: 0.8, fy: 0.55, team: 'MER', goal: false },
    { fx: 0.66, fy: 0.48, team: 'MER', goal: false },
    { fx: 0.3, fy: 0.35, team: 'NTH', goal: false },
    { fx: 0.18, fy: 0.62, team: 'NTH', goal: false },
  ];
  state.teamStamina = { MER: 68, NTH: 70 };
  return state;
}

// ---- SHOT 3 — PROOF: 71:20, 1–1. Full-screen stats panel, formation fork.
function proofState() {
  const players = [
    ...buildTeam('MER', '4-3-3', true, { MER8: 58, MER10: 66, MER7: 64, MER11: 69 }),
    ...buildTeam('NTH', '4-4-2', false, { NTH6: 60, NTH2: 78, NTH3: 55 }),
  ];
  jitterPlayers(players, 7120);
  const state = baseState({
    phase: 'proof',
    clock: 71 * 60 + 20,
    score: { MER: 1, NTH: 1 },
    scorers: [
      { team: 'MER', name: 'ALDERTON', minute: 54 },
      { team: 'NTH', name: 'VOSS', minute: 71 },
    ],
    players,
    selectedId: 'MER10',
  });
  state.crowd.level = 71;
  state.stats.possession = { MER: 2311, NTH: 1969 }; // 54 / 46
  state.stats.passes = { MER: { att: 148, comp: 127 }, NTH: { att: 126, comp: 101 } };
  state.stats.shots = { MER: { total: 6, onTarget: 4 }, NTH: { total: 3, onTarget: 2 } };
  state.stats.shotMap = [
    { fx: 0.78, fy: 0.42, team: 'MER', goal: true },
    { fx: 0.72, fy: 0.3, team: 'MER', goal: false },
    { fx: 0.8, fy: 0.55, team: 'MER', goal: false },
    { fx: 0.66, fy: 0.48, team: 'MER', goal: false },
    { fx: 0.85, fy: 0.38, team: 'MER', goal: false },
    { fx: 0.6, fy: 0.6, team: 'MER', goal: false },
    { fx: 0.24, fy: 0.55, team: 'NTH', goal: true },
    { fx: 0.3, fy: 0.35, team: 'NTH', goal: false },
    { fx: 0.18, fy: 0.62, team: 'NTH', goal: false },
  ];
  state.teamStamina = { MER: 61, NTH: 58 };
  return state;
}

// ---- SHOT 4 — FULL TIME: 90:00, 2–1. Celebration, confetti, crowd spiked.
function fulltimeState() {
  const players = [
    ...buildTeam('MER', '4-3-3', true, { MER8: 52, MER10: 60, MER7: 64, MER11: 66 }),
    ...buildTeam('NTH', '4-4-2', false, { NTH6: 55, NTH2: 78, NTH3: 50, NTH1: 80 }),
  ];
  jitterPlayers(players, 9000);
  // MERIDIAN celebrate by the far corner; the NORTHGATE keeper is down.
  place(players, 'MER7', 1040, 200);
  place(players, 'MER11', 1000, 235);
  place(players, 'MER9', 1080, 245);
  place(players, 'MER10', 960, 210);
  place(players, 'NTH1', 1105, 360);
  const keeper = find(players, 'NTH1');
  keeper.down = true;
  const ball = createBall(1075, 175);
  ball.trail = [];
  const state = baseState({
    phase: 'fulltime',
    clock: 90 * 60,
    score: { MER: 2, NTH: 1 },
    scorers: [
      { team: 'MER', name: 'ALDERTON', minute: 54 },
      { team: 'NTH', name: 'VOSS', minute: 71 },
      { team: 'MER', name: 'KESTREL', minute: 89 },
    ],
    players,
    ball,
    selectedId: 'MER7',
    message: 'FULL TIME',
    staminaStrip: [
      { id: 'MER7', label: 'KESTREL' },
      { id: 'MER8', label: 'ALDERTON' },
      { id: 'NTH6', label: 'VOSS' },
      { id: 'NTH2', label: 'SLOANE' },
    ],
  });
  state.crowd.level = 94;
  state.crowd.flash = 0.9;
  seedConfetti(state.crowd, 9000);
  state.stats.possession = { MER: 2970, NTH: 2430 }; // 55 / 45
  state.stats.passes = { MER: { att: 196, comp: 168 }, NTH: { att: 164, comp: 132 } };
  state.stats.shots = { MER: { total: 9, onTarget: 5 }, NTH: { total: 4, onTarget: 2 } };
  state.teamStamina = { MER: 55, NTH: 52 };
  return state;
}

export function stagedState(shot) {
  if (shot === 'cover') return coverState();
  if (shot === 'press') return pressState();
  if (shot === 'proof') return proofState();
  if (shot === 'fulltime') return fulltimeState();
  return null;
}
