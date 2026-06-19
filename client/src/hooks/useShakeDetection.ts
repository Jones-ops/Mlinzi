import { useState, useRef, useCallback, useEffect } from 'react'

const SENSITIVITY_CONFIG = {
  low: { threshold: 20, windowMs: 2000, debounceMs: 300 },
  standard: { threshold: 15, windowMs: 1500, debounceMs: 250 },
  high: { threshold: 10, windowMs: 1200, debounceMs: 200 },
} as const

type Sensitivity = keyof typeof SENSITIVITY_CONFIG

export function useShakeDetection(onSosCallback?: () => void) {
  const [shakeCount, setShakeCount] = useState(0)
  const [isListening, setIsListening] = useState(false)
  const [sensitivity, setSensitivity] = useState<Sensitivity>('standard')
  const [magnitude, setMagnitude] = useState(0)

  const shakeTimestamps = useRef<number[]>([])
  const lastShakeTime = useRef(0)
  const baselineRef = useRef<number[]>([])
  const baselineDays = useRef(0)
  const callbackRef = useRef(onSosCallback)
  callbackRef.current = onSosCallback

  const config = SENSITIVITY_CONFIG[sensitivity]

  const handleMotion = useCallback((event: DeviceMotionEvent) => {
    const acc = event.accelerationIncludingGravity
    if (!acc?.x || !acc?.y || !acc?.z) return

    const now = Date.now()
    const total = Math.sqrt(acc.x ** 2 + acc.y ** 2 + acc.z ** 2)
    const gravity = 9.81
    const netMagnitude = Math.abs(total - gravity)
    setMagnitude(netMagnitude)

    if (netMagnitude > config.threshold && now - lastShakeTime.current > config.debounceMs) {
      lastShakeTime.current = now
      shakeTimestamps.current.push(now)
      const cutoff = now - config.windowMs
      shakeTimestamps.current = shakeTimestamps.current.filter(t => t > cutoff)
      setShakeCount(shakeTimestamps.current.length)

      if (shakeTimestamps.current.length >= 3) {
        shakeTimestamps.current = []
        setShakeCount(0)
        callbackRef.current?.()
      }
    }
  }, [config])

  const startListening = useCallback(async () => {
    if (typeof DeviceMotionEvent === 'undefined') {
      console.warn('[ShakeDetect] DeviceMotion API not available')
      return
    }

    const DeviceMotionEventAny = DeviceMotionEvent as unknown as {
      requestPermission?: () => Promise<string>
    }
    if (typeof DeviceMotionEventAny.requestPermission === 'function') {
      try {
        const permission = await DeviceMotionEventAny.requestPermission()
        if (permission !== 'granted') {
          console.warn('[ShakeDetect] Permission denied')
          return
        }
      } catch (e) {
        console.warn('[ShakeDetect] Permission API failed, continuing anyway', e)
      }
    }

    window.addEventListener('devicemotion', handleMotion)
    setIsListening(true)
  }, [handleMotion])

  const stopListening = useCallback(() => {
    window.removeEventListener('devicemotion', handleMotion)
    setIsListening(false)
    setShakeCount(0)
    shakeTimestamps.current = []
  }, [handleMotion])

  const recordBaseline = useCallback((magnitudeValue: number) => {
    baselineRef.current.push(magnitudeValue)
    if (baselineRef.current.length > 1000) {
      baselineRef.current = baselineRef.current.slice(-500)
    }
  }, [])

  const autoCalibrate = useCallback(() => {
    if (baselineRef.current.length < 100) return
    const avg = baselineRef.current.reduce((a, b) => a + b, 0) / baselineRef.current.length
    if (avg > 12) setSensitivity('low')
    else if (avg > 8) setSensitivity('standard')
    else setSensitivity('high')
    baselineDays.current++
  }, [])

  useEffect(() => {
    return () => {
      stopListening()
    }
  }, [stopListening])

  return {
    shakeCount,
    isListening,
    sensitivity,
    magnitude,
    setSensitivity,
    startListening,
    stopListening,
    recordBaseline,
    autoCalibrate,
  }
}
