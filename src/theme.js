import { createTheme } from '@mui/material/styles'

const shared = {
  typography: {
    fontFamily: "'Inter', system-ui, -apple-system, sans-serif",
    h1: { fontFamily: "'Fraunces', Georgia, serif", fontWeight: 700, letterSpacing: '-0.02em' },
    h2: { fontFamily: "'Fraunces', Georgia, serif", fontWeight: 700, letterSpacing: '-0.01em' },
    h3: { fontFamily: "'Fraunces', Georgia, serif", fontWeight: 600 },
    h4: { fontFamily: "'Fraunces', Georgia, serif", fontWeight: 600 },
    button: { textTransform: 'none', fontWeight: 700 },
  },
  shape: { borderRadius: 16 },
  components: {
    MuiButton: {
      styleOverrides: {
        root: { borderRadius: 999, padding: '12px 24px', fontSize: '1rem' },
        containedPrimary: { boxShadow: '0 8px 24px rgba(228, 87, 46, 0.35)' },
      },
    },
    MuiCard: {
      styleOverrides: {
        // minWidth: 0 so a card can never force a flex/grid column wider
        // than the screen — this is what stops horizontal scroll on mobile.
        root: { borderRadius: 20, boxShadow: '0 10px 36px rgba(34, 29, 24, 0.08)', minWidth: 0 },
      },
    },
    MuiChip: { styleOverrides: { root: { fontWeight: 600 } } },
    // No MuiSlider overrides: the radius control is a styled NATIVE
    // <input type="range"> (see RadiusSlider.jsx) — 26px thumb, 20px
    // track, fully rounded ends, fill stopping at the thumb centre —
    // because the prototype's touch handling (pan-y, drag-intent
    // gating, preventing the native thumb jump, resync on
    // pointercancel) is built around the native control's pointer
    // events, which MUI Slider's internal drag handling would fight.
  },
}

// Light and dark palettes. The prototype supports both; the toggle lives
// in the AppBar and the choice is session-only (not persisted).
export function makeTheme(mode) {
  return createTheme({
    ...shared,
    palette: {
      mode,
      primary: { main: '#E4572E', dark: '#C23E18', light: '#FF8A66', contrastText: '#FFFFFF' },
      secondary: { main: '#1F4D3A', dark: '#143527', light: '#3E7A5E', contrastText: '#FFFFFF' },
      background:
        mode === 'dark'
          ? { default: '#171310', paper: '#221D18' }
          : { default: '#FFF9F3', paper: '#FFFFFF' },
      text:
        mode === 'dark'
          ? { primary: '#F5EFE8', secondary: '#B8AEA2' }
          : { primary: '#221D18', secondary: '#6B6259' },
      warning: { main: '#F2A007' },
    },
  })
}

export default makeTheme
