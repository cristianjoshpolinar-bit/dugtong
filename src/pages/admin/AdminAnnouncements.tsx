import { useState } from 'react'
import { Megaphone, Send, Trash2 } from 'lucide-react'
import { useStore } from '../../lib/store'
import { purokName } from '../../lib/constants'
import { clean, timeAgo } from '../../lib/utils'
import { Badge, Button, Card, EmptyState, Field, Input, PageHeader, Segmented, Textarea, useConfirm, useToast, cx } from '../../components/ui'

export default function AdminAnnouncements() {
  const { db, publishAnnouncement, deleteAnnouncement } = useStore()
  const toast = useToast()
  const confirm = useConfirm()
  const [f, setF] = useState({ title: '', body: '', priority: 'normal' as 'normal' | 'important', scope: 'all' as 'all' | 'select', puroks: [] as number[] })
  const [err, setErr] = useState('')

  const submit = async () => {
    if (clean(f.title).length < 5) return setErr('Title must be at least 5 characters.')
    if (clean(f.body).length < 10) return setErr('Message must be at least 10 characters.')
    if (f.scope === 'select' && !f.puroks.length) return setErr('Select at least one purok.')
    const audience = f.scope === 'all' ? 'all residents' : `${f.puroks.length} area(s)`
    if (!(await confirm({ title: 'Publish announcement?', body: `This will be shown on the home screen and sent as a notification to ${audience}.`, confirmLabel: 'Publish' }))) return
    publishAnnouncement({ title: clean(f.title, 120), body: clean(f.body, 1000), priority: f.priority, puroks: f.scope === 'all' ? 'all' : f.puroks })
    setF({ title: '', body: '', priority: 'normal', scope: 'all', puroks: [] })
    setErr('')
    toast('Announcement published and notifications sent.')
  }

  return (
    <div>
      <PageHeader title="Announcements" icon={Megaphone} subtitle="Publish barangay announcements to residents' home screens and notifications." />
      <div className="grid gap-5 lg:grid-cols-[420px_1fr]">
        <Card className="h-fit space-y-4 p-5">
          <p className="text-sm font-semibold text-forest-950">New announcement</p>
          {err && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-700">{err}</p>}
          <Field label="Title" required>{(id) => <Input id={id} value={f.title} maxLength={120} onChange={(e) => setF({ ...f, title: e.target.value })} />}</Field>
          <Field label="Message" required hint={`${f.body.length}/1000`}>{(id) => <Textarea id={id} value={f.body} maxLength={1000} onChange={(e) => setF({ ...f, body: e.target.value })} className="min-h-32" />}</Field>
          <div className="flex flex-wrap items-center gap-3">
            <Segmented value={f.priority} onChange={(v) => setF({ ...f, priority: v })} options={[{ value: 'normal', label: 'Normal' }, { value: 'important', label: 'Important' }]} />
            <Segmented value={f.scope} onChange={(v) => setF({ ...f, scope: v })} options={[{ value: 'all', label: 'All areas' }, { value: 'select', label: 'Select areas' }]} />
          </div>
          {f.scope === 'select' && (
            <div className="grid grid-cols-6 gap-1.5">
              <button onClick={() => setF({ ...f, puroks: f.puroks.includes(0) ? f.puroks.filter((x) => x !== 0) : [...f.puroks, 0] })} className={cx('col-span-2 rounded-lg py-1.5 text-xs font-semibold', f.puroks.includes(0) ? 'bg-gold-500' : 'bg-sage-100')}>Market</button>
              {db.puroks.map((p) => <button key={p.id} onClick={() => setF({ ...f, puroks: f.puroks.includes(p.id) ? f.puroks.filter((x) => x !== p.id) : [...f.puroks, p.id] })} className={cx('rounded-lg py-1.5 text-xs font-semibold', f.puroks.includes(p.id) ? 'bg-forest-900 text-white' : 'bg-sage-100')}>P{p.id}</button>)}
            </div>
          )}
          <Button className="w-full" icon={Send} onClick={submit}>Publish</Button>
        </Card>
        <div className="space-y-3">
          {db.announcements.length === 0 && <Card><EmptyState icon={Megaphone} title="No announcements yet" /></Card>}
          {db.announcements.map((a) => (
            <Card key={a.id} className="p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    {a.priority === 'important' && <Badge className="bg-amber-500 text-white">Important</Badge>}
                    <span className="text-[11px] text-gray-500">{timeAgo(a.publishedAt)} · {a.puroks === 'all' ? 'All areas' : a.puroks.map((p) => purokName(p)).join(', ')}</span>
                  </div>
                  <p className="mt-1 font-semibold text-forest-950">{a.title}</p>
                  <p className="mt-1 text-sm text-gray-600">{a.body}</p>
                </div>
                <button aria-label="Delete" onClick={async () => { if (await confirm({ title: 'Delete announcement?', confirmLabel: 'Delete', danger: true })) { deleteAnnouncement(a.id); toast('Announcement deleted.') } }} className="rounded-lg p-2 text-red-600 hover:bg-red-50"><Trash2 className="size-4" /></button>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  )
}
