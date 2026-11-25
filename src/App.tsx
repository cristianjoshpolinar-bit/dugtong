import { lazy, Suspense, type ReactNode } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { StoreProvider, useStore } from './lib/store'
import { FeedbackProvider, Spinner } from './components/ui'
import { AppLayout } from './layouts/AppLayout'
import { ConsoleLayout } from './layouts/ConsoleLayout'
import type { Role } from './lib/types'
import Welcome from './pages/auth/Welcome'
import Login from './pages/auth/Login'
import Register from './pages/auth/Register'
import Recover from './pages/auth/Recover'
import Onboarding from './pages/auth/Onboarding'
import HomePage from './pages/app/Home'
import NotFound from './pages/NotFound'

// Heavier screens are loaded on demand to keep the first load small (low-bandwidth friendly).
const SchedulePage = lazy(() => import('./pages/app/Schedule'))
const MapPage = lazy(() => import('./pages/app/MapPage'))
const Learn = lazy(() => import('./pages/app/Learn'))
const LearnDetail = lazy(() => import('./pages/app/LearnDetail'))
const NewReport = lazy(() => import('./pages/app/NewReport'))
const MyReports = lazy(() => import('./pages/app/MyReports'))
const ReportDetail = lazy(() => import('./pages/app/ReportDetail'))
const Notifications = lazy(() => import('./pages/app/Notifications'))
const Champion = lazy(() => import('./pages/app/Champion'))
const Profile = lazy(() => import('./pages/app/Profile'))
const Premium = lazy(() => import('./pages/app/Premium'))
const Properties = lazy(() => import('./pages/app/Properties'))
const Business = lazy(() => import('./pages/app/Business'))
const Marketplace = lazy(() => import('./pages/app/Marketplace'))

const ConsoleHome = lazy(() => import('./pages/admin/ConsoleHome'))
const AdminReports = lazy(() => import('./pages/admin/AdminReports'))
const AdminReportDetail = lazy(() => import('./pages/admin/AdminReportDetail'))
const AdminSchedules = lazy(() => import('./pages/admin/AdminSchedules'))
const AdminAnnouncements = lazy(() => import('./pages/admin/AdminAnnouncements'))
const AdminIEC = lazy(() => import('./pages/admin/AdminIEC'))
const AdminCompetition = lazy(() => import('./pages/admin/AdminCompetition'))
const MELDashboard = lazy(() => import('./pages/admin/MELDashboard'))
const AdminUpdates = lazy(() => import('./pages/admin/AdminUpdates'))
const AdminUsers = lazy(() => import('./pages/admin/AdminUsers'))
const AdminRevenue = lazy(() => import('./pages/admin/AdminRevenue'))
const AdminAudit = lazy(() => import('./pages/admin/AdminAudit'))
const AdminMap = lazy(() => import('./pages/admin/AdminMap'))
const AdminWasteCards = lazy(() => import('./pages/admin/AdminWasteCards'))

// Route guard: signed in + onboarding complete (+ optional verified role).
function Protected({ children, roles }: { children: ReactNode; roles?: Role[] }) {
  const { user } = useStore()
  const loc = useLocation()
  if (!user) return <Navigate to="/login" replace state={{ from: loc.pathname }} />
  if (!user.onboarded) return <Navigate to="/onboarding" replace />
  if (roles && !roles.includes(user.role)) return <Navigate to="/home" replace state={{ denied: true }} />
  return <>{children}</>
}

function PublicOnly({ children }: { children: ReactNode }) {
  const { user } = useStore()
  if (user) return <Navigate to={user.onboarded ? '/home' : '/onboarding'} replace />
  return <>{children}</>
}

function OnboardingGate() {
  const { user } = useStore()
  if (!user) return <Navigate to="/login" replace />
  if (user.onboarded) return <Navigate to="/home" replace />
  return <Onboarding />
}

export default function App() {
  return (
    <StoreProvider>
      <FeedbackProvider>
        <BrowserRouter>
          <Suspense fallback={<Spinner />}>
            <Routes>
              <Route path="/" element={<PublicOnly><Welcome /></PublicOnly>} />
              <Route path="/login" element={<PublicOnly><Login /></PublicOnly>} />
              <Route path="/register" element={<PublicOnly><Register /></PublicOnly>} />
              <Route path="/recover" element={<PublicOnly><Recover /></PublicOnly>} />
              <Route path="/onboarding" element={<OnboardingGate />} />

              <Route element={<Protected><AppLayout /></Protected>}>
                <Route path="/home" element={<HomePage />} />
                <Route path="/schedule" element={<SchedulePage />} />
                <Route path="/map" element={<MapPage />} />
                <Route path="/learn" element={<Learn />} />
                <Route path="/learn/:id" element={<LearnDetail />} />
                <Route path="/report" element={<NewReport />} />
                <Route path="/reports" element={<MyReports />} />
                <Route path="/reports/:id" element={<ReportDetail />} />
                <Route path="/notifications" element={<Notifications />} />
                <Route path="/champion" element={<Champion />} />
                <Route path="/profile" element={<Profile />} />
                <Route path="/premium" element={<Premium />} />
                <Route path="/properties" element={<Protected roles={['landlord']}><Properties /></Protected>} />
                <Route path="/business" element={<Protected roles={['vendor']}><Business /></Protected>} />
                <Route path="/marketplace" element={<Marketplace />} />
              </Route>

              <Route path="/console" element={<Protected roles={['admin', 'stakeholder']}><ConsoleLayout /></Protected>}>
                <Route index element={<ConsoleHome />} />
                <Route path="reports" element={<AdminReports />} />
                <Route path="reports/:id" element={<AdminReportDetail />} />
                <Route path="schedules" element={<AdminSchedules />} />
                <Route path="mel" element={<MELDashboard />} />
                <Route path="updates" element={<AdminUpdates />} />
                <Route path="announcements" element={<Protected roles={['admin']}><AdminAnnouncements /></Protected>} />
                <Route path="iec" element={<Protected roles={['admin']}><AdminIEC /></Protected>} />
                <Route path="competition" element={<Protected roles={['admin']}><AdminCompetition /></Protected>} />
                <Route path="users" element={<Protected roles={['admin']}><AdminUsers /></Protected>} />
                <Route path="revenue" element={<Protected roles={['admin']}><AdminRevenue /></Protected>} />
                <Route path="audit" element={<Protected roles={['admin']}><AdminAudit /></Protected>} />
                <Route path="map" element={<Protected roles={['admin']}><AdminMap /></Protected>} />
                <Route path="waste-cards" element={<Protected roles={['admin']}><AdminWasteCards /></Protected>} />
              </Route>

              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </FeedbackProvider>
    </StoreProvider>
  )
}
