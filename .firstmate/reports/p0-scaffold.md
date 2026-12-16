# STATUS: done

## What changed
- git repo on main; .gitignore; Vite 8 MPA (10 entries: index, 404, 6 brands, dev/bottles, dev/scenes), chunk split (three, motion), font preload plugin, wrangler.jsonc (name highland-distillery, not_found_handling 404-page so 404.html is served; not deployed), robots.txt, _headers, noindex meta on every page.
- Deps: gsap, lenis, three, @fontsource bodoni-moda (400, 400i, 500), inter-tight (300/400/500), tiro-devanagari-hindi (devanagari 400 only); dev: vite, wrangler.
- Ported to src/lib with source headers: smooth, text, slam, splitflap, lazy; env.js rewritten for tiers full/lite/reduced, DPR cap 1.5 (keys renamed hd-*). transition.js not ported. Added lib/contract.js (createStub).
- Styles: tokens.css (MASTER values), base.css (reset, type, focus, skip link, container, nav, footer, plus static page shell for all sections and brand pages), six empty owner CSS files, all imported by main.js and brand.js.
- Markup: index.html (#gate hidden dialog, #hero, #house, #range with 6 slots + links, #rituals, #since, #contact, footer), 6 brand pages (data-brand, #brand-scene/hero/bottle/story/notes/serves/next), 404, dev pages. Generated once from copy.js + brands.js, so they read fine with JS off.
- Contracts as stubs: three/bottle.js (SVG silhouette in tint), bottleProfiles.js (schema + 6 profiles; Challenger shape assumed, no crop), renderer.js (max 2 canvases, lazy three, adaptive DPR), fx/index.js (static gradients), gate/index.js + gate/hero.js, sections/{house,range,rituals,since,contact,transition}.js, main.js, brand.js, src/dev/{bottles,scenes}.js.
- Data: brands.js (6 brands, sourced facts, placeholder flags, stories 63-71 words), copy.js. Challenger has only the verified "Est. 1995 · The Original Blended Malts" fact (no URL, noted). ABV: Highlander 34.3 (label), Virgin/Challenger null.
- README.md, ARCHITECTURE.md.

## Verification
- npm run build passes. vite preview serves all pages. Headless Chrome screenshots of /, /brands/yeti.html, /404.html (plus bandipur and dev pages) at 1440 and 375: readable, no console messages (only macOS display-link noise).
- Note: headless Chrome lays out at min ~500px wide for --window-size=375, so 375 was verified via a 375px iframe: scrollWidth = clientWidth = 375 (no horizontal overflow).
- Hero is the HTML title (no canvas); three.js is not loaded at all in P0.

## Open
- Fact URLs for retailers point at site roots (Giftmandu, Daraz); report only had search snippets. Recheck before quoting.
- Range is a static grid until P1-sections; 6 range items wrap per available width.
- Tiro Devanagari is ~99 kB woff2 (single weight, devanagari subset only).

## Frozen files
index.html, 404.html, brands/*.html, src/main.js, src/brand.js, src/styles/tokens.css, src/styles/base.css, package.json, package-lock.json, vite.config.js, wrangler.jsonc, src/three/renderer.js, src/three/bottleProfiles.js (schema), src/data/copy.js, src/data/brands.js, src/lib/* (incl. env.js, contract.js), public/*, README.md, ARCHITECTURE.md.
