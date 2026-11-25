import { lazy, Suspense, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, FileText, Mail, Phone, Save, User } from 'lucide-react'
import { useStore } from '../../lib/store'
import { REPORT_STATUSES, purokName } from '../../lib/constants'
import { clean, fmtDateTime } from '../../lib/utils'
import { Button, Card, EmptyState, Field, Select, Skeleton, Textarea, useConfirm, useToast } from '../../components/ui'
import { ReportBadge } from '../../components/Badges'
import { ReportProgress, ReportTimeline } from '../../components/ReportTimeline'
import type { ReportStatus } from '../../lib/types'

const MapView = lazy(() => import('../../components/MapView'))

export default function AdminReportDetail() {
  const { id } = useParams()
  const { db, user, updateReport } = useStore()
  const toast = useToast()
  const confirm = useConfirm()
  const r = db.reports.find((x) => x.id === id)
  const admin = user?.role === 'admin'
  const [status, setStatus] = useState<ReportStatus>(r?.status ?? 'Submitted')
  const [orgId, setOrgId] = useState(r?.assignedOrgId ?? '')
  const [note, setNote] = useState('')

  if (!r || (!admin && r.assignedOrgId !== user?.stakeholderOrgId)) return <Card><EmptyState icon={FileText} title="Report not found or not assigned to you" action={<Link to="/console/reports"><Button>Back to reports</Button></Link>} /></Card>
  const reporter = db.users.find((u) => u.id === r.reporterId)

  const save = async () => {
    if (status === r.status && orgId === (r.assignedOrgId ?? '') && !note.trim()) return toast('No changes to save.', 'info')
    if (status === 'Resolved' && !note.trim()) return toast('Please add a resolution note.', 'error')
    if (status === 'Resolved' && !(await confirm({ title: 'Mark as resolved?', body: 'The reporter will be notified that this concern has been resolved.', confirmLabel: 'Resolve' }))) return
    try {
      updateReport(r.id, status, clean(note, 500), admin ? orgId : undefined)
      setNote('')
      toast('Report updated. The reporter has been notified.')
    } catch (e) {
      toast((e as Error).message, 'error')
    }
  }

  return (
    <div className="space-y-4">
      <Link to="/console/reports" className="inline-flex items-center gap-1 text-sm font-semibold text-forest-700 hover:underline"><ArrowLeft className="size-4" /> Reports</Link>
      <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
        <div className="space-y-5">
          <Card className="p-5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div><p className="font-mono text-xs font-semibold text-gray-500">{r.ref}</p><h1 className="mt-1 font-display text-xl font-bold text-forest-950">{r.category}</h1></div>
              <ReportBadge status={r.status} />
            </div>
            <div className="mt-5 overflow-x-auto"><ReportProgress status={r.status} /></div>
            <p className="mt-5 text-sm leading-relaxed text-gray-700">{r.description}</p>
            {r.photo && <img src={r.photo} alt="Attachment" className="mt-4 max-h-80 rounded-xl" />}
            <dl className="mt-5 grid gap-3 border-t border-sage-100 pt-4 text-sm sm:grid-cols-3">
              <div><dt className="text-[11px] text-gray-500">Location</dt><dd className="font-medium">{purokName(r.purokId)} — {r.location}</dd></div>
              <div><dt className="text-[11px] text-gray-500">Submitted</dt><dd className="font-medium">{fmtDateTime(r.createdAt)}</dd></div>
              <div><dt className="text-[11px] text-gray-500">Coordinates</dt><dd className="font-medium">{r.lat ? `${r.lat.toFixed(5)}, ${r.lng!.toFixed(5)}` : 'Not pinned'}</dd></div>
            </dl>
            {r.lat && (
              <div className="mt-4 overflow-hidden rounded-xl border border-sage-200">
                <Suspense fallback={<Skeleton className="h-56" />}><MapView incidents={[r]} flyTo={[r.lat, r.lng!]} className="h-56 w-full" /></Suspense>
              </div>
            )}
          </Card>
          <Card className="p-5">
            <h2 className="mb-4 text-sm font-semibold text-forest-950">Status history & administrative actions</h2>
            <ReportTimeline report={r} db={db} showActors />
          </Card>
        </div>
        <div className="space-y-5">
          <Card className="p-5">
            <h2 className="mb-4 text-sm font-semibold text-forest-950">Update report</h2>
            <div className="space-y-4">
              <Field label="Status">{(fid) => <Select id={fid} value={status} onChange={(e) => setStatus(e.target.value as ReportStatus)}>{REPORT_STATUSES.map((s) => <option key={s}>{s}</option>)}</Select>}</Field>
              {admin && <Field label="Assign to stakeholder">{(fid) => <Select id={fid} value={orgId} onChange={(e) => setOrgId(e.target.value)}><option value="">— Unassigned —</option>{db.orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</Select>}</Field>}
              <Field label="Note to reporter / action taken" hint="Visible to the reporter in their timeline.">{(fid) => <Textarea id={fid} value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} placeholder="e.g., Collection team dispatched; area cleared." />}</Field>
              <Button className="w-full" icon={Save} onClick={save}>Save update</Button>
            </div>
          </Card>
          <Card className="p-5">
            <h2 className="mb-3 text-sm font-semibold text-forest-950">Reporter <span className="text-[11px] font-normal text-gray-400">(restricted)</span></h2>
            {reporter ? (
              <ul className="space-y-2 text-sm">
                <li className="flex items-center gap-2"><User className="size-4 text-sage-500" /> {reporter.name}</li>
                {admin && <li className="flex items-center gap-2"><Mail className="size-4 text-sage-500" /> {reporter.email}</li>}
                {admin && reporter.phone && <li className="flex items-center gap-2"><Phone className="size-4 text-sage-500" /> {reporter.phone}</li>}
                {!admin && <li className="text-xs text-gray-500">Contact details are visible to Barangay administrators only.</li>}
              </ul>
            ) : <p className="text-sm text-gray-500">Community member (account removed or anonymised).</p>}
          </Card>
        </div>
      </div>
    </div>
  )
}
