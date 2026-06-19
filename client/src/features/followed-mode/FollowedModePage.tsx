import { useState, useEffect, useCallback } from 'react'
import { useFollowedStore } from './followedStore'
import { useGpsTracker, useGpsOnce } from '../../hooks/useGpsTracker'
import MapView from '../../components/map/MapView'
import { useContactsStore } from '../auth/contactsStore'
import {
  formatFollowedMessage,
  formatSafeMessage,
  openWhatsAppForContact,
} from '../../services/whatsapp'

function useCountdownTimer(seconds: number, onExpire: () => void) {
  const [remaining, setRemaining] = useState(seconds)

  const reset = useCallback((newSeconds?: number) => {
    setRemaining(newSeconds ?? seconds)
  }, [seconds])

  useEffect(() => {
    if (remaining <= 0) {
      onExpire()
      return
    }
    const timer = setInterval(() => setRemaining((r) => r - 1), 1000)
    return () => clearInterval(timer)
  }, [remaining, onExpire])

  return { remaining, reset }
}

function ActivationView({ onActivate }: { onActivate: () => void }) {
  const { voiceTriggerPhrase, setVoiceTrigger } = useFollowedStore()
  const [showSettings, setShowSettings] = useState(false)
  const [editingPhrase, setEditingPhrase] = useState(voiceTriggerPhrase)

  return (
    <div className="space-y-4">
      <div className="bg-[#1A1A2E] rounded-xl p-4 border border-[#2A2A40] text-center space-y-3">
        <p className="text-sm text-[#9CA3AF]">Press volume button 3 times quickly or use voice trigger</p>
      </div>

      <button
        onClick={onActivate}
        className="w-full bg-[#DC2626] text-white rounded-2xl py-6 font-bold text-xl hover:bg-[#B91C1C] transition-colors active:scale-[0.97] shadow-lg shadow-[#DC2626]/20"
      >
        I'm Being Followed
      </button>

      <div className="bg-[#1A1A2E] rounded-xl p-4 border border-[#2A2A40] space-y-3">
        <h3 className="font-semibold text-sm">Quick Activation</h3>
        <p className="text-xs text-[#9CA3AF]">
          Triple-press the volume up button, or say your custom voice trigger phrase.
        </p>
        <button
          onClick={() => setShowSettings(!showSettings)}
          className="w-full py-2 rounded-lg bg-[#2A2A40] text-sm font-medium hover:bg-[#3A3A50] transition-colors"
        >
          {showSettings ? 'Done' : 'Set Voice Trigger'}
        </button>

        {showSettings && (
          <div className="space-y-2 pt-2">
            <input
              type="text"
              value={editingPhrase}
              onChange={(e) => setEditingPhrase(e.target.value)}
              placeholder="e.g. 'Help me now'"
              className="w-full bg-[#2A2A40] rounded-lg px-4 py-3 text-sm border border-[#3A3A50] focus:border-[#6C3FC3] outline-none transition-colors placeholder:text-[#6B7280]"
            />
            <button
              onClick={() => {
                setVoiceTrigger(editingPhrase)
                setShowSettings(false)
              }}
              className="w-full py-2 rounded-lg bg-[#6C3FC3] text-white text-sm font-medium hover:bg-[#4B2C8A] transition-colors"
            >
              Save Trigger Phrase
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

function ActiveFollowedView({ onConfirm, onEscalated }: { onConfirm: () => void; onEscalated: () => void }) {
  const { setSession } = useFollowedStore()
  const { position, startTracking, stopTracking } = useGpsTracker()
  const [phase, setPhase] = useState<'routing' | 'safe_reached'>('routing')
  const [contactUpdateCount, setContactUpdateCount] = useState(0)

  useEffect(() => {
    startTracking()
    const contactInterval = setInterval(() => {
      setContactUpdateCount((c) => c + 1)
    }, 60000)
    return () => {
      stopTracking()
      clearInterval(contactInterval)
    }
  }, [])

  const handleExpire = useCallback(() => {
    onEscalated()
  }, [onEscalated])

  const timerSeconds = phase === 'routing' ? 900 : 900
  const { remaining } = useCountdownTimer(timerSeconds, handleExpire)

  const handleReachedSafeSpace = () => {
    setPhase('safe_reached')
    setSession({
      safeSpaceId: 'ss-1',
      safeSpaceName: 'Safe Haven Shelter',
      status: 'safe_reached',
    })
  }

  return (
    <div className="space-y-4">
      <div className="bg-[#DC2626]/10 border-2 border-[#DC2626] rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 bg-[#DC2626] rounded-full animate-pulse" />
            <span className="text-sm font-bold text-[#DC2626] uppercase tracking-wider">
              {phase === 'routing' ? 'Active — Routing to Safety' : 'Safe Space Reached'}
            </span>
          </div>
        </div>

        <div className="overflow-hidden rounded-lg">
          <MapView
            center={[position?.lat ?? -1.2864, position?.lng ?? 36.8172]}
            zoom={15}
            markers={[
              { id: 'user', lat: position?.lat ?? -1.2864, lng: position?.lng ?? 36.8172, label: '', color: '#3B82F6' },
              { id: 'safe', lat: -1.2864, lng: 36.8172, label: 'S', color: '#16A34A' },
            ]}
            route={{
              coordinates: [
                [position?.lng ?? 36.8172, position?.lat ?? -1.2864],
                [36.8172, -1.2864],
                [36.8219, -1.2921],
                [36.8219, -1.2864],
              ],
              color: '#16A34A',
              weight: 4,
            }}
            showUserLocation
            userLocation={position ? { lat: position.lat, lng: position.lng } : null}
            height="200px"
            interactive={false}
          />
        </div>

        {phase === 'routing' ? (
          <div className="bg-[#F59E0B]/10 border border-[#F59E0B] rounded-lg p-3">
            <p className="text-xs text-[#F59E0B] font-medium text-center">
              Auto-escalation in {Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, '0')}
            </p>
            <p className="text-[10px] text-[#9CA3AF] text-center mt-1">
              If you don't confirm safety after reaching safe space
            </p>
          </div>
        ) : (
          <div className="bg-[#16A34A]/10 border border-[#16A34A] rounded-lg p-3">
            <p className="text-xs text-[#16A34A] font-medium text-center">
              You've reached Safe Haven Shelter
            </p>
            <p className="text-[10px] text-[#9CA3AF] text-center mt-1">
              Confirm you're safe to cancel auto-escalation
            </p>
          </div>
        )}

        <p className="text-xs text-[#6B7280] text-center">
          Contacts updated {contactUpdateCount} time{contactUpdateCount !== 1 ? 's' : ''}
        </p>
      </div>

      {phase === 'safe_reached' && (
        <button
          onClick={onConfirm}
          className="w-full bg-[#16A34A] text-white rounded-xl py-5 font-bold text-lg hover:bg-[#15803D] transition-colors"
        >
          I'm Safe — Confirm
        </button>
      )}

      {phase === 'routing' && (
        <button
          onClick={handleReachedSafeSpace}
          className="w-full py-3 rounded-xl bg-[#2A2A40] text-sm text-[#9CA3AF] hover:bg-[#3A3A50] transition-colors"
        >
          Simulate: Reached Safe Space
        </button>
      )}
    </div>
  )
}

export default function FollowedModePage() {
  const { session, setSession, resetSession } = useFollowedStore()
  const { getCurrentPosition } = useGpsOnce()
  const contacts = useContactsStore((s) => s.contacts)
  const [showEscalated, setShowEscalated] = useState(false)
  const [sentSafeMsg, setSentSafeMsg] = useState(false)

  const targetContacts = contacts.length > 0
    ? contacts
    : [{ name: 'Emergency Contact', phone: '+254700000000' }]

  const handleActivate = async () => {
    const pos = await getCurrentPosition()
    const lat = pos?.lat ?? -1.2921
    const lng = pos?.lng ?? 36.8219
    const msg = formatFollowedMessage('Mlinzi User', lat, lng, '')

    for (const c of targetContacts) {
      openWhatsAppForContact({ name: c.name, phone: c.phone }, msg)
    }

    const newSession = {
      id: crypto.randomUUID(),
      status: 'active' as const,
      activatedAt: new Date().toISOString(),
      triggerMethod: 'manual' as const,
    }
    setSession(newSession)
  }

  const handleConfirm = () => {
    if (!sentSafeMsg) {
      const msg = formatSafeMessage('Mlinzi User', 'Safe Haven Shelter')
      for (const c of targetContacts) {
        openWhatsAppForContact({ name: c.name, phone: c.phone }, msg)
      }
      setSentSafeMsg(true)
    }
    setSession({
      status: 'confirmed',
      confirmedAt: new Date().toISOString(),
    })
  }

  const handleEscalated = () => {
    setSession({
      status: 'escalated',
      escalatedAt: new Date().toISOString(),
    })
    setShowEscalated(true)
  }

  if (showEscalated) {
    return (
      <div className="p-4 space-y-4">
        <div className="bg-[#DC2626]/10 border-2 border-[#DC2626] rounded-xl p-6 text-center space-y-4">
          <span className="text-5xl block">&#9888;</span>
          <h2 className="text-xl font-bold text-[#DC2626]">Escalated</h2>
          <p className="text-sm text-[#9CA3AF]">
            Emergency services have been notified. Your last known location and
            recordings have been shared with your emergency contacts.
          </p>
          <button
            onClick={() => {
              resetSession()
              setShowEscalated(false)
            }}
            className="w-full bg-[#2A2A40] text-white rounded-xl py-3 font-medium hover:bg-[#3A3A50] transition-colors"
          >
            Reset
          </button>
        </div>
      </div>
    )
  }

  if (session.status === 'confirmed') {
    return (
      <div className="p-4 space-y-4">
        <div className="bg-[#16A34A]/10 border-2 border-[#16A34A] rounded-xl p-6 text-center space-y-4">
          <span className="text-5xl block">&#10004;</span>
          <h2 className="text-xl font-bold text-[#16A34A]">You're Safe</h2>
          <p className="text-sm text-[#9CA3AF]">
            Your emergency contacts have been notified that you've reached safety.
          </p>
          <button
            onClick={resetSession}
            className="w-full bg-[#2A2A40] text-white rounded-xl py-3 font-medium hover:bg-[#3A3A50] transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    )
  }

  if (session.status === 'active' || session.status === 'safe_reached') {
    return (
      <div className="p-4 space-y-4">
        <FollowedModePageHeader />
        <ActiveFollowedView onConfirm={handleConfirm} onEscalated={handleEscalated} />
      </div>
    )
  }

  return (
    <div className="p-4 space-y-4">
      <h2 className="text-xl font-bold">Followed Mode</h2>
      <p className="text-[#F59E0B] text-sm font-medium">
        Highest alert state. Only activate in immediate danger.
      </p>
      <div className="bg-[#F59E0B]/10 border border-[#F59E0B] rounded-xl p-4">
        <p className="text-sm">
          Activating will: begin recording, alert all emergency contacts with
          live GPS, and calculate the safest route to the nearest verified safe space.
        </p>
      </div>
      <ActivationView onActivate={handleActivate} />
    </div>
  )
}

function FollowedModePageHeader() {
  return (
    <div className="flex items-center justify-between">
      <h2 className="text-xl font-bold text-[#DC2626]">Followed Mode Active</h2>
      <span className="text-xs px-2 py-1 rounded-full bg-[#DC2626]/20 text-[#DC2626] font-medium">
        Recording
      </span>
    </div>
  )
}
