import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Building2, Calendar, FileText, MapPin } from 'lucide-react'
import { useStore } from '../../lib/store'
import { purokName } from '../../lib/constants'
import { fmtDateTime } from '../../lib/utils'
import { Button, Card, EmptyState } from '../../components/ui'
import { ReportBadge } from '../../components/Badges'
import { ReportProgress, ReportTimeline } from '../../components/ReportTimeline'

export default function ReportDetail() {
  const { id } = useParams()
  const { db, user } = useStore()
  const r = db.reports.find((x) => x.id === id)
  // Residents may only view their own reports.
  if (!r || (r.reporterId !== user?.id && user?.role !== 'admin')) {
    return <Card><EmptyState icon={FileText} title="Report not found" body="This report does not exist or you do not have access." action={<Link to="/reports"><Button>My reports</Button></Link>} /></Card>
  }
  const org = db.orgs.find((o) => o.id === r.assignedOrgId)
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Link to="/reports" className="inline-flex items-center gap-1 text-sm font-semibold text-forest-700 hover:underline"><ArrowLeft className="size-4" /> My reports</Link>
      <Card className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="font-mono text-xs font-semibold text-gray-500">{r.ref}</p>
            <h1 className="mt-1 font-display text-xl font-bold text-forest-950">{r.category}</h1>
          </div>
          <ReportBadge status={r.status} />
        </div>
        <div className="mt-5 overflow-x-auto pb-1"><ReportProgress status={r.status} /></div>
        <p className="mt-5 text-sm leading-relaxed text-gray-700">{r.description}</p>
        {r.photo && <img src={r.photo} alt="Report attachment" className="mt-4 max-h-72 rounded-xl object-cover" />}
        <dl className="mt-5 grid gap-3 border-t border-sage-100 pt-4 text-sm sm:grid-cols-3">
          <div className="flex gap-2"><MapPin className="mt-0.5 size-4 text-sage-500" /><div><dt className="text-[11px] text-gray-500">Location</dt><dd className="font-medium text-forest-950">{purokName(r.purokId)} — {r.location}</dd></div></div>
          <div className="flex gap-2"><Calendar className="mt-0.5 size-4 text-sage-500" /><div><dt className="text-[11px] text-gray-500">Submitted</dt><dd className="font-medium text-forest-950">{fmtDateTime(r.createdAt)}</dd></div></div>
          <div className="flex gap-2"><Building2 className="mt-0.5 size-4 text-sage-500" /><div><dt className="text-[11px] text-gray-500">Assigned to</dt><dd className="font-medium text-forest-950">{org?.name ?? 'Pending assignment'}</dd></div></div>
        </dl>
      </Card>
      <Card className="p-5">
        <h2 className="mb-4 text-sm font-semibold text-forest-950">Status timeline</h2>
        <ReportTimeline report={r} db={db} />
      </Card>
    </div>
  )
}
