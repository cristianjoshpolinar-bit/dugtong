import { Link, useLocation } from 'react-router-dom'
import { ArrowRight, Bell, BookOpen, CalendarDays, ChevronRight, Clock, FileText, IdCard, Leaf, Map, Megaphone, MapPin, ShieldAlert, Store, TriangleAlert, Trophy, Truck } from 'lucide-react'
import { useEffect } from 'react'
import { useStore } from '../../lib/store'
import { useT } from '../../lib/i18n'
import { isHouseholdRole, useMyCompetition, useMySchedules } from '../../lib/hooks'
import { fmtTime, nextOccurrence, timeAgo, occurrencesBetween, addDays } from '../../lib/utils'
import { purokName, WASTE, DAY_LONG } from '../../lib/constants'
import { Badge, Card, SectionTitle, useToast, cx } from '../../components/ui'
import { Countdown } from '../../components/Countdown'
import { ProgressRing } from '../../components/ProgressRing'
import { ReportBadge, StatusBadge, WASTE_ICON } from '../../components/Badges'
import type { WasteType } from '../../lib/types'

const IEC_TONE: Record<string, string> = {
  biodegradable: 'from-emerald-500 to-forest-800', recyclable: 'from-sky-500 to-blue-700', residual: 'from-slate-500 to-slate-700', special: 'from-rose-500 to-red-700',
}

export default function HomePage() {
  const { user, db, myNotifications, unread, lang } = useStore()
  const t = useT()
  const loc = useLocation()
  const toast = useToast()
  const schedules = useMySchedules()
  const comp = useMyCompetition()
  useEffect(() => {
    if ((loc.state as { denied?: boolean } | null)?.denied) toast('You do not have access to that page.', 'warning')
  }, [loc.state, toast])
  if (!user) return null

  const hour = new Date().getHours()
  const greet = hour < 12 ? t('goodMorning') : hour < 18 ? t('goodAfternoon') : t('goodEvening')
  const next = nextOccurrence(schedules, db.events)
  const upcoming = occurrencesBetween(schedules, db.events, new Date(), addDays(new Date(), 7)).filter((o) => o.end > new Date() && o.key !== next?.key).slice(0, 4)
  const anns = db.announcements.filter((a) => a.puroks === 'all' || (user.purokId !== undefined && a.puroks.includes(user.purokId))).sort((a, b) => (a.priority === b.priority ? b.publishedAt.localeCompare(a.publishedAt) : a.priority === 'important' ? -1 : 1)).slice(0, 3)
  const iec = db.iec.filter((m) => m.published && (m.audience === 'all' || (m.audience === 'household' && user.role === 'resident') || (m.audience === 'vendor' && user.role === 'vendor') || (m.audience === 'landlord' && user.role === 'landlord'))).sort((a, b) => (b.publishedAt ?? '').localeCompare(a.publishedAt ?? '')).slice(0, 4)
  const myReports = db.reports.filter((r) => r.reporterId === user.id && r.status !== 'Resolved').slice(0, 2)
  const W = next ? WASTE[next.schedule.wasteType] : null
  const WIcon = next ? WASTE_ICON[next.schedule.wasteType] : Truck
  const place = user.role === 'vendor' ? user.establishment ?? 'Mintal Public Market' : user.establishment && user.role === 'landlord' ? `${user.establishment} · ${purokName(user.purokId)}` : purokName(user.purokId)

  const quick = [
    { to: '/schedule', label: t('schedule'), sub: 'Pickup days', icon: CalendarDays, tone: 'from-sky-400 to-blue-600' },
    { to: '/learn', label: 'Learn', sub: 'Segregation guide', icon: BookOpen, tone: 'from-violet-400 to-purple-600' },
    { to: '/map', label: t('map'), sub: 'Points & MRFs', icon: Map, tone: 'from-emerald-400 to-forest-700' },
    user.role === 'landlord'
      ? { to: '/properties', label: 'Waste Card', sub: 'Monthly update', icon: IdCard, tone: 'from-teal-400 to-cyan-700' }
      : user.role === 'vendor'
        ? { to: '/business', label: 'Analytics', sub: 'Your market point', icon: Store, tone: 'from-orange-400 to-amber-600' }
        : { to: '/reports', label: 'My Reports', sub: 'Track status', icon: FileText, tone: 'from-rose-400 to-red-600' },
  ]

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Greeting */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-forest-600">{new Date().toLocaleDateString('en-PH', { weekday: 'long', month: 'long', day: 'numeric' })}</p>
          <h1 className="mt-1 font-display text-[26px] font-bold leading-tight text-forest-950 md:text-[32px]">{greet}, {user.name.split(' ')[0]}</h1>
        </div>
        <span className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-white px-3 text-xs font-semibold text-forest-800 shadow-sm ring-1 ring-forest-950/[0.06]">
          <MapPin className="size-3.5 text-forest-600" aria-hidden /> {place}
        </span>
      </div>

      {user.roleStatus === 'pending' && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <ShieldAlert className="mt-0.5 size-5 shrink-0" aria-hidden />
          <p>Your <b>{user.requestedRole}</b> access request is awaiting verification by a Barangay administrator. You can use all resident features meanwhile.</p>
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <div className="min-w-0 space-y-6">
          {/* Hero: next collection */}
          <section className="relative overflow-hidden rounded-[28px] bg-mesh p-5 text-white shadow-[0_24px_48px_-24px_rgb(10_46_24/0.8)] md:p-7" aria-label={t('nextCollection')}>
            <div className="bg-mesh-pattern absolute inset-0" aria-hidden />
            <Truck className="pointer-events-none absolute -bottom-6 -right-6 size-40 text-white/[0.04]" aria-hidden />
            <div className="relative">
              <div className="flex items-center justify-between gap-2">
                <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-sage-100"><Truck className="size-3.5" aria-hidden /> {t('nextCollection')}</p>
                {next && <StatusBadge status={next.status} />}
              </div>
              {next && W ? (
                <>
                  <div className="mt-5 flex items-center gap-4">
                    <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl text-white shadow-lg ring-1 ring-white/20" style={{ background: `linear-gradient(135deg, ${W.color}, ${W.color}cc)` }}>
                      <WIcon className="size-7" aria-hidden />
                    </span>
                    <div className="min-w-0">
                      <p className="font-display text-[26px] font-bold leading-tight md:text-3xl">{lang === 'ceb' ? W.ceb : W.en}</p>
                      <p className="mt-0.5 text-sm text-sage-100/90">{DAY_LONG[next.start.getDay()]}, {next.start.toLocaleDateString('en-PH', { month: 'short', day: 'numeric' })} · {fmtTime(next.schedule.startTime)}–{fmtTime(next.schedule.endTime)}</p>
                      <p className="text-xs text-sage-300">{next.schedule.authority}</p>
                    </div>
                  </div>
                  {next.note && <p className="mt-4 flex items-start gap-2 rounded-xl bg-amber-400/15 px-3 py-2 text-xs text-amber-100"><TriangleAlert className="mt-px size-3.5 shrink-0" aria-hidden /> {next.note}</p>}
                  <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
                    <Countdown to={next.start} light />
                    <Link to="/schedule" className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-gold-500 px-4 text-sm font-semibold text-forest-950 shadow-[var(--shadow-glow)] transition hover:bg-gold-400">Full schedule <ArrowRight className="size-4" aria-hidden /></Link>
                  </div>
                </>
              ) : (
                <p className="mt-4 text-sm text-sage-100">No upcoming collections found for your area in the next 3 weeks.</p>
              )}
            </div>
          </section>

          {upcoming.length > 0 && (
            <div>
              <p className="mb-2.5 text-xs font-bold uppercase tracking-[0.14em] text-gray-400">Coming up this week</p>
              <div className="scrollbar-none -mx-4 flex gap-2.5 overflow-x-auto px-4 pb-1 md:mx-0 md:grid md:grid-cols-[repeat(auto-fill,minmax(190px,1fr))] md:px-0">
                {upcoming.map((o) => {
                  const I = WASTE_ICON[o.schedule.wasteType as WasteType]
                  const w = WASTE[o.schedule.wasteType]
                  return (
                    <Link to="/schedule" key={o.key} className="lift flex w-40 shrink-0 items-center gap-2.5 rounded-2xl border border-forest-950/[0.06] bg-white p-3 shadow-sm md:w-auto">
                      <span className={cx('flex size-10 shrink-0 items-center justify-center rounded-xl', w.bg, w.text)}><I className="size-5" aria-hidden /></span>
                      <span className="min-w-0">
                        <span className="block truncate text-[13px] font-semibold text-forest-950">{lang === 'ceb' ? w.ceb : w.en}</span>
                        <span className="flex items-center gap-1 text-[11px] text-gray-500"><Clock className="size-3" aria-hidden />{o.start.toLocaleDateString('en-PH', { weekday: 'short' })} {fmtTime(o.schedule.startTime)}</span>
                      </span>
                    </Link>
                  )
                })}
              </div>
            </div>
          )}

          {/* Quick actions */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {quick.map((q) => (
              <Link key={q.to} to={q.to} className="lift group flex flex-col gap-3 rounded-2xl border border-forest-950/[0.06] bg-white p-4 shadow-[var(--shadow-soft)]">
                <span className={cx('flex size-11 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-md', q.tone)}><q.icon className="size-5" aria-hidden /></span>
                <span>
                  <span className="block text-sm font-semibold text-forest-950">{q.label}</span>
                  <span className="block text-[11px] text-gray-500">{q.sub}</span>
                </span>
              </Link>
            ))}
          </div>

          {/* Collection Point Champion */}
          <Link to="/champion" className="lift group relative block overflow-hidden rounded-[28px] border border-gold-200 bg-gold-sheen p-5 shadow-[var(--shadow-soft)] md:p-6">
            <Trophy className="pointer-events-none absolute -right-4 -top-4 size-32 text-gold-400/15" aria-hidden />
            <div className="relative flex items-center gap-5">
              {comp ? (
                <ProgressRing value={comp.points} max={comp.nextMs?.threshold ?? comp.points} size={96} label={`${comp.points} verified points`}>
                  <span className="font-display text-2xl font-bold leading-none text-forest-950">{comp.points}</span>
                  <span className="text-[9px] font-semibold uppercase tracking-wide text-gold-700">points</span>
                </ProgressRing>
              ) : (
                <span className="flex size-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-gold-400 to-gold-600 text-forest-950 shadow-[var(--shadow-glow)]"><Trophy className="size-8" aria-hidden /></span>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-gold-700">Collection Point Champion</p>
                <p className="mt-0.5 truncate font-display text-lg font-bold text-forest-950 md:text-xl">{comp ? comp.point.name : 'Your collection point'}</p>
                {comp ? (
                  <>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <Badge className="bg-forest-900 text-white">Rank #{comp.rank} of {comp.total}</Badge>
                      {comp.reached.length > 0 && <Badge className="bg-white text-gold-700 ring-1 ring-gold-200">{comp.reached[comp.reached.length - 1].label}</Badge>}
                    </div>
                    <p className="mt-2 text-xs text-gray-600">{comp.nextMs ? <>{comp.nextMs.threshold - comp.points} pts to <b>{comp.nextMs.label}</b></> : 'All milestones reached'}</p>
                  </>
                ) : (
                  <p className="mt-1 text-sm text-gray-600">{['admin', 'stakeholder'].includes(user.role) ? 'View collection point rankings and round results.' : 'Choose the point where you bring your waste to follow its score.'}</p>
                )}
              </div>
              <ChevronRight className="hidden size-5 shrink-0 text-forest-700 transition group-hover:translate-x-1 sm:block" aria-hidden />
            </div>
          </Link>
        </div>

        <div className="min-w-0 space-y-6">
          {/* Report + compost */}
          <div className="space-y-3">
            <Link to="/report" className="lift group flex items-center gap-3.5 rounded-2xl border border-forest-950/[0.06] bg-white p-4 shadow-[var(--shadow-soft)]">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-rose-400 to-red-600 text-white shadow-md"><Megaphone className="size-5" aria-hidden /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-forest-950">{t('quickReport')}</span>
                <span className="block truncate text-xs text-gray-500">{t('quickReportSub')}</span>
              </span>
              <ArrowRight className="size-4 text-forest-700 transition group-hover:translate-x-0.5" aria-hidden />
            </Link>
            {isHouseholdRole(user) && (
              <Link to="/learn/iec_compost" className="lift flex items-center gap-3.5 rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-white p-4">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-forest-700 text-white shadow-md"><Leaf className="size-5" aria-hidden /></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-forest-950">{lang === 'ceb' ? 'I-compost ang malata sa balay' : 'Compost biodegradables at home'}</span>
                  <span className="block text-xs text-gray-600">{lang === 'ceb' ? 'Ang malata dili kolektahon gikan sa panimalay.' : 'Not collected from households — see the guide.'}</span>
                </span>
                <ArrowRight className="size-4 text-emerald-700" aria-hidden />
              </Link>
            )}
          </div>

          <Card className="p-5">
            <SectionTitle title={t('announcements')} icon={Megaphone} />
            {anns.length === 0 ? <p className="py-4 text-center text-sm text-gray-500">No announcements right now.</p> : (
              <ul className="space-y-2.5">
                {anns.map((a) => (
                  <li key={a.id} className={cx('relative rounded-2xl p-3.5 pl-4', a.priority === 'important' ? 'bg-amber-50' : 'bg-forest-50/60')}>
                    <span className={cx('absolute inset-y-3 left-0 w-1 rounded-r-full', a.priority === 'important' ? 'bg-amber-500' : 'bg-forest-300')} aria-hidden />
                    <div className="flex items-center gap-2">
                      {a.priority === 'important' && <Badge className="bg-amber-500 text-white">Important</Badge>}
                      <span className="text-[11px] text-gray-500">{timeAgo(a.publishedAt)}</span>
                    </div>
                    <p className="mt-1 text-sm font-semibold text-forest-950">{a.title}</p>
                    <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-gray-600">{a.body}</p>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card className="p-5">
            <SectionTitle title={t('notifications')} icon={Bell} action={<Link to="/notifications" className="inline-flex min-h-9 items-center text-xs font-semibold text-forest-700">{t('seeAll')}{unread > 0 && ` (${unread})`}</Link>} />
            {myNotifications.length === 0 ? <p className="py-3 text-center text-sm text-gray-500">You’re all caught up.</p> : (
              <ul className="divide-y divide-forest-950/[0.05]">
                {myNotifications.slice(0, 3).map((n) => (
                  <li key={n.id} className="flex gap-3 py-2.5">
                    <span className={cx('mt-1.5 size-2 shrink-0 rounded-full', n.read ? 'bg-gray-200' : 'bg-gold-500')} aria-label={n.read ? 'Read' : 'Unread'} />
                    <div className="min-w-0">
                      <p className={cx('truncate text-sm', n.read ? 'text-gray-600' : 'font-semibold text-forest-950')}>{n.title}</p>
                      <p className="text-[11px] text-gray-400">{timeAgo(n.createdAt)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          {myReports.length > 0 && (
            <Card className="p-5">
              <SectionTitle title="My open reports" icon={FileText} action={<Link to="/reports" className="inline-flex min-h-9 items-center text-xs font-semibold text-forest-700">{t('seeAll')}</Link>} />
              {myReports.map((r) => (
                <Link key={r.id} to={`/reports/${r.id}`} className="flex min-h-12 items-center justify-between gap-2 rounded-xl px-2 py-2 hover:bg-forest-50">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-forest-950">{r.category}</p>
                    <p className="text-[11px] text-gray-500">{r.ref}</p>
                  </div>
                  <ReportBadge status={r.status} />
                </Link>
              ))}
            </Card>
          )}
        </div>
      </div>

      {/* Learn */}
      <section>
        <SectionTitle title={t('latestIEC')} icon={BookOpen} action={<Link to="/learn" className="inline-flex min-h-9 items-center text-xs font-semibold text-forest-700">{t('seeAll')} <ChevronRight className="size-3.5" aria-hidden /></Link>} />
        <div className="scrollbar-none -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 md:mx-0 md:px-0 xl:grid xl:grid-cols-4">
          {iec.map((m) => {
            const I = m.wasteType ? WASTE_ICON[m.wasteType] : BookOpen
            return (
              <Link key={m.id} to={`/learn/${m.id}`} className="lift w-64 shrink-0 snap-start overflow-hidden rounded-2xl border border-forest-950/[0.06] bg-white shadow-[var(--shadow-soft)] xl:w-auto">
                <div className={cx('relative flex h-24 items-end bg-gradient-to-br p-4', m.wasteType ? IEC_TONE[m.wasteType] : 'from-forest-700 to-forest-950')}>
                  <I className="absolute right-3 top-3 size-12 text-white/20" aria-hidden />
                  <span className="rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white backdrop-blur">{m.category}</span>
                </div>
                <div className="p-4">
                  <p className="line-clamp-2 text-sm font-semibold text-forest-950">{m.title[lang]}</p>
                  <p className="mt-1 line-clamp-2 text-xs text-gray-500">{m.summary[lang]}</p>
                </div>
              </Link>
            )
          })}
        </div>
      </section>
    </div>
  )
}
