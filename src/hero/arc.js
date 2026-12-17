// The bottle arc: all six product photos on a gentle smile across the bottom half (the centre nearest, the
// ends further back: smaller and higher), each with a soft reflection on the black floor. The pour splits it
// into two mirrored curved groups of three that frame the glass (layout.js arcSlots). Each bottle links to its
// brand page; on desktop it lifts a little on hover.
import { ORDER, NAMES } from './bottles.js';
import { arcSlots, arcHeight } from './layout.js';

export function createArc(host, bottles) {
  const items = ORDER.map((slug) => {
    const b = bottles[slug];
    const a = document.createElement('a');
    a.className = 'arc__b';
    a.href = `${import.meta.env.BASE_URL}brands/${slug}.html`;
    a.dataset.brandLink = slug;
    a.setAttribute('aria-label', NAMES[slug]);
    const srcset = b.src1x && b.w1x ? `${b.src1x} ${b.w1x}w, ${b.src} ${b.w}w` : '';
    const img = (cls) => `<img class="${cls}" src="${b.src}"${srcset ? ` srcset="${srcset}"` : ''} width="${b.w}" height="${b.h}" alt="" decoding="async" draggable="false">`;
    a.innerHTML = `<span class="arc__lift">${img('arc__img')}</span>${img('arc__refl')}`;
    host.appendChild(a);
    return { slug, b, a, imgs: [...a.querySelectorAll('img')] };
  });

  let size = { w: innerWidth, h: innerHeight };
  let H = 260;
  function resize(w, h) {
    size = { w, h };
    H = arcHeight(w, h, Math.min(...items.map((it) => it.b.native)));
    for (const it of items) {
      // each element is laid out at its full display size once; the depth scale is a transform
      const ht = Math.min(H, it.b.native);
      const wd = ht * (it.b.w / it.b.h);
      it.ht = ht; it.wd = wd;
      it.a.style.width = `${wd.toFixed(1)}px`;
      it.a.style.height = `${ht.toFixed(1)}px`;
      it.imgs.forEach((im) => { im.sizes = `${Math.ceil(wd)}px`; });
    }
  }
  let last = -1;
  /** split 0 (the smile) .. 1 (two curved groups framing the glass) */
  function set(split, force = false) {
    if (!force && split === last) return;
    last = split;
    const slots = arcSlots(size.w, size.h, split);
    items.forEach((it, i) => {
      const s = slots[i];
      it.a.style.transform = `translate3d(${(s.x - it.wd / 2).toFixed(2)}px, calc(${(s.y - it.ht).toFixed(2)}px + var(--rise, 0px)), 0) scale(${s.s.toFixed(4)})`;
      it.a.style.zIndex = String(s.z);
      it.a.style.setProperty('--depth', (1 - s.s).toFixed(3));
    });
  }
  return { items, resize, set, get height() { return H; } };
}
