import { create } from 'zustand'
import type { SafeSpace } from '../../types'

interface SafetyLayerState {
  safeSpaces: SafeSpace[]
  selectedType: SafeSpace['type'] | null
  selectedSpace: SafeSpace | null
  offlineMapVersion: number
  loading: boolean
  error: string | null
  setSafeSpaces: (spaces: SafeSpace[]) => void
  setSelectedType: (type: SafeSpace['type'] | null) => void
  setSelectedSpace: (space: SafeSpace | null) => void
  setOfflineMapVersion: (v: number) => void
  setLoading: (v: boolean) => void
  setError: (e: string | null) => void
}

export const useSafetyStore = create<SafetyLayerState>((set) => ({
  safeSpaces: [],
  selectedType: null,
  selectedSpace: null,
  offlineMapVersion: 0,
  loading: false,
  error: null,
  setSafeSpaces: (spaces) => set({ safeSpaces: spaces }),
  setSelectedType: (type) => set({ selectedType: type }),
  setSelectedSpace: (space) => set({ selectedSpace: space }),
  setOfflineMapVersion: (v) => set({ offlineMapVersion: v }),
  setLoading: (v) => set({ loading: v }),
  setError: (e) => set({ error: e }),
}))
