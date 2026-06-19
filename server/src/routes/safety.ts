import { Router } from 'express'

export const safetyRoutes = Router()

const GOOGLE_API_KEY = process.env.GOOGLE_PLACES_API_KEY

type GooglePlaceType = 'police' | 'hospital' | 'pharmacy' | 'fire_station'

interface GooglePlaceResult {
  place_id: string
  name: string
  vicinity?: string
  formatted_address?: string
  geometry: {
    location: { lat: number; lng: number }
  }
  types: string[]
  rating?: number
  user_ratings_total?: number
  opening_hours?: {
    open_now?: boolean
    weekday_text?: string[]
  }
  photos?: { photo_reference: string }[]
  international_phone_number?: string
  formatted_phone_number?: string
}

interface GooglePlacesResponse {
  results: GooglePlaceResult[]
  status: string
  error_message?: string
}

const PLACE_TYPE_MAP: Record<GooglePlaceType, string> = {
  police: 'police',
  hospital: 'hospital',
  pharmacy: 'pharmacy',
  fire_station: 'fire_station',
}

function mapGoogleTypeToSafeSpaceType(types: string[]): string {
  if (types.includes('police')) return 'police'
  if (types.includes('fire_station')) return 'fire_station'
  if (types.includes('hospital') || types.includes('health')) return 'clinic'
  if (types.includes('pharmacy') || types.includes('drugstore')) return 'pharmacy'
  return 'support_org'
}

function inferServices(types: string[]): string[] {
  const services: string[] = []
  if (types.includes('police')) services.push('Emergency response', 'Crime reporting', 'Victim support')
  if (types.includes('hospital')) services.push('Emergency care', '24/7 services', 'Ambulance')
  if (types.includes('fire_station')) services.push('Fire response', 'Rescue', 'Emergency first aid')
  if (types.includes('pharmacy')) services.push('Medication', 'First aid supplies', 'Health advice')
  if (types.includes('health')) services.push('Medical consultation', 'Health services')
  return services.length > 0 ? services : ['Emergency services']
}

function inferHours(place: GooglePlaceResult): Record<string, string> {
  if (place.opening_hours?.weekday_text) {
    const hours: Record<string, string> = {}
    place.opening_hours.weekday_text.forEach((line) => {
      const [day, ...rest] = line.split(': ')
      if (day && rest.length > 0) hours[day] = rest.join(': ')
    })
    return hours
  }
  if (place.types?.includes('police') || place.types?.includes('hospital') || place.types?.includes('fire_station')) {
    const allOpen = place.opening_hours?.open_now
    return allOpen ? { 'Mon-Sun': '24 hours' } : {}
  }
  return {}
}

async function searchGooglePlaces(
  lat: number,
  lng: number,
  radius: number,
  type: GooglePlaceType
): Promise<GooglePlaceResult[]> {
  if (!GOOGLE_API_KEY) return []

  const url = `https://maps.googleapis.com/maps/api/place/nearbysearch/json?location=${lat},${lng}&radius=${radius}&type=${type}&key=${GOOGLE_API_KEY}`

  try {
    const res = await fetch(url)
    const data: GooglePlacesResponse = await res.json()

    if (data.status !== 'OK' && data.status !== 'ZERO_RESULTS') {
      console.warn(`[Safety] Google Places API error for ${type}: ${data.status} ${data.error_message || ''}`)
      return []
    }

    return data.results || []
  } catch (err) {
    console.error(`[Safety] Failed to fetch ${type} from Google Places:`, err)
    return []
  }
}

function formatToSafeSpace(place: GooglePlaceResult): Record<string, unknown> {
  const type = mapGoogleTypeToSafeSpaceType(place.types)
  const phone = place.international_phone_number || place.formatted_phone_number || ''

  return {
    id: `google-${place.place_id}`,
    type,
    name: place.name,
    address: place.vicinity || place.formatted_address || '',
    lat: place.geometry.location.lat,
    lng: place.geometry.location.lng,
    phone,
    hours: inferHours(place),
    services: inferServices(place.types),
    rating: place.rating || 0,
    userRatingsTotal: place.user_ratings_total || 0,
    verifiedAt: new Date().toISOString().split('T')[0],
  }
}

const FALLBACK_SPACES = [
  {
    id: 'fallback-1',
    type: 'police',
    name: 'Nairobi Central Police Station',
    address: 'City Square, Nairobi',
    lat: -1.2821,
    lng: 36.8230,
    phone: '+254202242000',
    hours: { 'Mon-Sun': '24 hours' },
    services: ['Emergency response', 'Crime reporting', 'Victim support'],
    rating: 4.0,
    verifiedAt: '2026-06-19',
  },
  {
    id: 'fallback-2',
    type: 'clinic',
    name: 'Kenyatta National Hospital',
    address: 'Hospital Rd, Nairobi',
    lat: -1.3007,
    lng: 36.8089,
    phone: '+254202726300',
    hours: { 'Mon-Sun': '24 hours' },
    services: ['Emergency care', '24/7 services', 'Ambulance', 'Post-assault care'],
    rating: 4.2,
    verifiedAt: '2026-06-19',
  },
  {
    id: 'fallback-3',
    type: 'pharmacy',
    name: 'Goodlife Pharmacy – City Centre',
    address: 'Moi Ave, Nairobi',
    lat: -1.2860,
    lng: 36.8210,
    phone: '+254709320000',
    hours: { 'Mon-Sun': '24 hours' },
    services: ['Medication', 'First aid supplies', 'Health advice'],
    rating: 4.1,
    verifiedAt: '2026-06-19',
  },
  {
    id: 'fallback-4',
    type: 'police',
    name: 'Kilimani Police Station',
    address: 'Argwings Kodhek Rd, Nairobi',
    lat: -1.2940,
    lng: 36.7840,
    phone: '+254202202000',
    hours: { 'Mon-Sun': '24 hours' },
    services: ['Emergency response', 'Crime reporting', 'Victim support'],
    rating: 3.8,
    verifiedAt: '2026-06-19',
  },
  {
    id: 'fallback-5',
    type: 'clinic',
    name: 'Aga Khan University Hospital',
    address: '3rd Parklands Ave, Nairobi',
    lat: -1.2604,
    lng: 36.8136,
    phone: '+254203774000',
    hours: { 'Mon-Sun': '24 hours' },
    services: ['Emergency care', 'Ambulance', 'Trauma care', 'Forensic documentation'],
    rating: 4.5,
    verifiedAt: '2026-06-19',
  },
  {
    id: 'fallback-6',
    type: 'fire_station',
    name: 'Nairobi Fire Station',
    address: 'City Square, Nairobi',
    lat: -1.2825,
    lng: 36.8220,
    phone: '+254202222121',
    hours: { 'Mon-Sun': '24 hours' },
    services: ['Fire response', 'Rescue', 'Emergency first aid'],
    rating: 4.0,
    verifiedAt: '2026-06-19',
  },
  {
    id: 'fallback-7',
    type: 'pharmacy',
    name: 'Haltons Pharmacy – CBD',
    address: 'River Rd, Nairobi',
    lat: -1.2840,
    lng: 36.8280,
    phone: '+254709646000',
    hours: { 'Mon-Sun': '24 hours' },
    services: ['Medication', 'First aid supplies', 'Emergency contraception'],
    rating: 4.3,
    verifiedAt: '2026-06-19',
  },
  {
    id: 'fallback-8',
    type: 'police',
    name: 'Gigiri Police Station',
    address: 'United Nations Ave, Nairobi',
    lat: -1.2337,
    lng: 36.8088,
    phone: '+254204182000',
    hours: { 'Mon-Sun': '24 hours' },
    services: ['Emergency response', 'Crime reporting', 'Victim support'],
    rating: 4.1,
    verifiedAt: '2026-06-19',
  },
]

safetyRoutes.get('/safe-spaces', async (req, res) => {
  const lat = parseFloat(req.query.lat as string) || -1.2921
  const lng = parseFloat(req.query.lng as string) || 36.8219
  const radius = parseInt(req.query.radius as string) || 5000
  const typeFilter = req.query.type as string | undefined

  if (GOOGLE_API_KEY) {
    const typesToFetch: GooglePlaceType[] = ['police', 'hospital', 'pharmacy', 'fire_station']
    const results = await Promise.all(
      typesToFetch.map((t) => searchGooglePlaces(lat, lng, radius, t))
    )

    let spaces = results.flat().map(formatToSafeSpace)

    const seen = new Set<string>()
    spaces = spaces.filter((s) => {
      const key = `${s.name}-${s.lat}-${s.lng}`
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })

    if (typeFilter) {
      spaces = spaces.filter((s) => s.type === typeFilter)
    }

    if (spaces.length === 0) {
      spaces = FALLBACK_SPACES
    }

    res.json(spaces)
  } else {
    let spaces = FALLBACK_SPACES
    if (typeFilter) {
      spaces = FALLBACK_SPACES.filter((s) => s.type === typeFilter)
    }
    res.json(spaces)
  }
})

safetyRoutes.get('/safe-spaces/:id/availability', (req, res) => {
  res.json({
    id: req.params.id,
    bedsAvailable: Math.floor(Math.random() * 10),
    updatedAt: new Date().toISOString(),
  })
})
