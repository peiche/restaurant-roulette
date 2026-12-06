import { Box, Button, Card, CardContent, Stack, Typography } from '@mui/material'

// "In the running" — the pool of places that match the current location,
// radius, cuisines, price and toggles. Names are real buttons: tap one
// to exclude it (struck through, red, drops out of the pool and out of
// spin candidates), tap again to restore it.
export default function PoolList({
  pool, excluded, onToggleExclude, excludedCount, onBringAllBack,
  countLine, emptyText,
}) {
  return (
    <Card sx={{ minWidth: 0 }}>
      <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
        <Typography variant="h6" component="h2" sx={{ mb: 0.5 }}>
          In the running{pool.length > 0 ? ` — ${pool.length} of 16 in` : ''}
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          {countLine}
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Tap a name to take it out of the running — tap it again to bring it back.
        </Typography>

        {excludedCount > 0 && (
          <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 2 }}>
            <Typography variant="body2" sx={{ fontWeight: 700 }}>
              {excludedCount} excluded
            </Typography>
            <Button size="small" variant="outlined" onClick={onBringAllBack}>
              Bring all back
            </Button>
          </Stack>
        )}

        {pool.length === 0 ? (
          <Typography variant="body2" color="text.secondary">
            {emptyText}
          </Typography>
        ) : (
          <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1 }}>
            {pool.map((r) => {
              const isExcluded = excluded.has(r.id)
              return (
                <Button
                  key={r.id}
                  size="small"
                  variant="outlined"
                  aria-pressed={isExcluded}
                  onClick={() => onToggleExclude(r.id)}
                  sx={{
                    borderRadius: 999,
                    textTransform: 'none',
                    fontWeight: 600,
                    ...(isExcluded
                      ? {
                          color: 'error.main',
                          borderColor: 'error.main',
                          textDecoration: 'line-through',
                        }
                      : {}),
                  }}
                >
                  {r.name}
                </Button>
              )
            })}
          </Stack>
        )}
        <Box sx={{ height: 0 }} />
      </CardContent>
    </Card>
  )
}
