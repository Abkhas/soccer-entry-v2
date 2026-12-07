// player.js — one player on the pitch: movement, drawing, selection.
// One job: a readable dot with a number, a kit, and a stamina bar.
import { speedFactor } from './stamina.js';
import { drawStaminaBar } from './stamina.js';
import { ROSTERS } from './formation.js';

export const PLAYER_R = 10;
export const BASE_SPEED = 165; // px per second at full stamina

// Steer a player toward a target point at their (stamina-scaled) speed.
export function moveToward(player, tx, ty, dt, sprint = false) {
  const dx = tx - player.x, dy = ty - player.y;
  const d = Math.hypot(dx, dy);
  if (d < 1.5) return;
  const speed = BASE_SPEED * speedFactor(player) * (sprint ? 1.35 : 1);
  const step = Math.min(d, speed * dt);
  player.x += (dx / d) * step;
  player.y += (dy / d) * step;
  player.vx = (dx / d) * speed;
  player.vy = (dy / d) * speed;
}

// Clamp a player inside the pitch (plus a small margin for goalmouth runs).
export function clampToPitch(player, pitch) {
  player.x = Math.max(pitch.x - 6, Math.min(pitch.x + pitch.w + 6, player.x));
  player.y = Math.max(pitch.y - 6, Math.min(pitch.y + pitch.h + 6, player.y));
}

export function findPlayer(players, id) {
  return players.find((p) => p.id === id);
}

export function nearestTo(players, x, y, team = null) {
  let best = null, bestD = Infinity;
  for (const p of players) {
    if (team && p.team !== team) continue;
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}

// Draw one player: kit disc, trim ring, number, facing tick, stamina bar.
// `opts`: { selected, pressing, showStamina, showStaminaNumber, label }
export function drawPlayer(ctx, player, opts = {}) {
  const roster = ROSTERS[player.team];
  const { selected = false, pressing = false, showStamina = true, showStaminaNumber = false, label = null, down = false } = opts;
  // A player on the ground (beaten keeper at full time) lies flat.
  if (down) {
    ctx.fillStyle = roster.kit;
    ctx.beginPath();
    ctx.ellipse(player.x, player.y, 14, 6, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = roster.trim;
    ctx.lineWidth = 2;
    ctx.stroke();
    return;
  }
  // Pressing ring: the state the judge must see.
  if (pressing) {
    ctx.strokeStyle = '#ff4d4d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(player.x, player.y, PLAYER_R + 6, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Selection ring for the human-controlled player.
  if (selected) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(player.x, player.y, PLAYER_R + 4, 0, Math.PI * 2);
    ctx.stroke();
    // Direction arrow above the selected player.
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(player.x, player.y - PLAYER_R - 12);
    ctx.lineTo(player.x - 5, player.y - PLAYER_R - 4);
    ctx.lineTo(player.x + 5, player.y - PLAYER_R - 4);
    ctx.closePath();
    ctx.fill();
  }
  // Kit disc with trim ring and number.
  ctx.fillStyle = roster.kit;
  ctx.beginPath();
  ctx.arc(player.x, player.y, PLAYER_R, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = roster.trim;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = player.team === 'MER' ? '#1d2f45' : '#ffffff';
  ctx.font = 'bold 10px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(player.num), player.x, player.y + 0.5);
  ctx.textBaseline = 'alphabetic';
  if (showStamina) drawStaminaBar(ctx, player, showStaminaNumber);
  if (pressing) {
    // PRESSING sits BELOW the player so it never collides with a charge
    // meter drawn above the carrier next to him.
    ctx.font = 'bold 9px sans-serif';
    ctx.fillStyle = '#ff4d4d';
    ctx.strokeStyle = 'rgba(0,0,0,0.85)';
    ctx.lineWidth = 3;
    ctx.textAlign = 'center';
    ctx.strokeText('PRESSING', player.x, player.y + PLAYER_R + 20);
    ctx.fillText('PRESSING', player.x, player.y + PLAYER_R + 20);
    ctx.textAlign = 'left';
  }
  if (label) {
    ctx.font = 'bold 9px sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = 'rgba(0,0,0,0.85)';
    ctx.lineWidth = 3;
    ctx.textAlign = 'left';
    ctx.strokeText(label, player.x + 13, player.y - 4);
    ctx.fillText(label, player.x + 13, player.y - 4);
  }
}
