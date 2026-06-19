import { useEffect, useRef, useCallback } from 'react'
import L from 'leaflet'

export interface MapMarker {
  id: string
  lat: number
  lng: number
  label?: string
  color?: string
  icon?: string
}

export interface MapRoute {
  coordinates: [number, number][]
  color?: string
  weight?: number
  dashed?: boolean
}

interface MapViewProps {
  center?: [number, number]
  zoom?: number
  markers?: MapMarker[]
  route?: MapRoute
  showUserLocation?: boolean
  userLocation?: { lat: number; lng: number } | null
  interactive?: boolean
  height?: string
  onMarkerClick?: (marker: MapMarker) => void
  onMapClick?: (latlng: [number, number]) => void
  className?: string
}

const blueDotIcon = L.divIcon({
  className: '',
  html: '<div style="width:16px;height:16px;background:#3B82F6;border:3px solid white;border-radius:50%;box-shadow:0 2px 6px rgba(0,0,0,0.3)"></div>',
  iconSize: [16, 16],
  iconAnchor: [8, 8],
})

const markerIconCache = new Map<string, L.DivIcon>()

function getMarkerIcon(color: string, label?: string) {
  const key = `${color}-${label || ''}`
  if (markerIconCache.has(key)) return markerIconCache.get(key)!
  const icon = L.divIcon({
    className: '',
    html: `<div style="width:24px;height:24px;background:${color};border:2px solid white;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:10px;color:white;font-weight:bold;box-shadow:0 2px 6px rgba(0,0,0,0.3)">${label || ''}</div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  })
  markerIconCache.set(key, icon)
  return icon
}

export default function MapView({
  center = [-1.2921, 36.8219],
  zoom = 14,
  markers = [],
  route,
  showUserLocation = false,
  userLocation,
  interactive = true,
  height = '300px',
  onMarkerClick,
  onMapClick,
  className = '',
}: MapViewProps) {
  const mapContainer = useRef<HTMLDivElement>(null)
  const mapInstance = useRef<L.Map | null>(null)
  const userMarker = useRef<L.Marker | null>(null)
  const routeLine = useRef<L.Polyline | null>(null)
  const markerLayer = useRef<L.LayerGroup | null>(null)

  useEffect(() => {
    if (!mapContainer.current || mapInstance.current) return

    const map = L.map(mapContainer.current, {
      center,
      zoom,
      zoomControl: true,
      attributionControl: true,
      dragging: interactive,
      scrollWheelZoom: interactive,
      doubleClickZoom: interactive,
      touchZoom: interactive,
    })

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19,
    }).addTo(map)

    if (onMapClick) {
      map.on('click', (e: L.LeafletMouseEvent) => {
        onMapClick([e.latlng.lat, e.latlng.lng])
      })
    }

    markerLayer.current = L.layerGroup().addTo(map)
    mapInstance.current = map

    return () => {
      map.remove()
      mapInstance.current = null
    }
  }, [])

  useEffect(() => {
    if (!mapInstance.current) return
    mapInstance.current.setView(center, zoom)
  }, [center[0], center[1], zoom])

  useEffect(() => {
    if (!markerLayer.current) return
    markerLayer.current.clearLayers()

    for (const m of markers) {
      const icon = getMarkerIcon(m.color || '#6C3FC3', m.label)
      const marker = L.marker([m.lat, m.lng], { icon }).addTo(markerLayer.current)
      if (onMarkerClick && m) {
        marker.on('click', () => onMarkerClick(m))
      }
    }
  }, [markers, onMarkerClick])

  useEffect(() => {
    if (!markerLayer.current) return
    if (!showUserLocation || !userLocation) {
      if (userMarker.current) {
        userMarker.current.remove()
        userMarker.current = null
      }
      return
    }

    if (userMarker.current) {
      userMarker.current.setLatLng([userLocation.lat, userLocation.lng])
    } else {
      userMarker.current = L.marker([userLocation.lat, userLocation.lng], {
        icon: blueDotIcon,
        zIndexOffset: 1000,
      }).addTo(markerLayer.current)
    }
  }, [showUserLocation, userLocation?.lat, userLocation?.lng])

  useEffect(() => {
    if (!mapInstance.current) return
    if (routeLine.current) {
      routeLine.current.remove()
      routeLine.current = null
    }
    if (!route || route.coordinates.length < 2) return

    routeLine.current = L.polyline(route.coordinates, {
      color: route.color || '#6C3FC3',
      weight: route.weight || 4,
      opacity: 0.8,
      dashArray: route.dashed ? '10, 10' : undefined,
    }).addTo(mapInstance.current)
  }, [route])

  const fitBounds = useCallback(() => {
    if (!mapInstance.current) return
    const allPoints: [number, number][] = []
    if (route) allPoints.push(...route.coordinates)
    for (const m of markers) allPoints.push([m.lat, m.lng])
    if (userLocation) allPoints.push([userLocation.lat, userLocation.lng])

    if (allPoints.length > 0) {
      mapInstance.current.fitBounds(allPoints, { padding: [50, 50], maxZoom: 16 })
    }
  }, [route, markers, userLocation])

  const hasPoints = !!route || markers.length > 0 || !!userLocation

  return (
    <div className={`relative ${className}`}>
      <div ref={mapContainer} style={{ height, width: '100%', borderRadius: '12px', overflow: 'hidden' }} />
      {hasPoints && (
        <button
          onClick={fitBounds}
          className="absolute bottom-3 right-3 z-[1000] w-9 h-9 bg-[#1A1A2E] border border-[#2A2A40] rounded-lg flex items-center justify-center hover:bg-[#3A3A50] transition-colors shadow-lg"
          title="Fit to route"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
          </svg>
        </button>
      )}
    </div>
  )
}
