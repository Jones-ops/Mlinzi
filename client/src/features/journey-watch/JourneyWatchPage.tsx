import { useState, useEffect, useRef } from 'react'
import { useJourneyStore } from './journeyStore'
import { useGpsTracker, useGpsOnce } from '../../hooks/useGpsTracker'
import { useContactsStore } from '../auth/contactsStore'
import { useAuthStore } from '../auth/authStore'
import MapView from '../../components/map/MapView'
import { haversineDistance } from '../../utils/geo'
import { api } from '../../services/api'
import { sendWhatsApp, formatJourneyTrackingMessage, formatSosMessage, broadcastToContacts } from '../../services/whatsapp'
import type { Journey, SavedRoute } from '../../types/journey'

function formatTimeLeft(deadline: string): string {
  const diff = new Date(deadline).getTime() - Date.now()
  if (diff <= 0) return '0:00'
  const min = Math.floor(diff / 60000)
  const sec = Math.floor((diff % 60000) / 1000)
  return `${min}:${sec.toString().padStart(2, '0')}`
}

function TimerDisplay({ deadline }: { deadline: string }) {
  const [display, setDisplay] = useState(formatTimeLeft(deadline))

  useEffect(() => {
    const interval = setInterval(() => setDisplay(formatTimeLeft(deadline)), 1000)
    return () => clearInterval(interval)
  }, [deadline])

  return (
    <div className="text-5xl font-mono font-bold text-[#6C3FC3] text-center py-4">
      {display}
    </div>
  )
}

const ARRIVAL_RADIUS_M = 100

function JourneyMapView({ journey, position }: { journey: Journey; position: { lat: number; lng: number } | null }) {
  const markers = [
    { id: 'origin', lat: position?.lat ?? journey.originLat, lng: position?.lng ?? journey.originLng, label: 'A', color: '#16A34A' as const },
    { id: 'dest', lat: journey.destLat || -1.2864, lng: journey.destLng || 36.8172, label: 'B', color: '#DC2626' as const },
  ]

  return (
    <MapView
      center={[position?.lat ?? journey.originLat, position?.lng ?? journey.originLng]}
      zoom={14}
      markers={markers}
      showUserLocation
      userLocation={position ? { lat: position.lat, lng: position.lng } : null}
      height="250px"
    />
  )
}

function ShareTrackingLink({ journeyId, destName }: { journeyId: string; destName: string }) {
  const contacts = useContactsStore((s) => s.contacts)
  const { user } = useAuthStore()
  const [copied, setCopied] = useState(false)
  const baseUrl = window.location.origin
  const trackingUrl = `${baseUrl}/track/${journeyId}`
  const userName = user?.name || 'Mlinzi User'

  const handleCopy = () => {
    const msg = formatJourneyTrackingMessage(userName, destName, trackingUrl)
    navigator.clipboard.writeText(`${msg}\n\n${trackingUrl}`).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 3000)
    }).catch(() => {})
  }

  const handleShareViaWhatsApp = () => {
    const invited = contacts.filter((c) => c.invitedAt)
    if (invited.length === 0) {
      handleCopy()
      return
    }
    const msg = formatJourneyTrackingMessage(userName, destName, trackingUrl)
    invited.forEach((c, i) => {
      setTimeout(() => sendWhatsApp(c.phone, msg), i * 2000)
    })
  }

  return (
    <div className="bg-[#2A2A40] rounded-xl p-3 space-y-2">
      <p className="text-xs font-medium text-[#9CA3AF]">Share Live Tracking</p>
      <div className="flex gap-2">
        <button
          onClick={handleCopy}
          className="flex-1 py-2.5 rounded-lg bg-[#3B82F6]/20 text-[#3B82F6] text-sm font-medium hover:bg-[#3B82F6]/30 transition-colors"
        >
          {copied ? 'Link Copied!' : 'Copy Link'}
        </button>
        {contacts.some((c) => c.invitedAt) && (
          <button
            onClick={handleShareViaWhatsApp}
            className="flex-1 py-2.5 rounded-lg bg-[#16A34A]/20 text-[#16A34A] text-sm font-medium hover:bg-[#16A34A]/30 transition-colors"
          >
            Notify App Users
          </button>
        )}
      </div>
      {copied && <p className="text-[10px] text-[#3B82F6] text-center">Tracking link copied. Share it with anyone.</p>}
      {contacts.some((c) => c.invitedAt) && (
        <p className="text-[10px] text-[#9CA3AF] text-center">
          Sends tracking link to {contacts.filter((c) => c.invitedAt).length} invited contact{contacts.filter((c) => c.invitedAt).length !== 1 ? 's' : ''} on WhatsApp
        </p>
      )}
    </div>
  )
}

function SosButton({ className }: { className?: string }) {
  const contacts = useContactsStore((s) => s.contacts)
  const { user } = useAuthStore()
  const { getCurrentPosition } = useGpsOnce()
  const [sosSent, setSosSent] = useState(false)
  const userName = user?.name || 'Mlinzi User'

  const handleSos = async () => {
    const pos = await getCurrentPosition()
    const lat = pos?.lat ?? -1.2921
    const lng = pos?.lng ?? 36.8219
    const msg = formatSosMessage(userName, lat, lng, pos?.accuracy ?? null)
    const target = contacts.length > 0
      ? contacts
      : [{ name: 'Emergency Contact', phone: '+254700000000' }]
    broadcastToContacts(
      target.map((c) => ({ name: c.name, phone: c.phone })),
      msg
    )
    setSosSent(true)
    setTimeout(() => setSosSent(false), 6000)
  }

  return (
    <div className={className}>
      <button
        onClick={handleSos}
        className="w-full bg-[#DC2626] text-white rounded-xl py-4 font-bold hover:bg-[#B91C1C] transition-colors active:scale-[0.98] shadow-lg shadow-[#DC2626]/30"
      >
        Emergency SOS
      </button>
      {sosSent && (
        <div className="bg-[#DC2626]/10 border border-[#DC2626] rounded-lg p-2 text-center mt-2">
          <p className="text-xs text-[#DC2626] font-medium">
            SOS sent via WhatsApp to {contacts.length || 1} contact{contacts.length !== 1 ? 's' : ''}
          </p>
        </div>
      )}
      {contacts.length === 0 && (
        <p className="text-[10px] text-[#F59E0B] text-center mt-1">No emergency contacts set. Add them in Profile.</p>
      )}
    </div>
  )
}

function ActiveJourneyView({ journey }: { journey: Journey }) {
  const { setActiveJourney, addToHistory, addSavedRoute } = useJourneyStore()
  const { position, startTracking, stopTracking } = useGpsTracker()
  const positionRef = useRef(position)
  const [isStopped, setIsStopped] = useState(false)
  const gpsInterval = useRef<ReturnType<typeof setInterval> | null>(null)

  positionRef.current = position

  useEffect(() => {
    startTracking()

    gpsInterval.current = setInterval(() => {
      const pos = positionRef.current
      if (pos) {
        api.journeys.sendGps(journey.id, {
          lat: pos.lat,
          lng: pos.lng,
          accuracy: pos.accuracy,
          speed: pos.speed ?? undefined,
        }).catch(() => {})
      }
    }, 10000)

    return () => {
      stopTracking()
      if (gpsInterval.current) clearInterval(gpsInterval.current)
    }
  }, [])

  const distanceToDest = position
    ? haversineDistance(
        position.lat,
        position.lng,
        journey.destLat || -1.2864,
        journey.destLng || 36.8172
      )
    : Infinity

  const isNearDestination = distanceToDest <= ARRIVAL_RADIUS_M

  const handleArrive = () => {
    if (!isNearDestination) return
    const completed = { ...journey, status: 'completed' as const }
    setActiveJourney(null)
    addToHistory(completed)
  }

  const handleForceArrive = () => {
    const completed = { ...journey, status: 'completed' as const }
    setActiveJourney(null)
    addToHistory(completed)
  }

  const handleExtend = () => {
    const newDeadline = new Date(
      new Date(journey.deadlineAt).getTime() + 10 * 60000
    ).toISOString()
    useJourneyStore.setState({
      activeJourney: { ...journey, deadlineAt: newDeadline },
    })
    setIsStopped(false)
  }

  const handleCancel = () => {
    const cancelled = { ...journey, status: 'cancelled' as const }
    setActiveJourney(null)
    addToHistory(cancelled)
  }

  const handleSaveRoute = () => {
    const saved: SavedRoute = {
      id: crypto.randomUUID(),
      name: journey.destName,
      destLat: journey.destLat,
      destLng: journey.destLng,
      destName: journey.destName,
      estDurationMin: journey.estDurationMin,
    }
    addSavedRoute(saved)
  }

  return (
    <div className="space-y-4">
      <div className="bg-[#1A1A2E] rounded-xl p-6 border border-[#6C3FC3] space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#16A34A] animate-pulse" />
            <span className="text-sm font-medium text-[#16A34A]">Active</span>
          </div>
          <span className="text-xs text-[#9CA3AF]">
            Escalation: {journey.escalationLevel}
          </span>
        </div>

        <div className="text-center">
          <p className="text-sm text-[#9CA3AF]">Heading to</p>
          <p className="text-lg font-semibold">{journey.destName}</p>
        </div>

        {position && (
          <div className="flex items-center justify-center gap-2">
            <div className={`w-2 h-2 rounded-full ${isNearDestination ? 'bg-[#16A34A]' : 'bg-[#F59E0B]'}`} />
            <span className="text-xs text-[#9CA3AF]">
              {isNearDestination
                ? 'You\'re at your destination'
                : `${Math.round(distanceToDest)}m from destination`}
            </span>
          </div>
        )}

        <TimerDisplay deadline={journey.deadlineAt} />

        {isStopped && (
          <div className="bg-[#F59E0B]/10 border border-[#F59E0B] rounded-lg p-3">
            <p className="text-sm text-[#F59E0B] font-medium">
              You've stopped moving — are you okay?
            </p>
            <button
              onClick={handleExtend}
              className="mt-2 w-full py-2 bg-[#F59E0B] text-black rounded-lg font-medium text-sm hover:bg-[#D97706] transition-colors"
            >
              Yes, add 10 minutes
            </button>
          </div>
        )}
      </div>

      {!isNearDestination && position && (
        <div className="bg-[#F59E0B]/10 border border-[#F59E0B] rounded-xl p-3">
          <p className="text-xs text-[#F59E0B] font-medium">
            You're still {Math.round(distanceToDest)}m from {journey.destName}
          </p>
          <p className="text-[10px] text-[#9CA3AF] mt-1">
            Arrival confirmed automatically when within {ARRIVAL_RADIUS_M}m of your destination
          </p>
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-[#2A2A40]">
        <JourneyMapView journey={journey} position={position} />
      </div>

      <div className="flex gap-2">
        <button
          onClick={isNearDestination ? handleArrive : undefined}
          disabled={!isNearDestination}
          className={`flex-1 rounded-xl py-4 font-semibold transition-colors ${
            isNearDestination
              ? 'bg-[#16A34A] text-white hover:bg-[#15803D]'
              : 'bg-[#4B5563] text-[#9CA3AF] cursor-not-allowed'
          }`}
        >
          {isNearDestination ? "I've Arrived" : `${Math.round(distanceToDest)}m away`}
        </button>
        <button
          onClick={handleCancel}
          className="flex-1 bg-[#DC2626]/20 text-[#DC2626] rounded-xl py-4 font-semibold hover:bg-[#DC2626]/30 transition-colors"
        >
          Cancel
        </button>
      </div>

      {!isNearDestination && (
        <button
          onClick={handleForceArrive}
          className="w-full py-3 rounded-xl text-xs bg-[#2A2A40] text-[#6B7280] hover:bg-[#3A3A50] transition-colors"
        >
          Force mark arrived anyway
        </button>
      )}

      <button
        onClick={handleSaveRoute}
        className="w-full py-3 rounded-xl text-sm bg-[#2A2A40] text-[#9CA3AF] hover:bg-[#3A3A50] transition-colors"
      >
        Save as Reusable Route
      </button>

      <ShareTrackingLink journeyId={journey.id} destName={journey.destName} />

      <SosButton />
    </div>
  )
}

function SavedRoutesList() {
  const { savedRoutes, removeSavedRoute, setActiveJourney } = useJourneyStore()

  if (savedRoutes.length === 0) return null

  const startSavedJourney = (route: SavedRoute) => {
    const journey: Journey = {
      id: crypto.randomUUID(),
      originLat: 0,
      originLng: 0,
      destLat: route.destLat,
      destLng: route.destLng,
      destName: route.destName,
      estDurationMin: route.estDurationMin,
      status: 'active',
      startedAt: new Date().toISOString(),
      deadlineAt: new Date(Date.now() + route.estDurationMin * 60000).toISOString(),
      escalationLevel: 'low',
    }
    setActiveJourney(journey)
  }

  return (
    <div className="bg-[#1A1A2E] rounded-xl p-4 border border-[#2A2A40]">
      <h3 className="font-semibold text-sm mb-3">Saved Routes</h3>
      <div className="space-y-2">
        {savedRoutes.map((route) => (
          <div
            key={route.id}
            className="flex items-center justify-between bg-[#2A2A40] rounded-lg p-3"
          >
            <div>
              <p className="text-sm font-medium">{route.name}</p>
              <p className="text-xs text-[#9CA3AF]">{route.estDurationMin} min</p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => startSavedJourney(route)}
                className="px-3 py-1.5 bg-[#6C3FC3] text-white rounded-lg text-xs font-medium hover:bg-[#4B2C8A] transition-colors"
              >
                Start
              </button>
              <button
                onClick={() => removeSavedRoute(route.id)}
                className="px-3 py-1.5 bg-[#DC2626]/20 text-[#DC2626] rounded-lg text-xs font-medium hover:bg-[#DC2626]/30 transition-colors"
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function JourneyHistoryList() {
  const journeyHistory = useJourneyStore((s) => s.journeyHistory)

  if (journeyHistory.length === 0) {
    return (
      <div className="bg-[#1A1A2E] rounded-xl p-4 border border-[#2A2A40]">
        <h3 className="font-semibold text-sm mb-2">Recent Journeys</h3>
        <p className="text-[#9CA3AF] text-xs">Your completed trips will appear here.</p>
      </div>
    )
  }

  return (
    <div className="bg-[#1A1A2E] rounded-xl p-4 border border-[#2A2A40]">
      <h3 className="font-semibold text-sm mb-3">Recent Journeys</h3>
      <div className="space-y-2">
        {journeyHistory.slice(0, 5).map((j) => (
          <div
            key={j.id}
            className="flex items-center justify-between bg-[#2A2A40] rounded-lg p-3"
          >
            <div>
              <p className="text-sm font-medium">{j.destName}</p>
              <p className="text-xs text-[#9CA3AF]">
                {new Date(j.startedAt).toLocaleDateString()} &middot; {j.status}
              </p>
            </div>
            <span
              className={`text-xs px-2 py-1 rounded-full ${
                j.status === 'completed'
                  ? 'bg-[#16A34A]/20 text-[#16A34A]'
                  : j.status === 'cancelled'
                  ? 'bg-[#DC2626]/20 text-[#DC2626]'
                  : 'bg-[#F59E0B]/20 text-[#F59E0B]'
              }`}
            >
              {j.status}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

export default function JourneyWatchPage() {
  const { activeJourney, setActiveJourney, setNotifiedContactIds } = useJourneyStore()
  const { contacts } = useContactsStore()
  const [showCreate, setShowCreate] = useState(false)
  const [destName, setDestName] = useState('')
  const [duration, setDuration] = useState(30)
  const [notifyContacts, setNotifyContacts] = useState(false)
  const [selectedContactIds, setSelectedContactIds] = useState<string[]>([])
  const { position: originPos, loading: gpsLoading, error: gpsError, getCurrentPosition } = useGpsOnce()

  const handleOpenCreate = () => {
    setShowCreate(true)
    setNotifyContacts(contacts.length > 0)
    setSelectedContactIds(contacts.map((c) => c.id))
    getCurrentPosition()
  }

  const toggleContact = (id: string) => {
    setSelectedContactIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    )
  }

  if (activeJourney) {
    return (
      <div className="p-4 space-y-4">
        <ActiveJourneyView journey={activeJourney} />
      </div>
    )
  }

  if (showCreate) {
    const handleStart = () => {
      if (!destName.trim()) return
      const journey: Journey = {
        id: crypto.randomUUID(),
        originLat: originPos?.lat ?? -1.2921,
        originLng: originPos?.lng ?? 36.8219,
        destLat: originPos?.lat ?? -1.2864,
        destLng: (originPos?.lng ?? 36.8219) + 0.005,
        destName: destName.trim(),
        estDurationMin: duration,
        status: 'active',
        startedAt: new Date().toISOString(),
        deadlineAt: new Date(Date.now() + duration * 60000).toISOString(),
        escalationLevel: 'low',
      }

      setActiveJourney(journey)
      setNotifiedContactIds(notifyContacts ? selectedContactIds : [])

      const { user } = useAuthStore.getState()
      const origin = originPos
      if (origin && notifyContacts && selectedContactIds.length > 0) {
        const selectedContacts = contacts.filter((c) => selectedContactIds.includes(c.id))
        const baseUrl = window.location.origin
        const trackingUrl = `${baseUrl}/track/${journey.id}`
        const userName = user?.name || 'Mlinzi User'
        const msg = formatJourneyTrackingMessage(userName, journey.destName, trackingUrl)
        selectedContacts.forEach((c, i) => {
          setTimeout(() => sendWhatsApp(c.phone, msg), i * 2000)
        })
      }

      setShowCreate(false)
      setDestName('')
    }

    return (
      <div className="p-4 space-y-4">
        <h2 className="text-xl font-bold">New Journey</h2>

        <div className="bg-[#1A1A2E] rounded-xl p-4 border border-[#2A2A40] space-y-4">
          <div className="bg-[#2A2A40] rounded-lg p-3 flex items-center gap-3">
            <div className={`w-2 h-2 rounded-full ${gpsLoading ? 'bg-[#F59E0B] animate-pulse' : originPos ? 'bg-[#16A34A]' : 'bg-[#DC2626]'}`} />
            <div>
              <p className="text-xs font-medium">
                {gpsLoading ? 'Getting your location...' : originPos ? 'Location acquired' : gpsError ? 'Location unavailable' : 'Tap Start to begin'}
              </p>
              {originPos && (
                <p className="text-[10px] text-[#6B7280] mt-0.5">
                  {originPos.lat.toFixed(4)}, {originPos.lng.toFixed(4)} &plusmn;{originPos.accuracy.toFixed(0)}m
                </p>
              )}
            </div>
          </div>

          <div>
            <label className="text-sm text-[#9CA3AF] mb-1 block">Destination</label>
            <input
              type="text"
              value={destName}
              onChange={(e) => setDestName(e.target.value)}
              placeholder="e.g. Home, Office, Junction"
              className="w-full bg-[#2A2A40] rounded-lg px-4 py-3 text-sm border border-[#3A3A50] focus:border-[#6C3FC3] outline-none transition-colors placeholder:text-[#6B7280]"
            />
          </div>

          <div>
            <label className="text-sm text-[#9CA3AF] mb-1 block">
              Estimated travel time: {duration} min
            </label>
            <input
              type="range"
              min={5}
              max={120}
              step={5}
              value={duration}
              onChange={(e) => setDuration(Number(e.target.value))}
              className="w-full accent-[#6C3FC3]"
            />
            <div className="flex justify-between text-xs text-[#6B7280]">
              <span>5 min</span>
              <span>2 hours</span>
            </div>
          </div>

          {contacts.length > 0 && (
            <div className="bg-[#2A2A40] rounded-xl p-3 space-y-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={notifyContacts}
                  onChange={(e) => setNotifyContacts(e.target.checked)}
                  className="accent-[#6C3FC3]"
                />
                <span className="text-sm font-medium">Share live tracking with contacts</span>
              </label>
              {notifyContacts && (
                <div className="space-y-1 pl-6">
                  {contacts.map((c) => (
                    <label key={c.id} className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedContactIds.includes(c.id)}
                        onChange={() => toggleContact(c.id)}
                        className="accent-[#6C3FC3]"
                      />
                      <span className="text-xs text-[#9CA3AF]">{c.name}</span>
                      {c.invitedAt ? (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#16A34A]/20 text-[#16A34A]">App User</span>
                      ) : (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#6B7280]/20 text-[#6B7280]">Not invited</span>
                      )}
                    </label>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="flex gap-2 pt-2">
            <button
              onClick={handleStart}
              className="flex-1 bg-[#6C3FC3] text-white rounded-xl py-4 font-semibold hover:bg-[#4B2C8A] transition-colors"
            >
              Start Journey
            </button>
            <button
              onClick={() => setShowCreate(false)}
              className="px-6 py-4 rounded-xl bg-[#2A2A40] text-[#9CA3AF] font-medium hover:bg-[#3A3A50] transition-colors"
            >
              Back
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="p-4 space-y-4">
      <h2 className="text-xl font-bold">Journey Watch</h2>
      <p className="text-[#9CA3AF] text-sm">
        Set a timer before you travel. If you don't confirm arrival, your contacts
        are alerted automatically.
      </p>

      <SosButton />

      <button
        onClick={handleOpenCreate}
        className="w-full bg-[#6C3FC3] text-white rounded-xl py-5 font-semibold text-lg hover:bg-[#4B2C8A] transition-colors active:scale-[0.98]"
      >
        Start New Journey
      </button>

      <SavedRoutesList />
      <JourneyHistoryList />
    </div>
  )
}
