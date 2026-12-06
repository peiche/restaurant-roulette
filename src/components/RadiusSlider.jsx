import { useEffect, useRef } from 'react'
import { Box, Stack, Typography } from '@mui/material'
import { RADIUS_MAX, RADIUS_MIN, RADIUS_SCALE } from '../data/restaurants.js'

// Radius slider: a styled NATIVE <input type="range">, not MUI Slider.
// Deliberate: the prototype's touch handling (touch-action: pan-y,
// drag-intent gating, preventing the native thumb jump, resync on
// pointercancel) is built around the native control's pointer events,
// and MUI Slider's internal drag handling would fight it.
//
// Geometry (prototype, 2026-12-05): 26px thumb, 20px track, fully rounded
// (capsule) ends. The fill stops at the centre of the thumb at every
// value: the thumb centre travels 13px .. width-13px, so the fill is
// `calc(p% + (0.5 - p) * 26px)` where p = (value - min) / (max - min).
//
// Touch handling (prototype, 2026-12-05):
// - `touch-action: pan-y` — a vertical swipe scrolls the page; a
//   deliberate horizontal drag moves the thumb.
// - Drag-intent gating — on touch-down the starting radius is recorded
//   and the native jump is prevented (pointerdown preventDefault for
//   touch pointers). The value is only driven programmatically, mapped
//   from the finger's x-position, once a mostly-horizontal drag beyond
//   8px is confirmed. A mostly-vertical gesture is a scroll: the slider
//   is left alone and nothing is saved.
// - Resync on pointercancel / touchcancel — if the browser cancels the
//   gesture to take over scrolling, the thumb, fill and label are
//   re-applied from the saved radius, so a scroll can never leave the
//   thumb stranded away from the value.
// - A plain tap on the track still sets the radius. Mouse, pen and
//   keyboard behaviour is unchanged (gating is touch pointers only).
//
// Known limitation, accepted by Paul (2026-12-05): the thumb can still
// jump for a moment at the start of a scroll on some phones before the
// resync snaps it back. That flash is a native-control quirk — the value
// itself is never changed or saved by a scroll. Do not spend more time
// perfecting it without Paul asking for it.

const INTENT_PX = 8
const THUMB_PX = 26

function valueFromClientX(input, clientX) {
  const rect = input.getBoundingClientRect()
  const travel = Math.max(1, rect.width - THUMB_PX)
  const p = Math.min(1, Math.max(0, (clientX - rect.left - THUMB_PX / 2) / travel))
  return Math.round(RADIUS_MIN + p * (RADIUS_MAX - RADIUS_MIN))
}

export default function RadiusSlider({ value, onChange, onCommit }) {
  const inputRef = useRef(null)
  const dragRef = useRef(null)

  // Keep the native input in sync with React state (label/fill are driven
  // from `value` too, so thumb, fill and label can never disagree).
  useEffect(() => {
    const input = inputRef.current
    if (input && Number(input.value) !== value) input.value = String(value)
  }, [value])

  const p = (value - RADIUS_MIN) / (RADIUS_MAX - RADIUS_MIN)
  const fill = `calc(${(p * 100).toFixed(2)}% + ${((0.5 - p) * THUMB_PX).toFixed(1)}px)`

  const resync = () => {
    const input = inputRef.current
    if (input) input.value = String(value)
  }

  const handlePointerDown = (e) => {
    if (e.pointerType !== 'touch') return
    // Prevent the native thumb jump on touch-down. The value is only
    // driven programmatically once a horizontal drag is confirmed.
    e.preventDefault()
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startValue: value,
      decided: null,
    }
  }

  const handlePointerMove = (e) => {
    const drag = dragRef.current
    if (!drag || e.pointerId !== drag.pointerId) return
    const dx = e.clientX - drag.startX
    const dy = e.clientY - drag.startY
    if (!drag.decided) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < INTENT_PX) return
      drag.decided = Math.abs(dy) > Math.abs(dx) ? 'scroll' : 'drag'
      if (drag.decided === 'scroll') {
        // Scroll: leave the slider alone — resync in case the native
        // thumb jumped on this browser despite preventDefault.
        resync()
      }
    }
    if (drag.decided === 'drag') {
      onChange(valueFromClientX(e.target, e.clientX), false)
    }
  }

  const handlePointerUp = (e) => {
    const drag = dragRef.current
    if (!drag || e.pointerId !== drag.pointerId) return
    dragRef.current = null
    if (drag.decided === 'scroll') {
      resync()
      return
    }
    // Drag, or a plain tap (no movement past the threshold): set the
    // value from the finger position and commit (save) it.
    const next = valueFromClientX(e.target, e.clientX)
    onChange(next, true)
    onCommit?.(next)
  }

  const handlePointerCancel = () => {
    // Browser took the gesture to scroll — snap thumb/fill/label back
    // to the saved radius. Nothing is saved.
    dragRef.current = null
    resync()
  }

  // Native input events: mouse/keyboard (and programmatic sets) pass
  // through. Touch events while a gesture is undecided / a scroll are
  // ignored — the pointer handlers above own the value then.
  const handleInput = (e) => {
    if (dragRef.current) return
    onChange(Number(e.target.value), false)
  }
  const handleChange = (e) => {
    if (dragRef.current) return
    onCommit?.(Number(e.target.value))
  }

  return (
    <Box>
      <Stack direction="row" justifyContent="space-between" alignItems="baseline">
        <Typography variant="subtitle2" sx={{ fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1 }}>
          Search radius
        </Typography>
        <Typography variant="h5" color="primary" sx={{ fontWeight: 800 }} aria-live="polite">
          {value} mi
        </Typography>
      </Stack>

      <Box
        component="input"
        ref={inputRef}
        type="range"
        min={RADIUS_MIN}
        max={RADIUS_MAX}
        step={1}
        defaultValue={value}
        aria-label="Search radius in miles, straight-line distance"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        onInput={handleInput}
        onChange={handleChange}
        sx={{
          width: '100%',
          height: 26,
          minHeight: 26,
          margin: 0,
          padding: 0,
          background: 'transparent',
          appearance: 'none',
          WebkitAppearance: 'none',
          cursor: 'pointer',
          touchAction: 'pan-y',
          '--fill': fill,
          '&::-webkit-slider-runnable-track': {
            height: 20,
            borderRadius: 999,
            background: 'linear-gradient(to right, #E4572E 0, #E4572E var(--fill), #F0E6DC var(--fill), #F0E6DC 100%)',
          },
          '&::-webkit-slider-thumb': {
            WebkitAppearance: 'none',
            appearance: 'none',
            width: 26,
            height: 26,
            borderRadius: '50%',
            background: '#fff',
            border: '3px solid #E4572E',
            marginTop: -3,
            cursor: 'pointer',
          },
          '&::-moz-range-track': {
            height: 20,
            borderRadius: 999,
            background: '#F0E6DC',
          },
          '&::-moz-range-progress': {
            height: 20,
            borderRadius: 999,
            background: '#E4572E',
          },
          '&::-moz-range-thumb': {
            width: 20,
            height: 20,
            borderRadius: '50%',
            background: '#fff',
            border: '3px solid #E4572E',
            cursor: 'pointer',
          },
          '&:focus-visible': { outline: '3px solid #E4572E', outlineOffset: 2 },
        }}
      />

      <Stack direction="row" justifyContent="space-between" sx={{ mt: 0.5 }}>
        {RADIUS_SCALE.map((mi, i) => (
          <Typography key={mi} variant="body2" color="text.secondary">
            {i === 0 ? '1 mi' : i === RADIUS_SCALE.length - 1 ? '75 mi' : String(mi)}
          </Typography>
        ))}
      </Stack>

      <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
        Radius and distances are straight-line — as the crow flies, not driving distance.
      </Typography>
    </Box>
  )
}
