import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { ArrowLeft, BarChart3, BookOpen, CalendarCog, ClipboardList, FileClock, Gauge, Handshake, IdCard, Layers, Megaphone, Menu, Trophy, Users, X } from 'lucide-react'
import { Suspense, useEffect, useState } from 'react'
import { useStore } from '../lib/store'
import { Avatar, cx, Spinner } from '../components/ui'
import { Logo } from '../components/Logo'
import { DemoBanner } from './AppLayout'
import { ROLE_LABEL } from '../lib/constants'

export function ConsoleLayout() {
  const { user, db } = useStore()
  const [open, setOpen] = useState(false)
  const loc = useLocation()
  useEffect(() => {
    setOpen(false)
    window.scrollTo(0, 0)
  }, [loc.pathname])
  if (!user) return null
  const admin = user.role === 'admin'
  const pendingReports = db.reports.filter((r) => (admin ? r.status === 'Submitted' : r.assignedOrgId === user.stakeholderOrgId && r.status !== 'Resolved')).length
  const pendingClaims = db.scores.filter((s) => s.status === 'pending').length
  const pendingUsers = db.users.filter((u) => u.roleStatus === 'pending').length

  const sections = [
    { label: 'Overview', items: [{ to: '/console', label: 'Dashboard', icon: Gauge, end: true }] },
    {
      label: 'Operations',
      items: [
        { to: '/console/reports', label: admin ? 'Report Management' : 'Assigned Reports', icon: ClipboardList, badge: pendingReports },
        { to: '/console/schedules', label: admin ? 'Collection Schedules' : 'Collection Status', icon: CalendarCog },
        ...(admin ? [{ to: '/console/announcements', label: 'Announcements', icon: Megaphone }, { to: '/console/map', label: 'GIS Map Data', icon: Layers }] : []),
      ],
    },
    ...(admin ? [{ label: 'Engagement', items: [{ to: '/console/iec', label: 'IEC Materials', icon: BookOpen }, { to: '/console/competition', label: 'Champion Challenge', icon: Trophy, badge: pendingClaims }, { to: '/console/waste-cards', label: 'Rental Waste Cards', icon: IdCard }] }] : []),
    {
      label: 'Monitoring & Learning',
      items: [
        { to: '/console/mel', label: 'MEL Dashboard', icon: BarChart3 },
        { to: '/console/updates', label: 'Implementation Updates', icon: FileClock },
      ],
    },
    ...(admin
      ? [{ label: 'Administration', items: [{ to: '/console/users', label: 'Users & Stakeholders', icon: Users, badge: pendingUsers }, { to: '/console/revenue', label: 'Revenue & Partnerships', icon: Handshake }, { to: '/console/audit', label: 'Audit Log', icon: FileClock }] }]
      : []),
  ]

  const nav = (
    <>
      <div className="mb-6 px-2">
        <Logo light />
        <span className="mt-3 inline-block rounded-md bg-gold-500 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-forest-950">{admin ? 'Admin Console' : 'Stakeholder Portal'}</span>
      </div>
      <nav className="flex-1 space-y-5 overflow-y-auto">
        {sections.map((s) => (
          <div key={s.label}>
            <p className="mb-1.5 px-3 text-[10px] font-bold uppercase tracking-widest text-sage-400/80">{s.label}</p>
            {s.items.map((i) => (
              <NavLink key={i.to} to={i.to} end={'end' in i} className={({ isActive }) => cx('flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition', isActive ? 'bg-white/12 text-white' : 'text-sage-200 hover:bg-white/5 hover:text-white')}>
                <i.icon className="size-[18px]" />
                <span className="flex-1">{i.label}</span>
                {'badge' in i && !!i.badge && <span className="rounded-full bg-gold-500 px-1.5 text-[10px] font-bold text-forest-950">{i.badge}</span>}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>
      <div className="mt-4 border-t border-white/10 pt-4">
        <div className="mb-3 flex items-center gap-2.5 px-2">
          <Avatar name={user.name} className="size-9 bg-sage-400 text-sm text-forest-950" />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-white">{user.name}</p>
            <p className="truncate text-[11px] text-sage-300">{ROLE_LABEL[user.role]}</p>
          </div>
        </div>
        <Link to="/home" className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-sage-200 hover:bg-white/5 hover:text-white">
          <ArrowLeft className="size-4" /> Back to community app
        </Link>
      </div>
    </>
  )

  return (
    <div className="min-h-dvh bg-[#F3F6F3]">
      <DemoBanner />
      <div className="flex">
        <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col bg-mesh px-3 py-5 lg:flex">{nav}</aside>
        {open && (
          <div className="fixed inset-0 z-[900] lg:hidden" onClick={() => setOpen(false)}>
            <div className="absolute inset-0 bg-black/40" />
            <aside className="relative flex h-full w-72 animate-fade-up flex-col bg-mesh px-3 py-5" onClick={(e) => e.stopPropagation()}>
              <button aria-label="Close menu" className="absolute right-3 top-4 text-sage-200" onClick={() => setOpen(false)}><X className="size-5" /></button>
              {nav}
            </aside>
          </div>
        )}
        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-[500] flex items-center gap-3 border-b border-sage-200 bg-white/90 px-4 py-2.5 backdrop-blur lg:hidden">
            <button aria-label="Open menu" onClick={() => setOpen(true)} className="inline-flex size-10 items-center justify-center rounded-xl hover:bg-sage-100"><Menu className="size-5" /></button>
            <Logo compact />
            <span className="ml-auto rounded-md bg-gold-500 px-2 py-0.5 text-[10px] font-bold uppercase text-forest-950">{admin ? 'Admin' : 'Stakeholder'}</span>
          </header>
          <main className="mx-auto max-w-[1280px] px-4 py-5 md:px-8 md:py-7">
            <Suspense fallback={<Spinner />}>
              <Outlet />
            </Suspense>
          </main>
        </div>
      </div>
    </div>
  )
}
