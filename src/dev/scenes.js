// /dev/scenes.html test page (P1-scenes). Cycles every scene with a tier toggle and a per-frame cost readout.
// Params: ?scene=<name>&tier=full|lite|reduced&grid=1&p=<0..1>
import '../styles/tokens.css';
import '../styles/base.css';
import '../styles/scenes.css';
import { mountScene, SCENE_NAMES } from '../fx/index.js';

const qs = new URLSearchParams(location.search);
let scene = SCENE_NAMES.includes(qs.get('scene')) ? qs.get('scene') : 'embers';
let tier = ['full', 'lite', 'reduced'].includes(qs.get('tier')) ? qs.get('tier') : 'full';
const prog = parseFloat(qs.get('p') ?? '0.5');
let cycle = null;

const main = document.querySelector('#main');
main.innerHTML = `<h1 style="font-size:48px">Scenes</h1>
<div class="sd-bar"><div class="sd-group" id="sd-scenes"></div><div class="sd-group" id="sd-tiers"></div><button class="sd-btn" id="sd-cycle" aria-pressed="false">Auto-cycle</button><button class="sd-btn" id="sd-grid" aria-pressed="false">Grid</button></div>
<div class="sd-stage" id="sd-stage"></div><p class="sd-stats" id="sd-stats"></p><div class="sd-grid" id="sd-gridwrap" hidden></div>`;
const $ = (s) => document.querySelector(s);
const btn = (parent, label, on, pressed) => { const b = document.createElement('button'); b.className = 'sd-btn'; b.textContent = label; b.setAttribute('aria-pressed', String(!!pressed)); b.onclick = on; parent.appendChild(b); return b; };

let handle = null, cells = [];
function mountStage() {
  handle?.dispose(); $('#sd-stage').innerHTML = '';
  handle = mountScene($('#sd-stage'), scene, { tier });
  const copy = document.createElement('div'); copy.className = 'sd-copy'; copy.innerHTML = `<h2>${scene.replace('myth:', '')}</h2><p class="label">${scene} / ${tier}</p>`; $('#sd-stage').appendChild(copy);
  handle.setProgress(prog); handle.start();
  [...$('#sd-scenes').children].forEach((b) => b.setAttribute('aria-pressed', String(b.textContent === scene)));
  [...$('#sd-tiers').children].forEach((b) => b.setAttribute('aria-pressed', String(b.textContent === tier)));
}
SCENE_NAMES.forEach((n) => btn($('#sd-scenes'), n, () => { scene = n; mountStage(); }));
['full', 'lite', 'reduced'].forEach((t) => btn($('#sd-tiers'), t, () => { tier = t; mountStage(); if (!$('#sd-gridwrap').hidden) mountGrid(); }));
$('#sd-cycle').onclick = (e) => {
  if (cycle) { clearInterval(cycle); cycle = null; e.target.setAttribute('aria-pressed', 'false'); return; }
  e.target.setAttribute('aria-pressed', 'true');
  cycle = setInterval(() => { scene = SCENE_NAMES[(SCENE_NAMES.indexOf(scene) + 1) % SCENE_NAMES.length]; mountStage(); }, 6000);
};
function mountGrid() {
  cells.forEach((h) => h.dispose()); const w = $('#sd-gridwrap'); w.innerHTML = ''; cells = [];
  SCENE_NAMES.forEach((n) => { const c = document.createElement('div'); c.className = 'sd-cell'; c.innerHTML = `<span>${n}</span>`; w.appendChild(c); const h = mountScene(c, n, { tier }); h.setProgress(prog); h.start(); cells.push(h); });
}
$('#sd-grid').onclick = (e) => { const w = $('#sd-gridwrap'); w.hidden = !w.hidden; e.target.setAttribute('aria-pressed', String(!w.hidden)); w.hidden ? cells.forEach((h) => h.dispose()) : mountGrid(); };
if (qs.get('grid')) $('#sd-grid').click();
if (qs.get('cycle')) $('#sd-cycle').click();
setInterval(() => { const s = handle?.stats; if (s) $('#sd-stats').textContent = `${scene} [${s.tier || tier}]  draw avg ${s.avg.toFixed(2)} ms  max ${s.max.toFixed(2)} ms  frames ${s.frames ?? 0}`; window.__sceneStats = s; }, 500);
mountStage();
