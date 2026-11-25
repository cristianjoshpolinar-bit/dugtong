import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight, FileText, Plus } from 'lucide-react'
import { useStore } from '../../lib/store'
import { purokName } from '../../lib/constants'
import { timeAgo } from '../../lib/utils'
import { Button, Card, EmptyState, PageHeader, Tabs } from '../../components/ui'
import { ReportBadge } from '../../components/Badges'

export default function MyReports() {
  const { db, user } = useStore()
  const [tab, setTab] = useState<'open' | 'resolved'>('open')
  const mine = db.reports.filter((r) => r.reporterId === user?.id)
  const list = mine.filter((r) => (tab === 'open' ? r.status !== 'Resolved' : r.status === 'Resolved'))
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="My Reports" icon={FileText} subtitle="Track the status of concerns you submitted." actions={<Link to="/report"><Button size="sm" icon={Plus}>New report</Button></Link>} />
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'open', label: 'Open', count: mine.filter((r) => r.status !== 'Resolved').length }, { value: 'resolved', label: 'Resolved', count: mine.filter((r) => r.status === 'Resolved').length }]} />
      {list.length === 0 ? (
        <Card><EmptyState icon={FileText} title={tab === 'open' ? 'No open reports' : 'No resolved reports yet'} body="When you report a waste concern, you can follow its progress here." action={<Link to="/report"><Button>Report a concern</Button></Link>} /></Card>
      ) : (
        <Card className="divide-y divide-sage-100">
          {list.map((r) => (
            <Link key={r.id} to={`/reports/${r.id}`} className="flex items-center gap-3 px-4 py-3.5 transition hover:bg-sage-50">
              {r.photo ? <img src={r.photo} alt="" className="size-12 shrink-0 rounded-lg object-cover" /> : <span className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-sage-100 text-sage-500"><FileText className="size-5" /></span>}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-forest-950">{r.category}</p>
                <p className="truncate text-xs text-gray-500">{r.ref} · {purokName(r.purokId)} · {timeAgo(r.createdAt)}</p>
              </div>
              <ReportBadge status={r.status} />
              <ChevronRight className="size-4 text-gray-300" />
            </Link>
          ))}
        </Card>
      )}
    </div>
  )
}
