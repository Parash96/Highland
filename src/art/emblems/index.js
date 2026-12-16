// Highland emblems: the house mark and one emblem per brand, all fine-line SVG under the shared
// spec in kit.js. Our own drawings: nothing is traced from client marks. The house emblem is
// deliberately unlike the HD logo (no wreath, no solid triangles): a moon ring, two jagged snow
// peaks, valley mist and only a hint of laurel outside the ring.
import { shell, rings, path, circle, dot, sprig, onRing } from './kit.js';

const f = (n) => Math.round(n * 100) / 100;

// ---------------------------------------------------------------- house
function house() {
  return [
    rings(0),
    // the two peaks (main summit 90,62; second 126,72)
    path('M32 122L54 104L62 109L90 62L108 92L126 72L146 104L154 99L168 122', 0.22),
    // snow lines under each summit, and the main crest
    path('M81.7 76L85.5 79.5L89 75L93 80L98.4 76M117.9 81L121.5 84L125 80.5L128.5 84.5L131.6 81', 0.5),
    path('M90 62L95 80L93 90L99 103', 0.55),
    // crescent moon
    path('M128 42A10 10 0 0 0 128 62A6.5 10 0 0 1 128 42Z', 0.4),
    // valley mist
    path('M38 132H94M104 132H162', 0.62),
    path('M50 141H150', 0.68),
    path('M66 150H134', 0.74),
    path('M100 158L103 162L100 166L97 162Z', 0.8),
    // a star and the night sky accents
    path('M70 43V53M65 48H75', 0.78),
    dot(57, 70, 1, 0.85), dot(108, 38, 0.8, 0.88), dot(150, 82, 0.9, 0.9), dot(84, 34, 0.7, 0.92),
    // laurel hints outside the ring, lower arcs only
    sprig(100, 100, 88, 102, 162, { leaves: 5, len: 11, wid: 3.4, innerLen: 6.5, delay: 0.72 }),
    sprig(100, 100, 88, 78, 18, { leaves: 5, len: 11, wid: 3.4, innerLen: 6.5, delay: 0.72 }),
    dot(100, 190, 1.2, 0.95),
    // the zenith mark
    path('M100 6V16M95 11H105', 0.15),
  ].join('');
}

// ---------------------------------------------------------------- Bandipur: hill-town roofline at dawn
function bandipur() {
  const rays = Array.from({ length: 9 }, (_, i) => {
    const a = 180 + 22.5 * i;
    const [x0, y0] = onRing(100, 92, 30, a), [x1, y1] = onRing(100, 92, i % 2 ? 35 : 39, a);
    return `M${f(x0)} ${f(y0)}L${f(x1)} ${f(y1)}`;
  }).join('');
  return [
    rings(0),
    path('M76 92A24 24 0 0 1 124 92', 0.2), // the sun on the horizon
    path(rays, 0.35),
    path('M30 100Q56 86 76 92M124 92Q150 84 170 100', 0.3), // far hills
    // roofline: gabled houses and a tiered temple in the middle
    path('M38 134V120L50 111L62 120V134M64 134V116L75 108L86 116V134', 0.45),
    path('M90 134V122M110 134V122M82 122L100 113L118 122M92 113V109M108 113V109M86 109L100 101L114 109M100 101V95', 0.5),
    path('M114 134V118L126 110L138 118V134M140 134V122L151 114L162 122V134', 0.55),
    path('M45 125H48M54 125H57M71 122H74M78 122H81M121 124H124M128 124H131M147 127H150M153 127H156M98 134V127H102V134', 0.7),
    path('M32 134H168', 0.6),
    path('M48 144H152M64 152H136', 0.75),
    dot(60, 70, 0.9), dot(146, 66, 0.8),
  ].join('');
}

// ---------------------------------------------------------------- Gurkhas & Guns: crossed kukris in a laurel
function kukri() {
  // local frame: handle at the origin pointing down, blade up with a forward belly; tip near (14,-84)
  return [
    path('M-4 0C-6 -20 -6 -40 -2 -56C2 -70 8 -80 17 -88C21 -72 23 -56 15 -40C9 -27 5 -12 5 0Z', 0.25),
    path('M1 -5L3.5 -2.5L1 0', 0.55), // the cho notch
    path('M-10 2H11', 0.4),
    path('M-5 2L-6 26Q0 30 6 26L5 2M-5.5 10H5.5M-5.8 18H5.8', 0.45),
    path('M-8.5 29H8.5', 0.5),
    path('M0 -9C-1 -26 -1 -44 3 -58C6 -68 10 -76 15 -82', 0.6), // the spine line
  ].join('');
}
function gurkhasGuns() {
  return [
    rings(0),
    `<g transform="translate(80 140) rotate(28)">${kukri()}</g>`,
    `<g transform="translate(120 140) rotate(-28) scale(-1 1)">${kukri()}</g>`,
    sprig(100, 100, 62, 104, 200, { leaves: 6, len: 8, wid: 2.6, innerLen: 5, delay: 0.6 }),
    sprig(100, 100, 62, 76, -20, { leaves: 6, len: 8, wid: 2.6, innerLen: 5, delay: 0.6 }),
    dot(100, 168, 1.2),
  ].join('');
}

// ---------------------------------------------------------------- Yeti: a footprint in a snow ring
function yeti() {
  const flakes = Array.from({ length: 8 }, (_, i) => {
    const [x, y] = onRing(100, 100, 64, -90 + 45 * i + 22.5);
    let d = '';
    for (let k = 0; k < 3; k++) {
      const a = (k * 60 + 90) * Math.PI / 180, r = 3.6;
      d += `M${f(x - Math.cos(a) * r)} ${f(y - Math.sin(a) * r)}L${f(x + Math.cos(a) * r)} ${f(y + Math.sin(a) * r)}`;
    }
    return d;
  }).join('');
  return [
    rings(0),
    path(flakes, 0.7),
    // the sole
    path('M95 148C82 147 78 130 81 115C84 100 82 90 88 82C95 73 113 73 118 86C123 99 115 110 117 125C119 141 108 149 95 148Z', 0.25),
    // toes
    path('M78 74a5 6.2 -18 1 0 10 -1a5 6.2 -18 1 0 -10 1Z', 0.45),
    path('M90 63a5 6.6 -8 1 0 10 0a5 6.6 -8 1 0 -10 0Z', 0.5),
    path('M103 61a4.6 6 6 1 0 9.2 1a4.6 6 6 1 0 -9.2 -1Z', 0.55),
    path('M115 66a4 5.2 16 1 0 8 1.6a4 5.2 16 1 0 -8 -1.6Z', 0.6),
    path('M124 75a3.4 4.4 26 1 0 6.6 2.2a3.4 4.4 26 1 0 -6.6 -2.2Z', 0.65),
    path('M92 104Q96 120 94 134', 0.75), // a crease
    dot(100, 30, 1), dot(100, 170, 1),
  ].join('');
}

// ---------------------------------------------------------------- Highlander: glacier peak with a sun
function highlander() {
  const rays = Array.from({ length: 12 }, (_, i) => {
    const a = i * 30;
    const [x0, y0] = onRing(134, 60, 13, a), [x1, y1] = onRing(134, 60, i % 2 ? 16 : 18.5, a);
    return `M${f(x0)} ${f(y0)}L${f(x1)} ${f(y1)}`;
  }).join('');
  return [
    rings(0),
    circle(134, 60, 9, 0.3),
    path(rays, 0.45),
    path('M30 138L62 102L72 110L100 56L120 92L128 86L170 138', 0.2),
    // glacier facets and the snow line
    path('M100 56L97 85L104 110L99 138M104 80L112 98', 0.5),
    path('M87.6 80L92 84L96 79L100 85L104 80L108.5 84L113.3 80', 0.6),
    path('M40 148H160M56 156H144', 0.7),
    dot(66, 62, 0.9), dot(80, 44, 0.7),
  ].join('');
}

// ---------------------------------------------------------------- Virgin: a honey drop with a V crest
function virgin() {
  const hex = (cx, cy, r = 5.4) => {
    let d = '';
    for (let i = 0; i < 6; i++) {
      const [x, y] = onRing(cx, cy, r, 30 + i * 60);
      d += `${i ? 'L' : 'M'}${f(x)} ${f(y)}`;
    }
    return d + 'Z';
  };
  return [
    rings(0),
    path('M100 40C100 40 68 86 68 112A32 32 0 0 0 132 112C132 86 100 40 100 40Z', 0.2),
    path('M80 112Q80 98 88 86', 0.55), // the highlight
    path('M85 98H115V114Q115 131 100 138Q85 131 85 114Z', 0.4), // crest
    path('M92 105L100 127L108 105', 0.6), // V
    path(hex(88.6, 158) + hex(100, 158) + hex(111.4, 158), 0.7),
    dot(100, 30, 1),
  ].join('');
}

// ---------------------------------------------------------------- Challenger: pine ridge with 1995
function pine(x, y, h, w) {
  let d = `M${x} ${y}V${f(y - h * 0.18)}`;
  for (let k = 0; k < 3; k++) {
    const ay = y - h + k * h * 0.27, ww = w * (0.55 + 0.25 * k), dy = h * 0.3;
    d += `M${f(x - ww)} ${f(ay + dy)}L${x} ${f(ay)}L${f(x + ww)} ${f(ay + dy)}`;
  }
  return d;
}
function challenger() {
  // y on the drawn ridge (two quadratic segments whose control points sit at mid-x, so t is linear in x)
  const ridgeY = (x) => {
    const [y0, c, y1, t] = x <= 100 ? [120, 100, 108, (x - 28) / 72] : [108, 116, 100, (x - 100) / 72];
    return (1 - t) ** 2 * y0 + 2 * (1 - t) * t * c + t * t * y1;
  };
  const trees = [[48, 22, 6], [60, 30, 7.5], [73, 38, 9], [88, 28, 7], [102, 34, 8], [117, 26, 6.5], [131, 32, 8], [146, 22, 6]]
    .map(([x, h, w]) => pine(x, f(ridgeY(x)), h, w)).join('');
  return [
    rings(0),
    path('M28 120Q64 100 100 108Q136 116 172 100', 0.2),
    path(trees, 0.4),
    path('M64 132H136M76 164H124', 0.6),
    `<text x="100" y="155" text-anchor="middle" class="e-acc" data-d="0.8" style="fill:var(--gold,#b39562);stroke:none;font-family:'Bodoni Moda',Didot,serif;font-size:20px;letter-spacing:0.18em">1995</text>`,
    dot(140, 56, 0.9), dot(62, 60, 0.8), path('M118 44V52M114 48H122', 0.75),
  ].join('');
}

const BUILDERS = {
  house,
  bandipur,
  'gurkhas-guns': gurkhasGuns,
  yeti,
  highlander,
  virgin,
  challenger,
};

const TITLES = {
  house: 'Highland Distillery house emblem',
  bandipur: 'Bandipur emblem',
  'gurkhas-guns': 'Gurkhas and Guns emblem',
  yeti: 'Yeti emblem',
  highlander: 'Highlander emblem',
  virgin: 'Virgin emblem',
  challenger: 'Challenger emblem',
};

export const EMBLEM_NAMES = Object.keys(BUILDERS);

/**
 * SVG markup for an emblem.
 * @param {string} name 'house' or a brand slug
 * @param {{ title?: string|false, className?: string }} [opts] title false = decorative (aria-hidden)
 */
export function emblemSVG(name, { title, className = 'emblem' } = {}) {
  const build = BUILDERS[name];
  if (!build) throw new Error(`emblemSVG: unknown emblem ${name}`);
  const t = title === false ? '' : (title ?? TITLES[name]);
  return shell(build(), { title: t, className: `${className} emblem--${name}` });
}

/**
 * Draw an emblem in by stroke-dashoffset (needs GSAP's gsap passed in, so this file stays DOM-free).
 * Every stroked element draws over `duration`, staggered by its data-d hint; accents fade in last.
 * @returns a gsap timeline
 */
export function drawEmblem(gsap, svg, { duration = 2.4, ease = 'power2.inOut' } = {}) {
  const strokes = svg.querySelectorAll('[pathLength]');
  const accents = svg.querySelectorAll('.e-acc');
  gsap.set(strokes, { strokeDasharray: 1, strokeDashoffset: 1 });
  gsap.set(accents, { opacity: 0 });
  const tl = gsap.timeline();
  const span = duration * 0.55;
  strokes.forEach((el) => {
    const d = Number(el.dataset.d) || 0;
    tl.to(el, { strokeDashoffset: 0, duration: duration - span * d, ease }, span * d);
  });
  accents.forEach((el) => {
    const d = Number(el.dataset.d) || 0.9;
    tl.to(el, { opacity: 1, duration: 0.6, ease: 'power2.out' }, duration * d);
  });
  return tl;
}
