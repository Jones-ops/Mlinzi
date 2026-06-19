export interface EmergencyContact {
  id: string
  name: string
  phone: string
  relationship: string
  priority: number
  verified: boolean
  invitedAt?: string
}

export interface Journey {
  id: string
  originLat: number
  originLng: number
  destLat: number
  destLng: number
  destName: string
  estDurationMin: number
  status: 'active' | 'paused' | 'completed' | 'escalated' | 'cancelled'
  startedAt: string
  deadlineAt: string
  escalationLevel: 'low' | 'medium' | 'high'
}

export interface SosAlert {
  id: string
  triggeredAt: string
  lat: number
  lng: number
  accuracy: number
  status: 'active' | 'cancelled' | 'resolved'
  cancelledAt?: string
}

export interface WalkRequest {
  id: string
  requesterName: string
  requesterPhoto?: string
  walkerName?: string
  walkerPhoto?: string
  walkerVerified?: boolean
  status: 'pending' | 'accepted' | 'completed' | 'expired'
  meetingLat: number
  meetingLng: number
  direction: string
}

export interface SafeSpace {
  id: string
  type: 'police' | 'clinic' | 'pharmacy' | 'fire_station' | 'shelter' | 'legal_aid' | 'safe_house' | 'support_org'
  name: string
  address: string
  lat: number
  lng: number
  phone: string
  hours: Record<string, string>
  services: string[]
  verifiedAt: string
  rating?: number
  userRatingsTotal?: number
  bedsAvailable?: number
}

export interface UserSettings {
  shakeSensitivity: 'low' | 'standard' | 'high'
  journeyEscalationLevel: 'low' | 'medium' | 'high'
  voiceTriggerPhrase: string
  disguisedModeEnabled: boolean
}

export interface SafeRoute {
  geojson: { type: string; features: unknown[] }
  distance: number
  duration: number
  waypoints: { lat: number; lng: number }[]
}
