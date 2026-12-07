// match_clock.js — the match clock: halves, halftime, full time.
// One job: a football clock that runs to 90:00 and ends the match.
// Match seconds run compressed in live play (15x real time); staged states
// set the clock directly.
export const HALF_SECONDS = 45 * 60; // 2700 per half
export const FULL_SECONDS = 90 * 60; // 5400

export function formatClock(seconds) {
  const total = Math.max(0, Math.floor(seconds));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function halfLabel(seconds) {
  return seconds < HALF_SECONDS ? '1ST HALF' : '2ND HALF';
}

// Advance the clock by dt (real seconds) at the given rate. Returns an event:
// null | 'halftime' | 'fulltime'.
export function advanceClock(state, dt, rate = 15) {
  if (state.phase !== 'play' && state.phase !== 'setpiece') return null;
  const prev = state.clock;
  state.clock = Math.min(FULL_SECONDS, state.clock + dt * rate);
  if (prev < HALF_SECONDS && state.clock >= HALF_SECONDS) {
    state.phase = 'halftime';
    state.halftimeShown = true;
    return 'halftime';
  }
  if (state.clock >= FULL_SECONDS) {
    state.phase = 'fulltime';
    return 'fulltime';
  }
  return null;
}

// Minutes left, for the pinch line ("18:40 LEFT").
export function timeLeft(state) {
  return formatClock(FULL_SECONDS - state.clock);
}
