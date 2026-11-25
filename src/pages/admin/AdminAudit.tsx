import { useState } from 'react'
import { Download, FileClock, Search } from 'lucide-react'
import { useStore } from '../../lib/store'
import { downloadCSV, fmtDateTime } from '../../lib/utils'
import { Button, Card, Input, PageHeader, Select, Table, useToast } from '../../components/ui'

export default function AdminAudit() {
  const { db } = useStore()
  const toast = useToast()
  const [q, setQ] = useState('')
  const [actor, setActor] = useState('all')
  const name = (id: string) => db.users.find((u) => u.id === id)?.name ?? (id === 'system' ? 'System' : 'Removed user')
  const actors = [...new Set(db.audit.map((a) => a.actorId))]
  const list = db.audit.filter((a) => (actor === 'all' || a.actorId === actor) && (!q.trim() || `${a.action} ${a.target} ${a.details ?? ''}`.toLowerCase().includes(q.trim().toLowerCase())))

  return (
    <div>
      <PageHeader title="Audit Log" icon={FileClock} subtitle="Every administrative action is recorded for accountability." actions={<Button variant="outline" size="sm" icon={Download} onClick={() => { downloadCSV('dugtong-audit-log.csv', list.map((a) => ({ timestamp: fmtDateTime(a.at), actor: name(a.actorId), action: a.action, target: a.target, details: a.details ?? '' }))); toast('Audit log exported.') }}>Export CSV</Button>} />
      <Card>
        <div className="flex flex-wrap gap-2 border-b border-sage-100 p-3">
          <div className="relative min-w-56 flex-1"><Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" /><Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search actions…" className="h-10 pl-9" aria-label="Search audit log" /></div>
          <Select value={actor} onChange={(e) => setActor(e.target.value)} className="h-10 w-auto" aria-label="Actor"><option value="all">All actors</option>{actors.map((a) => <option key={a} value={a}>{name(a)}</option>)}</Select>
        </div>
        <Table head={['Timestamp', 'Actor', 'Action', 'Target', 'Details']} empty={list.length === 0}>
          {list.slice(0, 500).map((a) => (
            <tr key={a.id}>
              <td className="whitespace-nowrap px-3 py-2.5 text-xs text-gray-500">{fmtDateTime(a.at)}</td>
              <td className="px-3 py-2.5 text-sm font-medium">{name(a.actorId)}</td>
              <td className="px-3 py-2.5 text-sm">{a.action}</td>
              <td className="px-3 py-2.5 text-sm text-gray-600">{a.target}</td>
              <td className="px-3 py-2.5 text-xs text-gray-500">{a.details}</td>
            </tr>
          ))}
        </Table>
      </Card>
    </div>
  )
}
