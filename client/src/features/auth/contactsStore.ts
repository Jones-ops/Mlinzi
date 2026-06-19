import { create } from 'zustand'
import type { EmergencyContact } from '../../types'

interface EmergencyContactState {
  contacts: EmergencyContact[]
  addContact: (contact: Omit<EmergencyContact, 'id' | 'verified' | 'priority' | 'invitedAt'>) => void
  removeContact: (id: string) => void
  reorder: (fromIndex: number, toIndex: number) => void
  markInvited: (id: string) => void
}

export const useContactsStore = create<EmergencyContactState>((set) => ({
  contacts: [],
  addContact: (data) =>
    set((s) => ({
      contacts: [
        ...s.contacts,
        {
          ...data,
          id: crypto.randomUUID(),
          verified: false,
          priority: s.contacts.length + 1,
        },
      ],
    })),
  removeContact: (id) =>
    set((s) => ({
      contacts: s.contacts.filter((c) => c.id !== id),
    })),
  reorder: (from, to) =>
    set((s) => {
      const updated = [...s.contacts]
      const [moved] = updated.splice(from, 1)
      updated.splice(to, 0, moved)
      return {
        contacts: updated.map((c, i) => ({ ...c, priority: i + 1 })),
      }
    }),
  markInvited: (id) =>
    set((s) => ({
      contacts: s.contacts.map((c) =>
        c.id === id ? { ...c, invitedAt: new Date().toISOString() } : c
      ),
    })),
}))
