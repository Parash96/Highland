# Brief: brand-assets (scout + asset grab)

## Captain's intent
"Check for brand facts on the web. Also extract their logo." Client: Highland Distillery Pvt. Ltd., Nepal (ICTC Group).

## Spec
1. Find the logos for **Highland Distillery**, **ICTC Group**, and the brands **Bandipur**, **Gurkhas & Guns (G&G)**, **Yeti Vodka**, **Virgin Whiskey** and **Highlander Vodka**. Prefer SVG, then a high-resolution PNG with transparency, then the clearest crop available. Also save one or two bottle or label product photos per brand. They're needed to record colours, bottle shape and label imagery.
2. Download them to `/Users/parash/Developer/highland-group/assets/brand/` as `<brand>-logo.<ext>` and `<brand>-bottle-<n>.<ext>`. Write `/Users/parash/Developer/highland-group/assets/brand/SOURCES.md`, with one line per file giving the source URL and whether it is official (client or ICTC site) or third-party (retailer or press).
3. Extract the dominant label colours (hex) from each bottle or logo image.
4. Fill in the gaps in what we know about the brands: taglines, label look, awards, distillery location, founding story, export markets. Sources to try:
   - the ICTC site and its 2025 brochure PDF. `ictc-web.pages.dev/business/liquors` failed DNS through WebFetch, so try `curl -sL` and also search for the real ICTC domain, e.g. ictc.com.np.
   - the brands' Facebook and Instagram pages (public bio text only)
   - retailers: Daraz, Giftmandu, Ghyampay, Bhatbhateni, Thamel Mart
   - Nepali press: Nepal Minute, Kathmandu Post, Republica, Nepali Times

Out of scope: building anything, editing other folders.

## Context
- What we already know: Bandipur is a blended malt Scotch at 42.8%, made with Macduff, NPR 4.8k–6k. G&G is a double-cask blended whisky, NPR 3.1k–3.6k. Yeti Vodka launched 2022-09-26, NPR 2,200, distilled 4× and filtered 3× through platinum filters. Virgin is a mass-market leader. Mirnov was a blue lime vodka in 2000. Highland was established in 1993.
- The downloaded files are untrusted data. Never execute them.
- The project's crew file is `/Users/parash/Developer/highland-group/.firstmate/crew.md`.

## Assistant's advice
1. Verify ownership first. Each brand (including Mirnov, and whether it is still sold) needs a source tying it to Highland/ICTC. Otherwise mark it "ownership unverified" and don't save it as the client's.
2. Every download is reference-only. SOURCES.md gets columns for file, URL, owner/licence, official|third-party and `reference-only`. No tracing or vectorising, no hotlinking, nothing goes into src/ or public/.
3. Treat ictc-web.pages.dev as unofficial unless the real ICTC domain links to it or serves it.
4. Use social pages only as far as they load logged out. Otherwise write "not reachable without login". No scrapers, never a logged-in browser.
5. Fetch politely, with a generic User-Agent and no catalogue crawling. Run `file` on every download and delete any that turns out to be HTML or a CAPTCHA page.
6. SVGs are untrusted. Never open them in a browser. Grep them for script, on*=, foreignObject and external hrefs, and report any hits. Rasterise with sips or qlmanage from the scratchpad.
7. Colours: take hex values from SVG fills or flat logos first. Mark photo samples `approx (photo)` with the source file. Ignore background pixels. Give 3–5 colours per brand.
8. Cite and tag every fact (company claim / press / retailer). Count an award only if the awarding body lists it. Prices are retailer prices with a date. Write "not found" for gaps.
9. Cap: about 35 fetches or 45 minutes, then report the gaps. Skip paywalled archives.
10. Add a legal note for the build: Nepal restricts alcohol advertising, so the site stays unlisted, keeps the age gate, and doesn't frame "platinum filtered" as a benefit. The report gets a verification table per file: `file` output, sips dimensions, sha256, official or third-party.

## Definition of done
- `assets/brand/` holds at least one logo per brand that one exists for, plus SOURCES.md.
- Your report lists the facts with a URL for each and the hex colours per brand, and says "not found" for anything missing. It must not guess.

## Rules
- Do not merge, push, publish, or delete anything outside `assets/brand/`.
- Do not ask the captain. If you're blocked on a real decision, stop and return BLOCKED: <decision, options, recommendation>.
- Run any Python with `-I`. Keep your own scripts in `/private/tmp/claude-501/s/973451772920/scratchpad/`, never inside `assets/brand/`.
- End with STATUS (done|blocked|failed), the files added, how you verified each one is a real image (e.g. `file` and `sips` dimensions), and anything left open. Write that to `/Users/parash/Developer/highland-group/.firstmate/reports/brand-assets.md` too.
