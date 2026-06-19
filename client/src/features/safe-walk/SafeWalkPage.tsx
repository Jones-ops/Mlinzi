import { useState, useEffect } from 'react'
import { useWalkStore } from './walkStore'
import type { WalkRequest } from '../../types/walk'

function useMatchingTimer(onExpire: () => void, timeoutSec = 90) {
  const [remaining, setRemaining] = useState(timeoutSec)
  const [started, setStarted] = useState(false)

  const start = () => {
    setStarted(true)
    setRemaining(timeoutSec)
  }

  useEffect(() => {
    if (!started || remaining <= 0) return
    const timer = setInterval(() => {
      setRemaining((r) => {
        if (r <= 1) {
          clearInterval(timer)
          onExpire()
          return 0
        }
        return r - 1
      })
    }, 1000)
    return () => clearInterval(timer)
  }, [started, remaining, onExpire])

  return { remaining, start, reset: () => setStarted(false) }
}

function MatchingView({ onCancel }: { onCancel: () => void }) {
  const [radius, setRadius] = useState(500)
  const [phase, setPhase] = useState<'initial' | 'expanding' | 'failed'>('initial')
  const { setActiveRequest } = useWalkStore()

  const handleExpire = () => {
    if (phase === 'initial') {
      setPhase('expanding')
      setRadius(1000)
    } else {
      setPhase('failed')
    }
  }

  const { remaining, start } = useMatchingTimer(handleExpire, phase === 'initial' ? 90 : 90)

  useEffect(() => {
    start()
  }, [phase])

  const handleWalkerFound = () => {
    const request: WalkRequest = {
      id: crypto.randomUUID(),
      requesterName: 'You',
      walkerName: 'Amina K.',
      walkerPhoto: undefined,
      walkerVerified: true,
      walkerRating: 4.8,
      status: 'accepted',
      meetingLat: -1.2921,
      meetingLng: 36.8219,
      direction: 'Heading north along Moi Avenue',
      requestedAt: new Date().toISOString(),
      acceptedAt: new Date().toISOString(),
    }
    setActiveRequest(request)
  }

  if (phase === 'failed') {
    return (
      <div className="bg-[#1A1A2E] rounded-xl p-6 border border-[#F59E0B] text-center space-y-4">
        <span className="text-4xl block">&#128533;</span>
        <p className="font-medium">No walkers available nearby</p>
        <p className="text-sm text-[#9CA3AF]">
          Try expanding your search or notify your emergency contacts instead.
        </p>
        <div className="flex gap-2">
          <button
            onClick={() => setPhase('initial')}
            className="flex-1 bg-[#6C3FC3] text-white rounded-xl py-3 font-medium hover:bg-[#4B2C8A] transition-colors"
          >
            Try Again
          </button>
          <button
            onClick={onCancel}
            className="flex-1 bg-[#2A2A40] text-[#9CA3AF] rounded-xl py-3 font-medium hover:bg-[#3A3A50] transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-[#1A1A2E] rounded-xl p-6 border border-[#16A34A] text-center space-y-4">
      <div className="w-16 h-16 mx-auto bg-[#16A34A]/20 rounded-full flex items-center justify-center">
        <div className="w-4 h-4 bg-[#16A34A] rounded-full animate-ping" />
      </div>
      <div>
        <p className="font-semibold">Finding a Salama Walker</p>
        <p className="text-sm text-[#9CA3AF] mt-1">
          Searching within {radius}m radius
        </p>
      </div>
      <div className="text-3xl font-mono font-bold text-[#16A34A]">
        {remaining}s
      </div>
      <p className="text-xs text-[#6B7280]">
        {phase === 'initial'
          ? 'Walkers in your area are being notified...'
          : 'Expanding search radius to 1km...'}
      </p>

      <button
        onClick={handleWalkerFound}
        className="w-full py-2 bg-[#2A2A40] rounded-lg text-xs text-[#9CA3AF] hover:bg-[#3A3A50] transition-colors"
      >
        Simulate: Walker accepts
      </button>
    </div>
  )
}

function ActiveWalkView({ request }: { request: WalkRequest }) {
  const { setActiveRequest, addToHistory } = useWalkStore()

  const handleComplete = () => {
    const completed = { ...request, status: 'completed' as const, completedAt: new Date().toISOString() }
    setActiveRequest(null)
    addToHistory(completed)
  }

  const handleCancel = () => {
    const cancelled = { ...request, status: 'cancelled' as const }
    setActiveRequest(null)
    addToHistory(cancelled)
  }

  return (
    <div className="space-y-4">
      <div className="bg-[#1A1A2E] rounded-xl p-6 border border-[#16A34A] space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#16A34A] animate-pulse" />
            <span className="text-sm font-medium text-[#16A34A]">Walker En Route</span>
          </div>
        </div>

        <div className="flex items-center gap-4 bg-[#2A2A40] rounded-lg p-4">
          <div className="w-14 h-14 rounded-full bg-[#6C3FC3]/20 flex items-center justify-center flex-shrink-0">
            <span className="text-lg">&#9782;</span>
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <p className="font-semibold">{request.walkerName}</p>
              {request.walkerVerified && (
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#16A34A]/20 text-[#16A34A] font-medium">
                  Verified
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 text-sm text-[#9CA3AF]">
              <span>&#9733; {request.walkerRating}</span>
              <span>&middot;</span>
              <span>En route to meeting point</span>
            </div>
          </div>
        </div>

        <div className="bg-[#2A2A40] rounded-lg p-3">
          <p className="text-xs text-[#9CA3AF] mb-1">Your direction</p>
          <p className="text-sm">{request.direction}</p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={handleComplete}
            className="flex-1 bg-[#16A34A] text-white rounded-xl py-4 font-semibold hover:bg-[#15803D] transition-colors"
          >
            Walk Complete
          </button>
          <button
            onClick={handleCancel}
            className="flex-1 bg-[#DC2626]/20 text-[#DC2626] rounded-xl py-4 font-semibold hover:bg-[#DC2626]/30 transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>

      <div className="bg-[#1A1A2E] rounded-xl p-4 border border-[#2A2A40]">
        <h3 className="text-sm font-semibold mb-2">Safety Reminders</h3>
        <ul className="text-xs text-[#9CA3AF] space-y-1.5">
          <li>&#8226; Share your live location with your emergency contacts</li>
          <li>&#8226; Stay in well-lit, populated areas while waiting</li>
          <li>&#8226; Trust your instincts — cancel if something feels wrong</li>
        </ul>
      </div>
    </div>
  )
}

function WalkerDashboard() {
  const { walkerProfile, setWalkerProfile } = useWalkStore()
  const [isAvailable, setIsAvailable] = useState(false)

  if (!walkerProfile) {
    return (
      <div className="bg-[#1A1A2E] rounded-xl p-4 border border-[#2A2A40]">
        <h3 className="font-semibold text-sm mb-2">Become a Salama Walker</h3>
        <p className="text-[#9CA3AF] text-xs mb-3">
          Help your community by walking others home safely.
        </p>
        <button
          onClick={() =>
            setWalkerProfile({
              id: crypto.randomUUID(),
              fullName: '',
              idNumber: '',
              phone: '',
              status: 'pending',
              rating: 0,
              totalWalks: 0,
              vouchedBy: [],
            })
          }
          className="w-full py-3 rounded-xl bg-[#6C3FC3] text-white text-sm font-medium hover:bg-[#4B2C8A] transition-colors"
        >
          Apply to Become a Walker
        </button>
      </div>
    )
  }

  if (walkerProfile.status === 'pending') {
    return (
      <div className="bg-[#1A1A2E] rounded-xl p-4 border border-[#F59E0B]">
        <h3 className="font-semibold text-sm mb-2">Application Pending</h3>
        <p className="text-[#9CA3AF] text-xs">
          Your ID is being reviewed. This usually takes under 24 hours.
        </p>
      </div>
    )
  }

  return (
    <div className="bg-[#1A1A2E] rounded-xl p-4 border border-[#16A34A] space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-sm">Walker Dashboard</h3>
        <span className="text-xs px-2 py-0.5 rounded-full bg-[#16A34A]/20 text-[#16A34A] font-medium">
          Verified
        </span>
      </div>
      <div className="flex gap-4 text-sm">
        <div>
          <p className="text-[#9CA3AF] text-xs">Rating</p>
          <p className="font-semibold">&#9733; {walkerProfile.rating.toFixed(1)}</p>
        </div>
        <div>
          <p className="text-[#9CA3AF] text-xs">Walks</p>
          <p className="font-semibold">{walkerProfile.totalWalks}</p>
        </div>
      </div>
      <label className="flex items-center justify-between bg-[#2A2A40] rounded-lg px-4 py-3">
        <span className="text-sm font-medium">Available for walks</span>
        <button
          onClick={() => setIsAvailable(!isAvailable)}
          className={`w-12 h-6 rounded-full transition-colors relative ${
            isAvailable ? 'bg-[#16A34A]' : 'bg-[#4B5563]'
          }`}
        >
          <span
            className={`absolute top-0.5 w-5 h-5 bg-white rounded-full transition-transform ${
              isAvailable ? 'translate-x-6' : 'translate-x-0.5'
            }`}
          />
        </button>
      </label>
    </div>
  )
}

function WalkHistoryList() {
  const walkHistory = useWalkStore((s) => s.walkHistory)

  if (walkHistory.length === 0) return null

  return (
    <div className="bg-[#1A1A2E] rounded-xl p-4 border border-[#2A2A40]">
      <h3 className="font-semibold text-sm mb-3">Walk History</h3>
      <div className="space-y-2">
        {walkHistory.slice(0, 5).map((w) => (
          <div key={w.id} className="flex items-center justify-between bg-[#2A2A40] rounded-lg p-3">
            <div>
              <p className="text-sm font-medium">{w.walkerName || 'Request'}</p>
              <p className="text-xs text-[#9CA3AF]">
                {new Date(w.requestedAt).toLocaleDateString()} &middot; {w.direction.slice(0, 30)}...
              </p>
            </div>
            <span
              className={`text-xs px-2 py-1 rounded-full ${
                w.status === 'completed'
                  ? 'bg-[#16A34A]/20 text-[#16A34A]'
                  : w.status === 'cancelled'
                  ? 'bg-[#DC2626]/20 text-[#DC2626]'
                  : 'bg-[#F59E0B]/20 text-[#F59E0B]'
              }`}
            >
              {w.status}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

export default function SafeWalkPage() {
  const { activeRequest } = useWalkStore()
  const [mode, setMode] = useState<'request' | 'matching'>('request')
  const [direction, setDirection] = useState('')

  if (activeRequest) {
    return (
      <div className="p-4 space-y-4">
        <ActiveWalkView request={activeRequest} />
      </div>
    )
  }

  if (mode === 'matching') {
    return (
      <div className="p-4 space-y-4">
        <h2 className="text-xl font-bold">Finding a Walker</h2>
        <MatchingView onCancel={() => setMode('request')} />
      </div>
    )
  }

  return (
    <div className="p-4 space-y-4">
      <h2 className="text-xl font-bold">Safe Walk</h2>
      <p className="text-[#9CA3AF] text-sm">
        Request a verified Salama Walker companion for part of your route.
      </p>

      <div className="bg-[#1A1A2E] rounded-xl p-4 border border-[#2A2A40] space-y-3">
        <label className="text-sm text-[#9CA3AF] block">Your direction</label>
        <input
          type="text"
          value={direction}
          onChange={(e) => setDirection(e.target.value)}
          placeholder="e.g. Heading north along Moi Avenue"
          className="w-full bg-[#2A2A40] rounded-lg px-4 py-3 text-sm border border-[#3A3A50] focus:border-[#6C3FC3] outline-none transition-colors placeholder:text-[#6B7280]"
        />
        <p className="text-xs text-[#6B7280]">
          Walker will see your general direction, not your destination.
        </p>
        <button
          onClick={() => direction.trim() && setMode('matching')}
          className="w-full bg-[#16A34A] text-white rounded-xl py-4 font-semibold text-lg hover:bg-[#15803D] transition-colors disabled:opacity-50"
          disabled={!direction.trim()}
        >
          Request a Walker
        </button>
      </div>

      <WalkerDashboard />
      <WalkHistoryList />
    </div>
  )
}
