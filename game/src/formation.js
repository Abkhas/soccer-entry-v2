// formation.js — shapes, rosters, and substitutions.
// One job: who is on the pitch and where they stand. The formation fork is a
// real choice: picking a shape moves the dots and changes which players play.
import { pitchToCanvas } from './pitch.js';

export const FORMATIONS = {
  '4-3-3': {
    label: '4-3-3 ATTACK',
    // [fraction x across pitch, fraction y down pitch] per role, team attacks right.
    spots: {
      GK: [0.04, 0.5],
      DF: [[0.2, 0.14], [0.2, 0.38], [0.2, 0.62], [0.2, 0.86]],
      MF: [[0.44, 0.24], [0.44, 0.5], [0.44, 0.76]],
      FW: [[0.7, 0.2], [0.7, 0.5], [0.7, 0.8]],
    },
  },
  '4-4-2': {
    label: '4-4-2 BALANCED',
    spots: {
      GK: [0.04, 0.5],
      DF: [[0.2, 0.14], [0.2, 0.38], [0.2, 0.62], [0.2, 0.86]],
      MF: [[0.44, 0.16], [0.44, 0.38], [0.44, 0.62], [0.44, 0.84]],
      FW: [[0.68, 0.32], [0.68, 0.68]],
    },
  },
  '5-3-2': {
    label: '5-3-2 HOLD',
    spots: {
      GK: [0.04, 0.5],
      DF: [[0.18, 0.1], [0.18, 0.3], [0.18, 0.5], [0.18, 0.7], [0.18, 0.9]],
      MF: [[0.44, 0.24], [0.44, 0.5], [0.44, 0.76]],
      FW: [[0.68, 0.32], [0.68, 0.68]],
    },
  },
};

// Invented clubs, invented players — no real footballers anywhere.
export const ROSTERS = {
  MER: {
    name: 'MERIDIAN',
    short: 'MER',
    kit: '#f7b731', // lantern gold
    trim: '#1d2f45',
    socks: '#1d2f45',
    players: [
      { num: 1, name: 'HALDANE', role: 'GK' },
      { num: 2, name: 'BRAMBLE', role: 'DF' },
      { num: 3, name: 'OKAFOR', role: 'DF' },
      { num: 4, name: 'LINDQVIST', role: 'DF' },
      { num: 5, name: 'FERRARO', role: 'DF' },
      { num: 6, name: 'SORENSEN', role: 'MF' },
      { num: 8, name: 'ALDERTON', role: 'MF' },
      { num: 10, name: 'MARLOW', role: 'MF' },
      { num: 7, name: 'KESTREL', role: 'FW' },
      { num: 9, name: 'VANCE', role: 'FW' },
      { num: 11, name: 'ROWAN', role: 'FW' },
    ],
    subs: [
      { num: 14, name: 'DUNN', role: 'MF' },
      { num: 15, name: 'IBARRA', role: 'FW' },
      { num: 16, name: 'QUILL', role: 'DF' },
    ],
  },
  NTH: {
    name: 'NORTHGATE',
    short: 'NTH',
    kit: '#1d2f6e', // deep navy
    trim: '#ffffff',
    socks: '#ffffff',
    players: [
      { num: 1, name: 'MERCER', role: 'GK' },
      { num: 2, name: 'SLOANE', role: 'DF' },
      { num: 3, name: 'KOVAC', role: 'DF' },
      { num: 4, name: 'ADEYEMI', role: 'DF' },
      { num: 5, name: 'BRANDT', role: 'DF' },
      { num: 6, name: 'VOSS', role: 'MF' },
      { num: 7, name: 'HALE', role: 'MF' },
      { num: 8, name: 'OKONKWO', role: 'MF' },
      { num: 10, name: 'REYES', role: 'MF' },
      { num: 9, name: 'CORBIN', role: 'FW' },
      { num: 11, name: 'ASHFORD', role: 'FW' },
    ],
    subs: [
      { num: 12, name: 'LOWE', role: 'MF' },
      { num: 13, name: 'PETROV', role: 'DF' },
    ],
  },
};

// Build the 11 player objects for a team in a shape. `attackRight` mirrors
// the shape for the team attacking left. `staminaMap` (optional) seeds
// per-player stamina so staged states can show real variation.
export function buildTeam(teamKey, shape, attackRight, staminaMap) {
  const roster = ROSTERS[teamKey];
  const spots = FORMATIONS[shape].spots;
  const byRole = { GK: [], DF: [], MF: [], FW: [] };
  for (const p of roster.players) byRole[p.role].push(p);
  const players = [];
  const place = (info, fx, fy) => {
    const [x, y] = pitchToCanvas(attackRight ? fx : 1 - fx, fy);
    const key = `${teamKey}${info.num}`;
    players.push({
      id: key,
      team: teamKey,
      num: info.num,
      name: info.name,
      role: info.role,
      x, y,
      homeX: x, homeY: y,
      vx: 0, vy: 0,
      stamina: staminaMap && staminaMap[key] !== undefined ? staminaMap[key] : 88 + ((info.num * 7) % 12),
      pressing: false,
      pressTime: 0,
      hasBall: false,
    });
  };
  place(byRole.GK[0], ...spots.GK);
  spots.DF.forEach((s, i) => place(byRole.DF[i], ...s));
  spots.MF.forEach((s, i) => place(byRole.MF[i], ...s));
  spots.FW.forEach((s, i) => place(byRole.FW[i], ...s));
  return players;
}

// Re-shape a team mid-match (halftime fork): move every player to the new
// shape's spot. Spots are assigned in role order (GK, then DF, MF, FW), so a
// shape with different role counts than the roster still lands as a shape —
// the extra forward becomes the fourth midfielder in a 4-4-2.
export function applyFormation(players, shape, attackRight) {
  const spots = FORMATIONS[shape].spots;
  const flatSpots = [spots.GK, ...spots.DF, ...spots.MF, ...spots.FW];
  const order = { GK: 0, DF: 1, MF: 2, FW: 3 };
  const sorted = [...players].sort((a, b) => order[a.role] - order[b.role] || a.num - b.num);
  sorted.forEach((p, i) => {
    const [fx, fy] = flatSpots[Math.min(i, flatSpots.length - 1)];
    const [x, y] = pitchToCanvas(attackRight ? fx : 1 - fx, fy);
    p.homeX = x;
    p.homeY = y;
  });
  return shape;
}

// Swap a drained player for a named substitute. The sub takes the spot at
// full stamina; the outgoing player is marked used.
export function substitute(players, teamKey, outNum, sub) {
  const idx = players.findIndex((p) => p.team === teamKey && p.num === outNum);
  if (idx === -1) return null;
  const out = players[idx];
  const fresh = {
    id: `${teamKey}${sub.num}`,
    team: teamKey,
    num: sub.num,
    name: sub.name,
    role: sub.role,
    x: out.x, y: out.y,
    homeX: out.homeX, homeY: out.homeY,
    vx: 0, vy: 0,
    stamina: 100,
    pressing: false,
    pressTime: 0,
    hasBall: out.hasBall,
  };
  players[idx] = fresh;
  return { out: out.name, in: sub.name };
}
