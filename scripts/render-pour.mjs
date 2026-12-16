// Render the hero pour's lite assets from the live full-tier scene (public/pour/):
//   bottle-l.webp        the bottle-L sprite (the word's L slot, and the lite pour's bottle)
//   glass-00..NN.webp    the glass filling, for the lite tier's scrubbed sequence
//   frames.json          the frame range and framing
// No dependencies: drives the installed Chrome over the DevTools protocol with Node's built-in WebSocket.
//   node scripts/render-pour.mjs [baseUrl] [sprite|frames|all]
import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const base = process.argv[2] || 'http://localhost:5173';
const what = process.argv[3] || 'all';
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9300 + Math.floor(Math.random() * 400);
const outDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'pour');
const profile = mkdtempSync(join(tmpdir(), 'hd-pour-'));
const chrome = spawn(CHROME, [
  '--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--enable-gpu', '--ignore-gpu-blocklist', '--hide-scrollbars', '--window-size=1200,900', 'about:blank',
], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function json(path, method = 'GET') {
  for (let i = 0; i < 50; i++) {
    try { const r = await fetch(`http://127.0.0.1:${PORT}${path}`, { method }); if (r.ok) return r.json(); } catch { /* starting */ }
    await sleep(200);
  }
  throw new Error('Chrome did not open its DevTools port');
}
// Chrome encodes webp alpha losslessly; cwebp (if installed) gives lossy alpha at a fraction of the size
const CWEBP = process.env.CWEBP || 'cwebp';
const hasCwebp = spawnSync(CWEBP, ['-version']).status === 0;
const save = (name, url, q = 82, aq = 70) => {
  let buf = Buffer.from(url.split(',')[1], 'base64');
  if (url.startsWith('data:image/png')) {
    const png = join(profile, 'in.png'); const out = join(profile, 'out.webp');
    writeFileSync(png, buf);
    spawnSync(CWEBP, ['-quiet', '-q', String(q), '-alpha_q', String(aq), '-m', '6', '-sharp_yuv', png, '-o', out]);
    buf = readFileSync(out);
  }
  writeFileSync(join(outDir, name), buf);
  console.log(`${name}  ${(buf.length / 1024).toFixed(1)} KB`);
  return buf.length;
};
try {
  const target = await json(`/json/new?${encodeURIComponent(`${base}/?gate=off&tier=full&pourrender`)}`, 'PUT');
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let id = 0; const pending = new Map();
  ws.onmessage = (e) => { const m = JSON.parse(e.data); pending.get(m.id)?.(m); pending.delete(m.id); };
  const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const run = async (expr) => (await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true, timeout: 180000 })).result?.result?.value;
  for (let i = 0; i < 60 && !(await run('window.__pourReady || window.__pourError')); i++) await sleep(500);
  const err = await run('window.__pourError');
  if (err) throw new Error(err);
  mkdirSync(outDir, { recursive: true });
  if (hasCwebp) await run('window.__pourPng = true');
  else console.log('cwebp not found: using Chrome webp (lossless alpha, larger files)');
  if (what === 'all' || what === 'sprite') {
    save('bottle-l.webp', await run('window.__pourSprite()'));
    save('bottle-open.webp', await run('window.__pourSprite({ cap: false })'));
    save('bottle-pour.webp', await run('window.__pourSprite({ cap: false, tilt: 118 * Math.PI / 180, full: 0.62 })'));
  }
  if (what === 'all' || what === 'frames') {
    const r = await run('window.__pourFrames({ n: 24, w: 432, hgt: 432, q: 0.6 })');
    let total = 0;
    r.frames.forEach((u, i) => { total += save(`glass-${String(i).padStart(2, '0')}.webp`, u, 62, 45); });
    writeFileSync(join(outDir, 'frames.json'), JSON.stringify({ n: r.frames.length, p0: r.p0, p1: r.p1, frame: r.frame }, null, 1));
    console.log(`frames total ${(total / 1024).toFixed(1)} KB`);
  }
  ws.close();
} finally {
  chrome.kill();
  await sleep(300);
  rmSync(profile, { recursive: true, force: true });
}
