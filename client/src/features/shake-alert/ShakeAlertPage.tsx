import { useState, useCallback } from 'react'
import { useShakeDetection } from '../../hooks/useShakeDetection'
import { useContactsStore } from '../auth/contactsStore'
import { useGpsOnce } from '../../hooks/useGpsTracker'
import { formatSosMessage, openWhatsAppForContact } from '../../services/whatsapp'

export default function ShakeAlertPage() {
  const [testMode, setTestMode] = useState(false)
  const [sosSent, setSosSent] = useState(false)
  const contacts = useContactsStore((s) => s.contacts)
  const { getCurrentPosition } = useGpsOnce()

  const handleSos = useCallback(async () => {
    const pos = await getCurrentPosition()
    const lat = pos?.lat ?? -1.2921
    const lng = pos?.lng ?? 36.8219
    const msg = formatSosMessage('Mlinzi User', lat, lng, pos?.accuracy ?? null)

    const target = contacts.length > 0 ? contacts : [
      { id: 'demo', name: 'Emergency Contact', phone: '+254700000000', relationship: 'Friend', priority: 1, verified: false },
    ]

    for (const c of target) {
      openWhatsAppForContact({ name: c.name, phone: c.phone }, msg)
    }

    setSosSent(true)
    setTimeout(() => setSosSent(false), 5000)
  }, [contacts, getCurrentPosition])

  const { shakeCount, isListening, sensitivity, setSensitivity, startListening, stopListening } = useShakeDetection(handleSos)

  const handleToggleListening = async () => {
    if (isListening) {
      stopListening()
    } else {
      await startListening()
    }
  }

  return (
    <div className="p-4 space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold">Shake-to-Alert</h2>
        <div className={`px-3 py-1 rounded-full text-xs font-medium ${isListening ? 'bg-[#16A34A]/20 text-[#16A34A]' : 'bg-[#DC2626]/20 text-[#DC2626]'}`}>
          {isListening ? 'Active' : 'Disabled'}
        </div>
      </div>

      <div className="bg-[#1A1A2E] rounded-xl p-6 border border-[#2A2A40] text-center space-y-3">
        <div className="w-20 h-20 mx-auto bg-[#DC2626]/10 rounded-full flex items-center justify-center">
          <span className="text-4xl">&#9888;</span>
        </div>
        <p className="text-sm text-[#9CA3AF]">
          Trigger SOS by shaking your phone 3 times
        </p>
        <p className="text-xs text-[#6B7280]">
          Sends WhatsApp message with your live location to all emergency contacts
        </p>
      </div>

      <button
        onClick={handleToggleListening}
        className={`w-full rounded-xl py-4 font-semibold transition-colors ${
          isListening
            ? 'bg-[#DC2626]/20 text-[#DC2626] hover:bg-[#DC2626]/30'
            : 'bg-[#16A34A] text-white hover:bg-[#15803D]'
        }`}
      >
        {isListening ? 'Disable Shake Detection' : 'Enable Shake Detection'}
      </button>

      {sosSent && (
        <div className="bg-[#DC2626]/10 border border-[#DC2626] rounded-xl p-4 text-center space-y-2">
          <span className="text-3xl block">&#9888;</span>
          <p className="text-sm font-semibold text-[#DC2626]">SOS Alert Sent via WhatsApp</p>
          <p className="text-xs text-[#9CA3AF]">
            Location sent to {contacts.length || 1} emergency contact{contacts.length !== 1 ? 's' : ''}
          </p>
        </div>
      )}

      {contacts.length === 0 && (
        <div className="bg-[#F59E0B]/10 border border-[#F59E0B] rounded-xl p-3">
          <p className="text-xs text-[#F59E0B]">
            No emergency contacts set. SOS will use a demo contact. Add contacts in Profile.
          </p>
        </div>
      )}

      <div className="bg-[#1A1A2E] rounded-xl p-4 border border-[#2A2A40]">
        <h3 className="font-semibold text-sm mb-3">Calibration</h3>
        <div className="space-y-2">
          {(['high', 'standard', 'low'] as const).map((level) => (
            <button
              key={level}
              onClick={() => setSensitivity(level)}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-lg text-sm transition-colors ${
                sensitivity === level
                  ? 'bg-[#6C3FC3]/20 border border-[#6C3FC3]'
                  : 'bg-[#2A2A40] border border-transparent'
              }`}
            >
              <span className="font-medium capitalize">{level}</span>
              <span className="text-[#9CA3AF] text-xs">
                {level === 'high' && 'Most sensitive'}
                {level === 'standard' && 'Recommended'}
                {level === 'low' && 'Least sensitive'}
              </span>
            </button>
          ))}
        </div>
      </div>

      {testMode && (
        <div className="bg-[#1A1A2E] rounded-xl p-4 border border-[#2A2A40]">
          <h3 className="font-semibold text-sm mb-2">Live Shake Counter</h3>
          <div className="flex items-center gap-2">
            <div className="flex-1 bg-[#2A2A40] rounded-full h-2">
              <div
                className="bg-[#6C3FC3] h-2 rounded-full transition-all duration-150"
                style={{ width: `${Math.min((shakeCount / 3) * 100, 100)}%` }}
              />
            </div>
            <span className="text-lg font-bold text-[#6C3FC3] w-6 text-center">{shakeCount}/3</span>
          </div>
        </div>
      )}

      <div className="flex gap-2">
        <button
          onClick={() => setTestMode(!testMode)}
          className="flex-1 py-3 rounded-xl text-sm font-medium bg-[#2A2A40] text-[#9CA3AF] hover:bg-[#3A3A50] transition-colors"
        >
          {testMode ? 'Hide Test Mode' : 'Test Shake Detection'}
        </button>
        <button
          onClick={handleSos}
          className="flex-1 py-3 rounded-xl text-sm font-medium bg-[#DC2626]/20 text-[#DC2626] hover:bg-[#DC2626]/30 transition-colors"
        >
          Test SOS WhatsApp
        </button>
      </div>
    </div>
  )
}
