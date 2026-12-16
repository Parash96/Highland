// /dev/bottles.html test page (owned by P1-bottles).
//   default            the six bottles in a grid; click a card to give it the live canvas
//   ?q=full|lite|reduced  force the bottle tier (also the toolbar)
//   ?solo=<slug>[&p=0..1]  one large bottle (reference comparisons are composed outside the app)
//   ?render=sprites    render the lite sprites for scripts/render-sprites.mjs (window.__sprites)
//   ?y=<px>            scroll there after load (screenshots)
import '../styles/tokens.css';
import '../styles/base.css';
import '../styles/bottles.css';
import { mountBottle, renderSprites } from '../three/bottle.js';
import { slugs } from '../data/brands.js';

const params = new URLSearchParams(location.search);
const main = document.getElementById('main');
const list = main.querySelector('.range__list');

if (params.get('label')) { // label art check: ?label=<slug>&aspect=<w/h>&arc=<rad>
  list.remove();
  import('../three/labelTexture.js').then(async ({ drawLabel }) => {
    const { bySlug } = await import('../data/brands.js');
    const P = await drawLabel(bySlug[params.get('label')], { aspect: Number(params.get('aspect') || 2.4), arc: Number(params.get('arc') || 3.4), frontArc: Number(params.get('front') || 1.9) });
    for (const c of [P.color, P.orm, P.bump]) { c.style.cssText = 'width:100%;height:auto;margin-top:16px'; main.appendChild(c); }
  });
} else if (params.get('render') === 'sprites') {
  list.remove();
  window.__sprites = (async () => {
    const want = (params.get('slugs') || slugs.join(',')).split(',');
    const all = {};
    for (const slug of want) all[slug] = await renderSprites(slug);
    return all;
  })().catch((e) => ({ error: String(e && e.stack || e) }));
} else if (params.get('solo')) {
  const slug = params.get('solo');
  list.remove();
  const fig = document.createElement('div');
  fig.className = 'dev-compare';
  fig.innerHTML = `<figure><div data-bottle-slot="${slug}"></div><figcaption>${slug}: ${params.get('q') || 'auto'} tier</figcaption></figure>`;
  main.appendChild(fig);
  const b = mountBottle(fig.querySelector('[data-bottle-slot]'), slug, { interactive: true, quality: params.get('q') || undefined, turn: Number(params.get('turn')) || undefined });
  if (params.get('p')) b.setProgress(Number(params.get('p')));
  b.ready.then(() => b.start());
} else {
  let quality = params.get('q') || undefined;
  let cold = 'auto';
  let handles = [];
  let focus = 0;
  const bar = document.createElement('div');
  bar.className = 'dev-bottles__bar';
  bar.innerHTML = `
    <fieldset data-k="q"><legend>Tier</legend><button data-v="">Auto</button><button data-v="full">Full</button><button data-v="lite">Lite</button><button data-v="reduced">Reduced</button></fieldset>
    <fieldset data-k="cold"><legend>Cold</legend><button data-v="auto">Auto</button><button data-v="on">On</button><button data-v="off">Off</button></fieldset>
    <label>Progress <input type="range" min="0" max="1" step="0.01" value="0.5" data-progress></label>
    <span data-fps></span>`;
  list.before(bar);
  const sync = () => {
    bar.querySelectorAll('[data-k="q"] button').forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.v || undefined) === quality)));
    bar.querySelectorAll('[data-k="cold"] button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === cold)));
    list.querySelectorAll('li').forEach((li, i) => li.classList.toggle('is-focus', i === focus));
  };
  const mountAll = () => {
    handles.forEach((h) => h.dispose());
    handles = [...list.querySelectorAll('[data-bottle-slot]')].map((slot, i) => {
      const o = { interactive: true, quality, active: i === focus };
      if (cold !== 'auto') o.cold = cold === 'on';
      return mountBottle(slot, slot.dataset.bottleSlot, o);
    });
    Promise.all(handles.map((h) => h.ready)).then(() => handles.forEach((h) => h.start()));
    sync();
  };
  bar.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    const k = btn.closest('fieldset').dataset.k;
    if (k === 'q') quality = btn.dataset.v || undefined;
    if (k === 'cold') cold = btn.dataset.v;
    mountAll();
  });
  bar.querySelector('[data-progress]').addEventListener('input', (e) => handles.forEach((h) => h.setProgress(e.target.value)));
  list.addEventListener('click', (e) => {
    const li = e.target.closest('li');
    if (!li) return;
    focus = [...list.children].indexOf(li);
    handles.forEach((h, i) => h.setActive(i === focus));
    sync();
  });
  mountAll();
  // fps readout (median of the last 120 frames)
  const fpsEl = bar.querySelector('[data-fps]');
  const times = []; let last = 0;
  const tick = (t) => {
    if (last) times.push(t - last);
    last = t;
    if (times.length >= 120) { times.sort((a, b) => a - b); const med = times[60]; window.__fps = 1000 / med; fpsEl.textContent = `${(1000 / med).toFixed(0)} fps`; times.length = 0; }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

const y = Number(params.get('y'));
if (y) addEventListener('load', () => setTimeout(() => scrollTo(0, y), 300));
