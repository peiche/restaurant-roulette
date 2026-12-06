import {
  Box, Button, Card, CardContent, Chip, Divider, Rating, Stack, Typography,
} from '@mui/material'
import StarIcon from '@mui/icons-material/Star'
import PlaceIcon from '@mui/icons-material/Place'
import AccessTimeIcon from '@mui/icons-material/AccessTime'
import DirectionsIcon from '@mui/icons-material/Directions'
import CasinoIcon from '@mui/icons-material/Casino'
import { directionsHref } from '../data/cuisineMapping.js'

// The result card. No photo — deliberately (decided 2026-12-05):
// the prototype shows no image here, because it cannot show an image
// of the actual restaurant. In the real version a photo is shown ONLY
// when Google Places returns an actual photo of that specific place;
// otherwise no image at all, no cuisine-image fallback (see
// cuisineMapping.js `photoForPlace`).
//
// When there is no pick, this card shows the current empty / error state
// (computed by App.jsx `emptyState()`): no location, no places for a
// cuisine, filters too tight, everything excluded, or Google down /
// out of quota. The copy is in App.jsx so the wheel caption, count line
// and pool empty text can share the same state.
export default function ResultCard({
  restaurant, radius, location, onSpinAgain, spinning,
  emptyCopy, // { title, body, actions: [{ label, onClick, variant? }] } | null
}) {
  if (!restaurant) {
    return (
      <Card sx={{ height: '100%', minWidth: 0 }}>
        <CardContent sx={{ p: 3, textAlign: 'center' }}>
          <Typography variant="h2" sx={{ mb: 1 }}>🎲</Typography>
          <Typography variant="h6" sx={{ mb: 1 }}>
            {emptyCopy?.title || 'Where to first?'}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 360, mx: 'auto', mb: 2 }}>
            {emptyCopy?.body || 'Set a location, then spin the wheel and your restaurant will land here.'}
          </Typography>
          {emptyCopy?.actions?.length > 0 && (
            <Stack direction="row" spacing={1} justifyContent="center" sx={{ flexWrap: 'wrap', gap: 1 }}>
              {emptyCopy.actions.map((a) => (
                <Button
                  key={a.label}
                  variant={a.variant || 'outlined'}
                  size="small"
                  onClick={a.onClick}
                >
                  {a.label}
                </Button>
              ))}
            </Stack>
          )}
        </CardContent>
      </Card>
    )
  }

  return (
    <Card sx={{ height: '100%', minWidth: 0 }}>
      <CardContent sx={{ p: 3 }}>
        <Chip label="TONIGHT YOU'RE EATING AT" color="warning" size="small" sx={{ fontWeight: 800, mb: 2 }} />
        {/* Photo, real version only: shown ONLY when this is an actual
            photo of this restaurant (Google Places, fetched by place_id).
            Mock data has no photoUrl, so the prototype shows no image. */}
        {restaurant.photoUrl && (
          <Box
            component="img"
            src={restaurant.photoUrl}
            alt={`Photo of ${restaurant.name}`}
            sx={{ width: '100%', height: 240, objectFit: 'cover', borderRadius: 2, mb: 2 }}
          />
        )}
        <Typography variant="overline" sx={{ display: 'block', letterSpacing: 2 }}>
          {restaurant.cuisine} · {restaurant.distance} mi away (straight-line)
        </Typography>
        <Typography variant="h4" component="h3" sx={{ mt: 0.5, mb: 2 }}>{restaurant.name}</Typography>

        <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1 }}>
          <Rating value={restaurant.rating} precision={0.1} readOnly size="small" emptyIcon={<StarIcon fontSize="inherit" />} />
          <Typography variant="body2" sx={{ fontWeight: 700 }}>{restaurant.rating}</Typography>
          <Typography variant="body2" color="text.secondary">({restaurant.reviews.toLocaleString()} reviews)</Typography>
          <Chip label={restaurant.price} size="small" variant="outlined" sx={{ ml: 'auto' }} />
        </Stack>

        <Typography variant="body1" sx={{ mb: 2 }}>{restaurant.blurb}</Typography>

        <Stack spacing={1} sx={{ mb: 2 }}>
          <Stack direction="row" spacing={1} alignItems="center">
            <PlaceIcon fontSize="small" color="action" />
            <Typography variant="body2">{restaurant.address} · {restaurant.distance} mi away (straight-line) · within your {radius} mi radius</Typography>
          </Stack>
          <Stack direction="row" spacing={1} alignItems="center">
            <AccessTimeIcon fontSize="small" color="action" />
            <Typography variant="body2">{restaurant.hours}</Typography>
          </Stack>
        </Stack>

        <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', gap: 1, mb: 2 }}>
          {restaurant.tags.map((t) => <Chip key={t} label={t} size="small" />)}
        </Stack>

        <Divider sx={{ mb: 2 }} />

        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
          <Button
            variant="contained" startIcon={<DirectionsIcon />} fullWidth
            href={directionsHref(restaurant, location)}
            target="_blank" rel="noopener"
          >
            Get directions
          </Button>
          <Button variant="outlined" startIcon={<CasinoIcon />} onClick={onSpinAgain} fullWidth disabled={spinning}>
            Spin again
          </Button>
        </Stack>
        <Box sx={{ height: 0 }} />
      </CardContent>
    </Card>
  )
}
