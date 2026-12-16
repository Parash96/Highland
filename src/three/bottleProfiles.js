// Bottle-profile schema + the six profiles. FROZEN after P0 (extend in place only via the first mate).
//
// Schema (all lengths in scene units; the bottle stands on y = 0, axis = y):
//   slug         brand slug
//   height       total height including the cap
//   lathe        [[radius, y], ...] outer glass silhouette from the base centre up to the lip,
//                suitable for THREE.LatheGeometry (first point has radius 0 at y = 0)
//   neck         { radius, y0, y1 }  straight neck section (stopper/cap seats at y1)
//   cap          { color, radius, height, kind: 'wood' | 'gold' | 'black' | 'blue' | 'green' }
//   glass        { tint, opacity }   glass colour and how much of it shows (0 clear .. 1 solid)
//   liquid       { color, level }    liquid colour and fill height as a fraction of the glass (0..1)
//   label        { y0, y1, arc }     label band: bottom and top y, wrap angle in radians
//
// Shapes are drawn after the reference crops in assets/brand/*-bottle-1.png (shape only; label art is our own).
// Challenger has no reference crop: its shape is an assumed classic round blended-malt bottle.

export const bottleProfiles = {
  // round shoulder, tall cylindrical body, short neck, gold collar (cream-labelled Scotch)
  bandipur: {
    slug: 'bandipur', height: 3.0,
    lathe: [[0, 0], [0.5, 0], [0.57, 0.06], [0.58, 0.2], [0.58, 1.5], [0.55, 1.78], [0.4, 2.0], [0.26, 2.12], [0.22, 2.2], [0.22, 2.55]],
    neck: { radius: 0.22, y0: 2.2, y1: 2.55 },
    cap: { color: '#C89B4A', radius: 0.26, height: 0.45, kind: 'gold' },
    glass: { tint: '#E8E2D0', opacity: 0.18 },
    liquid: { color: '#D07030', level: 0.7 },
    label: { y0: 0.55, y1: 1.4, arc: 3.6 },
  },
  // square-shouldered decanter style, flat shoulder, short wide neck, gold cap (double cask)
  'gurkhas-guns': {
    slug: 'gurkhas-guns', height: 3.3,
    lathe: [[0, 0], [0.52, 0], [0.6, 0.05], [0.62, 0.14], [0.62, 2.0], [0.6, 2.07], [0.45, 2.14], [0.3, 2.2], [0.21, 2.3], [0.2, 2.4], [0.2, 2.75]],
    neck: { radius: 0.2, y0: 2.4, y1: 2.75 },
    cap: { color: '#B9893C', radius: 0.27, height: 0.55, kind: 'gold' },
    glass: { tint: '#F0D090', opacity: 0.2 },
    liquid: { color: '#C8782E', level: 0.78 },
    label: { y0: 0.6, y1: 1.7, arc: 3.2 },
  },
  // wide, heavy-bottomed clear bottle, rounded shoulder, wooden stopper (clear vodka)
  yeti: {
    slug: 'yeti', height: 3.0,
    lathe: [[0, 0], [0.6, 0], [0.68, 0.08], [0.7, 0.3], [0.7, 1.45], [0.64, 1.75], [0.46, 2.0], [0.3, 2.12], [0.26, 2.22], [0.26, 2.6]],
    neck: { radius: 0.26, y0: 2.22, y1: 2.6 },
    cap: { color: '#B88A5A', radius: 0.31, height: 0.4, kind: 'wood' },
    glass: { tint: '#DDE8F0', opacity: 0.1 },
    liquid: { color: '#EAF2F8', level: 0.8 },
    label: { y0: 0.35, y1: 1.6, arc: 6.28 },
  },
  // slim tall bottle, sloping shoulder, short neck, blue cap (glacier-white vodka)
  highlander: {
    slug: 'highlander', height: 3.0,
    lathe: [[0, 0], [0.36, 0], [0.4, 0.05], [0.4, 1.7], [0.37, 1.95], [0.26, 2.2], [0.18, 2.34], [0.17, 2.4], [0.17, 2.62]],
    neck: { radius: 0.17, y0: 2.34, y1: 2.62 },
    cap: { color: '#1090D0', radius: 0.21, height: 0.38, kind: 'blue' },
    glass: { tint: '#D0F0F0', opacity: 0.12 },
    liquid: { color: '#E6F4F8', level: 0.82 },
    label: { y0: 0.45, y1: 1.65, arc: 4.2 },
  },
  // tall slim, high tapered shoulders, long neck, black cap (deluxe blend)
  virgin: {
    slug: 'virgin', height: 3.2,
    lathe: [[0, 0], [0.36, 0], [0.4, 0.05], [0.41, 0.2], [0.41, 1.85], [0.39, 2.0], [0.3, 2.2], [0.2, 2.38], [0.18, 2.48], [0.18, 2.78]],
    neck: { radius: 0.18, y0: 2.48, y1: 2.78 },
    cap: { color: '#17171a', radius: 0.22, height: 0.4, kind: 'black' },
    glass: { tint: '#F0D070', opacity: 0.2 },
    liquid: { color: '#D09030', level: 0.76 },
    label: { y0: 0.8, y1: 1.7, arc: 3.0 },
  },
  // assumed classic round bottle in dark green glass (no reference crop yet)
  challenger: {
    slug: 'challenger', height: 3.0,
    lathe: [[0, 0], [0.52, 0], [0.58, 0.06], [0.6, 0.22], [0.6, 1.55], [0.55, 1.85], [0.38, 2.08], [0.24, 2.2], [0.21, 2.3], [0.21, 2.6]],
    neck: { radius: 0.21, y0: 2.3, y1: 2.6 },
    cap: { color: '#1F5A3A', radius: 0.25, height: 0.4, kind: 'green' },
    glass: { tint: '#1F5A3A', opacity: 0.55 },
    liquid: { color: '#8A5A22', level: 0.72 },
    label: { y0: 0.55, y1: 1.5, arc: 3.4 },
  },
};

export const profileFor = (slug) => bottleProfiles[slug] || null;
