# Restaurant Roulette

Can't decide where to eat? Enter a location, pick a mile radius, and let
chance choose a restaurant for you.

React + MUI only, no other UI framework. This repo is synced to the
design prototype (artifact `restaurant-roulette-2`) as of **2026-12-05** —
all six pre-functionality issues from that design pass are decided/done.

## Status

Design is settled. No real restaurant lookup is wired up yet: the pick,
wheel and result card run on the 16 mock restaurants in
`src/data/restaurants.js`, so you can see the full flow. Nothing in this
repo calls Google, and there is **no API key anywhere in it**.

## Run it locally

```bash
npm install
npm run dev
```

## Deploy to Netlify

Paul will create a blank GitHub repo; work starts in a PR and the first
commit will be a squash. This folder is not a git repo yet — do not
`git init` it here.

1. Push this folder to the repo Paul creates.
2. In Netlify: **Add new site → Import an existing project → GitHub**,
   pick the repo. Netlify reads `netlify.toml` automatically:
   - Build command: `npm run build`
   - Publish directory: `dist`
3. Deploy. No environment variables are needed for the design build.
   The Google key (see below) goes in Netlify env vars only, never in
   the code, when real search is wired up.

## Structure

- `src/App.jsx` — page layout, state, pool, empty/error states, spin-from-pool
- `src/theme.js` — MUI theme (palette, typography, component defaults)
- `src/data/restaurants.js` — 16 mock restaurants (sample data only)
- `src/data/cuisineMapping.js` — wheel slices → Google place types, spin-from-pool, directions URL builder, photo policy
- `src/lib/persistence.js` — localStorage persistence (`restaurant-roulette-v1`)
- `src/components/RouletteWheel.jsx` — the spinning wheel (CSS conic-gradient, MUI Box)
- `src/components/ControlsCard.jsx` — "Set the table": location, radius, cuisine, price, toggles
- `src/components/RadiusSlider.jsx` — styled native range input with touch gating
- `src/components/ResultCard.jsx` — the picked restaurant card / empty states
- `src/components/PoolList.jsx` — "In the running", with tappable exclusions
- `src/components/RecentPicks.jsx` — Recent picks (Variant A, text-only)

## Decisions locked in (2026-12-05)

### Layout
- Desktop: filters in the left column, wheel top-right, result + lists
  below the wheel.
- Mobile (≤860px): **filters first, then the wheel with SPIN, then the
  result and lists** — SPIN sits right after the choices, no scrolling
  back up. This supersedes the earlier wheel-at-the-top mobile layout.
  No sticky SPIN: the wheel is too large an area to keep in view.

### Radius slider
- 1–75 miles, 1 mi steps, default 5 mi. Scale labels 1 / 25 / 50 / 75.
- 26px thumb, 20px track, fully rounded (capsule) ends; the fill stops
  at the centre of the thumb at every value.
- Touch handling: `touch-action: pan-y`, plus drag-intent gating —
  touch-down is intercepted so the native thumb never moves until a
  mostly-horizontal drag is confirmed; a vertical scroll leaves it
  untouched, a plain tap still sets the radius, and on pointercancel /
  touchcancel the thumb, fill and label snap back to the saved radius.
  Known limitation, accepted by Paul: the thumb can still jump for a
  moment at the start of a scroll before the resync snaps it back.
  Do not spend more time perfecting it without being asked.
- The slider is a styled native `<input type="range">`, not MUI Slider:
  the touch handling is built around the native control's pointer
  events, which MUI Slider's internal drag handling would fight.

### Load behaviour
- The app loads with **no restaurant list** — only the cuisine types
  are shown. The pool appears only after a location is set (typed or
  geolocation). SPIN with no location prompts for one and focuses the
  location field.
- "Detect my location" is browser geolocation (free, no Google call),
  8s timeout. Geolocation errors are split by code: denied,
  unavailable, timed out — each with its own copy, and typing a city
  or ZIP is always offered as an equal fallback, with steps to re-allow
  location.

### Distances — straight-line, everywhere
- Result: "X mi away (straight-line)". Recent picks: "X mi ·
  straight-line". Note under the radius slider: "Radius and distances
  are straight-line — as the crow flies, not driving distance."
  No driving-distance / Routes call.

### "In the running" — tappable exclusions
- Tap a name to exclude it (red, struck through, drops out of the pool
  and out of spin candidates); tap again to restore. Excluded-count bar
  with "Bring all back".

### Persistence — everything locally, device only
- `localStorage` key `restaurant-roulette-v1`: location, radius,
  cuisines, price, Open now / Rated 4.5+ toggles, exclusions, Recent
  picks. Saved on every change and on `pagehide`. No server, no sync,
  no accounts, no login, **no analytics**.
- Only winner *names* are cached for Recent picks — not the pool or any
  search results. Service / location error status is intentionally NOT
  persisted.

### Recent picks (history) — Variant A, live
- Max **5** winners, newest first. Text-only: name, cuisine,
  straight-line distance, plus a visible **Directions** link straight
  to Google Maps in one tap (same Maps search URL builder as the winner
  card). History **never has an image**, even if that restaurant's
  result card did.
- One joined block: no gap between items, only a single 1px border
  between them, border radius only on the first and last items.

### No generic images
- The result card shows **no photo** in this build. In the real version
  a photo is shown only when Google Places returns an actual photo of
  that specific restaurant (fetch by the stored `place_id`); otherwise
  no image at all — no cuisine-image fallback.

### Empty / error states
- No places for a cuisine: dynamic message **"No [cuisine] in range"**
  (the selected cuisine(s); a generic "No places in range" was proposed
  and explicitly rejected), nearest match + its straight-line distance,
  actions to widen to exactly that distance / clear the cuisine /
  clear all filters.
- Filters too tight, everything excluded (with "Bring all back"),
  location denied, Google down / out of quota (top banner + paused
  wheel; spinning stays paused; saved location, filters, exclusions
  and Recent picks are untouched). Quota wording is conditional on
  whether there are past picks to fall back on.
- The prototype-only "Preview states" panel is **not** in this repo.
  The state-rendering code is here; in the mock build nothing sets the
  service-down / quota states — the Netlify Function will set them
  when real search is wired up.

### Spin — from the pool
- Pick a restaurant at random from the filtered pool, **then** land the
  wheel on its cuisine (5 turns, 4300ms, ±13° jitter; reduced motion:
  1 turn, 700ms; a ticker cycles pool names while spinning). A spin can
  never land on an empty slice; an empty pool shows the empty state
  instead.

### Wheel cuisine mapping (Google place types, approved 2026-12-05)
- Italian: `italian_restaurant`
- Mexican: `mexican_restaurant`
- Japanese: `japanese_restaurant`, `sushi_restaurant`, `ramen_restaurant`
- American: `american_restaurant`, `hamburger_restaurant`, `diner`
- Thai: `thai_restaurant`
- Indian: `indian_restaurant`
- BBQ: `barbecue_restaurant`
- Mediterranean: `mediterranean_restaurant`, `greek_restaurant`,
  `middle_eastern_restaurant`, `turkish_restaurant`, `lebanese_restaurant`
- Multi-type places are assigned to **one slice only, by primary type
  first**. See `src/data/cuisineMapping.js`.

## Still to do — real functionality

### 1. Google Cloud setup (by Paul)
- Google Cloud project, enable **Places API (New)** (plus Geocoding if
  typed addresses are kept) and turn on billing.
- API key, stored in **Netlify env vars only**, never in the code.
  Restrict the key to just the APIs used.

### 2. Cost guardrail — Paul never wants to be charged
- Google requires a billing account, but billing on ≠ a bill. Set
  **per-API quota caps in Cloud Console at the free-tier limits** — a
  hard stop, not just a budget alert (alerts only email after the
  fact; they do not stop charges). When a cap is hit, requests stop
  with an error instead of billing; the app already handles that as
  its quota state (spinning paused, past picks still work).
- Free caps (per SKU, reset monthly): **Text Search Pro 5,000/month**,
  **Geocoding 10,000/month**. After the cap, Text Search Pro is
  $32/1,000 and Geocoding $5/1,000 — the caps exist so those rates are
  never reached.
- **Watch the fields requested:** the fields decide the price tier.
  Name/address bill as Pro; a phone number, website, rating or opening
  hours push the call to Enterprise (1,000 free/month, $35/1,000).
  If rating / open-hours are needed, either accept the Enterprise cap
  (1,000/month) or fetch those details separately, only for the winner.
  For personal/family use, 5,000 Text Search calls a month is about
  166 spins a day — far above expected use.

### 3. Netlify Function proxy + real search
- Browser calls `/.netlify/functions/roulette`; the function calls
  Google with the key from a Netlify env var. The key never reaches
  the browser.
- **75-mile plan:** keep the 75 mi slider. Nearby Search and Text
  Search circles both cap at 50,000 m (~31 mi), so a single circle
  cannot cover it. Use **Places API (New) Text Search with a rectangle
  restriction** covering the radius (~75 mi in each direction from the
  centre), then filter by straight-line distance in the function, then
  pick at random from what remains. Trade-off accepted: the pool is
  capped at 60 results (Text Search max), ranked by prominence, so a
  random pick over a huge area is not perfectly uniform — acceptable
  for a roulette.
- "Detect my location" still works with this approach: browser
  geolocation gives lat/lng for free, and that lat/lng is the centre
  for the rectangle / distance filtering, same as for a geocoded typed
  address.
- Directions is just a Google Maps link (no API call). Photos: fetch a
  Places photo only for the winner, by `place_id`; no photo → no image.
- Store each pick's `place_id` alongside its name in Recent picks
  (Google permits retaining the place ID long-term; other place data
  is not to be stored).

## Deviations from the prototype (deliberate)
- The prototype-only "Preview states" panel is not included.
- The radius slider is a native range input, not MUI Slider (see
  above) — same geometry and touch behaviour, different component.
- Persistence formats differ slightly from the prototype (price as
  `'Any price' | '$' | '$$' | '$$$'` instead of 0–3; exclusions as an
  array of ids instead of a name→true object). Behaviour is identical;
  the two apps run on different origins, so no saved state is shared.
  See `src/lib/persistence.js`.
- Sample restaurant names/distances are placeholders matching the
  prototype's structure (16 samples, 2 per cuisine, 0.5–11.6 mi,
  nearest Thai sample 1.9 mi) — a few names come from the prototype
  (Nonna's Table, Bangkok Alley, Kaiseki Den, Smoke Signal BBQ); the
  full prototype sample list was not recoverable from the artifact
  inspection, so the rest keep the repo's earlier Milwaukee-area
  placeholders. They are all replaced by live Places data when real
  search is wired up.
- Slider touch behaviour is verified from source logic only, as in the
  prototype audits — it needs a real-phone check, as does the
  momentary thumb flash on scroll-start.
