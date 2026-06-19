import { Link } from 'react-router-dom'
import { useAuthStore } from './authStore'

export default function HomePage() {
  const { user, isRegistered } = useAuthStore()

  return (
    <div className="p-4 space-y-6">
      <header className="pt-4 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Mlinzi Wangu</h1>
          <p className="text-[#9CA3AF] text-sm mt-1">Your safety companion</p>
        </div>
        {!isRegistered && (
          <Link
            to="/register"
            className="px-4 py-2 rounded-lg bg-[#6C3FC3] text-white text-xs font-medium hover:bg-[#4B2C8A] transition-colors"
          >
            Register
          </Link>
        )}
      </header>

      {isRegistered && user && (
        <div className="bg-[#1A1A2E] rounded-xl p-3 border border-[#2A2A40] flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-[#6C3FC3]/20 flex items-center justify-center text-xs font-bold text-[#6C3FC3]">
            {user.name.charAt(0).toUpperCase()}
          </div>
          <div>
            <p className="text-sm font-medium">{user.name}</p>
            <p className="text-[10px] text-[#9CA3AF]">{user.authMethod === 'google' ? 'Google account' : user.phone}</p>
          </div>
        </div>
      )}

      {!isRegistered && (
        <div className="bg-[#6C3FC3]/10 border border-[#6C3FC3] rounded-xl p-3 flex items-center justify-between">
          <p className="text-xs text-[#9CA3AF]">Create an account to unlock all features</p>
          <Link
            to="/register"
            className="text-xs px-3 py-1.5 rounded-lg bg-[#6C3FC3] text-white font-medium hover:bg-[#4B2C8A] transition-colors"
          >
            Sign Up
          </Link>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <Link
          to="/journey"
          className="bg-[#1A1A2E] rounded-xl p-4 border border-[#2A2A40] hover:border-[#6C3FC3] transition-colors"
        >
          <div className="w-10 h-10 bg-[#6C3FC3]/20 rounded-lg flex items-center justify-center mb-3">
            <span className="text-[#6C3FC3] text-lg">&#9202;</span>
          </div>
          <h3 className="font-semibold text-sm">Journey Watch</h3>
          <p className="text-[#9CA3AF] text-xs mt-1">Auto-alerts if you don't arrive</p>
        </Link>

        <Link
          to="/shake-alert"
          className="bg-[#1A1A2E] rounded-xl p-4 border border-[#2A2A40] hover:border-[#DC2626] transition-colors"
        >
          <div className="w-10 h-10 bg-[#DC2626]/20 rounded-lg flex items-center justify-center mb-3">
            <span className="text-[#DC2626] text-lg">&#9888;</span>
          </div>
          <h3 className="font-semibold text-sm">Shake-to-Alert</h3>
          <p className="text-[#9CA3AF] text-xs mt-1">Silent SOS with 3 shakes</p>
        </Link>

        <Link
          to="/safe-walk"
          className="bg-[#1A1A2E] rounded-xl p-4 border border-[#2A2A40] hover:border-[#16A34A] transition-colors"
        >
          <div className="w-10 h-10 bg-[#16A34A]/20 rounded-lg flex items-center justify-center mb-3">
            <span className="text-[#16A34A] text-lg">&#9782;</span>
          </div>
          <h3 className="font-semibold text-sm">Safe Walk</h3>
          <p className="text-[#9CA3AF] text-xs mt-1">Find a verified companion</p>
        </Link>

        <Link
          to="/followed"
          className="bg-[#1A1A2E] rounded-xl p-4 border border-[#2A2A40] hover:border-[#F59E0B] transition-colors"
        >
          <div className="w-10 h-10 bg-[#F59E0B]/20 rounded-lg flex items-center justify-center mb-3">
            <span className="text-[#F59E0B] text-lg">&#128064;</span>
          </div>
          <h3 className="font-semibold text-sm">Followed Mode</h3>
          <p className="text-[#9CA3AF] text-xs mt-1">Active threat safe routing</p>
        </Link>
      </div>

      <Link
        to="/safety-map"
        className="block bg-[#1A1A2E] rounded-xl p-4 border border-[#2A2A40] hover:border-[#6C3FC3] transition-colors"
      >
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 bg-[#6C3FC3]/20 rounded-lg flex items-center justify-center">
            <span className="text-[#6C3FC3] text-lg">&#128205;</span>
          </div>
          <div>
            <h3 className="font-semibold text-sm">Women's Safety Layer</h3>
            <p className="text-[#9CA3AF] text-xs">Offline map of shelters, clinics & legal aid</p>
          </div>
        </div>
      </Link>
    </div>
  )
}