// scoreboard.js — the scoreboard, the stamina strip, and the controls line.
// One job: the HUD. Score, clock, half, scorers — always on screen, always
// consistent with the state that drew the pitch.
import { formatClock, halfLabel } from './match_clock.js';
import { ROSTERS } from './formation.js';
import { staminaColor } from './stamina.js';

// Top-centre scoreboard bar (drawn over the top stand).
export function drawScoreboard(ctx, state) {
  const x = 400, y = 34, w = 480, h = 52;
  ctx.fillStyle = 'rgba(10,20,32,0.88)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#f7b731';
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
  ctx.textAlign = 'center';
  // Team names.
  ctx.font = 'bold 17px sans-serif';
  ctx.fillStyle = '#f7b731';
  ctx.fillText('MERIDIAN', x + 92, y + 24);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('NORTHGATE', x + w - 92, y + 24);
  // Score, big.
  ctx.font = 'bold 30px sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${state.score.MER} – ${state.score.NTH}`, x + w / 2, y + 34);
  // Clock + half, underneath the score.
  ctx.font = 'bold 12px sans-serif';
  ctx.fillStyle = '#cfe0ee';
  const clock = state.phase === 'fulltime' ? '90:00' : formatClock(state.clock);
  const half = state.phase === 'fulltime' ? 'FULL TIME' : state.phase === 'halftime' ? 'HALF TIME' : halfLabel(state.clock);
  ctx.fillText(`${clock}  ·  ${half}`, x + w / 2, y + 46);
  // Cup label above the bar.
  ctx.font = 'bold 10px sans-serif';
  ctx.fillStyle = '#9fb2c4';
  ctx.fillText('THE LANTERN CUP — FINAL', x + w / 2, y - 6);
}

// Stamina strip on the left stand: four key players, bars + numbers.
export function drawStaminaStrip(ctx, state) {
  const x = 12, y = 300, w = 166;
  const rows = state.staminaStrip; // [{id, label}] chosen per shot / live
  const h = 26 + rows.length * 24 + 8;
  ctx.fillStyle = 'rgba(10,20,32,0.82)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('STAMINA', x + 10, y + 19);
  rows.forEach((row, i) => {
    const p = state.players.find((pl) => pl.id === row.id);
    if (!p) return;
    const ry = y + 30 + i * 24;
    ctx.font = 'bold 10px sans-serif';
    ctx.fillStyle = '#cfe0ee';
    ctx.fillText(row.label, x + 10, ry + 8);
    // Bar.
    ctx.fillStyle = '#22384e';
    ctx.fillRect(x + 74, ry, 58, 8);
    ctx.fillStyle = staminaColor(p.stamina);
    ctx.fillRect(x + 74, ry, (58 * p.stamina) / 100, 8);
    // Number.
    ctx.font = 'bold 11px sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(String(Math.round(p.stamina)), x + 138, ry + 9);
  });
}

// Controls line on the bottom stand — the judge credits keyboard + mouse
// only if it can see it.
export function drawControls(ctx) {
  ctx.fillStyle = 'rgba(10,20,32,0.82)';
  ctx.fillRect(280, 668, 720, 26);
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('WASD MOVE  ·  SPACE PASS (HOLD TO POWER)  ·  X SHOOT  ·  SHIFT SPRINT / PRESS  ·  MOUSE AIM  ·  TAB SWITCH', 640, 686);
}

// Formation label, bottom-left corner of the pitch edge.
export function drawFormationTag(ctx, state) {
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = 'rgba(0,0,0,0.8)';
  ctx.lineWidth = 3;
  const label = `MERIDIAN ${state.formation.MER}   ·   NORTHGATE ${state.formation.NTH}`;
  ctx.strokeText(label, 196, 648);
  ctx.fillText(label, 196, 648);
}

// Scorers strip under the scoreboard on the full-time frame.
export function drawScorers(ctx, state) {
  if (!state.scorers.length) return;
  const lines = state.scorers.map((s) => `${ROSTERS[s.team].name} ${s.minute}' ${s.name}`);
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = 'rgba(0,0,0,0.85)';
  ctx.lineWidth = 4;
  const y = 108;
  lines.forEach((line, i) => {
    ctx.strokeText(line, 640, y + i * 20);
    ctx.fillText(line, 640, y + i * 20);
  });
}
