import { create } from 'zustand'

interface EmergencyContact {
  id: string
  name: string
  phone: string
  relationship: string
  priority: number
  verified: boolean
}

interface AppState {
  isOnboarded: boolean
  isDisguisedMode: boolean
  emergencyContacts: EmergencyContact[]
  setOnboarded: () => void
  toggleDisguisedMode: () => void
  setEmergencyContacts: (contacts: EmergencyContact[]) => void
}

export const useAppStore = create<AppState>((set) => ({
  isOnboarded: false,
  isDisguisedMode: false,
  emergencyContacts: [],
  setOnboarded: () => set({ isOnboarded: true }),
  toggleDisguisedMode: () => set((s) => ({ isDisguisedMode: !s.isDisguisedMode })),
  setEmergencyContacts: (contacts) => set({ emergencyContacts: contacts }),
}))
