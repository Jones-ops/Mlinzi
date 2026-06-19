import { useState, useRef, useEffect } from 'react'
import { useSafetyStore } from './safetyStore'
import { useAppStore } from '../../store/appStore'
import { useGpsTracker } from '../../hooks/useGpsTracker'
import MapView from '../../components/map/MapView'
import { api } from '../../services/api'
import type { SafeSpace } from '../../types'

const SPACE_TYPE_LABELS: Record<SafeSpace['type'], string> = {
  police: 'Police',
  clinic: 'Clinics',
  pharmacy: 'Pharmacies',
  fire_station: 'Fire Stations',
  shelter: 'Shelters',
  legal_aid: 'Legal Aid',
  safe_house: 'Safe Houses',
  support_org: 'Support Orgs',
}

const SPACE_TYPE_LETTERS: Record<SafeSpace['type'], string> = {
  police: 'P',
  clinic: 'C',
  pharmacy: 'Rx',
  fire_station: 'F',
  shelter: 'S',
  legal_aid: 'L',
  safe_house: 'H',
  support_org: 'O',
}

const SHOPPING_LIST = [
  { item: 'Maize flour (2kg)', done: true },
  { item: 'Cooking oil', done: true },
  { item: 'Sugar (1kg)', done: false },
  { item: 'Tea leaves', done: false },
  { item: 'Soap (bar)', done: true },
  { item: 'Rice (2kg)', done: false },
  { item: 'Tomatoes', done: false },
  { item: 'Onions', done: false },
]

function DisguisedShoppingListView({ onReveal }: { onReveal: () => void }) {
  const [progress, setProgress] = useState(0)
  const fingerTimer = useRef<ReturnType<typeof setInterval> | null>(null)

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 3) {
      fingerTimer.current = setInterval(() => {
        setProgress((p) => {
          if (p >= 100) {
            if (fingerTimer.current) clearInterval(fingerTimer.current)
            return 100
          }
          return p + 5
        })
      }, 100)
    }
  }

  const handleTouchEnd = () => {
    if (fingerTimer.current) clearInterval(fingerTimer.current)
    setProgress(0)
  }

  return (
    <div
      className="p-4 space-y-4"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onMouseDown={() => {
        fingerTimer.current = setInterval(() => setProgress((p) => Math.min(p + 5, 100)), 100)
      }}
      onMouseUp={() => {
        if (fingerTimer.current) clearInterval(fingerTimer.current)
        setProgress(0)
      }}
    >
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold">Shopping List</h2>
        <span className="text-xs text-[#9CA3AF]">
          {progress > 0 ? `Hold ${100 - progress}%` : '3 items'}
        </span>
      </div>

      {progress > 0 && progress < 100 && (
        <div className="bg-[#2A2A40] rounded-full h-1">
          <div className="bg-[#6C3FC3] h-1 rounded-full transition-all" style={{ width: `${progress}%` }} />
        </div>
      )}

      {progress >= 100 && (
        <button onClick={onReveal} className="w-full py-3 rounded-xl bg-[#6C3FC3] text-white font-medium">
          Continue to Maps
        </button>
      )}

      <div className="space-y-2">
        {SHOPPING_LIST.map((item, i) => (
          <label key={i} className="flex items-center gap-3 bg-[#1A1A2E] rounded-xl p-4 border border-[#2A2A40]">
            <input
              type="checkbox"
              defaultChecked={item.done}
              className="w-5 h-5 accent-[#6C3FC3] rounded"
            />
            <span className={`text-sm ${item.done ? 'line-through text-[#6B7280]' : ''}`}>
              {item.item}
            </span>
          </label>
        ))}
      </div>

      <p className="text-xs text-[#6B7280] text-center">
        Hold with 3 fingers to access safety features
      </p>
    </div>
  )
}

function SafeSpaceDetail({ space, onClose }: { space: SafeSpace; onClose: () => void }) {
  return (
    <div className="bg-[#1A1A2E] rounded-xl p-4 border border-[#6C3FC3] space-y-3">
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-full bg-[#6C3FC3]/20 flex items-center justify-center text-xs font-bold text-[#6C3FC3]">{SPACE_TYPE_LETTERS[space.type]}</span>
            <h3 className="font-semibold">{space.name}</h3>
          </div>
          <p className="text-xs text-[#9CA3AF] mt-1">{space.address}</p>
        </div>
        <button onClick={onClose} className="text-[#9CA3AF] hover:text-white transition-colors">&times;</button>
      </div>

      {space.rating !== undefined && space.rating > 0 && (
        <div className="flex items-center gap-2 text-xs text-[#F59E0B]">
          <span className="text-[#9CA3AF]">Rating: {space.rating.toFixed(1)}</span>
          {space.userRatingsTotal !== undefined && space.userRatingsTotal > 0 && (
            <span className="text-[#6B7280]">({space.userRatingsTotal} reviews)</span>
          )}
        </div>
      )}

      {space.bedsAvailable !== undefined && (
        <div className={`px-3 py-2 rounded-lg text-sm ${space.bedsAvailable > 0 ? 'bg-[#16A34A]/20 text-[#16A34A]' : 'bg-[#DC2626]/20 text-[#DC2626]'}`}>
          {space.bedsAvailable > 0 ? `${space.bedsAvailable} beds available` : 'No beds available'}
        </div>
      )}

      <div>
        <p className="text-xs text-[#9CA3AF] mb-1">Hours</p>
        {Object.keys(space.hours).length > 0
          ? Object.entries(space.hours).map(([days, hours]) => (
              <p key={days} className="text-xs">{days}: {hours}</p>
            ))
          : <p className="text-xs text-[#6B7280]">Hours not available</p>}
      </div>

      <div>
        <p className="text-xs text-[#9CA3AF] mb-1">Services</p>
        <div className="flex flex-wrap gap-1">
          {space.services.map((s, i) => (
            <span key={i} className="text-[10px] px-2 py-0.5 rounded-full bg-[#2A2A40] text-[#9CA3AF]">
              {s}
            </span>
          ))}
        </div>
      </div>

      {space.phone && (
        <a
          href={`tel:${space.phone}`}
          className="block w-full py-3 rounded-xl bg-[#6C3FC3] text-white text-sm font-medium text-center hover:bg-[#4B2C8A] transition-colors"
        >
          Call {space.phone}
        </a>
      )}

      <p className="text-[10px] text-[#6B7280] text-right">
        Verified {space.verifiedAt}
      </p>
    </div>
  )
}

function SafetyMapView() {
  const { safeSpaces, selectedType, setSelectedType, selectedSpace, setSelectedSpace, loading } = useSafetyStore()
  const { position, startTracking, stopTracking } = useGpsTracker()

  useEffect(() => {
    startTracking()
    return () => stopTracking()
  }, [])

  const filtered = selectedType ? safeSpaces.filter((s) => s.type === selectedType) : safeSpaces

  const markerColor = (type: SafeSpace['type']): string => {
    switch (type) {
      case 'police': return '#DC2626'
      case 'clinic': return '#16A34A'
      case 'pharmacy': return '#8B5CF6'
      case 'fire_station': return '#F97316'
      case 'shelter': return '#6C3FC3'
      case 'legal_aid': return '#F59E0B'
      case 'safe_house': return '#3B82F6'
      case 'support_org': return '#EC4899'
    }
  }

  const markerLabel = (type: SafeSpace['type']): string => {
    switch (type) {
      case 'police': return 'P'
      case 'clinic': return 'H'
      case 'pharmacy': return 'Rx'
      case 'fire_station': return 'F'
      case 'shelter': return 'S'
      case 'legal_aid': return 'L'
      case 'safe_house': return 'H'
      case 'support_org': return 'O'
    }
  }

  const markers = filtered.map((s) => ({
    id: s.id,
    lat: s.lat,
    lng: s.lng,
    label: markerLabel(s.type),
    color: markerColor(s.type),
  }))

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold">Safety Map</h2>
        <span className="text-xs text-[#9CA3AF]">{filtered.length} locations</span>
      </div>

      <div className="overflow-hidden rounded-xl border border-[#2A2A40]">
        <MapView
          center={[position?.lat ?? -1.2921, position?.lng ?? 36.8219]}
          zoom={13}
          markers={markers}
          showUserLocation
          userLocation={position ? { lat: position.lat, lng: position.lng } : null}
          height="250px"
          onMarkerClick={(m) => {
            const space = filtered.find((s) => s.id === m.id)
            if (space) setSelectedSpace(space)
          }}
        />
      </div>

      <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none">
        <button
          onClick={() => setSelectedType(null)}
          className={`flex-shrink-0 px-4 py-2 rounded-full border text-xs font-medium transition-colors ${
            !selectedType ? 'bg-[#6C3FC3] border-[#6C3FC3] text-white' : 'bg-[#1A1A2E] border-[#2A2A40] text-[#9CA3AF]'
          }`}
        >
          All
        </button>
        {(Object.entries(SPACE_TYPE_LABELS) as [SafeSpace['type'], string][]).map(([type, label]) => (
          <button
            key={type}
            onClick={() => setSelectedType(type === selectedType ? null : type)}
            className={`flex-shrink-0 px-4 py-2 rounded-full border text-xs font-medium transition-colors ${
              type === selectedType
                ? 'bg-[#6C3FC3] border-[#6C3FC3] text-white'
                : 'bg-[#1A1A2E] border-[#2A2A40] text-[#9CA3AF]'
            }`}
          >
            <span className="w-5 h-5 rounded-full bg-[#6C3FC3]/20 flex items-center justify-center text-[10px] font-bold text-[#6C3FC3] mr-1">{SPACE_TYPE_LETTERS[type]}</span> {label}
          </button>
        ))}
      </div>

      {selectedSpace && (
        <SafeSpaceDetail
          space={selectedSpace}
          onClose={() => setSelectedSpace(null)}
        />
      )}

      {loading && (
        <div className="flex items-center justify-center py-8">
          <div className="w-5 h-5 rounded-full border-2 border-[#6C3FC3] border-t-transparent animate-spin" />
          <span className="ml-3 text-sm text-[#9CA3AF]">Loading nearby places...</span>
        </div>
      )}

      <div className="space-y-2">
        {filtered.map((space) => (
          <button
            key={space.id}
            onClick={() => setSelectedSpace(space)}
            className="w-full bg-[#1A1A2E] rounded-xl p-4 border border-[#2A2A40] hover:border-[#6C3FC3] transition-colors text-left"
          >
            <div className="flex items-center gap-3">
              <span className="w-7 h-7 rounded-full bg-[#6C3FC3]/20 flex items-center justify-center text-xs font-bold text-[#6C3FC3] shrink-0">{SPACE_TYPE_LETTERS[space.type]}</span>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{space.name}</p>
                <p className="text-xs text-[#9CA3AF] truncate">{space.address}</p>
                {space.rating !== undefined && space.rating > 0 && (
                  <p className="text-[10px] text-[#F59E0B] mt-0.5">
                    {space.rating.toFixed(1)} / 5
                  </p>
                )}
              </div>
              {space.bedsAvailable !== undefined && (
                <span className={`text-xs px-2 py-1 rounded-full flex-shrink-0 ${
                  space.bedsAvailable > 0 ? 'bg-[#16A34A]/20 text-[#16A34A]' : 'bg-[#DC2626]/20 text-[#DC2626]'
                }`}>
                  {space.bedsAvailable} beds
                </span>
              )}
            </div>
          </button>
        ))}
      </div>

      {filtered.length > 0 && filtered[0]?.id.startsWith('fallback') && (
        <div className="bg-[#F59E0B]/10 border border-[#F59E0B] rounded-xl p-3">
          <p className="text-xs text-[#F59E0B] font-medium">Showing reference data</p>
          <p className="text-[10px] text-[#9CA3AF] mt-1">Add a Google Places API key to the server for live results.</p>
        </div>
      )}

      {filtered.length > 0 && (
        <div className="bg-[#6C3FC3]/10 border border-[#6C3FC3] rounded-xl p-3">
          <p className="text-xs text-[#9CA3AF]">
            {filtered.length} {filtered.length === 1 ? 'location' : 'locations'} found near you
          </p>
        </div>
      )}
    </div>
  )
}

export default function SafetyLayerPage() {
  const { setSafeSpaces, setLoading, setError } = useSafetyStore()
  const { isDisguisedMode: isDisguised, toggleDisguisedMode: toggleDisguised } = useAppStore()
  const { position, startTracking } = useGpsTracker()

  useEffect(() => {
    startTracking()
  }, [])

  useEffect(() => {
    const fetchSpaces = async () => {
      setLoading(true)
      setError(null)
      try {
        const data = await api.safety.getSafeSpaces({
          lat: position?.lat,
          lng: position?.lng,
          radius: 5000,
        })
        setSafeSpaces(data)
      } catch {
        setError('Failed to load safety places')
      } finally {
        setLoading(false)
      }
    }
    fetchSpaces()
  }, [position?.lat, position?.lng])

  if (isDisguised) {
    return (
      <div className="h-full flex flex-col">
        <DisguisedShoppingListView onReveal={toggleDisguised} />
      </div>
    )
  }

  return (
    <div className="p-4 pb-20">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-bold">Safety Map</h2>
        <button
          onClick={toggleDisguised}
          className="text-xs px-3 py-1.5 rounded-lg bg-[#2A2A40] text-[#9CA3AF] hover:bg-[#3A3A50] transition-colors"
        >
          Hide Map
        </button>
      </div>
      <SafetyMapView />
    </div>
  )
}
