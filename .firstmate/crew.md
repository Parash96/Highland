# Crew file — Highland Group (Highland Distillery) website

## Captain's goal
Build a website for Highland Distillery, Nepal. Inspiration: santionispirits.com. Animation reference: gnr-concept (~/Developer/gnr-concept). Design with the ui-ux-pro-max skill. The vision is being set through grilling rounds in Lavish.

## Roster
| Name | Role | Model | Lifetime | Notes |
|---|---|---|---|---|
| (this session) | First mate | opus | voyage | plans, second review, verifies, reports |
| assistant (Agent tool) | Assistant | opus | voyage | first review of every brief/plan/deploy |
| crewmates | routine/skilled | haiku/sonnet | one task | backend B (Agent tool), no Herdr in this session |

## Stack and tools
- Fresh repo ~/Developer/highland-group on the gnr-concept stack: Vite multi-page, vanilla JS, GSAP + ScrollTrigger, Lenis, Three.js; static deploy to Cloudflare Workers (only on the captain's word).
- Reuse from gnr-concept/src: lib/smooth.js, home/text.js, lib/slam.js, lib/splitflap.js, lib/env.js, fx/lazy.js, lib/transition.js, the marquee and the pinned horizontal "road".

## Quality bar
- Santioni-level drama: dark, illustrated mythology, one accent colour, theatrical display type.
- GSAP first, with 1–2 WebGL moments; a lite tier on mobile (mid-range Android must stay smooth); prefers-reduced-motion respected.
- Real a11y: the age gate is keyboard-usable, text has a plain-text fallback.

## Protected files
- README.md, ARCHITECTURE.md, package.json, package-lock.json, vite.config.js, wrangler.jsonc (once they exist)

## Decisions (dated)
- 2026-12-16: Client = Highland Distillery Pvt. Ltd. (ICTC Group).
- 2026-12-16: Concept/pitch piece, built clean enough for production later.
- 2026-12-16: Audience = urban drinkers 25–40 in Nepal and the diaspora; quiet partners lane.
- 2026-12-16: Shape = cinematic home + one page per brand + Story/Distillery + Contact.
- 2026-12-16: Mood A, Himalayan Nocturne (ink black, ember red, bone, mist slate; fine-line emblems; WebGL mist).
- 2026-12-16: Motion = GSAP first + 1–2 WebGL moments, lite tier on mobile.
- 2026-12-16: An "Are you 18+?" age gate like Santioni's, merged with the designed loader.
- 2026-12-16: No client assets yet: licensed stock + illustrated/3D stand-ins, swappable.
- 2026-12-16: English, with Devanagari as a display accent.

- 2026-12-16 (R2): Every brand gets its own page, opened on click from the home page. The home page holds everything else, fully animated. Make it as attractive as possible while staying classy. Animate both the products and the backgrounds.
- 2026-12-16 (R2, recommended): house emblem + a myth per brand; emblem→age gate→night-ridge hero; structure = ONE long home (hero, House story, brand range, Rituals, since-1993, Contact+Partners as sections) + a separate page per brand; Bodoni Moda + Inter Tight + Tiro Devanagari; sindoor #b3261e + brass #c9a45c on ink/bone/slate, per-brand tint; gate Yes/No remembered 30 days.

- 2026-12-16 (R3, captain said yes): 6 brand pages from one shared template: Bandipur, Gurkhas & Guns, Yeti (hero brands with extra effects), Highlander, Virgin, Challenger. "AD" brands and Mirnov are excluded.
- 2026-12-16 (R3): Palette = Highland's real logo colours: gold #B39562, red #E34036, slate #8293A0 on ink #0f0f10 / bone #ede8df; a tint per brand taken from its label.
- 2026-12-16 (R3): 3D Three.js bottles (rotate, light catch, condensation, gold rim) on desktop; 2.5D layered images on phones.
- 2026-12-16 (R3): backgrounds: hero mist over a night ridge; House embers; Range a parallax ridge; Rituals smoke and candlelight; each brand page its own myth scene.
- 2026-12-16 (R3): home order: hero → The House (scroll-lit words) → Range (pinned horizontal, click → brand page transition) → Rituals (flip cards) → since-1993 split-flap → Partners + contact. Voice: short, confident, nocturnal-poetic; placeholders marked; responsible-drinking lines in the footer.
- 2026-12-16 (R3): contact = a styled enquiry form (Distribution/Export/Press/Other) that sends nothing in the pitch, plus where-to-buy placeholders and social links.
- 2026-12-16: Shared understanding confirmed. Build approved; no deploy or publish without the captain's word. The site stays unlisted (noindex).

## Open questions
- none
- 2026-12-16 (captain): Front page upgrade. The wordmark "HIGHLAND" sits on one line with no spaces, and its L morphs into a whisky bottle. Scrolling makes the bottle-L lift, tilt and pour whisky into a rocks glass with ice (scroll-scrubbed), then the page continues to The House. Hero sky: cloudier, with clouds moving across the screen. The moon is bigger and brighter.
- 2026-12-16 (captain): The wordmark must never read "HIGHAND". When the bottle-L lifts or fades, a typographic L already fills its slot, so HIGHLAND stays legible at every scroll position.
- 2026-12-16 23:2x (captain): The L→bottle morph plays visibly on the first screen (~1.6–2 s). The lift-out from the word is slower (~1.2–1.6 s). One scroll flick plays the whole pour as a timed ~4 s sequence (reverses on scroll up).
- 2026-12-16 (captain): Backgrounds are REAL FOOTAGE, liquor-led. Hero: a real night Himalayan photo with the moon, plus real cloud/fog footage overlaid. Every section and brand page has an animated real liquor video loop (free-licensed stock, LICENSES.md). This supersedes the procedural mountain/moon/myth scenes; those stay only as a fallback.
- 2026-12-16 (captain-driven): 'every background animated' overrides MASTER's 30–40% still screens. One moving background per viewport still applies.
