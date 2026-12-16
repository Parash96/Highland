// Label art for the 3D bottles, drawn by us on a canvas (nothing is traced from the real labels).
// Each label is painted three times in one pass:
//   color  the printed label (paper grain, ink printed with multiply, brass foil)
//   orm    G = roughness, B = metalness: the foil is metal and glossy, paper is matte
//   bump   foil and embossed parts are raised
// The art keeps to the house language: Bodoni Moda display, Inter Tight labels, brass fine line.
import { rng } from './materials/maps.js';

const FONTS = [
  '500 64px "Bodoni Moda"',
  '400 64px "Bodoni Moda"',
  'italic 400 64px "Bodoni Moda"',
  '500 32px "Inter Tight"',
  '400 32px "Inter Tight"',
  '300 32px "Inter Tight"',
];

let fontsReady = null;
/** Canvas text needs the faces loaded first, or the browser silently draws a fallback. */
export function loadLabelFonts() {
  if (fontsReady) return fontsReady;
  const fs = document.fonts;
  if (!fs?.load) return (fontsReady = Promise.resolve());
  fontsReady = Promise.all([
    ...FONTS.map((f) => fs.load(f, 'ABCabc 0123')),
    fs.load('400 48px "Tiro Devanagari Hindi"', 'बन्दीपुर येती'),
  ]).then(() => fs.ready).catch(() => {});
  return fontsReady;
}

// Per-brand art direction. Colours are our own reading of each brand's tint, not copies of the labels.
const STYLES = {
  bandipur: {
    layout: 'classic', paper: '#eee3cc', ink: '#2a1f16', accent: '#a5521d', emblem: 'dawn',
    name: ['BANDIPUR'], sub: 'Blended Malt Scotch Whisky', line: 'Small batches, patiently married', vol: '750 ml',
  },
  'gurkhas-guns': {
    layout: 'medallion', paper: '#17120e', ink: '#e9dcc3', accent: '#c8782e', emblem: 'khukuri', dark: true,
    name: ['GURKHAS', '& GUNS'], sub: 'Finest Blended Whiskey', line: 'Double Cask Matured', vol: '750 ml', ring: 'DOUBLE CASK · MATURED · ',
  },
  yeti: {
    layout: 'bold', paper: '#f3f4f1', ink: '#1e3678', accent: '#233e8f', emblem: 'peaks',
    name: ['YETI'], sub: 'Vodka', line: 'Quadruple distilled · Triple platinum filtered', vol: '750 ml',
  },
  highlander: {
    layout: 'diagonal', paper: '#f1f6f8', ink: '#0d3f63', accent: '#1090d0', emblem: 'crystal',
    name: ['Highlander'], sub: 'Pure White Vodka', line: 'Glacier water · Grain spirit', vol: '750 ml',
  },
  virgin: {
    layout: 'monogram', paper: '#111012', ink: '#e8dcc0', accent: '#d09030', emblem: 'monogram', dark: true,
    name: ['VIRGIN'], sub: 'Deluxe Blend Whisky', line: 'Highland Distillery', vol: null,
  },
  challenger: {
    layout: 'classic', paper: '#ebe2cb', ink: '#17402b', accent: '#1f5a3a', emblem: 'laurel',
    name: ['CHALLENGER'], sub: 'The Original Blended Malts', line: 'Est. 1995', vol: null,
  },
};

const FOIL = '#cfae72';
const ORM_PAPER = 'rgb(0,205,0)';
const ORM_INK = 'rgb(0,175,0)';
const ORM_FOIL = 'rgb(0,62,255)';
const ORM_VARNISH = 'rgb(0,120,0)';

/** Three canvases drawn in lockstep. `kind`: 'ink' (printed), 'foil' (brass hot-foil), 'emboss' (blind emboss). */
function painter(W, H, style) {
  const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
  const color = mk(); const orm = mk(); const bump = mk();
  const cc = color.getContext('2d'); const oc = orm.getContext('2d'); const bc = bump.getContext('2d');
  cc.fillStyle = style.paper; cc.fillRect(0, 0, W, H);
  oc.fillStyle = style.dark ? ORM_VARNISH : ORM_PAPER; oc.fillRect(0, 0, W, H);
  bc.fillStyle = '#808080'; bc.fillRect(0, 0, W, H);
  const foilGrad = cc.createLinearGradient(0, 0, 0, H);
  foilGrad.addColorStop(0, '#b8955a'); foilGrad.addColorStop(0.45, '#e2c58d'); foilGrad.addColorStop(1, '#a8874f');
  const P = {
    color, orm, bump, W, H,
    /** draw(ctx, style) must set its own path/text and call fill/stroke with the given style */
    el(kind, draw, inkColor = style.ink) {
      cc.save(); oc.save(); bc.save();
      if (kind === 'foil') {
        draw(cc, foilGrad);
        draw(oc, ORM_FOIL);
        bc.filter = `blur(${Math.max(1, H / 600)}px)`; draw(bc, '#d8d8d8');
      } else if (kind === 'emboss') {
        draw(bc, '#b0b0b0');
      } else {
        if (!style.dark && inkColor !== '#ffffff') cc.globalCompositeOperation = 'multiply';
        cc.globalAlpha = 0.94;
        draw(cc, inkColor);
        draw(oc, ORM_INK);
        bc.filter = 'blur(1px)'; draw(bc, '#8a8a8a');
      }
      cc.restore(); oc.restore(); bc.restore();
    },
  };
  return P;
}

/** Paper grain and a few fibres, multiplied into the colour; a faint tooth into the bump. */
function grain(P, seed, dark) {
  const r = rng(seed);
  const cc = P.color.getContext('2d');
  const img = cc.getImageData(0, 0, P.W, P.H);
  const d = img.data;
  const amp = dark ? 7 : 11;
  for (let i = 0; i < d.length; i += 4) {
    const n = (r() - 0.5) * amp;
    d[i] += n; d[i + 1] += n; d[i + 2] += n * 0.9;
  }
  cc.putImageData(img, 0, 0);
  cc.save();
  cc.globalAlpha = dark ? 0.05 : 0.07;
  cc.strokeStyle = dark ? '#ffffff' : '#5a4630';
  for (let i = 0; i < 260; i++) {
    const x = r() * P.W; const y = r() * P.H; const a = r() * 6.28; const l = 6 + r() * 22;
    cc.lineWidth = 0.6 + r() * 0.8;
    cc.beginPath(); cc.moveTo(x, y); cc.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + (r() - 0.5) * 6, y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); cc.stroke();
  }
  cc.restore();
  // edge wear: labels darken a touch where the paper meets the glass
  const v = cc.createLinearGradient(0, 0, 0, P.H);
  v.addColorStop(0, 'rgba(0,0,0,.10)'); v.addColorStop(0.06, 'rgba(0,0,0,0)'); v.addColorStop(0.94, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.12)');
  cc.fillStyle = v; cc.fillRect(0, 0, P.W, P.H);
  const bc = P.bump.getContext('2d');
  const bi = bc.getImageData(0, 0, P.W, P.H);
  for (let i = 0; i < bi.data.length; i += 4) { const n = (r() - 0.5) * 10; bi.data[i] += n; bi.data[i + 1] += n; bi.data[i + 2] += n; }
  bc.putImageData(bi, 0, 0);
}

// ---------- type helpers ----------
function text(ctx, str, x, y, { font, size, spacing = 0, align = 'center', fit = 0 }) {
  let s = size;
  ctx.font = `${font.replace('$', `${s}px`)}`;
  ctx.letterSpacing = `${spacing * s}px`;
  if (fit) {
    const w = ctx.measureText(str).width;
    if (w > fit) { s = (s * fit) / w; ctx.font = font.replace('$', `${s}px`); ctx.letterSpacing = `${spacing * s}px`; }
  }
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  // letterSpacing adds trailing space after the last glyph: shift centred text back by half of it
  const shift = align === 'center' ? (spacing * s) / 2 : 0;
  ctx.fillText(str, x + shift, y);
  return s;
}
const DISPLAY = '500 $ "Bodoni Moda", "Didot", serif';
const DISPLAY_IT = 'italic 400 $ "Bodoni Moda", "Didot", serif';
const SANS = '500 $ "Inter Tight", system-ui, sans-serif';
const SANS_L = '400 $ "Inter Tight", system-ui, sans-serif';
const DEVA = '400 $ "Tiro Devanagari Hindi", serif';

function rule(ctx, x0, x1, y, w) { ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke(); }
function diamond(ctx, x, y, r) { ctx.beginPath(); ctx.moveTo(x, y - r); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r); ctx.lineTo(x - r, y); ctx.closePath(); ctx.fill(); }
function ruleDiamond(ctx, cx, y, half, s, style) {
  ctx.strokeStyle = style; ctx.fillStyle = style;
  rule(ctx, cx - half, cx - 14 * s, y, 1.6 * s);
  rule(ctx, cx + 14 * s, cx + half, y, 1.6 * s);
  diamond(ctx, cx, y, 6 * s);
}

// ---------- emblems (fine line, viewBox-free: centred at cx,cy with radius R) ----------
function leafBranch(ctx, cx, cy, R, dir, s) {
  // a laurel branch along a quarter circle; dir = -1 left, 1 right
  ctx.beginPath();
  ctx.arc(cx, cy, R, Math.PI / 2 + dir * 0.25, Math.PI / 2 + dir * 1.9, dir < 0);
  ctx.stroke();
  for (let i = 0; i < 7; i++) {
    const a = Math.PI / 2 + dir * (0.45 + i * 0.22);
    const x = cx + Math.cos(a) * R; const y = cy + Math.sin(a) * R;
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(a + (dir > 0 ? Math.PI / 2 : -Math.PI / 2) + side * 0.6 * dir);
      ctx.beginPath();
      ctx.ellipse(0, -R * 0.075, R * 0.035, R * 0.085, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }
}

const EMBLEMS = {
  dawn(ctx, cx, cy, R, s) {
    ctx.beginPath(); ctx.arc(cx, cy + R * 0.25, R * 0.42, Math.PI, 0); ctx.stroke();
    for (let i = 0; i <= 10; i++) {
      const a = Math.PI + (i / 10) * Math.PI;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * R * 0.55, cy + R * 0.25 + Math.sin(a) * R * 0.55);
      ctx.lineTo(cx + Math.cos(a) * R * (i % 2 ? 0.72 : 0.82), cy + R * 0.25 + Math.sin(a) * R * (i % 2 ? 0.72 : 0.82));
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(cx - R * 1.25, cy + R * 0.25);
    [[-0.8, -0.05], [-0.55, 0.12], [-0.25, -0.15], [0.05, 0.1], [0.35, -0.08], [0.7, 0.14], [1.25, 0.25]].forEach(([x, y]) => ctx.lineTo(cx + x * R, cy + R * 0.25 + y * R));
    ctx.stroke();
    rule(ctx, cx - R * 1.25, cx + R * 1.25, cy + R * 0.4, 1.2 * s);
  },
  khukuri(ctx, cx, cy, R, s) {
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, R * 0.9, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, R * 0.62, 0, Math.PI * 2); ctx.stroke();
    for (const dir of [-1, 1]) { // two crossed khukuri: a forward-curved blade and a short grip
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(dir * 0.75);
      ctx.beginPath();
      ctx.moveTo(-R * 0.04, R * 0.5);
      ctx.lineTo(-R * 0.04, R * 0.2);
      ctx.quadraticCurveTo(-R * 0.12, -R * 0.1, dir * R * 0.02, -R * 0.5);
      ctx.quadraticCurveTo(R * 0.16, -R * 0.05, R * 0.05, R * 0.2);
      ctx.lineTo(R * 0.05, R * 0.5);
      ctx.closePath();
      ctx.stroke();
      rule(ctx, -R * 0.1, R * 0.11, R * 0.2, 1.4 * s);
      ctx.restore();
    }
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      ctx.beginPath(); ctx.arc(cx + Math.cos(a) * R * 0.76, cy + Math.sin(a) * R * 0.76, 1.6 * s, 0, Math.PI * 2); ctx.fill();
    }
  },
  peaks(ctx, cx, cy, R, s) {
    const base = cy + R * 0.45;
    ctx.beginPath();
    ctx.moveTo(cx - R * 1.3, base);
    [[-0.75, -0.25], [-0.45, 0.05], [0, -0.75], [0.4, -0.05], [0.7, -0.35], [1.3, base - cy]].forEach(([x, y], i, a) => ctx.lineTo(cx + x * R, i === a.length - 1 ? base : cy + y * R));
    ctx.stroke();
    ctx.beginPath(); // snow line on the main peak
    ctx.moveTo(cx - R * 0.2, cy - R * 0.42); ctx.lineTo(cx - R * 0.07, cy - R * 0.33); ctx.lineTo(cx + R * 0.03, cy - R * 0.45); ctx.lineTo(cx + R * 0.14, cy - R * 0.36);
    ctx.stroke();
    ctx.beginPath(); ctx.arc(cx + R * 0.95, cy - R * 0.75, R * 0.16, -1.1, 2.3); ctx.stroke();
    for (const [x, y] of [[-1, -0.8], [-0.55, -0.95], [0.45, -0.95], [-1.2, -0.35]]) diamond(ctx, cx + x * R, cy + y * R, 2.6 * s);
  },
  crystal(ctx, cx, cy, R, s) {
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 6; i++) {
      ctx.save(); ctx.translate(cx, cy); ctx.rotate((i * Math.PI) / 3);
      rule(ctx, 0, 0, 0, 0);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -R * 0.78); ctx.stroke();
      for (const t of [0.35, 0.58]) {
        ctx.beginPath(); ctx.moveTo(-R * 0.14, -R * (t + 0.12)); ctx.lineTo(0, -R * t); ctx.lineTo(R * 0.14, -R * (t + 0.12)); ctx.stroke();
      }
      ctx.restore();
    }
  },
  monogram(ctx, cx, cy, R, s) {
    ctx.font = `500 ${R * 1.9}px "Bodoni Moda", serif`;
    ctx.letterSpacing = '0px';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('V', cx, cy + R * 0.68);
    leafBranch(ctx, cx, cy - R * 0.05, R * 1.05, -1, s);
    leafBranch(ctx, cx, cy - R * 0.05, R * 1.05, 1, s);
  },
  laurel(ctx, cx, cy, R, s) {
    leafBranch(ctx, cx, cy - R * 0.1, R, -1, s);
    leafBranch(ctx, cx, cy - R * 0.1, R, 1, s);
    ctx.font = `500 ${R * 0.62}px "Bodoni Moda", serif`;
    ctx.letterSpacing = '0px';
    ctx.textAlign = 'center';
    ctx.fillText('C', cx, cy + R * 0.12);
  },
};

function emblem(P, name, cx, cy, R, s, kind = 'foil') {
  P.el(kind, (ctx, st) => {
    ctx.strokeStyle = st; ctx.fillStyle = st;
    ctx.lineWidth = 2.2 * s; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    EMBLEMS[name](ctx, cx, cy, R, s);
  });
}

function textOnRing(ctx, str, cx, cy, R, size, st) {
  ctx.font = SANS.replace('$', `${size}px`);
  ctx.letterSpacing = '0px';
  ctx.fillStyle = st; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const step = (Math.PI * 2) / str.length;
  for (let i = 0; i < str.length; i++) {
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(i * step - Math.PI / 2 + Math.PI / 2); ctx.translate(0, -R); ctx.fillText(str[i], 0, 0); ctx.restore();
  }
}

function frame(P, s, colW, style) {
  const { W, H } = P;
  const cx = W / 2;
  P.el('foil', (ctx, st) => {
    ctx.strokeStyle = st; ctx.fillStyle = st;
    rule(ctx, 0, W, 16 * s, 3 * s); rule(ctx, 0, W, 26 * s, 1.2 * s);
    rule(ctx, 0, W, H - 16 * s, 3 * s); rule(ctx, 0, W, H - 26 * s, 1.2 * s);
    if (colW < W * 0.96) { // the front panel: a fine inner frame with corner diamonds
      const x0 = cx - colW / 2; const x1 = cx + colW / 2;
      ctx.lineWidth = 1.2 * s;
      ctx.strokeRect(x0, 44 * s, colW, H - 88 * s);
      for (const [x, y] of [[x0, 44 * s], [x1, 44 * s], [x0, H - 44 * s], [x1, H - 44 * s]]) diamond(ctx, x, y, 5 * s);
    }
  });
  if (colW < W * 0.96) { // side panels: house line and a fine ridge pattern, seen as the bottle turns
    for (const side of [-1, 1]) {
      const px = cx + side * (colW / 2 + (W - colW) / 4);
      P.el('ink', (ctx, st) => {
        ctx.fillStyle = st;
        text(ctx, 'HIGHLAND DISTILLERY', px, H * 0.47, { font: SANS, size: 17 * s, spacing: 0.32 });
        text(ctx, 'NEPAL · SINCE 1993', px, H * 0.47 + 30 * s, { font: SANS_L, size: 14 * s, spacing: 0.3 });
      }, style.dark ? style.ink : style.accent);
      P.el('foil', (ctx, st) => {
        ctx.strokeStyle = st; ctx.lineWidth = 1.2 * s;
        ctx.beginPath();
        const w = Math.min((W - colW) / 2 - 60 * s, 380 * s); const y = H * 0.62;
        ctx.moveTo(px - w / 2, y);
        for (let i = 1; i <= 8; i++) ctx.lineTo(px - w / 2 + (w * i) / 8, y - (i % 2 ? 22 : 6) * s * (i === 4 || i === 5 ? 1.5 : 1));
        ctx.stroke();
        rule(ctx, px - w / 2, px + w / 2, y + 12 * s, 1 * s);
      });
    }
  }
}

function footer(P, s, colW, style, brand) {
  const { W, H } = P;
  const cx = W / 2;
  const y = H - 62 * s;
  const half = colW / 2 - 50 * s;
  P.el('ink', (ctx, st) => {
    ctx.fillStyle = st;
    if (style.vol) text(ctx, style.vol.toUpperCase(), cx - half, y, { font: SANS, size: 19 * s, spacing: 0.22, align: 'left' });
    if (brand.abv) text(ctx, `${brand.abv}% VOL`, cx + half, y, { font: SANS, size: 19 * s, spacing: 0.22, align: 'right' });
    text(ctx, 'HIGHLAND DISTILLERY', cx, y, { font: SANS_L, size: 15 * s, spacing: 0.34 });
  });
}

// ---------- layouts ----------
const LAYOUTS = {
  classic(P, st, brand, s, colW) {
    const { W, H } = P; const cx = W / 2;
    frame(P, s, colW, st);
    emblem(P, st.emblem, cx, H * 0.2, 62 * s, s);
    P.el('ink', (ctx, c) => { ctx.fillStyle = c; text(ctx, st.name[0], cx, H * 0.47, { font: DISPLAY, size: 132 * s, spacing: 0.06, fit: colW * 0.84 }); });
    P.el('foil', (ctx, c) => ruleDiamond(ctx, cx, H * 0.53, colW * 0.3, s, c));
    P.el('ink', (ctx, c) => { ctx.fillStyle = c; text(ctx, st.sub.toUpperCase(), cx, H * 0.6, { font: SANS, size: 24 * s, spacing: 0.3, fit: colW * 0.8 }); });
    P.el('ink', (ctx, c) => { ctx.fillStyle = c; text(ctx, brand.devanagari, cx, H * 0.7, { font: DEVA, size: 40 * s }); }, st.accent);
    P.el('ink', (ctx, c) => { ctx.fillStyle = c; text(ctx, st.line, cx, H * 0.78, { font: DISPLAY_IT, size: 30 * s, fit: colW * 0.8 }); });
    footer(P, s, colW, st, brand);
  },
  medallion(P, st, brand, s, colW) {
    const { W, H } = P; const cx = W / 2;
    frame(P, s, colW, st);
    P.el('foil', (ctx, c) => { ctx.fillStyle = c; text(ctx, st.name[0], cx, H * 0.2, { font: DISPLAY, size: 92 * s, spacing: 0.05, fit: colW * 0.86 }); });
    P.el('foil', (ctx, c) => { ctx.fillStyle = c; text(ctx, st.name[1], cx, H * 0.31, { font: DISPLAY, size: 92 * s, spacing: 0.05, fit: colW * 0.86 }); });
    P.el('ink', (ctx, c) => { ctx.fillStyle = c; text(ctx, st.sub.toUpperCase(), cx, H * 0.375, { font: SANS, size: 19 * s, spacing: 0.32 }); });
    const R = Math.min(H * 0.17, colW * 0.22);
    emblem(P, 'khukuri', cx, H * 0.58, R, s);
    P.el('foil', (ctx, c) => textOnRing(ctx, st.ring + st.ring, cx, H * 0.58, R * 1.12, 14 * s, c));
    P.el('foil', (ctx, c) => ruleDiamond(ctx, cx, H * 0.79, colW * 0.32, s, c));
    P.el('ink', (ctx, c) => { ctx.fillStyle = c; text(ctx, st.line.toUpperCase(), cx, H * 0.845, { font: SANS, size: 20 * s, spacing: 0.34 }); });
    footer(P, s, colW, st, brand);
  },
  bold(P, st, brand, s, colW) {
    const { W, H } = P; const cx = W / 2;
    // a continuous fine-line range of peaks around the whole bottle, under the type
    P.el('foil', (ctx, c) => {
      ctx.strokeStyle = c; ctx.lineWidth = 1.4 * s; ctx.lineJoin = 'round';
      const r = rng(5);
      for (const [yb, amp] of [[H * 0.9, 0.16], [H * 0.94, 0.08]]) {
        ctx.beginPath(); ctx.moveTo(0, yb);
        for (let x = 0; x <= W; x += 40 * s) ctx.lineTo(x, yb - (0.3 + r() * 0.7) * amp * H);
        ctx.lineTo(W, yb); ctx.stroke();
      }
      rule(ctx, 0, W, 16 * s, 3 * s); rule(ctx, 0, W, 26 * s, 1.2 * s); rule(ctx, 0, W, H - 16 * s, 3 * s);
    });
    emblem(P, 'peaks', cx, H * 0.2, 48 * s, s);
    // the back of a full wrap sits on the seam (u = 0 and u = 1): draw it at both edges so it joins
    for (const bx of [0, W]) {
      P.el('ink', (ctx, c) => {
        ctx.fillStyle = c;
        text(ctx, 'HIGHLAND DISTILLERY · NEPAL', bx, H * 0.46, { font: SANS, size: 18 * s, spacing: 0.3 });
        text(ctx, brand.facts?.[0]?.text || '', bx, H * 0.56, { font: DISPLAY_IT, size: 24 * s });
        text(ctx, `${brand.abv}% ALC./VOL. · 750 ML`, bx, H * 0.65, { font: SANS_L, size: 16 * s, spacing: 0.24 });
      }, st.accent);
    }
    P.el('ink', (ctx, c) => { ctx.fillStyle = c; text(ctx, st.name[0], cx, H * 0.6, { font: DISPLAY, size: 250 * s, spacing: 0.1, fit: colW * 0.8 }); });
    P.el('ink', (ctx, c) => { ctx.fillStyle = c; text(ctx, st.sub.toUpperCase(), cx, H * 0.7, { font: SANS_L, size: 40 * s, spacing: 0.6 }); }, st.accent);
    P.el('ink', (ctx, c) => { ctx.fillStyle = c; text(ctx, st.line, cx, H * 0.77, { font: DISPLAY_IT, size: 24 * s, fit: colW * 0.9 }); });
    P.el('ink', (ctx, c) => {
      ctx.fillStyle = c;
      text(ctx, brand.devanagari, cx - colW * 0.3, H * 0.25, { font: DEVA, size: 36 * s });
      text(ctx, `${brand.abv}% · 750 ML`, cx + colW * 0.3, H * 0.24, { font: SANS, size: 17 * s, spacing: 0.2 });
    }, st.accent);
  },
  diagonal(P, st, brand, s, colW) {
    const { W, H } = P; const cx = W / 2;
    const x0 = cx - colW / 2;
    P.el('ink', (ctx, c) => { // an ice-blue field cut on the diagonal, the white stays the paper
      ctx.fillStyle = c; ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(x0 + colW * 0.36, 0); ctx.lineTo(x0 + colW * 0.2, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
    }, st.accent);
    P.el('foil', (ctx, c) => {
      ctx.strokeStyle = c; ctx.lineWidth = 2 * s;
      ctx.beginPath(); ctx.moveTo(x0 + colW * 0.38, 0); ctx.lineTo(x0 + colW * 0.22, H); ctx.stroke();
      rule(ctx, 0, W, 14 * s, 2.4 * s); rule(ctx, 0, W, H - 14 * s, 2.4 * s);
    });
    emblem(P, 'crystal', x0 + colW * 0.13, H * 0.3, 40 * s, s, 'emboss');
    P.el('ink', (ctx, c) => { // the crystal printed in white over the blue field
      ctx.strokeStyle = c; ctx.lineWidth = 2.2 * s; ctx.lineCap = 'round';
      EMBLEMS.crystal(ctx, x0 + colW * 0.13, H * 0.3, 40 * s, s);
    }, '#ffffff');
    const tx = x0 + colW * 0.42;
    P.el('ink', (ctx, c) => { ctx.fillStyle = c; text(ctx, st.name[0], tx, H * 0.47, { font: DISPLAY_IT, size: 120 * s, align: 'left', fit: colW * 0.56 }); });
    P.el('foil', (ctx, c) => { ctx.strokeStyle = c; rule(ctx, tx, tx + colW * 0.5, H * 0.55, 1.4 * s); });
    P.el('ink', (ctx, c) => { ctx.fillStyle = c; text(ctx, st.sub.toUpperCase(), tx, H * 0.64, { font: SANS, size: 22 * s, spacing: 0.3, align: 'left' }); }, st.accent);
    P.el('ink', (ctx, c) => { ctx.fillStyle = c; text(ctx, st.line, tx, H * 0.73, { font: DISPLAY_IT, size: 26 * s, align: 'left' }); });
    P.el('ink', (ctx, c) => { ctx.fillStyle = c; text(ctx, `750 ML · ${brand.abv}% VOL`, tx, H * 0.86, { font: SANS, size: 16 * s, spacing: 0.24, align: 'left' }); });
    P.el('ink', (ctx, c) => { ctx.fillStyle = c; text(ctx, brand.devanagari, x0 + colW * 0.06, H * 0.78, { font: DEVA, size: 34 * s, align: 'left' }); }, '#ffffff');
  },
  monogram(P, st, brand, s, colW) {
    const { W, H } = P; const cx = W / 2;
    frame(P, s, colW, st);
    emblem(P, 'monogram', cx, H * 0.27, Math.min(H * 0.15, colW * 0.18), s);
    P.el('foil', (ctx, c) => { ctx.fillStyle = c; text(ctx, st.name[0], cx, H * 0.6, { font: DISPLAY, size: 96 * s, spacing: 0.16, fit: colW * 0.8 }); });
    P.el('ink', (ctx, c) => { ctx.fillStyle = c; text(ctx, st.sub.toUpperCase(), cx, H * 0.68, { font: SANS, size: 20 * s, spacing: 0.36 }); });
    P.el('foil', (ctx, c) => ruleDiamond(ctx, cx, H * 0.74, colW * 0.26, s, c));
    P.el('ink', (ctx, c) => { ctx.fillStyle = c; text(ctx, brand.devanagari, cx, H * 0.83, { font: DEVA, size: 34 * s }); }, st.accent);
  },
};

/**
 * Draw a body label.
 * @param {object} brand from data/brands.js
 * @param {{ aspect: number, arc: number, frontArc?: number, seed?: number }} o
 *   aspect = label width / height in world units; arc = the wrap angle; frontArc = the angle that should
 *   hold the front panel (the rest becomes side panels).
 */
export async function drawLabel(brand, { aspect, arc, frontArc = 1.9, seed = 1 }) {
  await loadLabelFonts();
  const style = STYLES[brand.slug];
  const W = 2048;
  const H = Math.round(Math.min(1400, Math.max(420, W / aspect)));
  const P = painter(W, H, style);
  const s = H / 800;
  const colW = Math.min(W, W * Math.min(1, frontArc / arc));
  grain(P, seed, style.dark);
  LAYOUTS[style.layout](P, style, brand, s, colW);
  return P;
}

/** Wrap a paragraph into lines that fit `width`. */
function wrap(ctx, str, width) {
  const words = str.split(/\s+/); const lines = []; let line = '';
  for (const w of words) {
    const t = line ? `${line} ${w}` : w;
    if (ctx.measureText(t).width > width && line) { lines.push(line); line = w; } else line = t;
  }
  if (line) lines.push(line);
  return lines;
}

/**
 * The back label, seen when the bottle turns past 90 degrees: a sourced fact as the batch note
 * (never placeholder copy), the house line, ABV and volume where known.
 */
export async function drawBackLabel(brand, { aspect }) {
  await loadLabelFonts();
  const style = STYLES[brand.slug];
  const W = 1024;
  const H = Math.round(Math.min(1400, Math.max(360, W / aspect)));
  const P = painter(W, H, style);
  const s = Math.min(H / 800, W / 900);
  grain(P, 21, style.dark);
  const cx = W / 2;
  P.el('foil', (ctx, c) => {
    ctx.strokeStyle = c; ctx.fillStyle = c;
    ctx.lineWidth = 1.4 * s; ctx.strokeRect(22 * s, 22 * s, W - 44 * s, H - 44 * s);
    ruleDiamond(ctx, cx, H * 0.3, W * 0.22, s, c);
  });
  P.el('ink', (ctx, c) => { ctx.fillStyle = c; text(ctx, brand.name.toUpperCase(), cx, H * 0.22, { font: DISPLAY, size: 58 * s, spacing: 0.08, fit: W * 0.8 }); });
  const note = brand.facts?.[0]?.text || brand.category;
  P.el('ink', (ctx, c) => {
    ctx.fillStyle = c;
    ctx.font = DISPLAY_IT.replace('$', `${36 * s}px`); ctx.letterSpacing = '0px';
    const lines = wrap(ctx, note, W * 0.74);
    lines.forEach((l, i) => text(ctx, l, cx, H * 0.43 + i * 50 * s, { font: DISPLAY_IT, size: 36 * s }));
  });
  P.el('ink', (ctx, c) => {
    ctx.fillStyle = c;
    text(ctx, 'HIGHLAND DISTILLERY · NEPAL', cx, H * 0.74, { font: SANS, size: 20 * s, spacing: 0.3, fit: W * 0.8 });
    const spec = [style.vol ? style.vol.toUpperCase() : null, brand.abv ? `${brand.abv}% ALC./VOL.` : null].filter(Boolean).join('  ·  ');
    if (spec) text(ctx, spec, cx, H * 0.82, { font: SANS_L, size: 18 * s, spacing: 0.24 });
  }, style.dark ? style.ink : style.accent);
  P.el('ink', (ctx, c) => { ctx.fillStyle = c; text(ctx, brand.devanagari, cx, H * 0.62, { font: DEVA, size: 34 * s }); }, style.accent);
  return P;
}

/** A narrow neck collar: brass rules and the house line, repeated around the neck. */
export async function drawCollar(brand, { aspect }) {
  await loadLabelFonts();
  const style = STYLES[brand.slug];
  const W = 1024;
  const H = Math.max(48, Math.round(W / aspect));
  const P = painter(W, H, style);
  const s = H / 90;
  grain(P, 9, style.dark);
  P.el('foil', (ctx, c) => { ctx.strokeStyle = c; rule(ctx, 0, W, 8 * s, 3 * s); rule(ctx, 0, W, H - 8 * s, 3 * s); });
  const word = `${brand.name.toUpperCase()}`;
  P.el('ink', (ctx, c) => {
    ctx.fillStyle = c;
    for (let i = 0; i < 2; i++) text(ctx, word, W * (0.25 + i * 0.5), H * 0.64, { font: SANS, size: 26 * s, spacing: 0.4 });
  }, style.dark ? style.ink : style.accent);
  P.el('foil', (ctx, c) => { ctx.fillStyle = c; diamond(ctx, W * 0.5, H / 2, 5 * s); diamond(ctx, 1, H / 2, 5 * s); diamond(ctx, W - 1, H / 2, 5 * s); });
  return P;
}

export const labelStyle = (slug) => STYLES[slug];
