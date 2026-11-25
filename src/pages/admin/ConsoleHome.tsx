import { Link } from 'react-router-dom'
import { BarChart3, BookOpen, CalendarCog, CheckCircle2, ClipboardList, Clock, FileClock, Megaphone, ShieldCheck, Trophy, Users } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useStore } from '../../lib/store'
import { REPORT_CATEGORIES, REPORT_STATUSES, purokName } from '../../lib/constants'
import { addDays, occurrencesBetween, timeAgo, fmtTime } from '../../lib/utils'
import { Button, Card, PageHeader, SectionTitle, Stat } from '../../components/ui'
import { ReportBadge, StatusBadge, WasteBadge } from '../../components/Badges'

const STATUS_COLORS = ['#9CA3AF', '#EAB308', '#2563EB', '#14532D']

export default function ConsoleHome() {
  const { db, user } = useStore()
  if (!user) return null
  const admin = user.role === 'admin'
  const reports = admin ? db.reports : db.reports.filter((r) => r.assignedOrgId === user.stakeholderOrgId)
  const resolved = reports.filter((r) => r.status === 'Resolved').length
  const rate = reports.length ? Math.round((resolved / reports.length) * 100) : 0
  const pendingClaims = db.scores.filter((s) => s.status === 'pending').length
  const pendingUsers = db.users.filter((u) => u.roleStatus === 'pending').length
  const org = db.orgs.find((o) => o.id === user.stakeholderOrgId)
  const today = occurrencesBetween(db.schedules, db.events, new Date(), addDays(new Date(), 1)).filter((o) => admin || (user.stakeholderOrgId === 'org_cenro' ? o.schedule.authority === 'CENRO Davao City' : true)).slice(0, 6)
  const byStatus = REPORT_STATUSES.map((s) => ({ name: s, value: reports.filter((r) => r.status === s).length }))
  const byCat = REPORT_CATEGORIES.map((c) => ({ name: c.replace('Waste collection service concern', 'Service concern').replace('Other waste-related concern', 'Other').replace(' waste', ''), value: reports.filter((r) => r.category === c).length })).filter((x) => x.value)

  return (
    <div className="space-y-6">
      <PageHeader title={admin ? 'Barangay Operations Dashboard' : `${org?.name ?? 'Stakeholder'} Portal`} subtitle={`Welcome, ${user.name}. Here is what needs attention today.`} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label={admin ? 'Open reports' : 'Assigned open reports'} value={reports.length - resolved} icon={ClipboardList} sub={`${reports.filter((r) => r.status === 'Submitted').length} awaiting review`} />
        <Stat label="Resolution rate" value={`${rate}%`} icon={CheckCircle2} sub={`${resolved} of ${reports.length} resolved`} />
        {admin ? <Stat label="Claims to validate" value={pendingClaims} icon={Trophy} tone="gold" sub="Collection Champion" /> : <Stat label="Implementation updates" value={db.updates.filter((u) => u.orgId === user.stakeholderOrgId).length} icon={FileClock} />}
        {admin ? <Stat label="Registered users" value={db.users.length} icon={Users} sub={pendingUsers ? `${pendingUsers} pending verification` : 'No pending verifications'} tone={pendingUsers ? 'red' : 'forest'} /> : <Stat label="Collections (next 2 days)" value={today.length} icon={CalendarCog} />}
      </div>

      {admin && (pendingClaims > 0 || pendingUsers > 0 || db.reports.some((r) => r.status === 'Submitted')) && (
        <Card className="flex flex-wrap items-center gap-3 border-gold-200 bg-gold-50 p-4">
          <ShieldCheck className="size-5 text-gold-700" />
          <p className="flex-1 text-sm font-medium text-forest-950">Action items</p>
          {db.reports.some((r) => r.status === 'Submitted') && <Link to="/console/reports"><Button size="sm" variant="outline">Review new reports</Button></Link>}
          {pendingClaims > 0 && <Link to="/console/competition"><Button size="sm" variant="outline">Validate {pendingClaims} claims</Button></Link>}
          {pendingUsers > 0 && <Link to="/console/users"><Button size="sm" variant="outline">Verify {pendingUsers} account(s)</Button></Link>}
        </Card>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="p-4">
          <SectionTitle title="Reports by status" icon={BarChart3} />
          <div className="h-56">
            <ResponsiveContainer>
              <BarChart data={byStatus}>
                <CartesianGrid vertical={false} stroke="#e5ede6" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} tickLine={false} axisLine={false} width={24} />
                <Tooltip />
                <Bar dataKey="value" name="Reports" radius={[6, 6, 0, 0]}>{byStatus.map((_, i) => <Cell key={i} fill={STATUS_COLORS[i]} />)}</Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card className="p-4">
          <SectionTitle title="Reports by category" icon={ClipboardList} />
          <div className="h-56">
            <ResponsiveContainer>
              <BarChart data={byCat} layout="vertical" margin={{ left: 10 }}>
                <CartesianGrid horizontal={false} stroke="#e5ede6" />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} width={130} />
                <Tooltip />
                <Bar dataKey="value" name="Reports" fill="#86A789" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="p-4 lg:col-span-2">
          <SectionTitle title={admin ? 'Latest reports' : 'Reports assigned to you'} icon={ClipboardList} action={<Link to="/console/reports" className="text-xs font-semibold text-forest-700">View all</Link>} />
          <div className="divide-y divide-sage-100">
            {reports.slice(0, 6).map((r) => (
              <Link key={r.id} to={`/console/reports/${r.id}`} className="flex items-center gap-3 py-2.5 hover:bg-sage-50">
                <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium text-forest-950">{r.category}</p><p className="text-[11px] text-gray-500">{r.ref} · {purokName(r.purokId)} · {timeAgo(r.createdAt)}</p></div>
                <ReportBadge status={r.status} />
              </Link>
            ))}
            {reports.length === 0 && <p className="py-6 text-center text-sm text-gray-500">No reports.</p>}
          </div>
        </Card>
        <Card className="p-4">
          <SectionTitle title="Upcoming collections" icon={Clock} action={<Link to="/console/schedules" className="text-xs font-semibold text-forest-700">Update status</Link>} />
          <div className="space-y-2">
            {today.length === 0 && <p className="py-6 text-center text-sm text-gray-500">No collections scheduled.</p>}
            {today.map((o) => (
              <div key={o.key} className="rounded-xl bg-sage-50 p-2.5">
                <div className="flex items-center justify-between gap-2"><WasteBadge type={o.schedule.wasteType} /><StatusBadge status={o.status} /></div>
                <p className="mt-1 truncate text-xs font-medium text-forest-950">{o.schedule.title}</p>
                <p className="text-[11px] text-gray-500">{o.start.toLocaleDateString('en-PH', { weekday: 'short' })} {fmtTime(o.schedule.startTime)} · {o.schedule.authority}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {admin && (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {[
            { to: '/console/announcements', label: 'Post announcement', icon: Megaphone },
            { to: '/console/iec', label: 'Publish IEC material', icon: BookOpen },
            { to: '/console/mel', label: 'Open MEL dashboard', icon: BarChart3 },
            { to: '/console/audit', label: 'Review audit log', icon: FileClock },
          ].map((q) => (
            <Link key={q.to} to={q.to} className="flex items-center gap-3 rounded-2xl border border-sage-200 bg-white p-4 text-sm font-semibold text-forest-950 transition hover:border-forest-400 hover:shadow-sm">
              <span className="flex size-9 items-center justify-center rounded-xl bg-forest-900 text-white"><q.icon className="size-4" /></span>{q.label}
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
