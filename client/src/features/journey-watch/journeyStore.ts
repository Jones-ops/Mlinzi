import { create } from 'zustand'
import type { Journey, SavedRoute } from '../../types/journey'

interface JourneyState {
  activeJourney: Journey | null
  savedRoutes: SavedRoute[]
  journeyHistory: Journey[]
  notifiedContactIds: string[]
  setActiveJourney: (journey: Journey | null) => void
  addSavedRoute: (route: SavedRoute) => void
  addToHistory: (journey: Journey) => void
  removeSavedRoute: (id: string) => void
  setNotifiedContactIds: (ids: string[]) => void
}

export const useJourneyStore = create<JourneyState>((set) => ({
  activeJourney: null,
  savedRoutes: [],
  journeyHistory: [],
  notifiedContactIds: [],
  setActiveJourney: (journey) => set({ activeJourney: journey }),
  addSavedRoute: (route) =>
    set((s) => ({ savedRoutes: [...s.savedRoutes, route] })),
  addToHistory: (journey) =>
    set((s) => ({ journeyHistory: [journey, ...s.journeyHistory].slice(0, 20) })),
  removeSavedRoute: (id) =>
    set((s) => ({ savedRoutes: s.savedRoutes.filter((r) => r.id !== id) })),
  setNotifiedContactIds: (ids) => set({ notifiedContactIds: ids }),
}))
