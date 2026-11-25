import { useState } from 'react'
import { FileClock, Send } from 'lucide-react'
import { useStore } from '../../lib/store'
import { clean, fmtDateTime } from '../../lib/utils'
import { Badge, Button, Card, EmptyState, Field, Input, PageHeader, Select, Textarea, useToast } from '../../components/ui'

export default function AdminUpdates() {
  const { db, user, postUpdate } = useStore()
  const toast = useToast()
  const [f, setF] = useState({ title: '', body: '' })
  const [org, setOrg] = useState('all')
  const list = db.updates.filter((u) => org === 'all' || u.orgId === org)

  const submit = () => {
    if (clean(f.title).length < 4) return toast('Enter a title.', 'error')
    if (clean(f.body).length < 10) return toast('Describe the update (10+ characters).', 'error')
    postUpdate(clean(f.title, 120), clean(f.body, 2000))
    setF({ title: '', body: '' })
    toast('Implementation update posted.')
  }

  return (
    <div>
      <PageHeader title="Implementation Updates" icon={FileClock} subtitle="Stakeholders share progress on their assigned responsibilities." />
      <div className="grid gap-5 lg:grid-cols-[400px_1fr]">
        <Card className="h-fit space-y-4 p-5">
          <p className="text-sm font-semibold text-forest-950">Post an update as <span className="text-forest-700">{db.orgs.find((o) => o.id === user?.stakeholderOrgId)?.name ?? 'Barangay'}</span></p>
          <Field label="Title">{(id) => <Input id={id} value={f.title} maxLength={120} onChange={(e) => setF({ ...f, title: e.target.value })} />}</Field>
          <Field label="Details">{(id) => <Textarea id={id} value={f.body} maxLength={2000} onChange={(e) => setF({ ...f, body: e.target.value })} className="min-h-32" />}</Field>
          <Button className="w-full" icon={Send} onClick={submit}>Post update</Button>
        </Card>
        <div className="space-y-3">
          <Select value={org} onChange={(e) => setOrg(e.target.value)} className="h-10 w-auto" aria-label="Filter by organization"><option value="all">All organizations</option>{db.orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</Select>
          {list.length === 0 && <Card><EmptyState icon={FileClock} title="No updates yet" /></Card>}
          {list.map((u) => (
            <Card key={u.id} className="p-4">
              <div className="flex flex-wrap items-center gap-2"><Badge>{db.orgs.find((o) => o.id === u.orgId)?.name.replace(/\(.*\)/, '') ?? 'Organization'}</Badge><span className="text-[11px] text-gray-500">{fmtDateTime(u.createdAt)} · {db.users.find((x) => x.id === u.authorId)?.name ?? 'Staff'}</span></div>
              <p className="mt-1.5 font-semibold text-forest-950">{u.title}</p>
              <p className="mt-1 whitespace-pre-line text-sm text-gray-600">{u.body}</p>
            </Card>
          ))}
        </div>
      </div>
    </div>
  )
}
