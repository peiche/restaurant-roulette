import { Box, ButtonBase, Typography } from '@mui/material'
import CasinoIcon from '@mui/icons-material/Casino'
import { WHEEL_CUISINES } from '../data/restaurants.js'

// The wheel: one 45° slice per cuisine (8 slices), conic-gradient disc.
// `rotation` is the wheel's current rotation in degrees; the pointer sits
// at the top, and App.jsx computes the target rotation so the pointer lands
// on the winning cuisine's slice. The hub is the SPIN button.
const SLICE_COLORS = [
  '#E4572E', '#1F4D3A', '#2B3A67', '#B7791F',
  '#7A2E3F', '#8A5A2B', '#3E7A5E', '#4A6FA5',
]

// `paused` is the Google-down / out-of-quota state: the wheel is shown
// paused, not spun, and SPIN does nothing while paused (App.jsx routes
// the spin to the quota/down empty state instead).
export default function RouletteWheel({ spinning, rotation, pick, onSpin, locationSet, paused, caption, durationMs = 4300 }) {
  const gradient = `conic-gradient(${WHEEL_CUISINES.map(
    (c, i) => `${SLICE_COLORS[i % SLICE_COLORS.length]} ${i * 45}deg ${(i + 1) * 45}deg`,
  ).join(', ')})`

  return (
    <Box
      sx={{
        position: 'relative',
        // Fit inside the card's content box — never 88vw + padding, which
        // used to push the page ~37px wider than the screen on mobile.
        width: 'min(430px, 100%)',
        aspectRatio: '1',
        mx: 'auto',
        minWidth: 0,
      }}
    >
      {/* Pointer */}
      <Box
        sx={{
          position: 'absolute', top: -8, left: '50%', transform: 'translateX(-50%)',
          width: 0, height: 0, zIndex: 3,
          borderLeft: '16px solid transparent', borderRight: '16px solid transparent',
          borderTop: '26px solid #221D18',
        }}
      />
      <Box
        sx={{
          width: '100%', height: '100%', borderRadius: '50%', background: gradient,
          border: '10px solid #221D18', boxShadow: '0 20px 50px rgba(34,29,24,0.25)',
          transform: `rotate(${rotation}deg)`,
          transition: `transform ${durationMs}ms cubic-bezier(0.15, 0.9, 0.25, 1)`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          overflow: 'hidden',
        }}
      >
        {WHEEL_CUISINES.map((cuisine, i) => {
          const angle = i * 45 + 22.5
          return (
            <Typography
              key={cuisine}
              sx={{
                position: 'absolute', color: '#fff', fontSize: 12, fontWeight: 800,
                letterSpacing: 1, textTransform: 'uppercase', whiteSpace: 'nowrap',
                transform: `rotate(${angle}deg) translateY(-155px) rotate(${-angle}deg)`,
                '@media (max-width:600px)': {
                  transform: `rotate(${angle}deg) translateY(-118px) rotate(${-angle}deg)`,
                  fontSize: 10,
                },
              }}
            >
              {cuisine}
            </Typography>
          )
        })}
      </Box>
      {/* Hub — the SPIN button */}
      <ButtonBase
        onClick={onSpin}
        disabled={spinning || paused}
        aria-label={spinning ? 'Spinning' : 'Spin the wheel'}
        sx={{
          position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)',
          width: 110, height: 110, borderRadius: '50%', bgcolor: '#FFF9F3',
          border: '4px solid #221D18', display: 'flex', flexDirection: 'column',
          alignItems: 'center', justifyContent: 'center', textAlign: 'center', px: 1, zIndex: 2,
          '&:hover': { bgcolor: '#fff' },
          '&:focus-visible': { outline: '3px solid #E4572E', outlineOffset: 2 },
        }}
      >
        <CasinoIcon color="primary" sx={{ fontSize: 28 }} />
        <Typography variant="caption" sx={{ fontWeight: 800, lineHeight: 1.1, mt: 0.5, color: '#221D18' }}>
          {paused ? 'PAUSED' : spinning ? 'SPINNING…' : pick ? 'SPIN AGAIN' : 'SPIN'}
        </Typography>
        {caption && (
          <Typography variant="caption" sx={{ lineHeight: 1.1, color: '#6B6259' }}>
            {caption}
          </Typography>
        )}
        {!locationSet && (
          <Typography variant="caption" sx={{ lineHeight: 1.1, color: '#6B6259' }}>
            set a location first
          </Typography>
        )}
      </ButtonBase>
    </Box>
  )
}
