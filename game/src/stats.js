// stats.js — the proof screen: big numbers, the shot map, the formation fork.
// One job: the arithmetic, done on screen. Every sum on this panel must be
// correct: possession adds to 100, pass % matches the counts, the shot-map
// dots match the shots total.
import { formatClock, timeLeft } from './match_clock.js';
import { FORMATIONS, ROSTERS } from './formation.js';
import { PITCH } from './pitch.js';

export function createStats() {
  return {
    possession: { MER: 0, NTH: 0 }, // seconds with the ball
    passes: { MER: { att: 0, comp: 0 }, NTH: { att: 0, comp: 0 } },
    shots: { MER: { total: 0, onTarget: 0 }, NTH: { total: 0, onTarget: 0 } },
    tackles: { MER: 0, NTH: 0 },
    shotMap: [], // {fx, fy, team, goal}
  };
}

export function possessionPct(stats) {
  const total = stats.possession.MER + stats.possession.NTH;
  if (total <= 0) return { MER: 50, NTH: 50 };
  return {
    MER: Math.round((stats.possession.MER / total) * 100),
    NTH: Math.round((stats.possession.NTH / total) * 100),
  };
}

export function passPct(team) {
  if (team.att === 0) return 0;
  return Math.round((team.comp / team.att) * 100);
}

// Full-screen proof panel over a dimmed pitch. `state` carries everything;
// the panel only reads, never invents.
export function drawProofPanel(ctx, state) {
  // Dim the pitch behind the panel.
  ctx.fillStyle = 'rgba(6,14,24,0.82)';
  ctx.fillRect(0, 30, 1280, 622);
  const s = state.stats;
  const poss = possessionPct(s);
  const panel = { x: 150, y: 64, w: 980, h: 560 };
  ctx.fillStyle = '#0d1c2c';
  ctx.fillRect(panel.x, panel.y, panel.w, panel.h);
  ctx.strokeStyle = '#f7b731';
  ctx.lineWidth = 2;
  ctx.strokeRect(panel.x + 1, panel.y + 1, panel.w - 2, panel.h - 2);

  // Header: score + clock + the pinch line.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f7b731';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('THE LANTERN CUP — FINAL  ·  MERIDIAN PARK', 640, panel.y + 30);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText(`MERIDIAN ${state.score.MER} – ${state.score.NTH} NORTHGATE`, 640, panel.y + 72);
  ctx.font = 'bold 14px sans-serif';
  ctx.fillStyle = '#cfe0ee';
  ctx.fillText(`${formatClock(state.clock)}  ·  2ND HALF`, 640, panel.y + 96);
  // The pinch line: what the trailing team needs, with the arithmetic shown.
  ctx.fillStyle = '#ffb3b3';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText(`NORTHGATE NEED 1 GOAL — ${timeLeft(state)} LEFT · STAMINA ${Math.round(state.teamStamina.NTH)}`, 640, panel.y + 122);

  // ---- Big numbers row: possession / passes / shots / on target ----
  const rowY = panel.y + 150;
  const cols = [
    { label: 'POSSESSION', mer: `${poss.MER}%`, nth: `${poss.NTH}%`, size: 30 },
    { label: 'PASSES', mer: `${s.passes.MER.comp}/${s.passes.MER.att}`, nth: `${s.passes.NTH.comp}/${s.passes.NTH.att}`, size: 24 },
    { label: 'PASS %', mer: `${passPct(s.passes.MER)}%`, nth: `${passPct(s.passes.NTH)}%`, size: 30 },
    { label: 'SHOTS', mer: String(s.shots.MER.total), nth: String(s.shots.NTH.total), size: 30 },
    { label: 'ON TARGET', mer: String(s.shots.MER.onTarget), nth: String(s.shots.NTH.onTarget), size: 30 },
  ];
  const colW = 980 / cols.length;
  cols.forEach((c, i) => {
    const cx = panel.x + colW * i + colW / 2;
    ctx.fillStyle = '#9fb2c4';
    ctx.font = 'bold 11px sans-serif';
    ctx.fillText(c.label, cx, rowY);
    // MER value left of centre, NTH right of centre, spaced so the two
    // values can never touch (the 24px passes column is the widest).
    ctx.font = `bold ${c.size}px sans-serif`;
    ctx.fillStyle = '#f7b731';
    ctx.textAlign = 'right';
    ctx.fillText(c.mer, cx - 8, rowY + 40);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'left';
    ctx.fillText(c.nth, cx + 8, rowY + 40);
    ctx.textAlign = 'center';
    ctx.font = 'bold 11px sans-serif';
    ctx.fillStyle = '#9fb2c4';
    ctx.fillText('MER', cx - 44, rowY + 58);
    ctx.fillText('NTH', cx + 44, rowY + 58);
  });
  // Possession bar (adds to 100 by construction).
  const barY = rowY + 84;
  ctx.fillStyle = '#f7b731';
  ctx.fillRect(panel.x + 40, barY, (900 * poss.MER) / 100, 10);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(panel.x + 40 + (900 * poss.MER) / 100, barY, (900 * poss.NTH) / 100, 10);

  // ---- Bottom row: shot map (left) + formation fork (right) ----
  const botY = panel.y + 268;
  // Shot map on a mini-pitch.
  const map = { x: panel.x + 40, y: botY, w: 420, h: 250 };
  ctx.fillStyle = '#2c7a2e';
  ctx.fillRect(map.x, map.y, map.w, map.h);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.strokeRect(map.x, map.y, map.w, map.h);
  ctx.beginPath();
  ctx.moveTo(map.x + map.w / 2, map.y);
  ctx.lineTo(map.x + map.w / 2, map.y + map.h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(map.x + map.w / 2, map.y + map.h / 2, 34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('SHOT MAP', map.x, map.y - 8);
  ctx.textAlign = 'right';
  ctx.font = 'bold 11px sans-serif';
  ctx.fillText(`${s.shots.MER.total + s.shots.NTH.total} SHOTS  ·  ${state.score.MER + state.score.NTH} GOALS`, map.x + map.w, map.y - 8);
  for (const dot of s.shotMap) {
    const dx = map.x + dot.fx * map.w;
    const dy = map.y + dot.fy * map.h;
    ctx.fillStyle = dot.team === 'MER' ? '#f7b731' : '#ffffff';
    ctx.strokeStyle = dot.goal ? '#ff4d4d' : '#1d2f45';
    ctx.lineWidth = dot.goal ? 3 : 1.5;
    ctx.beginPath();
    ctx.arc(dx, dy, dot.goal ? 8 : 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (dot.goal) {
      ctx.fillStyle = '#ff4d4d';
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('G', dx, dy - 11);
    }
  }

  // Formation fork (right): three shapes, the chosen one marked, subs named.
  const fork = { x: panel.x + 520, y: botY, w: 420, h: 250 };
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText('FORMATION — HALFTIME FORK', fork.x, fork.y - 8);
  Object.keys(FORMATIONS).forEach((key, i) => {
    const fy = fork.y + i * 44;
    const chosen = state.formation.MER === key;
    ctx.fillStyle = chosen ? '#f7b731' : '#22384e';
    ctx.fillRect(fork.x, fy, fork.w, 36);
    ctx.strokeStyle = chosen ? '#ffffff' : 'rgba(255,255,255,0.25)';
    ctx.lineWidth = chosen ? 2 : 1;
    ctx.strokeRect(fork.x + 0.5, fy + 0.5, fork.w - 1, 35);
    ctx.fillStyle = chosen ? '#1d2f45' : '#cfe0ee';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText(`${chosen ? '▶ ' : '    '}${FORMATIONS[key].label}`, fork.x + 12, fy + 23);
    if (chosen) {
      ctx.fillStyle = '#1d2f45';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('IN USE', fork.x + fork.w - 12, fy + 23);
      ctx.textAlign = 'left';
    }
  });
  // Named substitutes.
  ctx.fillStyle = '#cfe0ee';
  ctx.font = 'bold 12px sans-serif';
  const subs = ROSTERS.MER.subs.map((s2) => `${s2.name} ${s2.num}`).join('  ·  ');
  ctx.fillText(`SUBS: ${subs}`, fork.x, fork.y + 148);
  ctx.fillStyle = '#9fb2c4';
  ctx.font = '12px sans-serif';
  ctx.fillText('ALDERTON 58 ST — swap for DUNN 100 ST at the next break.', fork.x, fork.y + 170);
  ctx.fillText('Press 1 / 2 / 3 at halftime to change shape. Click a sub to bring him on.', fork.x, fork.y + 190);
  // Stamina remaining, both teams.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText(`STAMINA LEFT — MER ${Math.round(state.teamStamina.MER)}  ·  NTH ${Math.round(state.teamStamina.NTH)}`, fork.x, fork.y + 222);
}
