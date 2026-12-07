// input.js — keyboard + mouse, both real.
// One job: turn keys and pointer into intent. WASD/arrows move, Space charges
// a pass, X charges a shot, Shift sprints, Tab switches player, 1/2/3 pick a
// formation at halftime, P pauses, R restarts after full time. The mouse aims
// passes and shots; clicking passes toward the click.
export function createInput(canvas) {
  const input = {
    keys: new Set(),
    mouse: { x: 1090, y: 360, inside: false }, // default aim: far goal
    clicked: null, // {x, y} consumed once per click
    pressed: new Set(), // edge-triggered keys, consumed by the loop
  };

  const keyMap = {
    KeyW: 'up', ArrowUp: 'up',
    KeyS: 'down', ArrowDown: 'down',
    KeyA: 'left', ArrowLeft: 'left',
    KeyD: 'right', ArrowRight: 'right',
    Space: 'pass', KeyX: 'shoot', KeyK: 'shoot',
    ShiftLeft: 'sprint', ShiftRight: 'sprint',
    Tab: 'switch', KeyQ: 'switch',
    Digit1: 'form1', Digit2: 'form2', Digit3: 'form3',
    KeyP: 'pause', KeyR: 'restart', Enter: 'confirm', KeyU: 'sub',
  };

  window.addEventListener('keydown', (e) => {
    const action = keyMap[e.code];
    if (!action) return;
    if (action === 'pass' || action === 'shoot' || action === 'switch' || action === 'pause' || action === 'restart' || action === 'confirm' || action === 'sub' || action.startsWith('form')) {
      if (!e.repeat) input.pressed.add(action);
    }
    input.keys.add(action);
    if (action === 'pass' || action === 'shoot' || action === 'switch' || action === 'pause') e.preventDefault();
    if (e.code === 'Tab') e.preventDefault();
  });
  window.addEventListener('keyup', (e) => {
    const action = keyMap[e.code];
    if (action) input.keys.delete(action);
  });
  window.addEventListener('blur', () => input.keys.clear());

  const toCanvas = (e) => {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * 1280,
      y: ((e.clientY - r.top) / r.height) * 720,
    };
  };
  canvas.addEventListener('mousemove', (e) => {
    const p = toCanvas(e);
    input.mouse.x = p.x;
    input.mouse.y = p.y;
    input.mouse.inside = true;
  });
  canvas.addEventListener('mousedown', (e) => {
    input.clicked = toCanvas(e);
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  return input;
}

// Movement vector from the held keys, normalised.
export function moveVector(input) {
  let x = 0, y = 0;
  if (input.keys.has('left')) x -= 1;
  if (input.keys.has('right')) x += 1;
  if (input.keys.has('up')) y -= 1;
  if (input.keys.has('down')) y += 1;
  if (x !== 0 && y !== 0) {
    x *= Math.SQRT1_2;
    y *= Math.SQRT1_2;
  }
  return { x, y };
}
