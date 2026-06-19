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
  lastLat?: number
  lastLng?: number
}

export interface SavedRoute {
  id: string
  name: string
  destLat: number
  destLng: number
  destName: string
  estDurationMin: number
}
