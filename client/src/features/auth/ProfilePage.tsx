import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppStore } from '../../store/appStore'
import { useAuthStore } from './authStore'
import { useContactsStore } from './contactsStore'
import { sendWhatsApp, formatInviteMessage } from '../../services/whatsapp'

function EmergencyContactsSection() {
  const { contacts, addContact, removeContact, markInvited } = useContactsStore()
  const [showAdd, setShowAdd] = useState(false)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [relationship, setRelationship] = useState('')

  const handleAdd = () => {
    if (!name.trim() || !phone.trim()) return
    addContact({ name: name.trim(), phone: phone.trim(), relationship: relationship.trim() || 'Friend' })
    setName('')
    setPhone('')
    setRelationship('')
    setShowAdd(false)
  }

  return (
    <div className="bg-[#1A1A2E] rounded-xl border border-[#2A2A40] overflow-hidden">
      <div className="p-4 border-b border-[#2A2A40] flex items-center justify-between">
        <div>
          <p className="font-medium text-sm">Emergency Contacts</p>
          <p className="text-[#9CA3AF] text-xs">{contacts.length} of 5 contacts</p>
        </div>
        {contacts.length < 5 && (
          <button
            onClick={() => setShowAdd(!showAdd)}
            className="text-xs px-3 py-1.5 rounded-lg bg-[#6C3FC3] text-white font-medium hover:bg-[#4B2C8A] transition-colors"
          >
            {showAdd ? 'Cancel' : '+ Add'}
          </button>
        )}
      </div>

      {showAdd && (
        <div className="p-4 bg-[#2A2A40] space-y-2 border-b border-[#3A3A50]">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Full name"
            className="w-full bg-[#1A1A2E] rounded-lg px-4 py-2.5 text-sm border border-[#3A3A50] focus:border-[#6C3FC3] outline-none placeholder:text-[#6B7280]"
          />
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Phone number (e.g. +2547XX..."
            className="w-full bg-[#1A1A2E] rounded-lg px-4 py-2.5 text-sm border border-[#3A3A50] focus:border-[#6C3FC3] outline-none placeholder:text-[#6B7280]"
          />
          <select
            value={relationship}
            onChange={(e) => setRelationship(e.target.value)}
            className="w-full bg-[#1A1A2E] rounded-lg px-4 py-2.5 text-sm border border-[#3A3A50] focus:border-[#6C3FC3] outline-none text-[#9CA3AF]"
          >
            <option value="">Relationship</option>
            <option value="Spouse">Spouse</option>
            <option value="Parent">Parent</option>
            <option value="Sibling">Sibling</option>
            <option value="Friend">Friend</option>
            <option value="Colleague">Colleague</option>
            <option value="Neighbour">Neighbour</option>
          </select>
          <button
            onClick={handleAdd}
            className="w-full py-2.5 rounded-lg bg-[#6C3FC3] text-white text-sm font-medium hover:bg-[#4B2C8A] transition-colors"
          >
            Save Contact
          </button>
        </div>
      )}

      {contacts.length === 0 ? (
        <div className="p-4">
          <p className="text-[#9CA3AF] text-xs">No emergency contacts yet. Add at least one to enable SOS features.</p>
        </div>
      ) : (
        <div className="divide-y divide-[#2A2A40]">
          {contacts.map((c) => (
            <div key={c.id} className="flex items-center justify-between p-4">
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <span className="w-6 h-6 rounded-full bg-[#6C3FC3]/20 flex items-center justify-center text-[10px] font-bold text-[#6C3FC3] shrink-0">
                  {c.priority}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{c.name}</p>
                  <p className="text-xs text-[#9CA3AF] truncate">{c.phone} &middot; {c.relationship}</p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {c.invitedAt ? (
                  <span className="text-[10px] px-2 py-1 rounded bg-[#16A34A]/20 text-[#16A34A] whitespace-nowrap">App User</span>
                ) : (
                  <div className="flex gap-1">
                    <button
                      onClick={() => {
                        const msg = formatInviteMessage(c.name)
                        sendWhatsApp(c.phone, msg)
                        markInvited(c.id)
                      }}
                      className="text-[10px] px-2 py-1 rounded bg-[#6C3FC3]/20 text-[#6C3FC3] hover:bg-[#6C3FC3]/30 transition-colors whitespace-nowrap"
                    >
                      Invite
                    </button>
                    <button
                      onClick={() => {
                        const msg = formatInviteMessage(c.name)
                        const link = `${window.location.origin}`
                        navigator.clipboard.writeText(`${link}\n\n${msg}`).then(() => {
                          markInvited(c.id)
                        }).catch(() => {})
                      }}
                      className="text-[10px] px-2 py-1 rounded bg-[#3B82F6]/20 text-[#3B82F6] hover:bg-[#3B82F6]/30 transition-colors whitespace-nowrap"
                      title="Copy invite message"
                    >
                      Copy
                    </button>
                  </div>
                )}
                <button
                  onClick={() => removeContact(c.id)}
                  className="text-xs px-2 py-1 rounded bg-[#DC2626]/20 text-[#DC2626] hover:bg-[#DC2626]/30 transition-colors"
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default function ProfilePage() {
  const { isDisguisedMode, toggleDisguisedMode } = useAppStore()
  const { user, isRegistered, logout } = useAuthStore()
  const navigate = useNavigate()
  const [shakeSensitivity, setShakeSensitivity] = useState<'low' | 'standard' | 'high'>('standard')
  const [escalationLevel, setEscalationLevel] = useState<'low' | 'medium' | 'high'>('low')

  const handleLogout = () => {
    logout()
    navigate('/register')
  }

  return (
    <div className="p-4 space-y-4 pb-24">
      <h2 className="text-xl font-bold">Settings</h2>

      {isRegistered && user && (
        <div className="bg-[#1A1A2E] rounded-xl border border-[#2A2A40] overflow-hidden">
          <div className="p-4 border-b border-[#2A2A40]">
            <p className="font-medium text-sm">My Account</p>
          </div>
          <div className="p-4 space-y-2">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#6C3FC3]/20 flex items-center justify-center text-sm font-bold text-[#6C3FC3]">
                {user.name.charAt(0).toUpperCase()}
              </div>
              <div>
                <p className="text-sm font-medium">{user.name}</p>
                <p className="text-xs text-[#9CA3AF]">{user.phone || 'No phone'}</p>
                {user.email && <p className="text-xs text-[#6B7280]">{user.email}</p>}
              </div>
            </div>
            <div className="flex gap-2 pt-2">
              <button
                onClick={handleLogout}
                className="flex-1 py-2 rounded-lg bg-[#DC2626]/10 text-sm text-[#DC2626] hover:bg-[#DC2626]/20 transition-colors"
              >
                Sign Out
              </button>
            </div>
          </div>
        </div>
      )}

      {!isRegistered && (
        <div className="bg-[#6C3FC3]/10 border border-[#6C3FC3] rounded-xl p-4">
          <p className="text-sm font-medium text-[#6C3FC3]">Create an Account</p>
          <p className="text-xs text-[#9CA3AF] mt-1">Add your name and phone so your contacts know who's alerting them.</p>
          <button
            onClick={() => navigate('/register')}
            className="mt-3 w-full py-2.5 rounded-lg bg-[#6C3FC3] text-white text-sm font-medium hover:bg-[#4B2C8A] transition-colors"
          >
            Register Now
          </button>
        </div>
      )}

      <EmergencyContactsSection />

      <div className="bg-[#1A1A2E] rounded-xl border border-[#2A2A40] overflow-hidden">
        <div className="p-4 border-b border-[#2A2A40]">
          <p className="font-medium text-sm">Shake Sensitivity</p>
        </div>
        <div className="p-4 space-y-2">
          {(['high', 'standard', 'low'] as const).map((level) => (
            <button
              key={level}
              onClick={() => setShakeSensitivity(level)}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-lg text-sm transition-colors ${
                shakeSensitivity === level
                  ? 'bg-[#6C3FC3]/20 border border-[#6C3FC3]'
                  : 'bg-[#2A2A40] border border-transparent'
              }`}
            >
              <span className="font-medium capitalize">{level}</span>
              <span className="text-[#9CA3AF] text-xs">
                {level === 'high' && 'Easier to trigger'}
                {level === 'standard' && 'Balanced'}
                {level === 'low' && 'Harder to trigger'}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="bg-[#1A1A2E] rounded-xl border border-[#2A2A40] overflow-hidden">
        <div className="p-4 border-b border-[#2A2A40]">
          <p className="font-medium text-sm">Journey Watch Escalation</p>
        </div>
        <div className="p-4 space-y-2">
          {(['low', 'medium', 'high'] as const).map((level) => (
            <button
              key={level}
              onClick={() => setEscalationLevel(level)}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-lg text-sm transition-colors ${
                escalationLevel === level
                  ? 'bg-[#6C3FC3]/20 border border-[#6C3FC3]'
                  : 'bg-[#2A2A40] border border-transparent'
              }`}
            >
              <span className="font-medium capitalize">{level}</span>
              <span className="text-[#9CA3AF] text-xs">
                {level === 'low' && 'Notify contacts only'}
                {level === 'medium' && 'Contacts + local police'}
                {level === 'high' && 'All contacts + police + emergency'}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="bg-[#1A1A2E] rounded-xl border border-[#2A2A40] overflow-hidden">
        <div className="p-4 flex items-center justify-between">
          <div>
            <p className="font-medium text-sm">Disguised Mode</p>
            <p className="text-[#9CA3AF] text-xs">
              {isDisguisedMode ? 'Safety Map shows as Shopping List' : 'Normal labels'}
            </p>
          </div>
          <button
            onClick={toggleDisguisedMode}
            className={`w-14 h-7 rounded-full transition-colors relative ${
              isDisguisedMode ? 'bg-[#6C3FC3]' : 'bg-[#4B5563]'
            }`}
          >
            <span
              className={`absolute top-0.5 w-6 h-6 bg-white rounded-full shadow transition-transform ${
                isDisguisedMode ? 'translate-x-7' : 'translate-x-0.5'
              }`}
            />
          </button>
        </div>
      </div>

      <div className="bg-[#1A1A2E] rounded-xl border border-[#2A2A40] overflow-hidden">
        <div className="p-4 border-b border-[#2A2A40]">
          <p className="font-medium text-sm">Offline Maps</p>
        </div>
        <div className="p-4">
          <div className="flex items-center justify-between bg-[#2A2A40] rounded-lg p-3">
            <div>
              <p className="text-sm font-medium">Nairobi</p>
              <p className="text-xs text-[#9CA3AF]">12.4 MB &middot; Updated 3 days ago</p>
            </div>
            <span className="text-xs px-2 py-1 rounded bg-[#16A34A]/20 text-[#16A34A]">Downloaded</span>
          </div>
          <button className="w-full mt-2 py-2.5 rounded-lg bg-[#2A2A40] text-sm text-[#9CA3AF] hover:bg-[#3A3A50] transition-colors">
            Download City Map
          </button>
        </div>
      </div>

      <div className="bg-[#1A1A2E] rounded-xl border border-[#2A2A40] overflow-hidden">
        <div className="p-4 border-b border-[#2A2A40]">
          <p className="font-medium text-sm">Data & Privacy</p>
        </div>
        <div className="p-4 space-y-2">
          <button className="w-full py-2.5 rounded-lg bg-[#2A2A40] text-sm text-[#9CA3AF] hover:bg-[#3A3A50] transition-colors">
            Export My Data
          </button>
          <button className="w-full py-2.5 rounded-lg bg-[#DC2626]/10 text-sm text-[#DC2626] hover:bg-[#DC2626]/20 transition-colors">
            Delete Account
          </button>
        </div>
      </div>
    </div>
  )
}
