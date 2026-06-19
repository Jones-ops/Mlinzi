import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AppShell } from './components/layout/AppShell'
import HomePage from './features/auth/HomePage'
import JourneyWatchPage from './features/journey-watch/JourneyWatchPage'
import ShakeAlertPage from './features/shake-alert/ShakeAlertPage'
import SafeWalkPage from './features/safe-walk/SafeWalkPage'
import FollowedModePage from './features/followed-mode/FollowedModePage'
import SafetyLayerPage from './features/safety-layer/SafetyLayerPage'
import ProfilePage from './features/auth/ProfilePage'
import RegisterPage from './features/auth/RegisterPage'
import TrackingPage from './features/journey-watch/TrackingPage'

const queryClient = new QueryClient()

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route path="/track/:journeyId" element={<TrackingPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route element={<AppShell />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/journey" element={<JourneyWatchPage />} />
            <Route path="/shake-alert" element={<ShakeAlertPage />} />
            <Route path="/safe-walk" element={<SafeWalkPage />} />
            <Route path="/followed" element={<FollowedModePage />} />
            <Route path="/safety-map" element={<SafetyLayerPage />} />
            <Route path="/profile" element={<ProfilePage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  )
}
