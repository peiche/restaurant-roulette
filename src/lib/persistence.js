// Local-only persistence, decided 2026-12-05.
// Everything is saved in the browser on this device only, via localStorage
// under key `restaurant-roulette-v1`: location, radius, cuisines, price,
// Open now / Rated 4.5+ toggles, exclusions, and Recent picks.
// No server, no sync, no accounts, no login, no analytics.
//
// Only winner *names* are cached for Recent picks — not the restaurant
// pool or any search results. On load, names are re-matched against the
// sample list (in the real version, against the stored place_id) to
// rebuild the cards. Google terms do not allow long-term storage of place
// data except the place ID, so each real spin is a fresh search.
//
// Field-format note: the prototype stores `price` as 0–3 (0 = Any) and
// `excluded` as an object name→true, and stores an empty `cuisines`
// object to mean "all". This repo stores the equivalent values as
// `price` ('Any price' | '$' | '$$' | '$$$'), `excluded` as an array of
// restaurant ids, and `cuisines` as an explicit name→true map. The
// behaviour is identical; the formats are not interchangeable, but the
// two apps run on different origins so no saved state is shared.
//
// Service / location error status is intentionally NOT persisted: a reload
// resets a quota / outage flag to "ok", and a fresh load re-detects it.
//
// If localStorage is unavailable (private mode, sandbox), everything
// falls back to in-memory state for that session.

export const STORAGE_KEY = 'restaurant-roulette-v1'

export const HISTORY_MAX = 5

export function loadPersistedState() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    return JSON.parse(raw)
  } catch {
    return null
  }
}

export function savePersistedState(state) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Storage unavailable — in-memory state for this session only.
  }
}
