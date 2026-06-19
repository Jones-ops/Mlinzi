import { create } from 'zustand'

export interface UserProfile {
  uid: string
  name: string
  phone: string
  email: string
  registeredAt: string
  authMethod: 'email' | 'google'
}

interface AuthState {
  user: UserProfile | null
  isRegistered: boolean
  register: (profile: Omit<UserProfile, 'uid' | 'registeredAt'>) => void
  logout: () => void
}

function loadUser(): UserProfile | null {
  try {
    const raw = localStorage.getItem('mlinzi-user-profile')
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export const useAuthStore = create<AuthState>((set) => ({
  user: loadUser(),
  isRegistered: !!loadUser(),
  register: (profile) => {
    const user: UserProfile = {
      ...profile,
      uid: crypto.randomUUID(),
      registeredAt: new Date().toISOString(),
    }
    localStorage.setItem('mlinzi-user-id', user.uid)
    localStorage.setItem('mlinzi-user-profile', JSON.stringify(user))
    set({ user, isRegistered: true })
  },
  logout: () => {
    localStorage.removeItem('mlinzi-user-profile')
    set({ user: null, isRegistered: false })
  },
}))