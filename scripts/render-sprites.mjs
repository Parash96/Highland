// Render the lite-tier bottle sprites (public/bottles/<slug>-{l,front,r}.webp) from the live 3D bottles.
// No dependencies: drives the installed Chrome over the DevTools protocol with Node's built-in WebSocket.
//
//   1. npm run dev (or any server for this repo)          e.g. http://localhost:5173
//   2. node scripts/render-sprites.mjs [baseUrl] [slug,slug]
//
// Chrome runs headless with the GPU on, loads dev/bottles.html?render=sprites&tier=full, and the page
// renders each view over black and over white and differences them into alpha (see renderSprites()).
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const base = process.argv[2] || 'http://localhost:5173';
const only = process.argv[3] ? `&slugs=${process.argv[3]}` : '';
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9300 + Math.floor(Math.random() * 400);
const outDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'bottles');
const profile = mkdtempSync(join(tmpdir(), 'hd-sprites-'));

const chrome = spawn(CHROME, [
  '--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--enable-gpu', '--ignore-gpu-blocklist', '--hide-scrollbars', '--window-size=1200,1800', 'about:blank',
], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function json(path, method = 'GET') {
  for (let i = 0; i < 50; i++) {
    try { const r = await fetch(`http://127.0.0.1:${PORT}${path}`, { method }); if (r.ok) return r.json(); } catch { /* starting */ }
    await sleep(200);
  }
  throw new Error('Chrome did not open its DevTools port');
}

try {
  const target = await json(`/json/new?${encodeURIComponent(`${base}/dev/bottles.html?render=sprites&tier=full${only}`)}`, 'PUT');
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let id = 0; const pending = new Map();
  ws.onmessage = (e) => { const m = JSON.parse(e.data); pending.get(m.id)?.(m); pending.delete(m.id); };
  const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  await sleep(1500);
  let res;
  for (let i = 0; i < 40; i++) { // wait for the page to publish window.__sprites
    res = await send('Runtime.evaluate', { expression: 'window.__sprites', awaitPromise: true, returnByValue: true, timeout: 180000 });
    if (res.result?.result?.value) break;
    await sleep(500);
  }
  const all = res.result?.result?.value;
  if (!all || all.error) throw new Error(all?.error || 'no sprites returned');
  mkdirSync(outDir, { recursive: true });
  for (const [slug, views] of Object.entries(all)) {
    for (const [view, url] of Object.entries(views)) {
      const buf = Buffer.from(url.split(',')[1], 'base64');
      writeFileSync(join(outDir, `${slug}-${view}.webp`), buf);
      console.log(`${slug}-${view}.webp  ${(buf.length / 1024).toFixed(1)} KB`);
    }
  }
  ws.close();
} finally {
  chrome.kill();
  await sleep(300);
  rmSync(profile, { recursive: true, force: true });
}
