import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { BellRing, CalendarDays, CalendarPlus, ChevronLeft, ChevronRight, Clock, Leaf, Settings2, Truck } from 'lucide-react'
import { useStore } from '../../lib/store'
import { hideBiodegradable, isHouseholdRole, relevantSchedules } from '../../lib/hooks'
import { addDays, fmtTime, nextOccurrence, occurrencesBetween, startOfWeek, ymd, type Occurrence } from '../../lib/utils'
import { DAY_SHORT, purokName, WASTE } from '../../lib/constants'
import { Button, Card, EmptyState, PageHeader, Segmented, Select, Toggle, useToast, cx } from '../../components/ui'
import { StatusBadge, WasteBadge } from '../../components/Badges'
import { Countdown } from '../../components/Countdown'
import type { WasteType } from '../../lib/types'

function OccurrenceRow({ o }: { o: Occurrence }) {
  return (
    <div className={cx('flex items-start gap-3 rounded-xl border bg-white p-3', o.status === 'Cancelled' ? 'border-red-100 opacity-70' : o.status === 'Delayed' ? 'border-amber-200' : 'border-sage-200')}>
      <span className="mt-1 h-10 w-1 shrink-0 rounded-full" style={{ background: WASTE[o.schedule.wasteType].color }} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <WasteBadge type={o.schedule.wasteType} />
          <StatusBadge status={o.status} />
        </div>
        <p className="mt-1 text-sm font-semibold text-forest-950">{o.schedule.title}</p>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-gray-500">
          <span className="flex items-center gap-1"><Clock className="size-3" /> {fmtTime(o.schedule.startTime)}–{fmtTime(o.schedule.endTime)}</span>
          <span className="flex items-center gap-1"><Truck className="size-3" /> {o.schedule.authority}</span>
        </p>
        {o.note && <p className="mt-1.5 rounded-lg bg-amber-50 px-2 py-1 text-xs text-amber-800">{o.note}</p>}
        {o.schedule.notes && !o.note && <p className="mt-1 text-xs text-gray-500">{o.schedule.notes}</p>}
      </div>
    </div>
  )
}

function toICS(occ: Occurrence[]) {
  const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//DUGTONG//Collection Schedule//EN']
  for (const o of occ.filter((x) => x.status !== 'Cancelled')) {
    lines.push('BEGIN:VEVENT', `UID:${o.key}@dugtong`, `DTSTAMP:${fmt(new Date())}`, `DTSTART:${fmt(o.start)}`, `DTEND:${fmt(o.end)}`, `SUMMARY:${WASTE[o.schedule.wasteType].en} waste collection`, `DESCRIPTION:${o.schedule.title} · ${o.schedule.authority}`, 'BEGIN:VALARM', 'TRIGGER:-PT12H', 'ACTION:DISPLAY', 'DESCRIPTION:Set out your waste tomorrow', 'END:VALARM', 'END:VEVENT')
  }
  lines.push('END:VCALENDAR')
  return lines.join('\r\n')
}

export default function SchedulePage() {
  const { db, user, setPref } = useStore()
  const toast = useToast()
  const household = isHouseholdRole(user)
  const [view, setView] = useState<'week' | 'month' | 'list'>('week')
  const [filter, setFilter] = useState<string>(user?.role === 'vendor' ? 'market' : user?.purokId !== undefined ? String(user.purokId) : 'all')
  const [types, setTypes] = useState<WasteType[]>(['biodegradable', 'recyclable', 'residual', 'special'])
  const [anchor, setAnchor] = useState(() => new Date())
  const [selectedDay, setSelectedDay] = useState(() => ymd(new Date()))

  const schedules = useMemo(() => {
    let s = db.schedules
    if (filter === 'market') s = s.filter((x) => x.audience === 'market')
    else if (filter !== 'all') s = relevantSchedules(s, { ...user!, role: 'resident', purokId: Number(filter) })
    // Households compost biodegradables at home, so household biodegradable collection is hidden for them.
    if (household) s = s.filter(hideBiodegradable)
    return s.filter((x) => types.includes(x.wasteType))
  }, [db.schedules, filter, types, user, household])

  const weekStart = startOfWeek(anchor)
  const monthStart = new Date(anchor.getFullYear(), anchor.getMonth(), 1)
  const gridStart = startOfWeek(monthStart)
  const range = view === 'week' ? [weekStart, addDays(weekStart, 6)] : view === 'month' ? [gridStart, addDays(gridStart, 41)] : [new Date(), addDays(new Date(), 30)]
  const occ = occurrencesBetween(schedules, db.events, range[0], range[1])
  const byDay = useMemo(() => {
    const m = new Map<string, Occurrence[]>()
    occ.forEach((o) => m.set(o.date, [...(m.get(o.date) ?? []), o]))
    return m
  }, [occ])
  const next = nextOccurrence(schedules, db.events)
  const shift = (dir: number) => setAnchor(view === 'week' ? addDays(anchor, dir * 7) : new Date(anchor.getFullYear(), anchor.getMonth() + dir, 1))
  const today = ymd(new Date())

  const exportICS = () => {
    const data = occurrencesBetween(schedules, db.events, new Date(), addDays(new Date(), 60))
    if (!data.length) return toast('No collections to export.', 'warning')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([toICS(data)], { type: 'text/calendar' }))
    a.download = 'dugtong-collection-schedule.ics'
    a.click()
    toast('Calendar file downloaded — open it to add reminders to your phone calendar.')
  }
  const enableBrowser = async () => {
    if (!('Notification' in window)) return toast('This browser does not support notifications.', 'error')
    const p = await Notification.requestPermission()
    if (p === 'granted') {
      localStorage.setItem('dugtong.browserNotif', '1')
      new Notification('DUGTONG reminders enabled', { body: 'You will see alerts while DUGTONG is open.', icon: '/icon-192.png' })
      toast('Browser notifications enabled.')
    } else toast('Permission was not granted.', 'warning')
  }

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader title="Collection Schedule" icon={CalendarDays} subtitle="Waste collection days and times by purok." actions={user?.role === 'admin' && <Link to="/console/schedules"><Button variant="outline" size="sm" icon={Settings2}>Manage schedules</Button></Link>} />

      <div className="grid gap-4 2xl:grid-cols-[1fr_300px]">
        <div className="min-w-0 space-y-4">
          <Card className="flex flex-wrap items-center gap-3 p-3">
            <Select value={filter} onChange={(e) => setFilter(e.target.value)} className="h-10 w-auto min-w-40" aria-label="Filter by purok">
              <option value="all">All puroks</option>
              <option value="market">Mintal Public Market</option>
              {db.puroks.map((p) => <option key={p.id} value={p.id}>{p.name}{p.id === user?.purokId ? ' (mine)' : ''}</option>)}
            </Select>
            <Segmented value={view} onChange={setView} options={[{ value: 'week', label: 'Week' }, { value: 'month', label: 'Month' }, { value: 'list', label: 'Upcoming' }]} />
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(WASTE) as WasteType[]).filter((t) => !(household && t === 'biodegradable' && filter !== 'market')).map((t) => (
                <button key={t} onClick={() => setTypes(types.includes(t) ? types.filter((x) => x !== t) : [...types, t])} className={cx('flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition', types.includes(t) ? 'border-transparent bg-white shadow-sm ring-1 ring-sage-200' : 'border-dashed border-sage-300 text-gray-400')} aria-pressed={types.includes(t)}>
                  <span className="size-2 rounded-full" style={{ background: types.includes(t) ? WASTE[t].color : '#d1d5db' }} /> {WASTE[t].en}
                </button>
              ))}
            </div>
          </Card>

          {household && filter !== 'market' && (
            <Link to="/learn/iec_compost" className="flex items-start gap-2 rounded-xl border border-green-200 bg-green-50 px-3 py-2 text-xs text-green-900 hover:bg-green-100">
              <Leaf className="mt-0.5 size-4 shrink-0" />
              <span>Biodegradable waste is <b>not collected from households</b> — please compost it at home. <u>See the composting guide</u>.</span>
            </Link>
          )}

          {view !== 'list' && (
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-forest-950">
                {view === 'week' ? `${weekStart.toLocaleDateString('en-PH', { month: 'short', day: 'numeric' })} – ${addDays(weekStart, 6).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' })}` : anchor.toLocaleDateString('en-PH', { month: 'long', year: 'numeric' })}
              </h2>
              <div className="flex items-center gap-1">
                <Button variant="ghost" size="sm" onClick={() => { setAnchor(new Date()); setSelectedDay(today) }}>Today</Button>
                <button aria-label="Previous" onClick={() => shift(-1)} className="rounded-lg p-2 hover:bg-sage-100"><ChevronLeft className="size-4" /></button>
                <button aria-label="Next" onClick={() => shift(1)} className="rounded-lg p-2 hover:bg-sage-100"><ChevronRight className="size-4" /></button>
              </div>
            </div>
          )}

          {view === 'week' && (
            <div className="@container"><div className="grid gap-2 @4xl:grid-cols-7">
              {Array.from({ length: 7 }, (_, i) => {
                const d = addDays(weekStart, i)
                const key = ymd(d)
                const items = byDay.get(key) ?? []
                return (
                  <div key={key} className={cx('flex min-w-0 gap-3 rounded-2xl border p-2.5 @4xl:block @4xl:min-h-56', key === today ? 'border-forest-700 bg-forest-50/60' : 'border-sage-200 bg-white/60')}>
                    <p className={cx('w-16 shrink-0 text-xs font-bold @4xl:mb-2 @4xl:w-auto', key === today ? 'text-forest-900' : 'text-gray-500')}>{DAY_SHORT[i]} <span className="font-display text-base">{d.getDate()}</span> {key === today && <span className="ml-1 rounded bg-forest-900 px-1 text-[9px] text-white">TODAY</span>}</p>
                    <div className="flex min-w-0 flex-1 flex-wrap gap-1.5 @4xl:block @4xl:space-y-1.5">
                      {items.length === 0 && <p className="text-[11px] text-gray-400">No collection</p>}
                      {items.map((o) => (
                        <div key={o.key} className={cx('min-w-0 break-words rounded-lg p-2 text-[11px] max-@4xl:min-w-36 max-@4xl:flex-1', WASTE[o.schedule.wasteType].bg, o.status === 'Cancelled' && 'line-through opacity-60')}>
                          <p className={cx('font-semibold', WASTE[o.schedule.wasteType].text)}>{WASTE[o.schedule.wasteType].en}</p>
                          <p className="text-gray-600">{fmtTime(o.schedule.startTime)} · {o.schedule.authority === 'CENRO Davao City' ? 'CENRO' : 'Barangay'}</p>
                          {o.status !== 'Scheduled' && <p className="mt-0.5 font-semibold text-gray-700">{o.status}</p>}
                        </div>
                      ))}
                    </div>
                  </div>
                )
              })}
            </div></div>
          )}

          {view === 'month' && (
            <>
              <Card className="p-2 sm:p-3">
                <div className="grid grid-cols-7 text-center text-[10px] font-bold uppercase text-gray-400">{DAY_SHORT.map((d) => <div key={d} className="py-1">{d}</div>)}</div>
                <div className="grid grid-cols-7 gap-1">
                  {Array.from({ length: 42 }, (_, i) => {
                    const d = addDays(gridStart, i)
                    const key = ymd(d)
                    const items = byDay.get(key) ?? []
                    const inMonth = d.getMonth() === anchor.getMonth()
                    return (
                      <button key={key} onClick={() => setSelectedDay(key)} className={cx('flex aspect-square flex-col items-center justify-start gap-1 rounded-xl p-1 text-xs transition sm:aspect-auto sm:h-16', selectedDay === key ? 'bg-forest-900 text-white' : key === today ? 'bg-forest-50 ring-1 ring-forest-700' : 'hover:bg-sage-50', !inMonth && selectedDay !== key && 'opacity-35')}>
                        <span className="font-semibold">{d.getDate()}</span>
                        <span className="flex flex-wrap justify-center gap-0.5">
                          {items.map((o) => <span key={o.key} className={cx('size-1.5 rounded-full', o.status === 'Cancelled' && 'opacity-40')} style={{ background: WASTE[o.schedule.wasteType].color }} />)}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </Card>
              <div>
                <h3 className="mb-2 text-sm font-semibold text-forest-950">{new Date(selectedDay + 'T00:00').toLocaleDateString('en-PH', { weekday: 'long', month: 'long', day: 'numeric' })}</h3>
                <div className="space-y-2">
                  {(byDay.get(selectedDay) ?? []).length === 0 ? <p className="rounded-xl bg-white p-4 text-center text-sm text-gray-500">No collection scheduled on this day.</p> : byDay.get(selectedDay)!.map((o) => <OccurrenceRow key={o.key} o={o} />)}
                </div>
              </div>
            </>
          )}

          {view === 'list' && (
            occ.length === 0 ? <Card><EmptyState icon={CalendarDays} title="No upcoming collections" body="Try another purok or waste type filter." /></Card> : (
              <div className="space-y-4">
                {[...byDay.entries()].map(([day, items]) => (
                  <div key={day}>
                    <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-gray-500">{new Date(day + 'T00:00').toLocaleDateString('en-PH', { weekday: 'long', month: 'short', day: 'numeric' })}{day === today && ' · Today'}</p>
                    <div className="space-y-2">{items.map((o) => <OccurrenceRow key={o.key} o={o} />)}</div>
                  </div>
                ))}
              </div>
            )
          )}
        </div>

        <div className="space-y-4">
          <Card className="border-0 bg-mesh p-5 text-white">
            <p className="text-xs font-semibold uppercase tracking-wider text-sage-300">Next collection{filter !== 'all' ? ` · ${filter === 'market' ? 'Market' : purokName(Number(filter))}` : ''}</p>
            {next ? (
              <>
                <p className="mt-2 font-display text-lg font-bold">{WASTE[next.schedule.wasteType].en}</p>
                <p className="mb-3 text-xs text-sage-200">{next.start.toLocaleDateString('en-PH', { weekday: 'long', month: 'short', day: 'numeric' })} · {fmtTime(next.schedule.startTime)}</p>
                <Countdown to={next.start} light compact />
              </>
            ) : <p className="mt-2 text-sm text-sage-200">None in the next 3 weeks.</p>}
          </Card>
          <Card className="p-4">
            <p className="mb-1 flex items-center gap-2 text-sm font-semibold text-forest-950"><BellRing className="size-4 text-sage-500" /> Collection reminders</p>
            {user && <Toggle checked={user.notificationPrefs.collection} onChange={(v) => { setPref('collection', v); toast(v ? 'In-app reminders on.' : 'In-app reminders off.') }} label="In-app reminders" description="A reminder the evening before collection." />}
            <div className="mt-2 grid gap-2">
              <Button variant="secondary" size="sm" icon={BellRing} onClick={enableBrowser}>Enable browser alerts</Button>
              <Button variant="outline" size="sm" icon={CalendarPlus} onClick={exportICS}>Add to phone calendar (.ics)</Button>
            </div>
          </Card>
          <Card className="p-4">
            <p className="mb-2 text-sm font-semibold text-forest-950">Status guide</p>
            <ul className="space-y-1.5 text-xs text-gray-600">
              {(['Scheduled', 'In Progress', 'Completed', 'Delayed', 'Cancelled'] as const).map((s) => <li key={s} className="flex items-center gap-2"><StatusBadge status={s} /></li>)}
            </ul>
            <p className="mt-3 text-[11px] text-gray-400">Schedules shown are demonstration values configurable by administrators.</p>
          </Card>
        </div>
      </div>
    </div>
  )
}
