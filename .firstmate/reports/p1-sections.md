# STATUS: done

Branch: fm/p1-sections (main merged in, real scenes in use). Build passes. No console errors on the home page at 1440x900 and 375x812. The one error seen earlier was my own, in range.js, and is fixed.

## Files changed
src/sections/{house,range,rituals,since,contact,transition,nav}.js, new src/sections/util.js, src/styles/sections.css. Nothing else is touched.

## What was built
- House: pinned, two Bodoni paragraphs scrubbed word by word (text.js splitWords on my own timeline, since scrubWords cannot drive a pinned element), `embers` scene behind.
- Range: pinned horizontal road, 6 slots calling mountBottle({interactive:true}), setProgress per slot, setActive on the focused one, a brand-tint glow, `ridgeParallax` backdrop, caption (category, name, Devanagari, myth), a count and progress HUD. Click runs transition.leave(href, slug). A "View as list" toggle gives a vertical list, and reduced motion starts in the list. On mobile the road stays (lite sprites come from mountBottle).
- Rituals: 6 `<button aria-pressed>` cards, both faces in the DOM. They flip on hover (hover-capable pointers), focus-visible, and click/Enter/Space/tap. Brass double hairline frame, a line-drawn glass per brand, `smokeCandle` backdrop.
- Since: split-flap 1993 (about 1.1s, once, role=img aria-label="Since 1993"), ICTC heritage line tagged "Company claim", still stats.
- Contact: partners copy, form (name, email, company, country, type, message) with labels, inline validation, aria-invalid/describedby, autocomplete. Success goes in a `role="status"` region: "Thank you. This pitch preview doesn't send messages yet." No network calls. Where-to-buy placeholders and social links.
- transition.js: JS-built clip-path wipe in the brand tint with the bottle silhouette. arrive() reverses it and is also auto-called on the home page. Skipped under reduced motion. Handles bfcache.
- nav.js: hides on scroll down, shows on scroll up or on focus, and sets aria-current on the section in view.

## Verification
Screenshots in .firstmate/reports/p1-sections/ (d-* is 1440, m-* is 375): house, range-mid, rituals, rituals-flipped, since, contact, range-list, contact-errors, contact-thanks, and the transition mid-wipe.
Scripted behaviour checks (puppeteer-core, scratch only):
- Nav hides on scroll down and returns on scroll up.
- Keyboard: Tab from "View as list" moves through the 6 Range slots in order, and each focus scrolls the road to that slot (active brand follows). Then the 6 ritual cards in order.
- Form: an empty submit focuses the first invalid field and shows 4 errors; a bad email shows its error on blur; a valid submit shows the status text.
- Click on a slot wipes and lands on /brands/bandipur.html. The overlay is present on arrival and gone about 2.5s later.
- Pinned sections: 2 (House, Range).

## Requested frozen-file changes
1. src/data/copy.js, optional: add `partners: '...'` to `contact`. contact.js reads `copy.partners` and falls back to its own line.
2. brands/*.html, optional, removes a flash before the wipe opens. Add to each head: `<script>try{if(sessionStorage.getItem('hd-wipe'))document.documentElement.classList.add('hd-arriving')}catch(e){}</script>` (the CSS for it is in sections.css; transition.js removes the class).
3. index.html is not edited. All section markup is rebuilt from JS over the static fallback (the form adds a Country field). With JS off the static markup remains.

## Open
- The mobile list-mode screenshot was not captured cleanly (the viewport switch mid-script left the road showing). List mode works at 1440.
- Bottle visuals are still the P0 stubs (no setActive); the calls are optional-chained and ready for the real bottles.
- Contact "where to buy" regions and social links are placeholders (social points at the platform roots).
