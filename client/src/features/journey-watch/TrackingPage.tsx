import { useState, useEffect, useRef } from 'react'
import { useParams } from 'react-router-dom'
import MapView from '../../components/map/MapView'
import { api, type TrackedJourney } from '../../services/api'
import { haversineDistance } from '../../utils/geo'

function formatTimeLeft(deadline: string): string {
  const diff = new Date(deadline).getTime() - Date.now()
  if (diff <= 0) return '0:00'
  const min = Math.floor(diff / 60000)
  const sec = Math.floor((diff % 60000) / 1000)
  return `${min}:${sec.toString().padStart(2, '0')}`
}

export default function TrackingPage() {
  const { journeyId } = useParams<{ journeyId: string }>()
  const [journey, setJourney] = useState<TrackedJourney | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [timeLeft, setTimeLeft] = useState('--:--')
  const interval = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    if (!journeyId) {
      setError('No journey ID provided')
      return
    }

    const fetchTrack = async () => {
      try {
        const data = await api.journeys.getTrack(journeyId)
        setJourney(data)
        setError(null)
      } catch {
        setError('Could not load tracking data. The journey may have ended.')
      }
    }

    fetchTrack()
    const fetchInterval = setInterval(fetchTrack, 10000)
    interval.current = fetchInterval

    return () => {
      if (interval.current) clearInterval(interval.current)
    }
  }, [journeyId])

  useEffect(() => {
    if (!journey) return
    const timer = setInterval(() => {
      setTimeLeft(formatTimeLeft(journey.deadlineAt))
    }, 1000)
    return () => clearInterval(timer)
  }, [journey?.deadlineAt])

  if (error) {
    return (
      <div className="min-h-screen bg-[#0F0F1A] flex items-center justify-center p-4">
        <div className="bg-[#1A1A2E] rounded-xl p-6 border border-[#2A2A40] max-w-sm text-center">
          <div className="w-16 h-16 mx-auto rounded-full bg-[#DC2626]/20 flex items-center justify-center mb-4">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#DC2626" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
          </div>
          <p className="text-[#9CA3AF] text-sm">{error}</p>
        </div>
      </div>
    )
  }

  if (!journey) {
    return (
      <div className="min-h-screen bg-[#0F0F1A] flex items-center justify-center">
        <div className="flex items-center gap-3">
          <div className="w-4 h-4 rounded-full border-2 border-[#6C3FC3] border-t-transparent animate-spin" />
          <p className="text-[#9CA3AF] text-sm">Loading tracking data...</p>
        </div>
      </div>
    )
  }

  const isActive = journey.status === 'active'
  const position = journey.lastGps
  const distanceToDest = position
    ? haversineDistance(position.lat, position.lng, journey.destLat, journey.destLng)
    : null

  const markers = [
    ...(position
      ? [{ id: 'live', lat: position.lat, lng: position.lng, label: '*', color: '#3B82F6' as const }]
      : []),
    { id: 'dest', lat: journey.destLat || -1.2864, lng: journey.destLng || 36.8172, label: 'B', color: '#DC2626' as const },
  ]

  return (
    <div className="min-h-screen bg-[#0F0F1A] text-white flex flex-col">
      <div className="bg-[#1A1A2E] border-b border-[#2A2A40] px-4 py-3 flex items-center gap-3">
        <div className={`w-3 h-3 rounded-full ${isActive ? 'bg-[#16A34A] animate-pulse' : 'bg-[#6B7280]'}`} />
        <div>
          <p className="text-sm font-semibold">{journey.destName}</p>
          <p className="text-xs text-[#9CA3AF]">
            {isActive ? 'Journey in progress' : `Journey ${journey.status}`}
          </p>
        </div>
      </div>

      <div className="flex-1 relative">
        <MapView
          center={[position?.lat ?? journey.originLat, position?.lng ?? journey.originLng]}
          zoom={14}
          markers={markers}
          height="100%"
          interactive
        />
      </div>

      <div className="bg-[#1A1A2E] border-t border-[#2A2A40] px-4 py-4 space-y-3">
        {isActive && (
          <div className="text-center">
            <p className="text-4xl font-mono font-bold text-[#6C3FC3]">{timeLeft}</p>
            <p className="text-xs text-[#9CA3AF] mt-1">remaining</p>
          </div>
        )}

        {position && isActive && (
          <div className="flex items-center justify-center gap-2">
            <div className="w-2 h-2 rounded-full bg-[#3B82F6] animate-pulse" />
            <span className="text-xs text-[#9CA3AF]">
              Location updated {new Date(position.timestamp).toLocaleTimeString()}
            </span>
          </div>
        )}

        {distanceToDest !== null && (
          <div className="bg-[#2A2A40] rounded-lg px-4 py-2 flex items-center justify-between">
            <span className="text-xs text-[#9CA3AF]">Distance to destination</span>
            <span className="text-sm font-mono font-medium">
              {Math.round(distanceToDest)}m
            </span>
          </div>
        )}

        {!isActive && journey.status === 'completed' && (
          <div className="bg-[#16A34A]/20 border border-[#16A34A] rounded-lg px-4 py-3 text-center">
            <p className="text-sm font-medium text-[#16A34A]">Arrived safely</p>
            {journey.completedAt && (
              <p className="text-xs text-[#9CA3AF] mt-1">
                Completed at {new Date(journey.completedAt).toLocaleTimeString()}
              </p>
            )}
          </div>
        )}

        {!isActive && journey.status === 'cancelled' && (
          <div className="bg-[#F59E0B]/20 border border-[#F59E0B] rounded-lg px-4 py-3 text-center">
            <p className="text-sm font-medium text-[#F59E0B]">Journey cancelled</p>
          </div>
        )}
      </div>
    </div>
  )
}