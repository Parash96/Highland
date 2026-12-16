# Highland Distillery: Design System (MASTER)
Source: the captain's decisions (.firstmate/crew.md) and ui-ux-pro-max (pattern "Scroll-Triggered Storytelling", motion 8, variance 7, density 3).
Rejected from the generated system: the "Liquid Glass" style, the light stone palette, Cormorant/Montserrat. They don't fit the locked Nocturne direction.

## Mood
Himalayan Nocturne: night over the peaks. Ink black, brass gold, ember red, mist slate. Fine-line emblems. Theatrical and quiet, never loud. Classy first: one accent at a time, generous space, slow and confident motion.

## Tokens (CSS custom properties)
--ink:#0f0f10  --ink-2:#17171a  --ink-3:#1f1f23  --line:rgba(237,232,223,.12)
--bone:#ede8df  --bone-dim:#b9b2a6 (body text on ink, >= 7:1)  --mute:#8a857c (captions only, >= 4.5:1 at 14px+)
--gold:#B39562 (Highland laurel)  --gold-hi:#d8bd86  --red:#E34036 (the HD mark; accent and CTA only, never body text)  --slate:#8293A0 (peaks)
Per-brand tint (--tint): bandipur #D07030 amber · gurkhas-guns #C8782E copper · yeti #233E8F glacier blue · highlander #1090D0 ice · virgin #D09030 honey · challenger #1F5A3A bottle green
Focus ring: 2px solid var(--gold-hi), offset 3px.

## Type
Display: Bodoni Moda (italic for hero words), clamp(56px, 11vw, 220px), line-height .9, tracking -0.01em.
Text: Inter Tight 300/400/500, 17px base, line-height 1.6. Labels: Inter Tight 500, 12px, uppercase, tracking .14em.
Devanagari accent: Tiro Devanagari Hindi, gold, used only for display words (हाइल्याण्ड, brand names).
Self-host via @fontsource where available; font-display swap; preload the display face.

## Spacing and layout
Spacious scale: 24 / 32 / 48 / 64 / 96 / 144 px. Container max 1320px, gutter clamp(20px,4vw,56px). One idea per screen.

## Motion rules
- Durations: micro 180–250ms, reveals 600–900ms, scene moves are scrub-driven. Ease: expo.out / power3.out for entrances, expo.inOut for page transitions. Nothing fast or bouncy.
- At most 2 pinned sections per page (home: The House, Range).
- prefers-reduced-motion: no scrub or parallax, WebGL paused on a still frame, every section rendered in its final readable state.
- Tiering (lib/env.js): `full` = WebGL bottles + scenes; `lite` (mobile or a weak GPU) = 2.5D layered images, CSS/canvas scenes, particle count ≤ 1500.
- Offscreen scenes stop (fx/lazy.js). DPR is capped at 1.75.

## Components
Age gate (dialog, focus-trapped, Yes/No, 30-day localStorage, Nepali line beneath) · nav (HD logo, Range, House, Rituals, Contact) · bottle stage · split-flap counter · flip card · enquiry form (visible labels, inline errors) · footer (responsible drinking, 18+, noindex note).

## Anti-patterns
Emoji icons, cheap gradients, fast animations, more than one accent per view, text over busy imagery without a scrim, horizontal overflow, hover-only affordances.
