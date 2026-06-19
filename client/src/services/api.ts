import type { SafeSpace } from '../types'

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3001/api'

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      'x-user-id': localStorage.getItem('mlinzi-user-id') || 'anonymous',
    },
    ...options,
  })
  if (!res.ok) throw new Error(`API error: ${res.status}`)
  return res.json()
}

export interface TrackedJourney {
  id: string
  userId: string
  originLat: number
  originLng: number
  destLat: number
  destLng: number
  destName: string
  estDurationMin: number
  status: string
  startedAt: string
  deadlineAt: string
  escalationLevel: string
  completedAt?: string
  cancelledAt?: string
  lastGps?: { lat: number; lng: number; accuracy?: number; speed?: number; timestamp: string }
}

export const api = {
  journeys: {
    create: (data: {
      originLat: number
      originLng: number
      destLat: number
      destLng: number
      destName: string
      estDurationMin: number
      escalationLevel?: string
    }) => request<{ id: string }>('/journeys', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

    sendGps: (id: string, data: { lat: number; lng: number; accuracy?: number; speed?: number }) =>
      request(`/journeys/${id}/gps`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),

    getTrack: (id: string) =>
      request<TrackedJourney>(`/journeys/${id}/track`),

    arrive: (id: string) =>
      request(`/journeys/${id}/arrive`, { method: 'POST' }),

    extend: (id: string, additionalMinutes?: number) =>
      request(`/journeys/${id}/extend`, {
        method: 'POST',
        body: JSON.stringify({ additionalMinutes }),
      }),

    cancel: (id: string) =>
      request(`/journeys/${id}/cancel`, { method: 'POST' }),
  },

  sos: {
    trigger: (data: { lat?: number; lng?: number; accuracy?: number }) =>
      request<{ id: string }>('/sos/trigger', {
        method: 'POST',
        body: JSON.stringify(data),
      }),

    cancel: (id: string) =>
      request(`/sos/${id}/cancel`, { method: 'POST' }),
  },

  walks: {
    request: (data: { lat: number; lng: number; direction: string }) =>
      request<{ id: string }>('/walks/request', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
  },

  safety: {
    getSafeSpaces: (params?: { lat?: number; lng?: number; type?: string; radius?: number }) => {
      const query = new URLSearchParams()
      if (params?.lat) query.set('lat', String(params.lat))
      if (params?.lng) query.set('lng', String(params.lng))
      if (params?.type) query.set('type', params.type)
      if (params?.radius) query.set('radius', String(params.radius))
      const qs = query.toString()
      return request<SafeSpace[]>(`/safe-spaces${qs ? `?${qs}` : ''}`)
    },
  },
}
