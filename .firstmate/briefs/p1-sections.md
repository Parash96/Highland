# Brief: p1-sections (sonnet, port 5184)
## Captain's intent
One long home page holding everything, with animations; brand pages open on click. As attractive as possible while still classy.
## Spec
Owns: `src/sections/{house,range,rituals,since,contact,transition}.js`, `src/styles/sections.css`. Use only the stub contracts for bottles and scenes; never edit their folders.
1. **The House.** Pinned; large Bodoni paragraphs whose words light up with scroll (text.js scrubWords). Still type on ink, no moving background. Copy from `data/copy.js`.
2. **Range.**
   - A pinned horizontal road (GNR's home/live.js pattern) with 6 bottle slots, calling `mountBottle(slot, slug, {interactive:true})` and passing progress.
   - Captions: name, category, Devanagari name, and a myth line.
   - A brand-tint glow behind the focused bottle, and `mountScene(bg,'ridgeParallax')` as the backdrop.
   - Clicking a slot calls `transition.leave(href, slug)`.
   - Mobile, reduced motion and keyboard get a vertical, tab-able list fallback.
3. **Rituals.**
   - 6 serve cards in brass fine-line frames, one per brand.
   - They flip on hover, focus, Enter or tap, with an aria-pressed or details semantic.
   - `embers` scene behind.
4. **Since 1993.** A split-flap count up to 1993, restyled in Bodoni with brass hairlines and an aria-label holding the final value. A line about ICTC Group heritage (a company claim, tagged).
5. **Contact.**
   - Partners copy and the enquiry form: name, email, company, country, type (Distribution/Export/Press/Other), message. Visible labels and inline validation.
   - On submit, show an elegant "Thank you. This pitch preview doesn't send messages yet." state.
   - Where-to-buy placeholder list and social links. Still screen, no moving background.
6. **`transition.js`.** `leave(href, slug)` runs a clip-path wipe in the brand tint carrying the bottle silhouette, then navigates. `arrive()` reverses it on the brand page. It is skipped under reduced motion.
7. **Nav behaviour.** Smooth anchor scrolling via lib/smooth.js. The nav hides on scroll down and shows on scroll up.
## Definition of done
Screenshots of each section at 1440 and 375, including the Range mid-scroll and a flipped card. Keyboard pass: tab through the Range fallback, the cards and the form, and report it. No more than 2 pinned sections.
## Assistant's advice / changes
- Also owns `src/sections/nav.js` (stub already wired into main.js and brand.js). Check where the P0 report says transition and nav are imported from, and use those paths. Build the transition overlay from JS.
- Range: call `setActive(true/false)` on the focused bottle handle. On mobile, use animated 2.5D sprites (the lite tier from mountBottle); fall back to a plain vertical list only under reduced motion. Keyboard users get the list via a "View as list" toggle or by focusing slots in order.
- Backdrops follow the captain's R3: The House calls `mountScene(bg,'embers')`, Rituals calls `mountScene(bg,'smokeCandle')`, the Range uses `ridgeParallax`. Since and Contact stay still.
- Rituals cards: `<button aria-pressed>`, flip on tap, click and Enter, with both faces in the DOM.
- Split-flap: ≤ 1.5s, runs once, `aria-label="Since 1993"`.
- Form: no network calls; autocomplete attributes; the success message goes in a `role="status"` live region.
