# Design System: DuraBlue

> Single source of truth for Stitch screen generation. Encodes the
> race-proven ATV-parts brand voice as enforceable rules.

---

## 1. Visual Theme & Atmosphere

A cinematic, garage-at-dusk brand site for a 47-year-old American-made ATV
parts manufacturer. The atmosphere is **rugged, technical, race-tested** —
brushed steel and electric blue against deep off-black. It should feel like
the workshop, not the showroom.

- **Density:** 5 / 10 (Daily App Balanced) — generous breathing room around
  every section, but copy-dense product cards and dealer listings where data
  matters.
- **Variance:** 6 / 10 (Offset Asymmetric) — heritage band uses a 3-area
  horizontal photo-copy-photo split, voices uses an asymmetric pull-quote +
  supporting row, hero is text-left / media-right. Equal-card grids are used
  sparingly and only where the content is genuinely a peer set (4 brand
  pillars, 4 product categories).
- **Motion:** 7 / 10 (Cinematic Choreography) — GSAP staggers, hero +
  banner video, scroll-tied reveals, gentle perpetual product float, cursor-
  tracking spotlight on cards. Never bouncy. Always purposeful.

The reference is a high-end automotive marketing site (think Porsche, KTM,
not a SaaS dashboard). The brand reads as **race-engineered hardware**, not
software.

---

## 2. Color Palette & Roles

A single committed accent (electric blue) on a tinted off-black scaffold.
Five neutral steps with a clean ~4% lightness gap between each — no near-
black collisions.

### Neutrals (warm-cool neutral, no fluctuation between warm/cool grays)

- **Deep Off-Black** (`#08080C`) — Page background canvas. Tinted toward
  blue (chroma 0.005). Never pure `#000000`.
- **Section Surface** (`#11111A`) — Alternating section background. Used
  for `.bg-deep` chapter breaks.
- **Card Surface** (`#1B1B26`) — Card and tile fill. Sits ~6% lighter than
  bg for clear elevation.
- **Card Raised** (`#25252F`) — Hover state for cards.
- **Card Heightened** (`#2F2F3A`) — Active or selected card state.

### Borders & hairlines

- **Whisper Hairline** (`rgba(255, 255, 255, 0.08)`) — 1px structural
  borders. 3:1 contrast threshold for UI components.
- **Hairline Strong** (`rgba(255, 255, 255, 0.14)`) — Secondary divider
  contrast (e.g. inside cards).

### Text

- **High Ink** (`#F2F4F7`) — Primary text on dark. 18:1 contrast on bg.
  Tinted slightly cool.
- **Soft Ink** (`#9AA0AA`) — Secondary body / metadata. 7.5:1 contrast.
- **Faint Ink** (`#686E78`) — Tertiary copy (legal, base footer). 3.4:1.
  Only on text 18px or above.

### Accent (single, no second hue)

- **Electric Blue** (`#2E7BE6`) — Primary CTA fill, kicker on dark sections,
  link color base. Saturation tuned to 80% (top of skill range; avoid
  pushing higher).
- **Bright Blue** (`#4FA0FF`) — Kicker text, focus rings, hover lift.
  Slightly higher lightness for AAA contrast against bg.
- **Deep Blue** (`#1F5FB8`) — Logo gradient stop, depth accent.

### Banned color patterns

- No purple-to-blue "AI gradient" anywhere.
- No green / red / yellow as secondary accents.
- No outer-glow neon shadows on buttons. *(Current exception:
  `box-shadow: 0 8px 22px rgba(46, 123, 230, .4)` on `.btn-primary` reads as
  neon-adjacent — soften to `0 6px 14px rgba(46, 123, 230, .25)` for full
  alignment.)*
- No pure white text on saturated blue — primary button white text on
  `#2E7BE6` measures ~4.6:1, borderline. Consider `#0A0A0E` text on the blue
  for AAA.

---

## 3. Typography Rules

The display voice is **condensed italic** — a racing-script aesthetic that
distinguishes the brand from generic uppercase grotesks.

- **Display:** `Saira Condensed` (700 italic, then 600 italic, then 600
  regular). Track-tight at `-0.025em` for clamp-large sizes, `-0.01em` at
  mid sizes. Line-height 0.9–1.0 for hero, 1.02 for section h2.
- **Body:** `Saira` (500, 600, 700). 1.55 line-height for paragraphs, 65ch
  max-width on every `<p>`. Tinted slightly cool secondary at `#9AA0AA`.
- **Numbers:** Always `font-variant-numeric: tabular-nums` (set at body
  root). When density > 7 use a true mono — `JetBrains Mono` — but the
  brand site stays in Saira for visual cohesion.
- **Kickers:** 11.5px, `letter-spacing: 0.18em`, weight 700, electric blue
  (`#4FA0FF`). Acts as both eyebrow and h2 in sr-only-friendly markup.

### Type scale (CSS clamp-based fluid)

- Hero h1: `clamp(54px, 7vw, 108px)` — italic uppercase
- Page h1: `clamp(40px, 5vw, 72px)` — italic uppercase
- Section h2: `clamp(36px, 4.4vw, 56px)` — upright, Title Case
- Page h2: `clamp(26px, 2.6vw, 36px)` — upright, Title Case
- Card h3: 21–24px
- Body: 14.5–17px

### Banned typography patterns

- `Inter` is forbidden site-wide.
- Generic serifs (`Times New Roman`, `Georgia`, `Garamond`, `Palatino`)
  forbidden.
- `text-transform: lowercase` + `::first-letter` trick forbidden — use
  proper Title Case in HTML.
- All-caps body text forbidden. Only kickers and `h1/h2` may be uppercase.
- Em-dash (`—`) forbidden in user-facing copy; use en-dash (`–`) for
  product part numbers and commas/colons for prose.

---

## 4. Component Stylings

### Buttons

- **Primary:** Filled `#2E7BE6` background, white text, weight 700,
  letter-spacing 0.08em, uppercase. Padding 12px 20px on desktop. Border-
  radius 6px (square-leaning). Active state translates 1px down + scales
  0.99. Hover: lighten background to `#4FA0FF`, translate -1px. Shadow:
  soft tinted blue, *not* neon-glow strength.
- **Outline (`.btn-outline-ink`):** Transparent, white text, border
  `rgba(255,255,255,0.32)`. Hover: 5% white fill, brighter border.
- **Pending placeholder (`.is-pending`):** 50% opacity, `pointer-events:
  none`, `cursor: not-allowed`, `aria-disabled="true"`.
- Never use rounded-pill buttons except for icon-circle nav-search submit
  (32px circle). Rectangular buttons elsewhere.

### Cards

- Used for: product cards (featured), category cards (4-up shopping grid),
  pillars (4-up brand values), install/dealer/FAQ tiles.
- Card surface `#1B1B26`, hairline border, radius 10–14px (varies by
  context — featured-card 14px, install-card 14px).
- Tinted shadow on hover (`0 24px 64px rgba(4, 12, 28, 0.55)`), never
  neutral black.
- Lift: `translateY(-3px)` + accent-tinted border + `surface-2` background
  on hover.
- Cursor-tracking spotlight (radial 420px) via CSS variables `--mx --my`
  updated on `mousemove`, also triggers on `:focus-within` for keyboard
  parity.
- **High-density sections (info tiles, dealer listings, FAQ accordion)**
  use hairline-top dividers instead of card chrome — see Info Tiles
  pattern.

### Info tiles (hairline-divided horizontal layout)

- `border-top: 1px solid hairline`, no fill, no card shadow.
- Grid: 56px icon column + content column.
- Icon: 48×48 surface tile (not filled accent), accent-bright icon color.
- Reads as editorial rail, not as a 3-up card grid.

### Inputs / Forms

- Label above input, no floating labels.
- Input fill `#08080C` (same as bg), 1px hairline border, radius 6px,
  padding 12px 14px.
- Focus border `rgba(79, 160, 255, 0.5)`, no neon glow.
- Error: `aria-invalid="true"`, message in `[role="status"]` live region.
- Helper / fine print: 12.5px `--ink-faint`.
- `autocomplete` attribute required on every personal-data field.

### Loading states

- *(None currently implemented — placeholder for future product detail
  page.)* When added: skeleton blocks matching card aspect, shimmer animated
  via `transform` only.

### Empty states

- *(Cart is "Cart, empty" via aria-label; no visible UI yet.)* When
  implemented: composed illustration + 1 sentence + 1 CTA, never just "No
  data".

### Error states

- Inline next to field, never as a modal or toast.

---

## 5. Layout Principles

- **Max-width:** 1280px (`--maxw`), centered with 32px / 20px gutter.
- **Section padding:** `clamp(56px, 6vw, 104px) 0 clamp(64px, 7vw, 120px)`
  — cinematic vertical rhythm, bottom heavier than top by ~15%.
- **Grid first.** All multi-column layouts are CSS Grid. No flex
  percentage math, no `calc()` width hacks.
- **Full-height hero:** `min-height: min(82vh, 760px)`. Never `100vh` (iOS
  Safari).
- **Hero is asymmetric** — text-left / media-right with massive negative
  space on the right behind the video.
- **Heritage band** is a 3-area horizontal split: B&W context photo +
  centered editorial copy + chrome product photo. Not a grid of cards.
- **Voices section** is asymmetric: large italic pull-quote (60% width) +
  thin row of two smaller supporting quotes (40% width).
- **Equal-card grids are limited to genuine peer sets:** 4 brand pillars
  (Since 1979 / Race proven / Performance / Dealer support), 4 product
  categories (Axles / Suspension / Wheel components / Spacers). Anywhere
  else, prefer asymmetric.
- **Featured products are 2-up wide cards**, not a 3-up tower. Photo-left
  / info-right horizontal layout per card.

### Banned layout patterns

- 3-equal-card feature row in any *non-peer-set* context.
- Centered hero on a viewport wider than 760px.
- Bento with empty cells.
- Absolute-positioned content stacked over inline content where they
  collide — every element gets its own clean spatial zone.

---

## 6. Motion & Interaction

GSAP via CDN, choreographed in `motion.js`. Honors
`prefers-reduced-motion: reduce` — entire motion module exits early if
matched.

- **Entrance reveals:** Stagger fade-up across `.hero-copy > *`,
  `.hero-badge`, `.feature-card`, `.cat-card`, `.info-tile`, `.pillarcard`,
  `.hb-copy > *`, `.hb-stats > div`, `.voice-lead > *`, `.voice-row li`.
  Initial state set by CSS `.js` gate to prevent FOUC. Failsafe at 2.5s.
- **Hero h1:** `clip-path: inset(0 0 100% 0)` → `inset(0 0 0% 0)` —
  bottom-to-top mask wipe at 1.1s `power3.out`.
- **Voices lead quote:** `clip-path: inset(0 100% 0 0)` →
  `inset(0 0% 0 0)` — left-to-right typewriter-style wipe.
- **Hero video parallax:** `yPercent: 10` on scrub. Subtle, not jumpy.
- **Featured product perpetual float:** After entrance settles, photo
  oscillates `y: -6px ↔ 0` on a 2.8–3.4s sine wave, slightly different per
  card so they don't sync.
- **Heritage stats:** Stagger in 0.5s *after* the copy lands. Reads as a
  second beat.
- **Cursor spotlight:** 420px radial-gradient on featured cards, 280px on
  category cards. CSS variables updated on `mousemove`. Mix-blend-mode
  `screen` so it brightens rather than overlays.
- **Easing default:** `power2.out` for most, `power3.out` for hero h1 and
  voices lead. Exponential curves only — no `bounce`, no `elastic`.
- **Animate only:** `transform`, `opacity`, `clip-path`,
  `background-position`. Never `top` / `left` / `width` / `height`.

### Banned motion patterns

- `cubic-bezier(...)` bounce / elastic curves.
- Linear easing on entrance reveals.
- "Scroll to explore" prompts, bouncing chevrons.
- Custom mouse cursors.
- Animating layout properties (`top`, `left`, `width`, `height`).
- Mounting lists without stagger.

---

## 7. Imagery & Asset Rules

- **Hero video:** 1920w, H.264 mp4 + VP9 webm cascade, ≤ 5 MB combined,
  `preload="metadata"`, `prefers-reduced-data` falls back to poster.
- **Product photos:** Real product shots on `#08080C`-tinted dark studio
  background with subtle blue rim light. Square (1254×1254). Object-fit
  cover, `loading="lazy" decoding="async"`.
- **Heritage left panel:** B&W documentary photo (rider + ATV in landscape),
  `filter: grayscale(1) contrast(1.08) brightness(0.92)`. `object-position:
  38% 42%` to favor faces over foreground gravel.
- **Heritage right panel:** Chrome product shot differentiated from
  category card via `object-position: 65% center`, `contrast(1.1)
  saturate(1.15)`, `scale(1.08)` — same source image but visually distinct.
- **Logo:** PNG with non-transparent backdrop, applied with
  `mix-blend-mode: screen` so the dark backdrop renders transparent on dark
  bg.
- **Favicon:** 64×64 + 192×192 apple-touch-icon, generated from logo.

### Banned imagery patterns

- `picsum.photos` placeholders in production.
- Broken `unsplash.com` direct links.
- Stock "diverse smiling team" photos.
- Generic "city skyline" or "abstract gradient" hero photos.

---

## 8. Responsive Strategy

Breakpoints at 1100px, 720px, 460px. Mobile-first collapse mandatory.

- **1100px:** Featured pair → 1-col. Cat row → 2-col. Info tiles → 1-col.
  Heritage band → 3-row vertical stack. Foot grid → 3-col + brand row.
- **720px:** Mobile nav engaged. Hero badges → 1-col. Featured card →
  vertical photo-top. Cat row → 1-col. Pillar grid → 1-col. Voice row →
  1-col.
- **460px:** Foot grid → 1-col. Nav bar height 72px.

### Mobile rules

- Single-column always below 768px.
- Touch targets ≥ 44 × 44 px (WCAG 2.2 minimum is 24×24; we exceed).
- Headlines use `clamp()` — never fixed px sizes that overflow.
- Hero video tested on iOS Safari `min-height: min(82vh, 760px)` (not
  `100vh`).
- Horizontal scroll forbidden. `overflow-x: hidden` on body / main.

---

## 9. Anti-Patterns (Explicit Banned List)

Encode every one of these as a rejection rule in Stitch generation:

- ❌ No emojis anywhere in copy or UI.
- ❌ No `Inter`, no `Arial`, no `Helvetica Neue` fallbacks.
- ❌ No generic serif (`Times`, `Georgia`, `Garamond`, `Palatino`).
- ❌ No pure black (`#000000`) — always tinted off-black.
- ❌ No neon outer-glow box-shadows (max accent shadow opacity 0.25 at
  light blur, never radial saturation).
- ❌ No purple-blue AI gradient.
- ❌ No oversaturated greens / reds / yellows as secondary accent.
- ❌ No `background-clip: text` gradient text on large headers.
- ❌ No custom mouse cursors.
- ❌ No overlapping elements in conflict zones — every element gets its
  own spatial slot.
- ❌ No 3-equal-card feature row outside genuine peer sets.
- ❌ No centered hero on > 760px viewport.
- ❌ Generic placeholder names ("John Doe", "Acme", "SmartFlow") —
  always real attribution (Terry Wilmeth, Parts Unlimited, etc.).
- ❌ Fake round numbers (`99.99%`, `50%`) — use real specifics like
  `±0.0005"`, `164 mph`, `$159.00`.
- ❌ AI copywriting clichés: "Elevate", "Seamless", "Unleash",
  "Next-Gen", "Game-changer", "Delve", "Tapestry", "In the world of".
- ❌ "Scroll to explore", "Swipe down", bouncing chevrons, scroll arrows.
- ❌ `picsum.photos` or broken Unsplash links in production.
- ❌ Em-dash (`—`) in product copy — use en-dash (`–`) in part-number
  patterns.
- ❌ `lowercase` + `::first-letter` trick — use proper Title Case in HTML.

---

## 10. Brand-Specific Rules (DuraBlue)

- **Founding year is 1979.** Always exact, never rounded.
- **Address is Lake Forest, CA.** Not Indiana, not Texas.
- **Phone is (855) 695-5330 (toll-free) / (949) 770-5533 (direct).**
- **Email is info@durablue.com.** Single inbox — no `support@`, `legal@`,
  `warranty@` decoys.
- **Hours: M–F 9–4 Pacific.** Time zone always stated.
- **Real testimonial is Terry "Afterburner" Wilmeth, 164 mph ATV
  land-speed record.** Never invent racer names.
- **Product naming convention:** "DuraBlue [model description] – [part
  number]" with en-dash. Example: *"DuraBlue EZ Composite Wheel Spacers –
  4110p"*.
- **Material spec:** 4340 chromoly steel for axles, ±0.0005" tolerance.
- **Made in USA.** Always credited.

---

## Recommended adjustments to reach 9 / 10

1. **Soften the `.btn-primary` shadow** from
   `0 8px 22px rgba(46, 123, 230, .4)` to
   `0 6px 14px rgba(46, 123, 230, .25)` — kills the neon-glow read.
2. **Replace one Pillars or Tiles equal-card grid** with an asymmetric
   "1 large + 2 small" layout, or convert Pillars to a numbered editorial
   list (we tried this earlier; user picked cards — keep cards, but only
   in this one peer-set context).
3. **Add a perpetual micro-loop to one hero element** — subtle pulse on the
   "Shop products" CTA shadow, or animated kicker-dot.
4. **Try inline image typography in the hero h1** — e.g. small inline
   axle-cross-section image between "the" and "ride" so the headline reads
   `BUILT FOR / THE [▭] RIDE AHEAD.` — the skill's signature creative
   technique. Optional, brand-defining.
