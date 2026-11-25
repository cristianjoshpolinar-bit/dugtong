import { useState } from 'react'
import { CalendarCog, Pencil, Plus, Trash2 } from 'lucide-react'
import { useStore } from '../../lib/store'
import { COLLECTION_STATUSES, DAY_SHORT, WASTE } from '../../lib/constants'
import { addDays, clean, fmtTime, occurrencesBetween, uid, type Occurrence } from '../../lib/utils'
import { Badge, Button, Card, Field, Input, Modal, PageHeader, Select, Table, Tabs, Toggle, useConfirm, useToast, cx } from '../../components/ui'
import { StatusBadge, WasteBadge } from '../../components/Badges'
import type { CollectionSchedule, CollectionStatus, WasteType } from '../../lib/types'

const blank = (): CollectionSchedule => ({ id: uid('sch'), title: '', puroks: [], wasteType: 'biodegradable', daysOfWeek: [], startTime: '06:00', endTime: '09:00', authority: 'Barangay Mintal', audience: 'household', published: true })

export default function AdminSchedules() {
  const { db, user, upsertSchedule, deleteSchedule, setOccurrenceStatus } = useStore()
  const toast = useToast()
  const confirm = useConfirm()
  const admin = user?.role === 'admin'
  const [tab, setTab] = useState<'status' | 'schedules'>('status')
  const [edit, setEdit] = useState<CollectionSchedule | null>(null)
  const [occEdit, setOccEdit] = useState<{ o: Occurrence; status: CollectionStatus; note: string } | null>(null)
  const [err, setErr] = useState('')
  const [days, setDays] = useState(7)

  const visible = admin ? db.schedules : db.schedules.filter((s) => (user?.stakeholderOrgId === 'org_cenro' ? s.authority === 'CENRO Davao City' : true))
  const occ = occurrencesBetween(visible, db.events, addDays(new Date(), -1), addDays(new Date(), days)).filter((o) => o.end > addDays(new Date(), -1))

  const save = () => {
    if (!edit) return
    if (clean(edit.title).length < 3) return setErr('Enter a title.')
    if (!edit.puroks.length) return setErr('Select at least one purok or the market.')
    if (!edit.daysOfWeek.length) return setErr('Select at least one collection day.')
    if (edit.endTime <= edit.startTime) return setErr('End time must be after start time.')
    upsertSchedule({ ...edit, title: clean(edit.title, 80), audience: edit.puroks.includes(0) ? 'market' : 'household' })
    toast(edit.published ? 'Schedule saved and published. Affected residents were notified.' : 'Schedule saved as draft.')
    setEdit(null)
  }
  const togglePurok = (id: number) => edit && setEdit({ ...edit, puroks: edit.puroks.includes(id) ? edit.puroks.filter((x) => x !== id) : [...edit.puroks, id].sort((a, b) => a - b) })

  return (
    <div>
      <PageHeader title={admin ? 'Collection Schedules' : 'Collection Status Updates'} icon={CalendarCog} subtitle="Update the status of upcoming collections and manage recurring schedules." actions={admin && <Button size="sm" icon={Plus} onClick={() => { setErr(''); setEdit(blank()) }}>New schedule</Button>} />
      {admin && <Tabs value={tab} onChange={setTab} tabs={[{ value: 'status', label: 'Upcoming collections' }, { value: 'schedules', label: 'Recurring schedules', count: db.schedules.length }]} />}

      {tab === 'status' && (
        <Card>
          <div className="flex items-center justify-between border-b border-sage-100 px-4 py-3">
            <p className="text-sm text-gray-600">Residents in affected puroks are notified when a collection is marked Delayed or Cancelled.</p>
            <Select value={days} onChange={(e) => setDays(Number(e.target.value))} className="h-9 w-auto text-xs" aria-label="Range"><option value={3}>Next 3 days</option><option value={7}>Next 7 days</option><option value={14}>Next 14 days</option></Select>
          </div>
          <Table head={['Date & time', 'Collection', 'Authority', 'Status', '']} empty={occ.length === 0}>
            {occ.map((o) => (
              <tr key={o.key}>
                <td className="whitespace-nowrap px-3 py-3 text-xs"><b className="text-forest-950">{o.start.toLocaleDateString('en-PH', { weekday: 'short', month: 'short', day: 'numeric' })}</b><br /><span className="text-gray-500">{fmtTime(o.schedule.startTime)}–{fmtTime(o.schedule.endTime)}</span></td>
                <td className="px-3 py-3"><WasteBadge type={o.schedule.wasteType} /><p className="mt-1 text-sm font-medium text-forest-950">{o.schedule.title}</p>{o.note && <p className="text-[11px] text-amber-700">{o.note}</p>}</td>
                <td className="px-3 py-3 text-xs text-gray-600">{o.schedule.authority}</td>
                <td className="px-3 py-3"><StatusBadge status={o.status} /></td>
                <td className="px-3 py-3 text-right"><Button size="sm" variant="secondary" onClick={() => setOccEdit({ o, status: o.status, note: o.note ?? '' })}>Update</Button></td>
              </tr>
            ))}
          </Table>
        </Card>
      )}

      {tab === 'schedules' && admin && (
        <Card>
          <Table head={['Schedule', 'Days & time', 'Coverage', 'Authority', 'Status', '']}>
            {db.schedules.map((s) => (
              <tr key={s.id}>
                <td className="px-3 py-3"><WasteBadge type={s.wasteType} /><p className="mt-1 font-medium text-forest-950">{s.title}</p></td>
                <td className="px-3 py-3 text-xs text-gray-600">{s.daysOfWeek.map((d) => DAY_SHORT[d]).join(', ')}<br />{fmtTime(s.startTime)}–{fmtTime(s.endTime)}</td>
                <td className="px-3 py-3 text-xs text-gray-600">{s.puroks.includes(0) ? 'Public Market' : s.puroks.length === 24 ? 'All puroks' : `Puroks ${s.puroks[0]}–${s.puroks[s.puroks.length - 1]}${s.puroks.length !== s.puroks[s.puroks.length - 1] - s.puroks[0] + 1 ? ' (partial)' : ''}`}</td>
                <td className="px-3 py-3 text-xs text-gray-600">{s.authority}</td>
                <td className="px-3 py-3">{s.published ? <Badge className="bg-green-100 text-green-800">Published</Badge> : <Badge className="bg-gray-100 text-gray-600">Draft</Badge>}</td>
                <td className="whitespace-nowrap px-3 py-3 text-right">
                  <button aria-label="Edit" onClick={() => { setErr(''); setEdit(structuredClone(s)) }} className="rounded-lg p-2 text-forest-800 hover:bg-sage-100"><Pencil className="size-4" /></button>
                  <button aria-label="Delete" onClick={async () => { if (await confirm({ title: `Delete "${s.title}"?`, body: 'This removes the recurring schedule and its status overrides.', confirmLabel: 'Delete', danger: true })) { deleteSchedule(s.id); toast('Schedule deleted.') } }} className="rounded-lg p-2 text-red-600 hover:bg-red-50"><Trash2 className="size-4" /></button>
                </td>
              </tr>
            ))}
          </Table>
        </Card>
      )}

      <Modal open={!!occEdit} onClose={() => setOccEdit(null)} title="Update collection status" footer={<><Button variant="ghost" onClick={() => setOccEdit(null)}>Cancel</Button><Button onClick={() => { setOccurrenceStatus(occEdit!.o.schedule.id, occEdit!.o.date, occEdit!.status, clean(occEdit!.note, 200) || undefined); toast(`Status set to ${occEdit!.status}.`); setOccEdit(null) }}>Publish update</Button></>}>
        {occEdit && (
          <div className="space-y-4">
            <p className="text-sm text-gray-600"><b className="text-forest-950">{occEdit.o.schedule.title}</b><br />{occEdit.o.start.toLocaleDateString('en-PH', { weekday: 'long', month: 'long', day: 'numeric' })}</p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {COLLECTION_STATUSES.map((s) => <button key={s} onClick={() => setOccEdit({ ...occEdit, status: s })} className={cx('rounded-xl border-2 px-3 py-2 text-xs font-semibold', occEdit.status === s ? 'border-forest-800 bg-forest-50' : 'border-sage-200')}>{s}</button>)}
            </div>
            <Field label="Note for residents" hint="e.g., new time or reason for delay">{(id) => <Input id={id} value={occEdit.note} maxLength={200} onChange={(e) => setOccEdit({ ...occEdit, note: e.target.value })} />}</Field>
          </div>
        )}
      </Modal>

      <Modal wide open={!!edit} onClose={() => setEdit(null)} title={db.schedules.some((s) => s.id === edit?.id) ? 'Edit schedule' : 'New schedule'} footer={<><Button variant="ghost" onClick={() => setEdit(null)}>Cancel</Button><Button onClick={save}>{edit?.published ? 'Save & publish' : 'Save draft'}</Button></>}>
        {edit && (
          <div className="space-y-4">
            {err && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-700">{err}</p>}
            <Field label="Title" required>{(id) => <Input id={id} value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value })} placeholder="e.g., Biodegradable — Puroks 1–8" />}</Field>
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Waste type">{(id) => <Select id={id} value={edit.wasteType} onChange={(e) => setEdit({ ...edit, wasteType: e.target.value as WasteType })}>{(Object.keys(WASTE) as WasteType[]).map((w) => <option key={w} value={w}>{WASTE[w].en}</option>)}</Select>}</Field>
              <Field label="Start">{(id) => <Input id={id} type="time" value={edit.startTime} onChange={(e) => setEdit({ ...edit, startTime: e.target.value })} />}</Field>
              <Field label="End">{(id) => <Input id={id} type="time" value={edit.endTime} onChange={(e) => setEdit({ ...edit, endTime: e.target.value })} />}</Field>
            </div>
            <Field label="Collection authority">{(id) => <Select id={id} value={edit.authority} onChange={(e) => setEdit({ ...edit, authority: e.target.value as CollectionSchedule['authority'] })}><option>Barangay Mintal</option><option>CENRO Davao City</option></Select>}</Field>
            <div>
              <p className="mb-1.5 text-[13px] font-medium text-gray-700">Collection days</p>
              <div className="flex flex-wrap gap-1.5">{DAY_SHORT.map((d, i) => <button key={d} onClick={() => setEdit({ ...edit, daysOfWeek: edit.daysOfWeek.includes(i) ? edit.daysOfWeek.filter((x) => x !== i) : [...edit.daysOfWeek, i].sort() })} className={cx('w-12 rounded-lg py-1.5 text-xs font-semibold', edit.daysOfWeek.includes(i) ? 'bg-forest-900 text-white' : 'bg-sage-100 text-forest-900')}>{d}</button>)}</div>
            </div>
            <div>
              <div className="mb-1.5 flex items-center justify-between"><p className="text-[13px] font-medium text-gray-700">Coverage</p><div className="flex gap-2 text-xs"><button className="font-semibold text-forest-700" onClick={() => setEdit({ ...edit, puroks: Array.from({ length: 24 }, (_, i) => i + 1) })}>All puroks</button><button className="font-semibold text-gray-500" onClick={() => setEdit({ ...edit, puroks: [] })}>Clear</button></div></div>
              <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-8">
                <button onClick={() => togglePurok(0)} className={cx('col-span-2 rounded-lg py-1.5 text-xs font-semibold', edit.puroks.includes(0) ? 'bg-gold-500 text-forest-950' : 'bg-sage-100 text-forest-900')}>Market</button>
                {db.puroks.map((p) => <button key={p.id} onClick={() => togglePurok(p.id)} className={cx('rounded-lg py-1.5 text-xs font-semibold', edit.puroks.includes(p.id) ? 'bg-forest-900 text-white' : 'bg-sage-100 text-forest-900')}>P{p.id}</button>)}
              </div>
            </div>
            <Field label="Notes (optional)">{(id) => <Input id={id} value={edit.notes ?? ''} onChange={(e) => setEdit({ ...edit, notes: e.target.value })} />}</Field>
            <Toggle checked={edit.published} onChange={(v) => setEdit({ ...edit, published: v })} label="Published" description="Published schedules are visible to residents and trigger a notification." />
          </div>
        )}
      </Modal>
    </div>
  )
}
