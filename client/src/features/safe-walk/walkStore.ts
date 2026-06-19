import { create } from 'zustand'
import type { SalamaWalker, WalkRequest, WalkerApplication } from '../../types/walk'

interface WalkState {
  activeRequest: WalkRequest | null
  walkerProfile: WalkerApplication | null
  nearbyWalkers: SalamaWalker[]
  walkHistory: WalkRequest[]
  setActiveRequest: (req: WalkRequest | null) => void
  setWalkerProfile: (profile: WalkerApplication | null) => void
  setNearbyWalkers: (walkers: SalamaWalker[]) => void
  addToHistory: (req: WalkRequest) => void
}

export const useWalkStore = create<WalkState>((set) => ({
  activeRequest: null,
  walkerProfile: null,
  nearbyWalkers: [],
  walkHistory: [],
  setActiveRequest: (req) => set({ activeRequest: req }),
  setWalkerProfile: (profile) => set({ walkerProfile: profile }),
  setNearbyWalkers: (walkers) => set({ nearbyWalkers: walkers }),
  addToHistory: (req) =>
    set((s) => ({ walkHistory: [req, ...s.walkHistory].slice(0, 20) })),
}))
