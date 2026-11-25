import { Check, Circle } from 'lucide-react'
import type { CommunityReport, DB } from '../lib/types'
import { REPORT_STATUSES } from '../lib/constants'
import { fmtDateTime } from '../lib/utils'
import { cx } from './ui'

export function ReportProgress({ status }: { status: CommunityReport['status'] }) {
  const idx = REPORT_STATUSES.indexOf(status)
  return (
    <div className="flex items-center">
      {REPORT_STATUSES.map((s, i) => (
        <div key={s} className="flex flex-1 items-center last:flex-none">
          <div className="flex flex-col items-center gap-1">
            <span className={cx('flex size-7 items-center justify-center rounded-full text-xs font-bold', i <= idx ? 'bg-forest-800 text-white' : 'bg-sage-100 text-sage-500')}>{i < idx || status === 'Resolved' ? <Check className="size-4" /> : i + 1}</span>
            <span className={cx('w-16 text-center text-[10px] font-semibold leading-tight', i <= idx ? 'text-forest-900' : 'text-gray-400')}>{s}</span>
          </div>
          {i < REPORT_STATUSES.length - 1 && <span className={cx('mx-1 mb-4 h-0.5 flex-1 rounded', i < idx ? 'bg-forest-800' : 'bg-sage-200')} />}
        </div>
      ))}
    </div>
  )
}

export function ReportTimeline({ report, db, showActors }: { report: CommunityReport; db: DB; showActors?: boolean }) {
  const name = (id: string) => (id === 'system' ? 'System' : id === report.reporterId ? 'Reporter' : showActors ? db.users.find((u) => u.id === id)?.name ?? 'Staff' : 'Barangay / Stakeholder staff')
  return (
    <ol className="relative space-y-5 border-l-2 border-sage-200 pl-6">
      {[...report.history].reverse().map((h, i) => (
        <li key={i} className="relative">
          <span className={cx('absolute -left-[33px] flex size-5 items-center justify-center rounded-full ring-4 ring-white', i === 0 ? 'bg-forest-800 text-white' : 'bg-sage-200 text-sage-600')}>
            {i === 0 ? <Check className="size-3" /> : <Circle className="size-2 fill-current" />}
          </span>
          <p className="text-sm font-semibold text-forest-950">{h.status}</p>
          <p className="text-sm text-gray-600">{h.note}</p>
          <p className="mt-0.5 text-[11px] text-gray-400">{fmtDateTime(h.at)} · {name(h.byId)}</p>
        </li>
      ))}
    </ol>
  )
}
