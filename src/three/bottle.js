// mountBottle contract. FROZEN signature; P1-bottles replaces the body.
// Phase 0 stub: a static SVG bottle silhouette (lathe profile + cap + liquid + label band) in the brand tint.
// Full tier (later): Three.js lathe bottle. Lite tier: layered 2.5D with a parallax tilt.
import { createStub } from '../lib/contract.js';
import { bottleProfiles } from './bottleProfiles.js';
import { bySlug } from '../data/brands.js';

const NS = 'http://www.w3.org/2000/svg';

/**
 * @param {HTMLElement} el container (a [data-bottle-slot])
 * @param {string} slug brand slug
 * @param {{ interactive?: boolean, quality?: 'full'|'lite' }} [opts]
 * @returns {{ ready: Promise<void>, resize(): void, start(): void, stop(): void, setProgress(p:number): void, setHover(on:boolean): void, dispose(): void }}
 */
export function mountBottle(el, slug, opts = {}) {
  const profile = bottleProfiles[slug];
  const brand = bySlug[slug];
  if (!profile || !brand) { console.warn('mountBottle: unknown brand', slug); return createStub({ setHover() {} }); }

  const s = 60; // px per unit
  const w = 160, h = profile.height * s + 20;
  const cx = w / 2, base = h - 10;
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  svg.setAttribute('width', w);
  svg.setAttribute('height', h);
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', `${brand.name} bottle`);
  svg.setAttribute('class', 'bottle-svg');
  svg.style.setProperty('--tint', brand.tint);

  const id = `bg-${slug}-${Math.random().toString(36).slice(2, 7)}`;
  const glassTop = profile.neck.y1;
  const outline = profile.lathe.slice(1);
  const mirror = [...outline.map(([r, y]) => [cx + r * s, base - y * s]), ...[...outline].reverse().map(([r, y]) => [cx - r * s, base - y * s])];
  const d = `M${mirror.map((p) => p.map((n) => n.toFixed(1)).join(',')).join(' L')} Z`;

  const liquidTop = base - glassTop * profile.liquid.level * s;
  svg.innerHTML = `
    <defs>
      <linearGradient id="${id}-g" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".02"/><stop offset=".3" stop-color="#fff" stop-opacity=".22"/><stop offset=".55" stop-color="#fff" stop-opacity=".04"/><stop offset="1" stop-color="#000" stop-opacity=".25"/></linearGradient>
      <clipPath id="${id}-c"><path d="${d}"/></clipPath>
    </defs>
    <path d="${d}" fill="${profile.glass.tint}" fill-opacity="${profile.glass.opacity}" stroke="${brand.tint}" stroke-opacity=".55" stroke-width="1.2"/>
    <g clip-path="url(#${id}-c)">
      <rect x="0" y="${liquidTop.toFixed(1)}" width="${w}" height="${h}" fill="${profile.liquid.color}" fill-opacity=".85"/>
      <rect x="${cx - 80}" y="${(base - profile.label.y1 * s).toFixed(1)}" width="160" height="${((profile.label.y1 - profile.label.y0) * s).toFixed(1)}" fill="#ede8df" fill-opacity=".9"/>
      <rect x="${cx - 80}" y="${(base - profile.label.y1 * s).toFixed(1)}" width="160" height="2" fill="${brand.tint}"/>
      <rect x="${cx - 80}" y="${(base - profile.label.y0 * s - 2).toFixed(1)}" width="160" height="2" fill="${brand.tint}"/>
      <rect x="0" y="0" width="${w}" height="${h}" fill="url(#${id}-g)"/>
    </g>
    <rect x="${(cx - profile.cap.radius * s).toFixed(1)}" y="${(base - (profile.neck.y1 + profile.cap.height) * s).toFixed(1)}" width="${(profile.cap.radius * 2 * s).toFixed(1)}" height="${(profile.cap.height * s).toFixed(1)}" rx="3" fill="${profile.cap.color}"/>`;
  el.appendChild(svg);

  let hover = false;
  return createStub({
    resize() {},
    setHover(on) { hover = !!on; svg.classList.toggle('is-hover', hover); },
    dispose() { svg.remove(); },
  });
}
