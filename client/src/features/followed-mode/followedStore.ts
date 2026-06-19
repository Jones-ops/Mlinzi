import { create } from 'zustand'

export interface FollowedSession {
  id: string
  status: 'idle' | 'activating' | 'active' | 'safe_reached' | 'confirmed' | 'escalated'
  activatedAt?: string
  triggerMethod?: 'volume' | 'voice' | 'manual'
  safeSpaceId?: string
  safeSpaceName?: string
  routeGeojson?: unknown
  confirmedAt?: string
  escalatedAt?: string
}

interface FollowedState {
  session: FollowedSession
  voiceTriggerPhrase: string
  setSession: (session: Partial<FollowedSession>) => void
  setVoiceTrigger: (phrase: string) => void
  resetSession: () => void
}

const defaultSession: FollowedSession = { id: '', status: 'idle' }

export const useFollowedStore = create<FollowedState>((set) => ({
  session: defaultSession,
  voiceTriggerPhrase: '',
  setSession: (partial) =>
    set((s) => ({ session: { ...s.session, ...partial } })),
  setVoiceTrigger: (phrase) => set({ voiceTriggerPhrase: phrase }),
  resetSession: () => set({ session: defaultSession }),
}))
