import { useMemo, useRef, useState } from 'react'
import { BadgeCheck, Camera, ClipboardCheck, Download, IdCard, ImageOff, Search, UserPlus } from 'lucide-react'
import { useStore } from '../../lib/store'
import { purokName } from '../../lib/constants'
import { cardStatus, clean, compressImage, downloadCSV, fmtDate, monthKey, monthLabel, passesTwoConsecutive, pendingOrientations, prevMonthKey, type CardStatus } from '../../lib/utils'
import { Badge, Button, Card, Field, Input, Modal, PageHeader, Segmented, Select, Stat, Table, Textarea, useToast, cx } from '../../components/ui'
import type { RentalProperty } from '../../lib/types'

const STATUS: Record<CardStatus, { label: string; cls: string }> = {
  updated: { label: 'Updated', cls: 'bg-green-100 text-green-800' },
  due: { label: 'Due', cls: 'bg-amber-100 text-amber-800' },
  overdue: { label: 'Overdue', cls: 'bg-red-100 text-red-700' },
}

// Barangay monitoring of rental-property digital waste cards (M&E R1.2 / A6.2).
export default function AdminWasteCards() {
  const { db, inspectProperty } = useStore()
  const toast = useToast()
  const [q, setQ] = useState('')
  const [stay, setStay] = useState<'all' | 'long' | 'short'>('all')
  const [statusF, setStatusF] = useState('all')
  const [view, setView] = useState<RentalProperty | null>(null)
  const [insp, setInsp] = useState<{ month: string; result: 'pass' | 'fail'; notes: string; photo?: string } | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const cur = monthKey()

  const all = db.properties
  const list = useMemo(() => all.filter((p) => (stay === 'all' || p.stayType === stay) && (statusF === 'all' || (statusF === 'compliant' ? passesTwoConsecutive(p) : cardStatus(p) === statusF)) && (!q.trim() || p.name.toLowerCase().includes(q.trim().toLowerCase()))), [all, stay, statusF, q])
  const owner = (p: RentalProperty) => db.users.find((u) => u.id === p.ownerId)?.name ?? p.ownerName ?? '—'

  const pct = (n: number, d: number) => (d ? Math.round((n / d) * 100) : 0)
  const groups = (['long', 'short'] as const).map((t) => {
    const ps = all.filter((p) => p.stayType === t)
    return { t, n: ps.length, compliant: pct(ps.filter(passesTwoConsecutive).length, ps.length) }
  })
  const recentOrient = all.flatMap((p) => p.orientations)
  const oriented = pct(recentOrient.filter((o) => o.orientedAt).length, recentOrient.length)

  const exportCsv = () => {
    downloadCSV(`waste-cards-${cur}.csv`, list.map((p) => ({
      property: p.name, owner: owner(p), purok: purokName(p.purokId), stay_type: p.stayType, units: p.units, card_status: STATUS[cardStatus(p)].label,
      last_card_month: p.card[p.card.length - 1]?.month ?? '', passes_2_consecutive: passesTwoConsecutive(p) ? 'Yes' : 'No',
      last_inspection: [...p.inspections].sort((a, b) => b.month.localeCompare(a.month))[0]?.result ?? 'none', renters_logged: p.orientations.length, renters_pending_orientation: pendingOrientations(p).length,
    })))
    toast('Waste card report exported.')
  }

  const saveInspection = () => {
    if (!view || !insp) return
    if (insp.result === 'fail' && clean(insp.notes).length < 5) return toast('Add a note explaining what failed.', 'error')
    inspectProperty(view.id, { month: insp.month, result: insp.result, notes: clean(insp.notes, 300), photo: insp.photo })
    toast(`Inspection recorded for ${view.name}. The owner was notified.`)
    setInsp(null)
    setView(null)
  }

  return (
    <div>
      <PageHeader title="Rental Waste Cards" icon={IdCard} subtitle="Monitor landlords’ digital waste cards and record monthly property inspections." actions={<Button variant="outline" size="sm" icon={Download} onClick={exportCsv}>Export CSV</Button>} />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Cards updated this month" value={`${pct(all.filter((p) => cardStatus(p) === 'updated').length, all.length)}%`} icon={IdCard} sub={`${all.length} registered properties`} />
        <Stat label="Passing 2 consecutive inspections" value={`${pct(all.filter(passesTwoConsecutive).length, all.length)}%`} icon={BadgeCheck} tone="gold" sub={groups.map((g) => `${g.t === 'long' ? 'Long' : 'Short'}-stay ${g.compliant}%`).join(' · ')} />
        <Stat label="New renters oriented" value={`${oriented}%`} icon={UserPlus} sub={`${recentOrient.length} renters logged`} />
        <Stat label="Not inspected this month" value={all.filter((p) => !p.inspections.some((i) => i.month === cur)).length} icon={ClipboardCheck} tone="red" />
      </div>
      <Card>
        <div className="flex flex-wrap gap-2 border-b border-sage-100 p-3">
          <div className="relative min-w-52 flex-1"><Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" /><Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search property…" className="h-10 pl-9" aria-label="Search properties" /></div>
          <Segmented value={stay} onChange={setStay} options={[{ value: 'all', label: 'All' }, { value: 'long', label: 'Long-stay' }, { value: 'short', label: 'Short-stay' }]} />
          <Select value={statusF} onChange={(e) => setStatusF(e.target.value)} className="h-10 w-auto" aria-label="Status"><option value="all">Any status</option><option value="updated">Card updated</option><option value="due">Card due</option><option value="overdue">Card overdue</option><option value="compliant">2 consecutive passes</option></Select>
        </div>
        <Table head={['Property', 'Purok', 'Stay', 'Card', 'Last 2 inspections', 'Renters pending', '']} empty={list.length === 0}>
          {list.map((p) => {
            const last2 = [...p.inspections].sort((a, b) => b.month.localeCompare(a.month)).slice(0, 2)
            return (
              <tr key={p.id}>
                <td className="px-3 py-3"><p className="font-medium text-forest-950">{p.name}</p><p className="text-[11px] text-gray-500">{owner(p)} · {p.units} units</p></td>
                <td className="px-3 py-3 text-xs">{purokName(p.purokId)}</td>
                <td className="px-3 py-3 text-xs">{p.stayType === 'short' ? 'Short' : 'Long'}</td>
                <td className="px-3 py-3"><Badge className={STATUS[cardStatus(p)].cls}>{STATUS[cardStatus(p)].label}</Badge></td>
                <td className="px-3 py-3">
                  <div className="flex items-center gap-1">
                    {last2.length === 0 && <span className="text-xs text-gray-400">None</span>}
                    {last2.map((i) => <span key={i.id} title={monthLabel(i.month)} className={cx('rounded px-1.5 py-0.5 text-[10px] font-bold', i.result === 'pass' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-700')}>{i.month.slice(5)} {i.result === 'pass' ? '✓' : '✗'}</span>)}
                    {passesTwoConsecutive(p) && <BadgeCheck className="size-4 text-gold-600" aria-label="Compliant" />}
                  </div>
                </td>
                <td className="px-3 py-3 text-xs tabular-nums">{pendingOrientations(p).length || '—'}</td>
                <td className="px-3 py-3 text-right"><Button size="sm" variant="secondary" onClick={() => setView(p)}>Open card</Button></td>
              </tr>
            )
          })}
        </Table>
      </Card>

      <Modal wide open={!!view && !insp} onClose={() => setView(null)} title={view ? `Waste card · ${view.name}` : ''} footer={<><Button variant="ghost" onClick={() => setView(null)}>Close</Button><Button icon={ClipboardCheck} onClick={() => setInsp({ month: cur, result: 'pass', notes: '' })}>Record inspection</Button></>}>
        {view && (
          <div className="space-y-4 text-sm">
            <p className="text-gray-600">{owner(view)} · {purokName(view.purokId)} · {view.stayType === 'short' ? 'Short-stay' : 'Long-stay'} · {view.units} units</p>
            <div>
              <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-gray-500">Monthly card entries</p>
              {view.card.length === 0 ? <p className="text-gray-400">No entries.</p> : (
                <ul className="divide-y divide-sage-100 rounded-xl border border-sage-200">
                  {[...view.card].reverse().map((e) => (
                    <li key={e.id} className="px-3 py-2"><b>{monthLabel(e.month)}</b> · {e.tenants} tenants (+{e.moveIns}/−{e.moveOuts}) · Bins {e.binsProvided ? '✓' : '✗'} · Schedule {e.schedulePosted ? '✓' : '✗'}{e.issues && <span className="block text-xs text-amber-800">{e.issues}</span>}</li>
                  ))}
                </ul>
              )}
            </div>
            <div>
              <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-gray-500">Renter orientation</p>
              {view.orientations.length === 0 ? <p className="text-gray-400">No renters logged.</p> : (
                <ul className="space-y-1">{view.orientations.map((o) => <li key={o.id}>{o.renterAlias} · {o.unit} · moved in {fmtDate(o.moveInDate)} — <span className={o.orientedAt ? 'text-green-700' : 'text-amber-700'}>{o.acknowledged ? 'oriented, renter confirmed' : o.orientedAt ? 'oriented' : 'pending'}</span></li>)}</ul>
              )}
            </div>
            <div>
              <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-gray-500">Inspections</p>
              {view.inspections.length === 0 ? <p className="text-gray-400">None yet.</p> : (
                <ul className="space-y-1">{[...view.inspections].sort((a, b) => b.month.localeCompare(a.month)).map((i) => <li key={i.id}><b className={i.result === 'pass' ? 'text-green-700' : 'text-red-600'}>{i.result.toUpperCase()}</b> · {monthLabel(i.month)}{i.notes && ` — ${i.notes}`}</li>)}</ul>
              )}
            </div>
          </div>
        )}
      </Modal>

      <Modal open={!!insp} onClose={() => setInsp(null)} title={`Record inspection · ${view?.name ?? ''}`} footer={<><Button variant="ghost" onClick={() => setInsp(null)}>Back</Button><Button onClick={saveInspection}>Save inspection</Button></>}>
        {insp && (
          <div className="space-y-4">
            <Field label="Inspection month">{(id) => <Select id={id} value={insp.month} onChange={(e) => setInsp({ ...insp, month: e.target.value })}><option value={cur}>{monthLabel(cur)}</option><option value={prevMonthKey(cur)}>{monthLabel(prevMonthKey(cur))}</option></Select>}</Field>
            <div className="grid grid-cols-2 gap-2">
              {(['pass', 'fail'] as const).map((r) => <button key={r} onClick={() => setInsp({ ...insp, result: r })} className={cx('rounded-xl border-2 py-3 text-sm font-semibold', insp.result === r ? (r === 'pass' ? 'border-green-600 bg-green-50 text-green-800' : 'border-red-500 bg-red-50 text-red-700') : 'border-sage-200')}>{r === 'pass' ? '✓ Pass' : '✗ Fail'}</button>)}
            </div>
            <p className="text-xs text-gray-500">Pass = waste card updated, labeled bins present, and tenant waste correctly segregated.</p>
            <Field label="Notes">{(id) => <Textarea id={id} value={insp.notes} maxLength={300} onChange={(e) => setInsp({ ...insp, notes: e.target.value })} placeholder="What did you observe?" />}</Field>
            <input ref={fileRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; try { setInsp({ ...insp, photo: await compressImage(f, 700, 0.6) }) } catch (er) { toast((er as Error).message, 'error') } }} />
            {insp.photo ? (
              <div className="relative inline-block"><img src={insp.photo} alt="Inspection" className="max-h-40 rounded-xl" /><button aria-label="Remove photo" onClick={() => setInsp({ ...insp, photo: undefined })} className="absolute right-2 top-2 rounded-full bg-black/60 p-1.5 text-white"><ImageOff className="size-4" /></button></div>
            ) : <Button variant="outline" size="sm" icon={Camera} onClick={() => fileRef.current?.click()}>Attach photo (optional)</Button>}
          </div>
        )}
      </Modal>
    </div>
  )
}
