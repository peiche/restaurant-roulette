// Cuisine mapping + spin-from-pool logic, approved 2026-12-05.
//
// This module is documentation + the pure helpers the real Google version
// will use. Nothing here calls Google — there is no API key in this repo,
// and the mock spin in App.jsx works off the sample data in
// src/data/restaurants.js.
//
// --- Wheel slices -> Google Places API (New) Table A place types ---
// A place can have one primary type and multiple types, so a sushi spot
// can be both `japanese_restaurant` and `sushi_restaurant`. Japanese,
// American and Mediterranean get extra types because Google splits those
// cuisines up — a ramen shop or a Greek place would not come back under
// just the one broad type.
export const CUISINE_PLACE_TYPES = {
  Italian: ['italian_restaurant'],
  Mexican: ['mexican_restaurant'],
  Japanese: ['japanese_restaurant', 'sushi_restaurant', 'ramen_restaurant'],
  American: ['american_restaurant', 'hamburger_restaurant', 'diner'],
  Thai: ['thai_restaurant'],
  Indian: ['indian_restaurant'],
  BBQ: ['barbecue_restaurant'],
  Mediterranean: [
    'mediterranean_restaurant',
    'greek_restaurant',
    'middle_eastern_restaurant',
    'turkish_restaurant',
    'lebanese_restaurant',
  ],
}

// All Google place types covered by the 8 wheel slices, for the Netlify
// Function's Text Search `includedType` handling.
export const ALL_PLACE_TYPES = Object.values(CUISINE_PLACE_TYPES).flat()

// Multi-type places: a place is assigned to ONE slice only, by its primary
// type first. If the primary type does not match any slice, fall back to
// the first matching type in its `types` list, in the order the slices
// are listed above. Returns the slice name, or null if it matches none.
export function assignCuisine(place) {
  const types = place.types || []
  const primary = place.primaryType || place.primary_type || null
  const candidates = primary ? [primary, ...types] : types
  for (const type of candidates) {
    for (const [cuisine, placeTypes] of Object.entries(CUISINE_PLACE_TYPES)) {
      if (placeTypes.includes(type)) return cuisine
    }
  }
  return null
}

// --- Spin from the pool (approved 2026-12-05) ---
// Pick a restaurant at random from the filtered pool, THEN land the wheel
// on that pick's cuisine. A spin can therefore never land on an empty
// slice. If the pool is empty, there is no spin — the caller shows the
// empty state instead ("No [cuisine] in range", widen / clear actions).
export function pickFromPool(pool) {
  if (!pool || pool.length === 0) return null
  return pool[Math.floor(Math.random() * pool.length)]
}

// --- Directions link ---
// Same builder the winner card and every Recent picks item use. This is
// just a Google Maps search URL — no API call, no key needed.
// In the real (Google-backed) build, prefer a place-ID / coordinate-based
// Maps directions URL when that data is available.
export function directionsHref(restaurant, location) {
  const query = `${restaurant.name} restaurant`
    + (location && location !== 'Current location' ? ` near ${location}` : '')
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`
}

// --- Photos ---
// No generic images, ever. The result card shows a photo ONLY when Google
// Places returns an actual photo of that specific restaurant; otherwise
// it shows no image at all — no cuisine-image fallback. Recent picks
// (history) never has an image, even if that restaurant's result card
// did; history is text-only by design (decided 2026-12-05).
//
// In the real version, store each pick's `place_id` alongside its name
// (Google permits retaining the place ID long-term; other place data is
// not to be stored) and re-fetch its Places photo on render, falling back
// to no image when a place has no photo.
export function photoForPlace(/* place */) {
  // Mock data has no photos, and the prototype shows none.
  return null
}
