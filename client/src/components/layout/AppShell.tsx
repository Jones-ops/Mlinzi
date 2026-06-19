import { Outlet, NavLink, useLocation } from 'react-router-dom'
import { TabIcon } from '../ui/TabIcon'
import { useAppStore } from '../../store/appStore'

const tabs = [
  { path: '/', label: 'Home', icon: 'home' as const },
  { path: '/journey', label: 'Journey', icon: 'journey' as const },
  { path: '/safe-walk', label: 'Safe Walk', icon: 'walk' as const },
  { path: '/safety-map', label: 'Safety Map', icon: 'map' as const },
  { path: '/profile', label: 'Profile', icon: 'profile' as const },
]

export function AppShell() {
  const location = useLocation()
  const isDisguisedMode = useAppStore((s) => s.isDisguisedMode)

  return (
    <div className="flex flex-col h-full bg-[#0F0F1A]">
      <main className="flex-1 overflow-y-auto">
        <Outlet />
      </main>

      <nav className="flex-shrink-0 bg-[#1A1A2E] border-t border-[#2A2A40] px-2 pb-2 pt-1 safe-area-bottom">
        <div className="flex justify-around items-center">
          {tabs.map((tab) => {
            const isActive = location.pathname === tab.path
            const label = isDisguisedMode && tab.path === '/safety-map' ? 'Shopping List' : tab.label

            return (
              <NavLink
                key={tab.path}
                to={tab.path}
                className="flex flex-col items-center gap-0.5 py-1 px-3 rounded-lg transition-colors"
              >
                <TabIcon name={tab.icon} active={isActive} />
                <span className={`text-[10px] font-medium ${isActive ? 'text-[#6C3FC3]' : 'text-[#9CA3AF]'}`}>
                  {label}
                </span>
              </NavLink>
            )
          })}
        </div>
      </nav>
    </div>
  )
}
