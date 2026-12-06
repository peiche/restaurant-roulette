import { Box, Card, CardContent, Link, Stack, Typography } from '@mui/material'
import { directionsHref } from '../data/cuisineMapping.js'

// Recent picks — the last 5 winners, newest first.
// Text-only, ALWAYS: name, cuisine, straight-line distance, and a
// Directions link. History never has an image, even if that restaurant's
// result card did (decided 2026-12-05).
//
// Variant A, live (2026-12-05): each item has a visible Directions link
// that goes straight to Google Maps in one tap — the same Maps search
// URL builder the winner card uses. No extra click, no reopening the
// winner card first.
//
// Layout (2026-12-05): one joined block, no gap between items, only a
// single 1px border between them, border radius only on the first and
// last items (a lone pick gets all four corners).
export default function RecentPicks({ history, location }) {
  return (
    <Card sx={{ minWidth: 0 }}>
      <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
        <Typography variant="h6" component="h2" sx={{ mb: 2 }}>Recent picks</Typography>
        {history.length === 0 ? (
          <Typography variant="body2" color="text.secondary">
            Nothing yet — your last few winners will land here.
          </Typography>
        ) : (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
            {history.map((r, i) => {
              const first = i === 0
              const last = i === history.length - 1
              return (
                <Box
                  key={`${r.id}-${i}`}
                  sx={{
                    px: 2,
                    py: 1.5,
                    border: '1px solid',
                    borderColor: 'divider',
                    borderTop: first ? '1px solid' : 'none',
                    borderRadius: first && last
                      ? 2
                      : first
                        ? '8px 8px 0 0'
                        : last
                          ? '0 0 8px 8px'
                          : 0,
                  }}
                >
                  <Stack direction="row" alignItems="baseline" spacing={1} sx={{ flexWrap: 'wrap' }}>
                    <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>{r.name}</Typography>
                    <Typography variant="body2" color="text.secondary">
                      {r.cuisine} · {r.distance} mi · straight-line
                    </Typography>
                    <Link
                      href={directionsHref(r, location)}
                      target="_blank"
                      rel="noopener"
                      sx={{ ml: 'auto', fontWeight: 700, whiteSpace: 'nowrap' }}
                    >
                      Directions ↗
                    </Link>
                  </Stack>
                </Box>
              )
            })}
          </Box>
        )}
      </CardContent>
    </Card>
  )
}
