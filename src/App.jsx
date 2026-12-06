import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Alert, AppBar, Box, Container, IconButton, Link, Stack, Toolbar, Typography,
} from '@mui/material'
import CasinoIcon from '@mui/icons-material/Casino'
import DarkModeIcon from '@mui/icons-material/DarkMode'
import LightModeIcon from '@mui/icons-material/LightMode'
import { ThemeProvider } from '@mui/material'
import { makeTheme } from './theme.js'
import RouletteWheel from './components/RouletteWheel.jsx'
import ControlsCard from './components/ControlsCard.jsx'
import ResultCard from './components/ResultCard.jsx'
import PoolList from './components/PoolList.jsx'
import RecentPicks from './components/RecentPicks.jsx'
import { CUISINES, MOCK_RESTAURANTS, RADIUS_DEFAULT, WHEEL_CUISINES } from './data/restaurants.js'
import { HISTORY_MAX, loadPersistedState, savePersistedState } from './lib/persistence.js'
import { pickFromPool } from './data/cuisineMapping.js'

// Restaurant Roulette — repo-ready React + MUI, synced to the prototype
// (artifact restaurant-roulette-2) as of 2026-12-05.
//
// Design-only: the pick, wheel and result card run on the 16 mock
// restaurants in src/data/restaurants.js. No Google API is called, no
// key is stored anywhere in this repo. See README.md for the real
// wiring plan (Netlify Function proxy + Places API (New) Text Search).
//
// Layout (prototype):
// - Desktop: filters in the left column, wheel top-right, result + lists
//   below the wheel in the right column.
// - Mobile (<=860px): filters FIRST, then the wheel with SPIN, then the
//   result and lists — so SPIN sits right after the choices, with no
//   scrolling back up. (Decided 2026-12-05; supersedes the earlier
//   wheel-at-the-top mobile layout. No sticky SPIN: the wheel is too
//   large an area to keep in view.)
//
// Load state: the app loads with NO restaurant list — only the cuisine
// types are shown. The pool appears only after a location is set (typed
// or geolocation). SPIN with no location prompts for one and focuses
// the location field.

const ALL_CUISINES = Object.fromEntries(CUISINES.map((c) => [c, true]))

function selectedCuisineLabel(cuisines) {
  const names = Object.keys(cuisines).filter((c) => cuisines[c])
  if (names.length === 0) return ''
  if (names.length === 1) return names[0]
  if (names.length === 2) return `${names[0]} or ${names[1]}`
  return `${names.slice(0, -1).join(', ')}, or ${names[names.length - 1]}`
}

function initialState() {
  const saved = loadPersistedState()
  const base = {
    location: '',
    locationSet: false,
    radius: RADIUS_DEFAULT,
    cuisines: ALL_CUISINES,
    price: 'Any price',
    openNow: false,
    topRated: false,
    excluded: [],
    historyNames: [],
  }
  if (!saved) return base
  return {
    ...base,
    ...saved,
    cuisines: saved.cuisines && Object.keys(saved.cuisines).length ? saved.cuisines : ALL_CUISINES,
    excluded: Array.isArray(saved.excluded) ? saved.excluded : [],
    historyNames: Array.isArray(saved.historyNames) ? saved.historyNames : [],
  }
}

export default function App() {
  const [mode, setMode] = useState('light') // session-only, not persisted
  const theme = useMemo(() => makeTheme(mode), [mode])

  const [init] = useState(initialState)
  const [location, setLocation] = useState(init.location)
  const [locationSet, setLocationSet] = useState(init.locationSet)
  const [radius, setRadius] = useState(init.radius)
  const [cuisines, setCuisines] = useState(init.cuisines)
  const [price, setPrice] = useState(init.price)
  const [openNow, setOpenNow] = useState(init.openNow)
  const [topRated, setTopRated] = useState(init.topRated)
  const [excluded, setExcluded] = useState(() => new Set(init.excluded))
  const [history, setHistory] = useState(() =>
    init.historyNames
      .map((name) => MOCK_RESTAURANTS.find((r) => r.name === name))
      .filter(Boolean)
      .slice(0, HISTORY_MAX),
  )
  const [pick, setPick] = useState(null)
  const [spinning, setSpinning] = useState(false)
  const [rotation, setRotation] = useState(0)
  const [locating, setLocating] = useState(false)
  const [locationAlert, setLocationAlert] = useState(null)
  // 'ok' | 'down' | 'quota'. Set by the (future) Netlify Function when a
  // real search fails; nothing in the mock UI sets it — there is NO
  // prototype-only Preview states panel in this repo code.
  const [serviceStatus, setServiceStatus] = useState('ok')
  const [locationPrompt, setLocationPrompt] = useState(false)
  const [tickerName, setTickerName] = useState('')
  const [spinDuration, setSpinDuration] = useState(4300)

  const locationInputRef = useRef(null)
  const timerRef = useRef(null)

  // --- Persistence: everything locally, device only (see persistence.js).
  useEffect(() => {
    savePersistedState({
      location,
      locationSet,
      radius,
      cuisines,
      price,
      openNow,
      topRated,
      excluded: [...excluded],
      historyNames: history.map((r) => r.name),
    })
  }, [location, locationSet, radius, cuisines, price, openNow, topRated, excluded, history])
  useEffect(() => {
    const save = () => savePersistedState({
      location, locationSet, radius, cuisines, price, openNow, topRated,
      excluded: [...excluded], historyNames: history.map((r) => r.name),
    })
    window.addEventListener('pagehide', save)
    return () => window.removeEventListener('pagehide', save)
  }, [location, locationSet, radius, cuisines, price, openNow, topRated, excluded, history])

  // --- Pool ---
  // Prototype semantics: an empty cuisine selection means "all".
  const selectedCuisineNames = useMemo(() => {
    const names = Object.keys(cuisines).filter((c) => cuisines[c])
    return names.length > 0 ? names : CUISINES
  }, [cuisines])
  // Places matching location + radius + cuisines (before price/toggles/
  // exclusions) — used to tell "no places for a cuisine" from
  // "filters too tight".
  const cuisinePool = useMemo(() => {
    if (!locationSet) return []
    return MOCK_RESTAURANTS.filter(
      (r) => selectedCuisineNames.includes(r.cuisine) && r.distance <= radius,
    )
  }, [locationSet, selectedCuisineNames, radius])
  // Full filtered pool, including excluded places (PoolList shows them
  // struck through).
  const pool = useMemo(() => {
    if (!locationSet) return []
    return cuisinePool.filter((r) => {
      if (price !== 'Any price' && r.price !== price) return false
      if (openNow && !r.openNow) return false
      if (topRated && r.rating < 4.5) return false
      return true
    })
  }, [locationSet, cuisinePool, price, openNow, topRated])
  const spinPool = useMemo(() => pool.filter((r) => !excluded.has(r.id)), [pool, excluded])
  const nearestSelected = useMemo(() => {
    const inCuisine = MOCK_RESTAURANTS.filter((r) => selectedCuisineNames.includes(r.cuisine))
    if (inCuisine.length === 0) return null
    return inCuisine.reduce((a, b) => (a.distance <= b.distance ? a : b))
  }, [selectedCuisineNames])

  // --- Empty / error state ---
  // Order (prototype): service down/quota -> location denied/unavailable
  // (only when no location is set) -> no location -> cuisine-empty ->
  // all-excluded -> filters-tight -> ready.
  const emptyReason = useMemo(() => {
    if (serviceStatus === 'down' || serviceStatus === 'quota') return serviceStatus
    if (locationAlert && !locationSet) return locationAlert.kind
    if (!locationSet) return 'no-location'
    if (selectedCuisineNames.length > 0 && cuisinePool.length === 0) return 'cuisine-empty'
    if (pool.length > 0 && spinPool.length === 0) return 'all-excluded'
    if (pool.length === 0) return 'filters-tight'
    return 'ready'
  }, [serviceStatus, locationAlert, locationSet, selectedCuisineNames, cuisinePool, pool, spinPool])

  const cuisineLabel = selectedCuisineLabel(cuisines)
  const widenRadius = nearestSelected ? Math.ceil(nearestSelected.distance) : null

  const clearCuisine = () => setCuisines(ALL_CUISINES)
  const clearAllFilters = () => {
    setCuisines(ALL_CUISINES)
    setPrice('Any price')
    setOpenNow(false)
    setTopRated(false)
    setExcluded(new Set())
  }

  // Exact copy from the prototype (verbatim, 2026-12-05). The dynamic
  // "No [cuisine] in range" title was explicitly kept over a generic
  // "No places in range" — Thai in the preview is only the demo preset.
  const emptyCopy = useMemo(() => {
    const focusLocation = () => locationInputRef.current?.focus()
    switch (emptyReason) {
      case 'down':
        return {
          title: 'We can’t load places right now',
          body: 'The places search is down (Google Places isn’t responding). This isn’t your filters — even a perfect search would come back empty until it recovers. What you can do: wait a minute and try again. Don’t keep hammering Spin — it won’t load faster. Your exclusions and Recent picks are untouched.',
          actions: [
            { label: 'Try again', variant: 'contained', onClick: () => setServiceStatus('ok') },
            { label: 'Review my filters', onClick: focusLocation },
          ],
        }
      case 'quota':
        return history.length > 0
          ? {
              title: 'Out of searches for now',
              body: 'The places search has run out of quota, so the wheel can’t fetch new restaurants until the limit resets. This is a limit on the search service, not on you. While you wait: Spinning is paused until the limit resets, but your saved location, filters, and exclusions are untouched on this device — no need to re-enter anything. A past pick below might do for tonight.',
              actions: [{ label: 'Check again', variant: 'contained', onClick: () => setServiceStatus('ok') }],
            }
          : {
              title: 'Out of searches for now',
              body: 'The places search has run out of quota, so the wheel can’t fetch new restaurants until the limit resets. This is a limit on the search service, not on you. While you wait: Spinning is paused until the limit resets, but your saved location, filters, and exclusions are untouched on this device — no need to re-enter anything. You don’t have any past picks yet, so there’s nothing to fall back on until the limit resets.',
              actions: [{ label: 'Check again', variant: 'contained', onClick: () => setServiceStatus('ok') }],
            }
      case 'denied':
        return {
          title: 'Location denied — no problem',
          body: 'Without a location the wheel has nowhere to search, so there’s nothing to spin yet. Typing a place works just as well as detecting it.',
          actions: [
            { label: 'Type a city or ZIP', variant: 'contained', onClick: focusLocation },
            { label: 'How to allow location', onClick: focusLocation },
          ],
        }
      case 'unavailable':
      case 'timeout':
        return {
          title: 'Couldn’t find you',
          body: 'Your device didn’t return a position, so there’s nowhere to search yet. A typed city or ZIP gets the same results.',
          actions: [
            { label: 'Type a city or ZIP', variant: 'contained', onClick: focusLocation },
            { label: 'Try detecting again', onClick: handleUseMyLocation },
          ],
        }
      case 'not-found':
        return {
          title: 'That place wasn’t found',
          body: 'No match for what you typed. Check the spelling, or try ‘City, State’ or a ZIP — e.g. Beaver Dam, WI.',
          actions: [{ label: 'Type a city or ZIP', variant: 'contained', onClick: focusLocation }],
        }
      case 'no-location':
        return {
          title: 'Where to first?',
          body: 'Set a location above and the wheel loads the places around it — then give it a spin. Nothing loads until then, on purpose: no location, no guessing.',
          actions: [
            { label: 'Use my location', variant: 'contained', onClick: handleUseMyLocation },
            { label: 'Type a city or ZIP', onClick: focusLocation },
          ],
        }
      case 'cuisine-empty': {
        const nearest = nearestSelected
          ? ` Nearest match: ${nearestSelected.name} — ${nearestSelected.distance} mi away (straight-line). Widening to ${widenRadius} mi would put it in the running.`
          : ''
        return {
          title: `No ${cuisineLabel} in range`,
          body: `There are no ${cuisineLabel} places within ${radius} mi (straight-line) of you.${nearest} The cuisine isn’t broken — there’s just nothing nearby at this radius.`,
          actions: [
            ...(widenRadius
              ? [{ label: `Widen to ${widenRadius} mi`, variant: 'contained', onClick: () => setRadius(widenRadius) }]
              : [{ label: 'Widen radius by 10 mi', variant: 'contained', onClick: () => setRadius(Math.min(75, radius + 10)) }]),
            { label: 'Clear cuisine filter', onClick: clearCuisine },
            { label: 'Clear all filters', onClick: clearAllFilters },
          ],
        }
      }
      case 'all-excluded':
        return {
          title: 'Everything’s excluded',
          body: 'Places match your filters — you’ve just tapped every one of them out of the running. Bring at least one back and the wheel can spin.',
          actions: [{ label: 'Bring all back', variant: 'contained', onClick: () => setExcluded(new Set()) }],
        }
      case 'filters-tight': {
        const active = [
          selectedCuisineNames.length < CUISINES.length ? `Cuisine: ${cuisineLabel}` : null,
          price !== 'Any price' ? `Price: ${price}` : null,
          openNow ? 'Open now' : null,
          topRated ? 'Rated 4.5+' : null,
          `Radius: ${radius} mi`,
        ].filter(Boolean).join(' · ')
        return {
          title: 'Filters filtered everything out',
          body: `No places survive all of your filters together at ${radius} mi. Each filter alone is fine — it’s the combination that’s empty. Loosen one thing at a time. Currently on: ${active}`,
          actions: [
            { label: 'Clear all filters', variant: 'contained', onClick: clearAllFilters },
            { label: 'Widen radius by 10 mi', onClick: () => setRadius(Math.min(75, radius + 10)) },
          ],
        }
      }
      default:
        return null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [emptyReason, history.length, cuisineLabel, radius, nearestSelected, widenRadius])

  const countLine = !locationSet
    ? 'Set a location to load the places around it.'
    : emptyReason === 'cuisine-empty'
      ? `No ${cuisineLabel} within ${radius} mi`
      : `${spinPool.length} places in the running`
  const poolEmptyText = !locationSet
    ? 'No places loaded yet. Set a location above and the restaurants around it will show up here — tap any name to leave it out of the spin.'
    : emptyReason === 'cuisine-empty'
      ? `No ${cuisineLabel} places within ${radius} mi. Widen the radius or clear the cuisine filter — the other cuisines still have places nearby.`
      : emptyReason === 'all-excluded'
        ? 'Every matching place is excluded. Tap a greyed-out name below to bring it back, or use ‘Bring all back.’'
        : serviceStatus === 'quota'
          ? (history.length > 0
            ? 'No new places can load until the search limit resets. Your Recent picks are still below — a repeat of a past winner is a valid dinner plan.'
            : 'No new places can load until the search limit resets, and you don’t have any past picks yet — so there’s nothing to show here until the limit resets.')
          : serviceStatus === 'down'
            ? 'No places loaded — the search service didn’t respond. This is not an empty area; it’s a failed load. Hit ‘Try again’ above.'
            : 'No places match the current filters'

  // --- Location ---
  const handleLocationChange = (value) => {
    setLocation(value)
    setLocationSet(value.trim().length > 0)
    if (value.trim().length > 0) setLocationAlert(null)
    setLocationPrompt(false)
  }
  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      setLocationAlert({
        kind: 'unavailable',
        message: 'Location isn’t available on this device.',
        detail: 'Your browser couldn’t pinpoint a location.',
      })
      return
    }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      () => {
        setLocating(false)
        setLocation('Current location')
        setLocationSet(true)
        setLocationAlert(null)
      },
      (err) => {
        setLocating(false)
        if (err.code === 1) {
          setLocationAlert({
            kind: 'denied',
            message: 'Location is blocked.',
            detail: 'This site doesn’t have permission to use your location.',
          })
        } else if (err.code === 2) {
          setLocationAlert({
            kind: 'unavailable',
            message: 'Location isn’t available right now.',
            detail: 'Your device couldn’t pinpoint a location.',
          })
        } else {
          setLocationAlert({
            kind: 'timeout',
            message: 'Location timed out.',
            detail: 'Finding your location took too long — try again, or type a city or ZIP.',
          })
        }
      },
      // Prototype geolocation timeout: 8 seconds.
      { timeout: 8000 },
    )
  }

  // --- Spin from the pool ---
  // Pick a restaurant at random from the pool, THEN land the wheel on
  // its cuisine, so a spin never lands on an empty slice.
  const handleSpin = () => {
    if (spinning) return
    if (serviceStatus !== 'ok') return // paused: spin routes to the quota/down state
    if (!locationSet) {
      setLocationPrompt(true)
      locationInputRef.current?.focus()
      locationInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }
    if (spinPool.length === 0) return // empty state is already showing
    const chosen = pickFromPool(spinPool)
    const sliceIndex = WHEEL_CUISINES.indexOf(chosen.cuisine)
    // Land on the winner's cuisine centre, ±13° jitter, 5 turns in
    // 4300ms (prototype). Reduced motion: 1 turn in 700ms.
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const sliceCentre = sliceIndex * 45 + 22.5 + (Math.random() * 26 - 13)
    const currentMod = ((rotation % 360) + 360) % 360
    const delta = ((360 - sliceCentre - currentMod) % 360 + 360) % 360
    const target = rotation + (reduced ? 360 : 1800) + delta
    const duration = reduced ? 700 : 4300
    setSpinDuration(duration)
    setSpinning(true)
    setPick(null)
    setRotation(target)
    // Ticker: cycle pool names under the wheel while it spins.
    const ticker = setInterval(() => {
      setTickerName(spinPool[Math.floor(Math.random() * spinPool.length)].name)
    }, 90)
    clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => {
      clearInterval(ticker)
      setTickerName('')
      setPick(chosen)
      setSpinning(false)
      setHistory((prev) => {
        const next = [chosen, ...prev.filter((r) => r.id !== chosen.id)]
        return next.slice(0, HISTORY_MAX)
      })
    }, duration)
  }

  const toggleExclude = (id) => {
    setExcluded((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }
  const toggleCuisine = (cuisine) => {
    setCuisines((prev) => ({ ...prev, [cuisine]: !prev[cuisine] }))
  }

  const wheelCaption = emptyReason === 'no-location'
    ? 'The wheel covers 8 cuisines — set a location and every slice is a fair shot.'
    : emptyReason === 'cuisine-empty'
      ? `No ${cuisineLabel} within ${radius} mi — widen the radius or clear that cuisine to spin.`
      : serviceStatus === 'down'
        ? 'The wheel is paused — places can’t load until the search service recovers.'
        : serviceStatus === 'quota'
          ? 'The wheel is paused — search limit reached.'
          : emptyReason === 'ready'
            ? `${spinPool.length} places in the running`
            : emptyCopy?.title || ''

  // Layout: desktop grid (filters left, wheel right, stage below wheel);
  // mobile <=860px flex column, filters first, wheel second, stage third.
  return (
    <ThemeProvider theme={theme}>
      <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
        <AppBar position="sticky" color="default" elevation={0} sx={{ borderBottom: '1px solid', borderColor: 'divider', bgcolor: 'background.paper' }}>
          <Toolbar sx={{ maxWidth: 1200, width: '100%', mx: 'auto' }}>
            <CasinoIcon color="primary" sx={{ mr: 1 }} />
            <Typography variant="h6" sx={{ fontWeight: 800, flexGrow: 1 }}>
              Restaurant <Box component="span" color="primary.main">Roulette</Box>
            </Typography>
            <IconButton
              onClick={() => setMode((m) => (m === 'light' ? 'dark' : 'light'))}
              aria-label={mode === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
            >
              {mode === 'light' ? <DarkModeIcon /> : <LightModeIcon />}
            </IconButton>
          </Toolbar>
        </AppBar>

        <Container maxWidth="lg" sx={{ py: { xs: 3, sm: 5 } }}>
          <Box sx={{ textAlign: 'center', mb: 4 }}>
            <Typography variant="h1" sx={{ fontSize: { xs: '2.2rem', sm: '3rem' } }}>
              Restaurant Roulette
            </Typography>
            <Typography variant="h6" color="text.secondary" sx={{ mt: 1, fontWeight: 400 }}>
              Can&apos;t decide where to eat? Set your radius, narrow it down
              if you must — then let the wheel make the call.
            </Typography>
          </Box>

          {serviceStatus !== 'ok' && (
            <Alert
              severity="warning"
              sx={{ mb: 3 }}
              action={
                <Link component="button" onClick={() => setServiceStatus('ok')} sx={{ fontWeight: 700 }}>
                  {serviceStatus === 'quota' ? 'Check again' : 'Try again'}
                </Link>
              }
            >
              <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                {serviceStatus === 'quota' ? 'Search limit reached for now' : 'Places search is unavailable'}
              </Typography>
              {serviceStatus === 'quota'
                ? (history.length > 0
                  ? 'The places search has hit its usage limit. Spinning is paused until it resets — your saved location, filters, and exclusions are untouched on this device, and your past picks below are still there to browse.'
                  : 'The places search has hit its usage limit. Spinning is paused until it resets — your saved location, filters, and exclusions are untouched on this device, so there’s nothing to re-enter when it resets. You don’t have any past picks yet.')
                : 'Google Places isn’t responding, so no new restaurants can load. Your location, filters, exclusions, and Recent picks are saved on this device — nothing is lost.'}
            </Alert>
          )}

          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: '330px 1fr',
              gridTemplateRows: 'auto auto',
              gap: 3,
              alignItems: 'start',
              '@media (max-width: 860px)': {
                display: 'flex',
                flexDirection: 'column',
              },
            }}
          >
            {/* Controls — desktop col 1, rows 1-2; mobile order 1 */}
            <Box sx={{
              gridColumn: 1, gridRow: '1 / span 2', minWidth: 0,
              '@media (max-width: 860px)': { order: 1, width: '100%' },
            }}>
              <ControlsCard
                location={location}
                onLocationChange={handleLocationChange}
                onLocationSubmit={() => setLocationSet(location.trim().length > 0)}
                locationInputRef={locationInputRef}
                onUseMyLocation={handleUseMyLocation}
                locating={locating}
                radius={radius}
                onRadiusChange={(v) => setRadius(v)}
                onRadiusCommit={(v) => setRadius(v)}
                cuisines={cuisines}
                onToggleCuisine={toggleCuisine}
                price={price}
                onPriceChange={setPrice}
                openNow={openNow}
                onToggleOpenNow={() => setOpenNow((v) => !v)}
                topRated={topRated}
                onToggleTopRated={() => setTopRated((v) => !v)}
                locationAlert={locationAlert}
                locationSet={locationSet}
                countLine={countLine}
              />
              {locationPrompt && !locationSet && (
                <Typography variant="body2" color="error" sx={{ mt: 1.5 }}>
                  Set a location first — type a city or ZIP, or use your location.
                </Typography>
              )}
            </Box>

            {/* Wheel — desktop col 2 row 1; mobile order 2 */}
            <Box sx={{
              gridColumn: 2, gridRow: 1, minWidth: 0,
              '@media (max-width: 860px)': { order: 2, width: '100%' },
            }}>
              <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', py: 1 }}>
                <RouletteWheel
                  spinning={spinning}
                  rotation={rotation}
                  pick={pick}
                  onSpin={handleSpin}
                  locationSet={locationSet}
                  paused={serviceStatus !== 'ok'}
                  caption={wheelCaption}
                  durationMs={spinDuration}
                />
                <Typography variant="body2" color="text.secondary" align="center" sx={{ mt: 2, minHeight: '1.5em' }}>
                  {spinning
                    ? `The wheel has spoken… almost — ${tickerName}`
                    : ''}
                </Typography>
              </Box>
            </Box>

            {/* Stage: result + lists — desktop col 2 row 2; mobile order 3 */}
            <Box sx={{
              gridColumn: 2, gridRow: 2, minWidth: 0,
              '@media (max-width: 860px)': { order: 3, width: '100%' },
            }}>
              <Stack spacing={3}>
                <ResultCard
                  restaurant={pick}
                  radius={radius}
                  location={location}
                  onSpinAgain={handleSpin}
                  spinning={spinning}
                  emptyCopy={emptyReason === 'ready'
                    ? { title: 'No pick yet', body: 'Hit SPIN and your restaurant will land here.', actions: [] }
                    : emptyCopy}
                />
                <PoolList
                  pool={pool}
                  excluded={excluded}
                  onToggleExclude={toggleExclude}
                  excludedCount={excluded.size}
                  onBringAllBack={() => setExcluded(new Set())}
                  countLine={countLine}
                  emptyText={poolEmptyText}
                />
                <RecentPicks history={history} location={location} />
              </Stack>
            </Box>
          </Box>

          <Typography variant="body2" color="text.secondary" align="center" sx={{ mt: 6 }}>
            Design prototype — listings are sample restaurants, not live results.
            Distances are straight-line, as the crow flies, not driving distance.
            Built with React + MUI.
          </Typography>
        </Container>
      </Box>
    </ThemeProvider>
  )
}
