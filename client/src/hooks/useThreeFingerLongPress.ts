import { useState, useRef, useCallback } from 'react'

export function useThreeFingerLongPress(durationMs = 2000) {
  const [activated, setActivated] = useState(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const touchCountRef = useRef(0)

  const onTouchStart = useCallback((e: React.TouchEvent) => {
    touchCountRef.current = e.touches.length
    if (e.touches.length === 3) {
      timerRef.current = setTimeout(() => {
        setActivated(true)
      }, durationMs)
    }
  }, [durationMs])

  const onTouchEnd = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
    touchCountRef.current = 0
  }, [])

  const reset = useCallback(() => {
    setActivated(false)
  }, [])

  return { activated, onTouchStart, onTouchEnd, reset }
}
