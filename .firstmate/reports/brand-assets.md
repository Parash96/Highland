# STATUS: done (with gaps listed)

Folder: /Users/parash/Developer/highland-group/assets/brand/ (14 files incl. SOURCES.md). All reference-only. About 22 fetches, within cap.

## Ownership (verified first)
- ICTC real domain: https://ictc.com.np (WebFetch/curl default UA gets 406; a browser-like UA gets 200). ictc-web.pages.dev and ictc-nextgen-web.pages.dev do not resolve (DNS) from here; treat as unofficial. A search-index snippet from them reads "Bandipur and G&G Scotch blended high-end whiskeys, Yeti and Highlander Vodka, Virgin and Challenger mid-end whiskeys... more than 50% market share" (company claim, unverified source).
- Highland Distillery Pvt. Ltd. established 1993, ICTC's first modern manufacturing/blending/bottling unit; "more than one thirds of the total market share in the segments it produces" (company claim). Source: ictc.com.np/business/liquors via https://api.ictc.com.np/api/v1/sections/liquors/ (the public API the site itself calls).
- United Liquors Pvt. Ltd. est. 2011, Narayangarh, Chitwan, "currently manufactures liquors for Highland Distillery"; Avanish Distillery acquired 2016, 3rd unit (same source, company claim). Highland plant's own location: not found.
- ICTC Private Limited: "Committed to Excellence Since 1975", ICTC Building, House 468, Hattisar, GPO Box 660, Kathmandu; info@ictc.com.np (https://api.ictc.com.np/api/v1/company-info/, company).
- Official ICTC liquor gallery (videos for G&G, Highlander, Bandipur, Yeti, Junge) and portfolio montage show: Highlander Pure White, Yeti, Junge Kaji rum, Challenger, Gurkhas & Guns, Bandipur, Red & Black, Virgin, Unicorn, Rhino range, dusk. That ties Highlander, Yeti, G&G, Bandipur to ICTC (company). Virgin: ICTC montage plus label text "Highland Distillery Product" visible on bottle crop (company). Junge Kaji rum: ICTC site says launch Jan 2026 (search snippet); not confirmed it launched.
- Yeti Vodka: Nepal Minute 2022-09-26, by Highland, "makers of Bandipur and Gurkhas & Guns" (press): https://www.nepalminute.com/detail/679/eagerly-anticipated-yeti-vodka-hits-the-market . Prices at launch 750ml Rs 2,200, 375ml Rs 1,100, 180ml Rs 550; quadruple distilled, triple platinum filtered with "patented Swiss technology" (press). ABV not in article; the ICTC label image reads 40%.
- Mirnov: Nepali Times, 20 Sep 2000, Highland Distillery launched a lime-flavoured, ocean-blue Mirnov vodka (press): https://nepalitimes.com/highland-high . Whether still sold: not found. Ownership of Mirnov now: only this 2000 item. No image saved.
- Bandipur: retailer listings say 100% pure blended malt Scotch, small batches, with Macduff International, 42.8%, 750 ml (Giftmandu/Daraz via search snippets; page fetch of Giftmandu returned no product text). Daraz lists "Avinash Distillery" as maker/distributor (retailer; Avanish is an ICTC unit). Prices Daraz Rs 4,800, Giftmandu Rs 4,950 (retailer snippets, seen 2026-12-16, not re-verified on page). Label shows "Made exclusively in Small Batches", street-scene illustration, cream label, gold cap.
- G&G: "Finest blended whiskey", "Double cask matured" on label (label image); retailer text: Highland malts plus 10-year-old single malt, 42.8%, 180ml/750ml/1L, NPR ~3,120-4,980 for 750ml (retailer snippets via search). Label: Gurkha soldier in slouch hat medallion, amber/gold.
- Highlander Vodka: label reads "Pure White, Natural Glacier Water & Pure Grain Spirit", 750 ml, 34.2% (read off image, approx), mountaineer on white slope, blue gradient. No launch article found.
- Virgin: ICTC: "one of the largest selling whiskies in Nepal" (company, via search snippet of unofficial mirror). Label: "Virgin, Deluxe Blend", gold V, black cap.
- Note: a listed "Highland Distillery Limited" announced a 1st AGM on 28 Magh 2082 (https://www.sharesansar.com/announcementdetail/highland-distillery-limited-has-announced-its-1st-agm-going-to-be-held-on-28th-magh-2082-2026-01-20). Relation to Highland Distillery Pvt. Ltd. NOT confirmed.
- Not found: awards for any of these brands, export markets, taglines beyond label text, founding story beyond 1993, Highland plant location, Facebook/Instagram bios (not attempted/reachable without login).

## Hex colours
- ICTC (SVG): #CA9730 flat; gradient #CB9831 to #FFCE35 / #FFCC66; white text.
- Highland Distillery logo (exact pixel modes): #B39562 laurel, #E34036 "HD", #8293A0 mountains.
- Yeti (logo, exact): #233E8F navy on white. Label art approx (photo): multicolour illustration, turquoise, magenta, yellow, blue yeti face; clear bottle, wood stopper.
- Highlander approx (photo, highlander-bottle-1.png): #1090D0, #10B0F0, #1070B0, white/ice #D0F0F0.
- Bandipur approx (photo): cream label #F0F0D0, amber liquid #D07030, gold cap/band (not sampled).
- G&G approx (photo): #F09030, #D05030, #B05030, gold #F0D090.
- Virgin approx (photo): #D09030, #F0B050, #F0D070 gold, black cap (not sampled).
- Junge Kaji approx (photo): #B03030, #D03030, #B01030, cream.
Photo samples are 32-level quantised bins from the cited crops, background excluded.

## Verification table (file output | sips WxH | sha256 prefix | origin)
- ictc-logo.svg | SVG, 123x68 | aa105bf1c8eafcc5 | official. Grepped: no script, on*=, foreignObject, href; not opened in a browser.
- ictc-logo.png | PNG RGBA 329x126 | e1538efa91ed5876 | official
- highland-distillery-logo.png | PNG RGBA 1396x1301 | 07008a438d05320e | official
- ictc-liquor-portfolio-montage.png | PNG 1318x1639 | 19f9bcbac8ad8f88 | official
- highlander-bottle-1.png | PNG RGBA 400x675 | 76faedfb59974fdf | official crop
- yeti-bottle-1.png | PNG RGBA 310x647 | 4964eb5e63679851 | official crop
- bandipur-bottle-1.png | PNG RGBA 320x492 | 1e8798546fd157db | official crop
- gurkhas-and-guns-bottle-1.png | PNG RGBA 196x478 | 2632b1c6c7d84c50 | official crop
- virgin-bottle-1.png | PNG RGBA 137x489 | 7f4d6af93594925f | official crop
- junge-kaji-bottle-1.png | PNG RGBA 440x650 | 38b99f41d733e36a | official crop
- highlander-bottle-2.jpg | JPEG 1531x862 | 59baca9224690c7c | official poster
- yeti-bottle-2.jpg | JPEG 1534x863 | f3b6634e39541091 | official poster
- yeti-logo.jpg | JPEG 2048x2048 | 3dcb053346aee7b6 | third-party (press)
All checked with `file`; one HTML 404 page (gng poster) was deleted; every kept image was also viewed.

## Open / caveats
- Crops from the montage are low-res (137-440 px wide); fine for colour and shape reference only. No standalone logos for Bandipur, G&G, Virgin, Highlander (wordmarks only inside label crops).
- Retailer prices/specs came from search snippets, not fully fetched pages; recheck before quoting.
- Legal note for the build: Nepal restricts alcohol advertising, so keep the site unlisted, keep the age gate, and do not frame "platinum filtered" as a benefit.
