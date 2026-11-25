import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ClipboardList, Download, Search } from 'lucide-react'
import { useStore } from '../../lib/store'
import { REPORT_CATEGORIES, REPORT_STATUSES, purokName } from '../../lib/constants'
import { downloadCSV, fmtDateTime, timeAgo } from '../../lib/utils'
import { Button, Card, Input, PageHeader, Select, Table, Tabs, useToast } from '../../components/ui'
import { ReportBadge } from '../../components/Badges'

export default function AdminReports() {
  const { db, user } = useStore()
  const nav = useNavigate()
  const toast = useToast()
  const admin = user?.role === 'admin'
  const base = admin ? db.reports : db.reports.filter((r) => r.assignedOrgId === user?.stakeholderOrgId)
  const [status, setStatus] = useState<string>('all')
  const [cat, setCat] = useState('all')
  const [purok, setPurok] = useState('all')
  const [org, setOrg] = useState('all')
  const [q, setQ] = useState('')

  const list = useMemo(() => base.filter((r) =>
    (status === 'all' || r.status === status) && (cat === 'all' || r.category === cat) && (purok === 'all' || String(r.purokId) === purok) &&
    (org === 'all' || (org === 'none' ? !r.assignedOrgId : r.assignedOrgId === org)) &&
    (!q.trim() || `${r.ref} ${r.description} ${r.location}`.toLowerCase().includes(q.trim().toLowerCase())),
  ), [base, status, cat, purok, org, q])

  const exportCsv = () => {
    if (!list.length) return toast('Nothing to export.', 'warning')
    downloadCSV('dugtong-reports.csv', list.map((r) => ({ ref: r.ref, category: r.category, status: r.status, purok: purokName(r.purokId), location: r.location, assigned_to: db.orgs.find((o) => o.id === r.assignedOrgId)?.name ?? '', submitted: fmtDateTime(r.createdAt), last_update: fmtDateTime(r.history[r.history.length - 1].at), description: r.description })))
    toast('Reports exported.')
  }

  return (
    <div>
      <PageHeader title={admin ? 'Report Management' : 'Assigned Reports'} icon={ClipboardList} subtitle={admin ? 'Review, assign, and resolve community reports.' : 'Reports assigned to your organization.'} actions={<Button variant="outline" size="sm" icon={Download} onClick={exportCsv}>Export CSV</Button>} />
      <Tabs value={status} onChange={setStatus} tabs={[{ value: 'all', label: 'All', count: base.length }, ...REPORT_STATUSES.map((s) => ({ value: s, label: s, count: base.filter((r) => r.status === s).length }))]} />
      <Card className="mb-4 grid gap-2 p-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative"><Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" /><Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search ref, text, location…" className="h-10 pl-9" aria-label="Search reports" /></div>
        <Select value={cat} onChange={(e) => setCat(e.target.value)} className="h-10" aria-label="Category"><option value="all">All categories</option>{REPORT_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</Select>
        <Select value={purok} onChange={(e) => setPurok(e.target.value)} className="h-10" aria-label="Purok"><option value="all">All puroks</option><option value="0">Public Market</option>{db.puroks.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select>
        {admin && <Select value={org} onChange={(e) => setOrg(e.target.value)} className="h-10" aria-label="Assigned stakeholder"><option value="all">Any assignment</option><option value="none">Unassigned</option>{db.orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</Select>}
      </Card>
      <Card>
        <Table head={['Reference', 'Category', 'Purok / location', 'Assigned', 'Submitted', 'Status']} empty={list.length === 0}>
          {list.map((r) => (
            <tr key={r.id} onClick={() => nav(`/console/reports/${r.id}`)} className="cursor-pointer transition hover:bg-sage-50" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && nav(`/console/reports/${r.id}`)}>
              <td className="whitespace-nowrap px-3 py-3 font-mono text-xs font-semibold text-forest-900">{r.ref}</td>
              <td className="px-3 py-3 font-medium text-forest-950">{r.category}</td>
              <td className="px-3 py-3 text-gray-600"><span className="block">{purokName(r.purokId)}</span><span className="block text-[11px] text-gray-400">{r.location}</span></td>
              <td className="px-3 py-3 text-xs text-gray-600">{db.orgs.find((o) => o.id === r.assignedOrgId)?.name.replace(/\(.*\)/, '') ?? <span className="text-amber-700">Unassigned</span>}</td>
              <td className="whitespace-nowrap px-3 py-3 text-xs text-gray-500">{timeAgo(r.createdAt)}</td>
              <td className="px-3 py-3"><ReportBadge status={r.status} /></td>
            </tr>
          ))}
        </Table>
      </Card>
    </div>
  )
}
