import { NavLink, Outlet, useLocation, Link } from 'react-router-dom'
import { Bell, BookOpen, CalendarDays, IdCard, Crown, FileText, FlaskConical, Home, LayoutDashboard, Map, Megaphone, Recycle, Store, Trophy, User } from 'lucide-react'
import { Suspense, useEffect } from 'react'
import { useStore } from '../lib/store'
import { useT } from '../lib/i18n'
import { Avatar, cx, Spinner } from '../components/ui'
import { ROLE_LABEL } from '../lib/constants'
import { Logo } from '../components/Logo'

export function DemoBanner() {
  const { storageError } = useStore()
  return (
    <div className={cx('relative z-[700] px-4 py-1.5 text-center text-[11px] font-medium', storageError ? 'bg-red-600 text-white' : 'bg-forest-950 text-sage-200')}>
      {storageError ?? (
        <span className="inline-flex items-center gap-1.5">
          <FlaskConical className="size-3.5 text-gold-400" aria-hidden />
          <span className="font-bold tracking-wide text-gold-400">DEMO MODE</span>
          <span className="hidden sm:inline">· Simulated sign-in, payments & notifications · Sample data stored on this device only</span>
          <span className="sm:hidden">· Sample data on this device</span>
        </span>
      )}
    </div>
  )
}

export function AppLayout() {
  const { user, unread, generateReminders } = useStore()
  const t = useT()
  const loc = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [loc.pathname])
  useEffect(() => {
    generateReminders()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id])
  if (!user) return null

  const mobileTabs = [
    { to: '/home', label: t('home'), icon: Home },
    { to: '/map', label: t('map'), icon: Map },
    { to: '/champion', label: t('champion'), icon: Trophy, primary: true },
    { to: '/report', label: t('report'), icon: Megaphone },
    { to: '/profile', label: t('profile'), icon: User },
  ]

  const sections = [
    {
      label: 'Community',
      items: [
        { to: '/home', label: t('home'), icon: Home },
        { to: '/champion', label: 'Collection Champion', icon: Trophy },
        { to: '/schedule', label: t('schedule'), icon: CalendarDays },
        { to: '/map', label: t('map'), icon: Map },
        { to: '/learn', label: t('learn'), icon: BookOpen },
        { to: '/report', label: 'New Report', icon: Megaphone },
        { to: '/reports', label: t('myReports'), icon: FileText },
        { to: '/notifications', label: t('notifications'), icon: Bell, badge: unread },
      ],
    },
    {
      label: 'My Tools',
      items: [
        ...(user.role === 'landlord' ? [{ to: '/properties', label: 'Waste Cards', icon: IdCard }] : []),
        ...(user.role === 'vendor' ? [{ to: '/business', label: 'Business Analytics', icon: Store }] : []),
        { to: '/marketplace', label: 'Recyclables Market', icon: Recycle },
        { to: '/premium', label: 'Plans & Premium', icon: Crown },
        { to: '/profile', label: t('profile'), icon: User },
      ],
    },
  ]

  const isStaff = user.role === 'admin' || user.role === 'stakeholder'

  return (
    <div className="min-h-dvh">
      <DemoBanner />
      <div className="mx-auto flex max-w-[1440px]">
        {/* Desktop sidebar */}
        <aside className="glass sticky top-0 hidden h-dvh w-[264px] shrink-0 flex-col border-r border-forest-950/[0.06] px-4 py-6 md:flex">
          <Link to="/home" className="mb-7 px-2"><Logo /></Link>
          <nav className="-mx-1 flex-1 space-y-6 overflow-y-auto px-1">
            {sections.map((s) => (
              <div key={s.label}>
                <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-gray-400">{s.label}</p>
                <div className="space-y-0.5">
                  {s.items.map((i) => (
                    <NavLink key={i.to} to={i.to} end={i.to === '/report'} className={({ isActive }) => cx('group flex min-h-10 items-center gap-3 rounded-xl px-3 text-sm font-medium transition', isActive ? 'bg-gradient-to-r from-forest-800 to-forest-900 text-white shadow-[0_8px_18px_-10px_rgb(20_83_45/0.9)]' : 'text-gray-600 hover:bg-forest-50 hover:text-forest-900')}>
                      {({ isActive }) => (
                        <>
                          <i.icon className={cx('size-[18px]', isActive ? 'text-gold-400' : 'text-gray-400 group-hover:text-forest-700')} aria-hidden />
                          <span className="flex-1">{i.label}</span>
                          {'badge' in i && !!i.badge && <span className="rounded-full bg-gold-500 px-1.5 text-[10px] font-bold text-forest-950">{i.badge}</span>}
                        </>
                      )}
                    </NavLink>
                  ))}
                </div>
              </div>
            ))}
          </nav>
          {isStaff && (
            <Link to="/console" className="mt-4 flex items-center gap-2 rounded-xl bg-mesh px-3 py-3 text-sm font-semibold text-white shadow-md">
              <LayoutDashboard className="size-4 text-gold-400" aria-hidden /> Open {user.role === 'admin' ? 'Admin' : 'Stakeholder'} Console
            </Link>
          )}
          <Link to="/profile" className="mt-3 flex items-center gap-3 rounded-2xl border border-forest-950/[0.06] bg-white/80 p-2.5 transition hover:border-forest-200">
            <Avatar name={user.name} className="size-9 bg-gradient-to-br from-sage-200 to-forest-100 text-sm" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold text-forest-950">{user.name}</span>
              <span className="block truncate text-[11px] text-gray-500">{ROLE_LABEL[user.role]}</span>
            </span>
          </Link>
        </aside>

        <div className="min-w-0 flex-1">
          {/* Mobile top bar */}
          <header className="glass sticky top-0 z-[500] flex items-center justify-between border-b border-forest-950/[0.06] px-4 py-2 md:hidden">
            <Link to="/home" aria-label="DUGTONG home"><Logo compact /></Link>
            <div className="flex items-center gap-1.5">
              {isStaff && <Link to="/console" className="rounded-full bg-forest-900 px-3 py-1.5 text-[11px] font-bold text-white">Console</Link>}
              <Link to="/notifications" aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`} className="relative inline-flex size-11 items-center justify-center rounded-full hover:bg-forest-50">
                <Bell className="size-[22px] text-forest-900" aria-hidden />
                {unread > 0 && <span className="absolute right-1.5 top-1.5 flex min-w-4 items-center justify-center rounded-full bg-gold-500 px-1 text-[9px] font-bold text-forest-950 ring-2 ring-white">{unread > 9 ? '9+' : unread}</span>}
              </Link>
              <Link to="/profile" aria-label="Profile" className="inline-flex size-11 items-center justify-center rounded-full">
                <Avatar name={user.name} className="size-8 bg-gradient-to-br from-sage-200 to-forest-100 text-xs" />
              </Link>
            </div>
          </header>

          <main className="overflow-x-clip px-4 pb-32 pt-5 md:px-10 md:pb-12 md:pt-8">
            <Suspense fallback={<Spinner />}>
              <div key={loc.pathname} className="animate-fade-in">
                <Outlet />
              </div>
            </Suspense>
          </main>
        </div>
      </div>

      {/* Mobile bottom navigation — floating glass bar */}
      <nav className="fixed inset-x-3 bottom-3 z-[600] md:hidden" style={{ marginBottom: 'env(safe-area-inset-bottom)' }} aria-label="Primary">
        <div className="glass mx-auto grid max-w-md grid-cols-5 rounded-[26px] border border-white/70 px-1 shadow-[0_12px_32px_-12px_rgb(10_46_24/0.35)] ring-1 ring-forest-950/[0.06]">
          {mobileTabs.map((tab) => (
            <NavLink key={tab.to} to={tab.to} className={({ isActive }) => cx('flex min-h-[60px] flex-col items-center justify-center gap-0.5 text-[10.5px] font-semibold transition', isActive ? 'text-forest-900' : 'text-gray-500')}>
              {({ isActive }) =>
                tab.primary ? (
                  <>
                    <span className={cx('-mt-7 flex size-[54px] items-center justify-center rounded-[20px] ring-[5px] ring-[#f6f9f6] transition', isActive ? 'bg-gradient-to-br from-forest-700 to-forest-950 text-gold-400 shadow-lg' : 'bg-gradient-to-br from-gold-400 to-gold-500 text-forest-950 shadow-[var(--shadow-glow)]')}>
                      <tab.icon className="size-6" aria-hidden />
                    </span>
                    <span className="mt-0.5">{tab.label}</span>
                  </>
                ) : (
                  <>
                    <span className={cx('flex h-8 w-14 items-center justify-center rounded-full transition', isActive && 'bg-forest-900 text-white')}>
                      <tab.icon className="size-[20px]" strokeWidth={isActive ? 2.3 : 2} aria-hidden />
                    </span>
                    {tab.label}
                  </>
                )
              }
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}
