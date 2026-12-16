# Highland Distillery

A pitch site for Highland Distillery, Nepal: one long animated home page and one page per brand.

**Pitch, unlisted.** This is a concept preview. Every page carries `noindex`, `public/robots.txt` disallows everything, and `public/_headers` sends `X-Robots-Tag: noindex`. Brand names and the HD logo are used for the pitch only; label art is our own. The contact form sends nothing. Nothing is deployed without the captain's word.

## Run
```
npm install
npm run dev        # http://localhost:5173
npm run build      # outputs dist/
npx vite preview   # serves dist/ at http://localhost:4173
```
Add `?tier=full|lite|auto` to force a performance tier (remembered in localStorage).

## Structure
```
index.html                 home (all sections, stable ids and hook attributes)
brands/<slug>.html         six thin brand pages (<body data-brand="slug">)
404.html                   not-found page
dev/bottles.html, dev/scenes.html   test pages for the bottle and scene modules
src/main.js, src/brand.js  bootstraps (frozen)
src/data/                  brands.js (6 brands, sourced facts), copy.js (all home copy)
src/lib/                   ported from gnr-concept: smooth, text, slam, splitflap, env, lazy (+ contract.js)
src/three/                 renderer.js (shared, max 2 canvases), bottle.js, bottleProfiles.js
src/fx/                    mountScene(el, name)
src/gate/                  age gate + hero
src/sections/              house, range, rituals, since, contact, transition
src/styles/                tokens.css, base.css and one CSS file per module owner
public/                    brand/hd-logo.png, robots.txt, _headers
```
Reference-only brand images live in `assets/brand/` (gitignored). Design: `design-system/MASTER.md`. Plan: `docs/PLAN.md`.

Deploy (only when approved): `npm run deploy` (Cloudflare Workers static assets, name `highland-distillery`).
