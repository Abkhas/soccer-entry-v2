// capture.mjs — screenshot one staged shot via Chrome DevTools Protocol.
// Chrome's --screenshot flag silently writes nothing in this environment, so
// drive a Chrome launched with --remote-debugging-port instead.
// Usage: node dev/capture.mjs <port> <shot-name> <out-file> [format] [quality]
//   format: png (default) or jpeg; quality only applies to jpeg.
// The staged states are deterministic, so two runs must produce identical bytes.
import { writeFileSync } from 'node:fs';

const [, , port, shot, out, format = 'png', q = '82'] = process.argv;
const url = `http://localhost:8080/?shot=${shot}&seed=1`;

const list = await (await fetch(`http://localhost:${port}/json/list`)).json();
const page = list.find((t) => t.type === 'page');
if (!page) throw new Error('no page target');
const ws = new WebSocket(page.webSocketDebuggerUrl);
let id = 0;
const pending = new Map();
const loadWaiters = [];
const consoleErrors = [];
const send = (method, params = {}) =>
  new Promise((res, rej) => {
    const i = ++id;
    pending.set(i, { res, rej });
    ws.send(JSON.stringify({ id: i, method, params }));
  });
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) {
    const { res, rej } = pending.get(m.id);
    pending.delete(m.id);
    m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result);
  } else if (m.method === 'Page.loadEventFired') {
    loadWaiters.splice(0).forEach((f) => f());
  } else if (m.method === 'Runtime.exceptionThrown') {
    consoleErrors.push(JSON.stringify(m.params.exceptionDetails).slice(0, 500));
  } else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') {
    consoleErrors.push(JSON.stringify(m.params.args).slice(0, 500));
  }
};
await new Promise((r) => (ws.onopen = r));
await send('Page.enable');
await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
await send('Emulation.setScrollbarsHidden', { hidden: true });
await send('Page.navigate', { url: 'about:blank' });
await new Promise((r) => setTimeout(r, 800));
const loaded = new Promise((r) => loadWaiters.push(r));
await send('Page.navigate', { url });
await Promise.race([loaded, new Promise((r) => setTimeout(r, 5000))]);
await new Promise((r) => setTimeout(r, 2500)); // let JS render + settle
const shot2 = await send('Page.captureScreenshot', format === 'jpeg' ? { format: 'jpeg', quality: Number(q) } : { format: 'png' });
const buf = Buffer.from(shot2.data, 'base64');
writeFileSync(out, buf);
console.log('wrote', out, buf.length, 'bytes', 'consoleErrors:', consoleErrors.length);
if (consoleErrors.length) console.log(consoleErrors.join('\n'));
process.exit(0);
