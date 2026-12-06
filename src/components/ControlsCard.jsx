import {
  Box, Button, Card, CardContent, Chip, Stack, TextField, Typography,
} from '@mui/material'
import MyLocationIcon from '@mui/icons-material/MyLocation'
import TuneIcon from '@mui/icons-material/Tune'
import { CUISINES } from '../data/restaurants.js'
import RadiusSlider from './RadiusSlider.jsx'

const PRICE_TIERS = ['Any price', '$', '$$', '$$$']

// "Set the table" panel. On mobile this card comes FIRST (filters first,
// then the wheel), on desktop it sits in the left column — see App.jsx.
export default function ControlsCard({
  location, onLocationChange, onLocationSubmit, locationInputRef,
  onUseMyLocation, locating,
  radius, onRadiusChange, onRadiusCommit,
  cuisines, onToggleCuisine,
  price, onPriceChange,
  openNow, onToggleOpenNow,
  topRated, onToggleTopRated,
  locationAlert, // { kind: 'denied'|'unavailable'|'timeout'|'not-found', message, detail } | null
  locationSet,
  countLine,
}) {
  return (
    <Card sx={{ minWidth: 0 }}>
      <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
        <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 3 }}>
          <TuneIcon color="primary" />
          <Typography variant="h6" component="h2">Set the table</Typography>
        </Stack>

        {/* Location */}
        <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 700 }}>Location</Typography>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ mb: 1.5 }}>
          <TextField
            fullWidth
            inputRef={locationInputRef}
            label="City or ZIP"
            placeholder="City or ZIP — e.g. Beaver Dam, WI"
            value={location}
            onChange={(e) => onLocationChange(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') onLocationSubmit() }}
          />
          <Button
            variant="outlined" startIcon={<MyLocationIcon />}
            sx={{ whiteSpace: 'nowrap', flexShrink: 0 }}
            onClick={onUseMyLocation}
            disabled={locating}
          >
            {locating ? 'Locating…' : 'Use my location'}
          </Button>
        </Stack>

        {/* Location denied / unavailable — typed location is the fallback. */}
        {locationAlert && !locationSet && (
          <Box
            role="alert"
            sx={{
              mb: 3, p: 2, borderRadius: 2,
              bgcolor: 'warning.light', color: 'text.primary',
              border: '1px solid', borderColor: 'warning.main',
            }}
          >
            <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
              {locationAlert.message}
            </Typography>
            <Typography variant="body2" sx={{ mt: 0.5 }}>
              {locationAlert.detail}
            </Typography>
            <Typography variant="body2" sx={{ mt: 1 }}>
              You can type a city or ZIP above instead — it works the same.
              To re-allow location later, open your browser&apos;s site settings
              for this page and turn location back on, then tap
              “Use my location” again.
            </Typography>
          </Box>
        )}

        {/* Radius */}
        <Box sx={{ mb: 3 }}>
          <RadiusSlider value={radius} onChange={onRadiusChange} onCommit={onRadiusCommit} />
        </Box>

        {/* Cuisine — multi-select chips. At least one cuisine must stay
            selected for the pool to have anything in it; deselecting the
            last one shows the "filters too tight" empty state. */}
        <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1 }}>
          Cuisine
        </Typography>
        <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', gap: 1, mb: 3 }}>
          {CUISINES.map((c) => {
            const selected = !!cuisines[c]
            return (
              <Chip
                key={c} label={c} clickable
                color={selected ? 'secondary' : 'default'}
                variant={selected ? 'filled' : 'outlined'}
                aria-pressed={selected}
                onClick={() => onToggleCuisine(c)}
              />
            )
          })}
        </Stack>

        {/* Price */}
        <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1 }}>
          Price
        </Typography>
        <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', gap: 1, mb: 3 }}>
          {PRICE_TIERS.map((tier) => (
            <Chip
              key={tier}
              label={tier === 'Any price' ? 'Any price' : tier}
              clickable
              color={price === tier ? 'primary' : 'default'}
              variant={price === tier ? 'filled' : 'outlined'}
              aria-pressed={price === tier}
              onClick={() => onPriceChange(tier)}
            />
          ))}
        </Stack>

        {/* Only show */}
        <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1 }}>
          Only show
        </Typography>
        <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', gap: 1 }}>
          <Chip
            label="Open now" clickable
            color={openNow ? 'primary' : 'default'}
            variant={openNow ? 'filled' : 'outlined'}
            aria-pressed={openNow}
            onClick={onToggleOpenNow}
          />
          <Chip
            label="Rated 4.5+" clickable
            color={topRated ? 'primary' : 'default'}
            variant={topRated ? 'filled' : 'outlined'}
            aria-pressed={topRated}
            onClick={onToggleTopRated}
          />
        </Stack>

        {countLine && (
          <Typography variant="body2" color="text.secondary" sx={{ mt: 3, pt: 2, borderTop: '1px dashed #E8DDD3' }}>
            {countLine}
          </Typography>
        )}
      </CardContent>
    </Card>
  )
}
