// stamina.js — per-player stamina: drain, recovery, and what it costs.
// One job: make tired legs matter. Sprinting and pressing drain stamina;
// drained players are slower and misplace passes. Halftime restores some.
export const STAMINA_MAX = 100;

export function staminaColor(s) {
  if (s >= 70) return '#37d67a';
  if (s >= 45) return '#f7b731';
  return '#e5484d';
}

// Drain per second while sprinting / pressing / dribbling hard.
export function drain(player, dt, activity) {
  const rates = { sprint: 7, press: 9, dribble: 2, idle: 0 };
  player.stamina = Math.max(0, player.stamina - (rates[activity] ?? 0) * dt);
}

// Slow recovery while jogging back into shape; bigger lift at halftime.
export function recover(player, dt, halftime = false) {
  const rate = halftime ? 26 : 1.6;
  player.stamina = Math.min(STAMINA_MAX, player.stamina + rate * dt);
}

// Speed factor from stamina: a drained player (ST 40) runs at ~72%.
export function speedFactor(player) {
  return 0.55 + (player.stamina / STAMINA_MAX) * 0.45;
}

// Pass error grows as stamina falls: a drained passer sprays the ball.
export function passErrorPx(player) {
  const tired = Math.max(0, 55 - player.stamina);
  return tired * 0.9; // up to ~50px off target when exhausted
}

// Draw the small stamina bar under a player dot, with the number when asked.
export function drawStaminaBar(ctx, player, showNumber) {
  const w = 22, h = 3;
  const x = player.x - w / 2, y = player.y + 13;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  ctx.fillStyle = staminaColor(player.stamina);
  ctx.fillRect(x, y, (w * player.stamina) / STAMINA_MAX, h);
  if (showNumber) {
    ctx.font = 'bold 9px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = 'rgba(0,0,0,0.8)';
    ctx.lineWidth = 3;
    const label = `ST ${Math.round(player.stamina)}`;
    ctx.strokeText(label, x + w + 3, y + 4);
    ctx.fillText(label, x + w + 3, y + 4);
  }
}
