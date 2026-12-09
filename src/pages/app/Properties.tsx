import { useState } from 'react'
import { Link } from 'react-router-dom'
import { BadgeCheck, BookOpen, Building2, CalendarCheck, CheckCircle2, ClipboardCheck, Crown, Download, Hourglass, IdCard, Plus, Save, ShieldCheck, Trash2, UserCheck, UserPlus, Users, XCircle } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useStore } from '../../lib/store'
import { purokName } from '../../lib/constants'
import { cardStatus, clean, downloadCSV, fmtDate, monthKey, monthLabel, passesTwoConsecutive, pendingOrientations, prevMonthKey, uid, ymd, type CardStatus } from '../../lib/utils'
import { Badge, Button, Card, EmptyState, Field, Input, Modal, PageHeader, Progress, Segmented, Select, Stat, Tabs, Textarea, Toggle, useConfirm, useToast, cx } from '../../components/ui'
import { PremiumGate } from '../../components/PremiumGate'
import { RichText } from '../../components/RichText'
import type { RentalProperty } from '../../lib/types'

const STATUS: Record<CardStatus, { label: string; cls: string }> = {
  updated: { label: 'Updated this month', cls: 'bg-green-100 text-green-800' },
  due: { label: 'Due this month', cls: 'bg-amber-100 text-amber-800' },
  overdue: { label: 'Overdue', cls: 'bg-red-100 text-red-700' },
}

// Renter orientation guide shown to new renters on the landlord's device (draft Cebuano for review).
const RENTER_GUIDE = {
  en: '## Welcome! Waste rules for renters in Barangay Mintal\n- Separate your waste into recyclables, residual, and special waste. Compost or hand over food scraps as your landlord instructs.\n- Use the labeled bins in the common area. Never mix plastics with food waste.\n- Bring waste to the collection point only on the scheduled day and time.\n- Rinse bottles and cans; flatten cartons.\n- Batteries, bulbs, and electronics go in the special waste container.\n- Check collection days and report concerns in the DUGTONG app.',
  ceb: '## Maayong pag-abot! Mga lagda sa basura para sa mga nangupahan sa Barangay Mintal\n- Bulagon ang basura: ma-recycle, residual, ug espesyal. I-compost o ihatag ang salin sa pagkaon sumala sa giingon sa tag-iya.\n- Gamita ang mga basurahan nga may label sa komon nga dapit. Ayaw isagol ang plastik sa salin sa pagkaon.\n- Dad-a ang basura sa collection point sa gitakdang adlaw ug oras lamang.\n- Hugasi ang botelya ug lata; pison-a ang karton.\n- Ang baterya, bombilya, ug elektroniko ibutang sa sudlanan sa espesyal nga basura.\n- Tan-awa ang iskedyul ug i-report ang problema sa DUGTONG app.',
}

type Tab = 'card' | 'renters' | 'inspections' | 'tenants'

export default function Properties() {
  const { db, user, isPremium, lang, upsertProperty, deleteProperty, saveCardEntry, addOrientation, updateOrientation, removeOrientation, addTenants, removeTenant, recordTenantCheck } = useStore()
  const toast = useToast()
  const confirm = useConfirm()
  const props = db.properties.filter((p) => p.ownerId === user?.id)
  const [selId, setSelId] = useState<string | undefined>(props[0]?.id)
  const sel = props.find((p) => p.id === selId) ?? props[0]
  const [tab, setTab] = useState<Tab>('card')
  const [addOpen, setAddOpen] = useState(false)
  const [np, setNp] = useState({ name: '', purokId: user?.purokId ?? 1, units: '4', stayType: 'long' as RentalProperty['stayType'], collectionPointId: '' })
  const cur = monthKey()
  const [month, setMonth] = useState(cur)
  const existing = sel?.card.find((e) => e.month === month)
  const [form, setForm] = useState(() => blankForm(existing, sel))
  const [formKey, setFormKey] = useState(`${sel?.id}|${month}`)
  if (`${sel?.id}|${month}` !== formKey) {
    setFormKey(`${sel?.id}|${month}`)
    setForm(blankForm(existing, sel))
  }
  const [renterOpen, setRenterOpen] = useState(false)
  const [renter, setRenter] = useState({ alias: '', unit: '', moveIn: ymd(new Date()), oriented: true })
  const [ackFor, setAckFor] = useState<string | null>(null)
  const [ackChecked, setAckChecked] = useState(false)
  const [guideOpen, setGuideOpen] = useState(false)
  const [tenantOpen, setTenantOpen] = useState(false)
  const [bulk, setBulk] = useState('')
  const [single, setSingle] = useState({ alias: '', unit: '' })
  const [check, setCheck] = useState<{ tenantId: string; value: number } | null>(null)

  const updated = props.filter((p) => cardStatus(p) === 'updated').length
  const compliant = props.filter(passesTwoConsecutive).length
  const pendingTotal = props.reduce((a, p) => a + pendingOrientations(p).length, 0)

  const saveProperty = () => {
    if (clean(np.name).length < 2) return toast('Enter a property name.', 'error')
    const units = Number(np.units)
    if (!units || units < 1 || units > 200) return toast('Units must be 1–200.', 'error')
    const id = uid('pr')
    upsertProperty({ id, ownerId: user!.id, name: clean(np.name, 80), purokId: np.purokId, units, stayType: np.stayType, collectionPointId: np.collectionPointId || undefined, tenants: [], card: [], orientations: [], inspections: [] })
    setSelId(id)
    setTab('card')
    setAddOpen(false)
    setNp({ name: '', purokId: user?.purokId ?? 1, units: '4', stayType: 'long', collectionPointId: '' })
    toast('Property added. Fill in its first waste card.')
  }

  const saveCard = () => {
    if (!sel) return
    const n = (v: string) => Math.max(0, Math.min(500, Math.round(Number(v) || 0)))
    if (n(form.tenants) > sel.units * 6) return toast('Tenant count looks too high for this property.', 'error')
    saveCardEntry(sel.id, { month, binsProvided: form.binsProvided, schedulePosted: form.schedulePosted, tenants: n(form.tenants), moveIns: n(form.moveIns), moveOuts: n(form.moveOuts), issues: clean(form.issues, 400) })
    toast(`Waste card for ${monthLabel(month)} saved.`)
    if (n(form.moveIns) > 0 && pendingOrientations(sel).length === 0 && !sel.orientations.some((o) => o.recordedAt.slice(0, 7) === month)) {
      toast('You recorded move-ins. Log each new renter in the Renter Orientation tab.', 'info')
    }
  }

  const saveRenter = () => {
    if (!sel) return
    if (clean(renter.alias).length < 2) return toast('Enter the renter’s initials or an alias.', 'error')
    if (!renter.unit.trim()) return toast('Enter the unit or room.', 'error')
    addOrientation(sel.id, { renterAlias: clean(renter.alias, 20), unit: clean(renter.unit, 20), moveInDate: renter.moveIn, orientedNow: renter.oriented })
    setRenterOpen(false)
    setRenter({ alias: '', unit: '', moveIn: ymd(new Date()), oriented: true })
    toast(renter.oriented ? 'Renter logged and marked as oriented.' : 'Renter logged. Remember to conduct the orientation.')
  }

  const saveTenants = () => {
    if (!sel) return
    const rows = bulk.trim()
      ? bulk.split('\n').map((l) => l.split(',').map((x) => clean(x, 40))).filter(([a]) => a).map(([alias, unit]) => ({ alias, unit: unit || '—', segregationCompliance: 0 }))
      : single.alias.trim() ? [{ alias: clean(single.alias, 40), unit: clean(single.unit, 20) || '—', segregationCompliance: 0 }] : []
    if (!rows.length) return toast('Enter at least one tenant.', 'error')
    addTenants(sel.id, rows)
    setTenantOpen(false)
    setBulk('')
    setSingle({ alias: '', unit: '' })
    toast(`${rows.length} tenant(s) added.`)
  }

  const exportSummary = () => {
    const rows = props.flatMap((p) => [...new Set([...p.card.map((e) => e.month), ...p.inspections.map((i) => i.month)])].sort().map((m) => {
      const e = p.card.find((x) => x.month === m)
      const i = p.inspections.find((x) => x.month === m)
      return { property: p.name, purok: purokName(p.purokId), stay_type: p.stayType, month: m, card_updated: e ? 'Yes' : 'No', bins_provided: e ? (e.binsProvided ? 'Yes' : 'No') : '', schedule_posted: e ? (e.schedulePosted ? 'Yes' : 'No') : '', tenants: e?.tenants ?? '', move_ins: e?.moveIns ?? '', move_outs: e?.moveOuts ?? '', inspection: i?.result ?? 'Not inspected', issues: e?.issues ?? '' }
    }))
    if (!rows.length) return toast('No waste-card records to export yet.', 'warning')
    downloadCSV(`waste-card-summary-${cur}.csv`, rows)
    toast('Waste card compliance summary downloaded.')
  }

  const st = sel ? cardStatus(sel) : 'due'
  const avg = (ts: { segregationCompliance: number }[]) => (ts.length ? Math.round(ts.reduce((a, t) => a + t.segregationCompliance, 0) / ts.length) : 0)
  const ackRenter = sel?.orientations.find((o) => o.id === ackFor)

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader title="My Properties · Waste Cards" icon={IdCard} subtitle="The digital waste card replaces the paper card. Free for all landlords and landladies." actions={
        <>
          {isPremium ? <Button variant="outline" size="sm" icon={Download} onClick={exportSummary}>Compliance summary (CSV)</Button> : <Link to="/premium"><Button variant="outline" size="sm" icon={Crown}>Premium extras</Button></Link>}
          <Button size="sm" icon={Plus} onClick={() => setAddOpen(true)}>Add property</Button>
        </>
      } />

      <div className="mb-5 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Stat label="Properties" value={props.length} icon={Building2} />
        <Stat label="Cards updated this month" value={`${updated}/${props.length}`} icon={CalendarCheck} tone={updated === props.length ? 'forest' : 'gold'} />
        <Stat label="Passing 2 consecutive inspections" value={`${compliant}/${props.length}`} icon={ShieldCheck} />
        <Stat label="Renters awaiting orientation" value={pendingTotal} icon={UserPlus} tone={pendingTotal ? 'red' : 'forest'} />
      </div>

      {props.length === 0 ? <Card><EmptyState icon={Building2} title="No properties yet" body="Add your boarding house, apartment, or transient rooms to start its digital waste card." action={<Button icon={Plus} onClick={() => setAddOpen(true)}>Add property</Button>} /></Card> : (
        <div className="grid gap-5 xl:grid-cols-[280px_1fr]">
          <div className="space-y-2">
            {props.map((p) => {
              const s = cardStatus(p)
              return (
                <button key={p.id} onClick={() => setSelId(p.id)} className={cx('flex w-full items-center gap-3 rounded-2xl border bg-white p-3 text-left transition', sel?.id === p.id ? 'border-forest-800 ring-1 ring-forest-800' : 'border-sage-200 hover:border-sage-400')}>
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-forest-50 text-forest-800"><Building2 className="size-5" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-forest-950">{p.name}</span>
                    <span className="block text-[11px] text-gray-500">{purokName(p.purokId)} · {p.stayType === 'short' ? 'Short-stay' : 'Long-stay'} · {p.units} units</span>
                    <Badge className={cx('mt-1', STATUS[s].cls)}>{STATUS[s].label}</Badge>
                  </span>
                </button>
              )
            })}
          </div>

          {sel && (
            <div className="min-w-0 space-y-4">
              {/* Digital card header */}
              <Card className="overflow-hidden">
                <div className="flex flex-wrap items-start justify-between gap-3 bg-gradient-to-r from-forest-900 to-forest-800 p-5 text-white">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-gold-400">DUGTONG · Digital Waste Card</p>
                    <h2 className="mt-1 font-display text-xl font-bold">{sel.name}</h2>
                    <p className="text-sm text-sage-200">{purokName(sel.purokId)} · {sel.stayType === 'short' ? 'Short-stay' : 'Long-stay'} · {sel.units} units{sel.collectionPointId && ` · ${db.collectionPoints.find((c) => c.id === sel.collectionPointId)?.name ?? ''}`}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1.5">
                    <Badge className={STATUS[st].cls}>{STATUS[st].label}</Badge>
                    {passesTwoConsecutive(sel) ? <Badge className="bg-gold-500 text-forest-950"><BadgeCheck className="size-3" /> 2 consecutive passes</Badge> : <Badge className="bg-white/15 text-white">Not yet 2 consecutive passes</Badge>}
                  </div>
                </div>
                <div className="flex justify-end px-4 py-2">
                  <Button variant="ghost" size="sm" icon={Trash2} onClick={async () => { if (await confirm({ title: `Delete ${sel.name}?`, body: 'Its waste card, renter orientation log, and tenant records will be removed.', confirmLabel: 'Delete', danger: true })) { deleteProperty(sel.id); setSelId(undefined); toast('Property deleted.') } }}>Delete property</Button>
                </div>
              </Card>

              <Tabs value={tab} onChange={setTab} tabs={[{ value: 'card', label: 'Monthly card' }, { value: 'renters', label: 'Renter orientation', count: pendingOrientations(sel).length || undefined }, { value: 'inspections', label: 'Inspections' }, { value: 'tenants', label: 'Tenants & analytics ★' }]} />

              {tab === 'card' && (
                <div className="grid gap-4 xl:grid-cols-[1fr_1fr]">
                  <Card className="space-y-4 p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-forest-950">Update waste card</p>
                      <Segmented value={month} onChange={setMonth} options={[{ value: prevMonthKey(cur), label: monthLabel(prevMonthKey(cur)).split(' ')[0] }, { value: cur, label: `${monthLabel(cur).split(' ')[0]} (now)` }]} />
                    </div>
                    {existing && <p className="rounded-lg bg-green-50 px-3 py-2 text-xs text-green-800">Saved on {fmtDate(existing.updatedAt)}. Saving again replaces this month’s entry.</p>}
                    <Toggle checked={form.binsProvided} onChange={(v) => setForm({ ...form, binsProvided: v })} label="Labeled segregation bins provided" description="Recyclable, residual, and special waste containers in a common area." />
                    <Toggle checked={form.schedulePosted} onChange={(v) => setForm({ ...form, schedulePosted: v })} label="Collection schedule posted" description="Visible near the entrance or common area." />
                    <div className="grid grid-cols-3 gap-3">
                      <Field label="Tenants">{(id) => <Input id={id} type="number" min={0} value={form.tenants} onChange={(e) => setForm({ ...form, tenants: e.target.value })} />}</Field>
                      <Field label="Move-ins">{(id) => <Input id={id} type="number" min={0} value={form.moveIns} onChange={(e) => setForm({ ...form, moveIns: e.target.value })} />}</Field>
                      <Field label="Move-outs">{(id) => <Input id={id} type="number" min={0} value={form.moveOuts} onChange={(e) => setForm({ ...form, moveOuts: e.target.value })} />}</Field>
                    </div>
                    <Field label="Segregation issues observed (optional)">{(id) => <Textarea id={id} value={form.issues} maxLength={400} onChange={(e) => setForm({ ...form, issues: e.target.value })} placeholder="e.g., Some boarders mix plastics with food waste." className="min-h-20" />}</Field>
                    <Button className="w-full" icon={Save} onClick={saveCard}>Save {monthLabel(month)} card</Button>
                  </Card>
                  <Card className="overflow-hidden">
                    <p className="border-b border-sage-100 px-4 py-3 text-sm font-semibold text-forest-950">Card history</p>
                    {sel.card.length === 0 ? <EmptyState icon={IdCard} title="No entries yet" body="Your monthly updates will appear here." /> : (
                      <ul className="divide-y divide-sage-100">
                        {[...sel.card].reverse().map((e) => {
                          const ins = sel.inspections.find((i) => i.month === e.month)
                          return (
                            <li key={e.id} className="px-4 py-3">
                              <div className="flex items-center justify-between gap-2">
                                <p className="text-sm font-semibold text-forest-950">{monthLabel(e.month)}</p>
                                {ins ? <Badge className={ins.result === 'pass' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-700'}>Inspection: {ins.result === 'pass' ? 'Passed' : 'Failed'}</Badge> : <Badge className="bg-gray-100 text-gray-600">Not inspected</Badge>}
                              </div>
                              <p className="mt-1 text-xs text-gray-600">{e.tenants} tenants · +{e.moveIns} in / −{e.moveOuts} out · Bins {e.binsProvided ? '✓' : '✗'} · Schedule {e.schedulePosted ? '✓' : '✗'}</p>
                              {e.issues && <p className="mt-1 text-xs text-amber-800">{e.issues}</p>}
                            </li>
                          )
                        })}
                      </ul>
                    )}
                  </Card>
                </div>
              )}

              {tab === 'renters' && (
                <Card className="overflow-hidden">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sage-100 px-4 py-3">
                    <p className="text-sm font-semibold text-forest-950">New renter orientation log</p>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" icon={BookOpen} onClick={() => setGuideOpen(true)}>Renter guide</Button>
                      <Button size="sm" icon={UserPlus} onClick={() => setRenterOpen(true)}>Log new renter</Button>
                    </div>
                  </div>
                  <p className="border-b border-sage-100 bg-sage-50 px-4 py-2 text-[11px] text-gray-600">Every new renter should receive the waste orientation upon moving in. Record renters by initials or alias only.</p>
                  {sel.orientations.length === 0 ? <EmptyState icon={Users} title="No renters logged" body="Log each new renter when they move in, then show them the renter guide." /> : (
                    <ul className="divide-y divide-sage-100">
                      {sel.orientations.map((o) => (
                        <li key={o.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                          {o.acknowledged ? <UserCheck className="size-5 text-green-600" /> : o.orientedAt ? <CheckCircle2 className="size-5 text-forest-600" /> : <Hourglass className="size-5 text-amber-500" />}
                          <div className="min-w-32 flex-1">
                            <p className="text-sm font-medium text-forest-950">{o.renterAlias} · {o.unit}</p>
                            <p className="text-[11px] text-gray-500">Moved in {fmtDate(o.moveInDate)} · {o.acknowledged ? 'Oriented & confirmed by renter' : o.orientedAt ? `Oriented ${fmtDate(o.orientedAt)}` : 'Orientation pending'}</p>
                          </div>
                          {!o.orientedAt && <Button size="sm" variant="secondary" onClick={() => { updateOrientation(sel.id, o.id, { oriented: true }); toast('Marked as oriented.') }}>Mark oriented</Button>}
                          {!o.acknowledged && <Button size="sm" variant="outline" onClick={() => { setAckFor(o.id); setAckChecked(false) }}>Renter confirms</Button>}
                          <button aria-label={`Remove ${o.renterAlias}`} onClick={async () => { if (await confirm({ title: `Remove ${o.renterAlias} from the log?`, confirmLabel: 'Remove', danger: true })) removeOrientation(sel.id, o.id) }} className="p-1.5 text-gray-400 hover:text-red-600"><Trash2 className="size-4" /></button>
                        </li>
                      ))}
                    </ul>
                  )}
                </Card>
              )}

              {tab === 'inspections' && (
                <Card className="overflow-hidden">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sage-100 px-4 py-3">
                    <p className="text-sm font-semibold text-forest-950">Monthly inspections by Barangay purok monitors</p>
                    {passesTwoConsecutive(sel) && <Badge className="bg-gold-500 text-forest-950"><BadgeCheck className="size-3" /> Compliant: 2 consecutive passes</Badge>}
                  </div>
                  <p className="border-b border-sage-100 bg-sage-50 px-4 py-2 text-[11px] text-gray-600"><ClipboardCheck className="mr-1 inline size-3.5" />Only inspections recorded by Barangay staff are verified. Your card entries show your own monitoring.</p>
                  {sel.inspections.length === 0 ? <EmptyState icon={ClipboardCheck} title="No inspections yet" body="A purok monitor will inspect your property’s bins and waste card." /> : (
                    <ul className="divide-y divide-sage-100">
                      {[...sel.inspections].sort((a, b) => b.month.localeCompare(a.month)).map((i) => (
                        <li key={i.id} className="flex items-start gap-3 px-4 py-3">
                          {i.result === 'pass' ? <CheckCircle2 className="mt-0.5 size-5 text-green-600" /> : <XCircle className="mt-0.5 size-5 text-red-500" />}
                          <div className="flex-1">
                            <p className="text-sm font-semibold text-forest-950">{monthLabel(i.month)} · {i.result === 'pass' ? 'Passed' : 'Failed'}</p>
                            {i.notes && <p className="text-xs text-gray-600">{i.notes}</p>}
                            <p className="text-[11px] text-gray-400">Inspected {fmtDate(i.at)} by {db.users.find((u) => u.id === i.inspectorId)?.name ?? 'Barangay staff'}</p>
                          </div>
                          {i.photo && <img src={i.photo} alt="Inspection" className="size-14 rounded-lg object-cover" />}
                        </li>
                      ))}
                    </ul>
                  )}
                </Card>
              )}

              {tab === 'tenants' && (
                <div className="space-y-4">
                  <PremiumGate unlocked={isPremium} title="Tenant-level monitoring (Landlord Premium)" body="Optional extras: track each tenant’s segregation, bulk-manage tenants, and download compliance summaries. The waste card itself is always free.">
                    <Card className="overflow-hidden">
                      <div className="flex items-center justify-between border-b border-sage-100 px-4 py-3">
                        <p className="text-sm font-semibold text-forest-950">Tenants ({sel.tenants.length}) · avg. {avg(sel.tenants)}% compliance</p>
                        <Button size="sm" icon={UserPlus} onClick={() => setTenantOpen(true)}>Add tenants</Button>
                      </div>
                      {sel.tenants.length === 0 ? <EmptyState icon={Users} title="No tenants recorded" /> : (
                        <ul className="divide-y divide-sage-100">
                          {sel.tenants.map((t) => (
                            <li key={t.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                              <div className="min-w-32 flex-1"><p className="text-sm font-medium text-forest-950">{t.alias}</p><p className="text-[11px] text-gray-500">{t.unit} · Last check: {t.lastInspection ? fmtDate(t.lastInspection) : 'not yet'}</p></div>
                              <div className="w-32"><Progress value={t.segregationCompliance} barClass={t.segregationCompliance >= 75 ? 'bg-green-600' : t.segregationCompliance >= 50 ? 'bg-amber-500' : 'bg-red-500'} /><p className="mt-0.5 text-right text-[11px] font-semibold">{t.segregationCompliance}%</p></div>
                              <Button variant="secondary" size="sm" onClick={() => setCheck({ tenantId: t.id, value: t.segregationCompliance })}>Record check</Button>
                              <button aria-label={`Remove ${t.alias}`} onClick={async () => { if (await confirm({ title: `Remove ${t.alias}?`, confirmLabel: 'Remove', danger: true })) { removeTenant(sel.id, t.id); toast('Tenant removed.') } }} className="p-1.5 text-gray-400 hover:text-red-600"><Trash2 className="size-4" /></button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </Card>
                  </PremiumGate>
                  <PremiumGate unlocked={isPremium} title="Combined analytics" body="Compare compliance across tenants and properties.">
                    <Card className="p-4">
                      <p className="mb-3 text-sm font-semibold text-forest-950">Compliance by tenant</p>
                      <div className="h-56">
                        <ResponsiveContainer>
                          <BarChart data={sel.tenants.map((t) => ({ name: t.alias.replace('Tenant ', ''), v: t.segregationCompliance }))}>
                            <CartesianGrid vertical={false} stroke="#e5ede6" />
                            <XAxis dataKey="name" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
                            <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} tickLine={false} axisLine={false} width={30} />
                            <Tooltip formatter={(v) => [`${v}%`, 'Compliance']} />
                            <Bar dataKey="v" radius={[6, 6, 0, 0]}>{sel.tenants.map((t) => <Cell key={t.id} fill={t.segregationCompliance >= 75 ? '#14532D' : t.segregationCompliance >= 50 ? '#EAB308' : '#DC2626'} />)}</Bar>
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </Card>
                  </PremiumGate>
                </div>
              )}
              <p className="text-[11px] text-gray-400">Waste card and renter records are visible only to you, your purok monitor, and Barangay administrators — never on public leaderboards.</p>
            </div>
          )}
        </div>
      )}

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add rental property" footer={<><Button variant="ghost" onClick={() => setAddOpen(false)}>Cancel</Button><Button onClick={saveProperty}>Add property</Button></>}>
        <div className="space-y-4">
          <Field label="Property name" required>{(id) => <Input id={id} value={np.name} onChange={(e) => setNp({ ...np, name: e.target.value })} />}</Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Purok">{(id) => <Select id={id} value={np.purokId} onChange={(e) => setNp({ ...np, purokId: Number(e.target.value), collectionPointId: '' })}>{db.puroks.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select>}</Field>
            <Field label="Units / rooms">{(id) => <Input id={id} type="number" min={1} value={np.units} onChange={(e) => setNp({ ...np, units: e.target.value })} />}</Field>
          </div>
          <Field label="Type of stay">{(id) => <Select id={id} value={np.stayType} onChange={(e) => setNp({ ...np, stayType: e.target.value as RentalProperty['stayType'] })}><option value="long">Long-stay (boarding house, apartment)</option><option value="short">Short-stay (transient rooms)</option></Select>}</Field>
          <Field label="Collection point (optional)">{(id) => <Select id={id} value={np.collectionPointId} onChange={(e) => setNp({ ...np, collectionPointId: e.target.value })}><option value="">Not sure</option>{db.collectionPoints.filter((c) => c.active && c.purokId === np.purokId).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select>}</Field>
        </div>
      </Modal>

      <Modal open={renterOpen} onClose={() => setRenterOpen(false)} title="Log a new renter" footer={<><Button variant="ghost" onClick={() => setRenterOpen(false)}>Cancel</Button><Button onClick={saveRenter}>Save</Button></>}>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Initials or alias" hint="e.g., J.D.">{(id) => <Input id={id} value={renter.alias} maxLength={20} onChange={(e) => setRenter({ ...renter, alias: e.target.value })} />}</Field>
            <Field label="Unit / room">{(id) => <Input id={id} value={renter.unit} maxLength={20} onChange={(e) => setRenter({ ...renter, unit: e.target.value })} />}</Field>
          </div>
          <Field label="Move-in date">{(id) => <Input id={id} type="date" value={renter.moveIn} max={ymd(new Date())} onChange={(e) => setRenter({ ...renter, moveIn: e.target.value })} />}</Field>
          <Toggle checked={renter.oriented} onChange={(v) => setRenter({ ...renter, oriented: v })} label="Orientation already conducted" description="Turn off if you will orient the renter later." />
        </div>
      </Modal>

      <Modal wide open={!!ackRenter} onClose={() => setAckFor(null)} title={`Renter confirmation · ${ackRenter?.renterAlias ?? ''}`} footer={<><Button variant="ghost" onClick={() => setAckFor(null)}>Cancel</Button><Button disabled={!ackChecked} onClick={() => { updateOrientation(sel!.id, ackFor!, { acknowledged: true }); setAckFor(null); toast('Renter confirmation recorded.') }}>Confirm</Button></>}>
        <p className="mb-3 rounded-lg bg-sage-50 p-2 text-xs text-gray-600">Hand your phone to the renter so they can read the guide and confirm.</p>
        <RichText text={RENTER_GUIDE[lang]} />
        <label className="mt-4 flex items-start gap-3 rounded-xl border border-forest-200 bg-forest-50 p-3 text-sm text-forest-950">
          <input type="checkbox" checked={ackChecked} onChange={(e) => setAckChecked(e.target.checked)} className="mt-0.5 size-4 accent-forest-800" />
          {lang === 'ceb' ? 'Akong gikumpirma nga nadawat ug nasabtan nako ang orientation bahin sa pagbulag sa basura.' : 'I confirm I received and understood the waste segregation orientation.'}
        </label>
      </Modal>

      <Modal wide open={guideOpen} onClose={() => setGuideOpen(false)} title="Renter orientation guide" footer={<Button onClick={() => setGuideOpen(false)}>Close</Button>}>
        <RichText text={RENTER_GUIDE[lang]} />
        <p className="mt-3 text-[11px] text-gray-400">Switch language in your Profile. Cebuano text is a draft for review.</p>
      </Modal>

      <Modal open={tenantOpen} onClose={() => setTenantOpen(false)} title="Add tenants" footer={<><Button variant="ghost" onClick={() => setTenantOpen(false)}>Cancel</Button><Button onClick={saveTenants}>Save</Button></>}>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Tenant label" hint="Use an alias, e.g. Tenant A">{(id) => <Input id={id} value={single.alias} onChange={(e) => setSingle({ ...single, alias: e.target.value })} />}</Field>
            <Field label="Unit / room">{(id) => <Input id={id} value={single.unit} onChange={(e) => setSingle({ ...single, unit: e.target.value })} />}</Field>
          </div>
          <Field label="Or bulk add — one per line: label, unit">{(id) => <Textarea id={id} value={bulk} onChange={(e) => setBulk(e.target.value)} placeholder={'Tenant D, Room 4\nTenant E, Room 5'} />}</Field>
        </div>
      </Modal>
      <Modal open={!!check} onClose={() => setCheck(null)} title="Record tenant check" footer={<><Button variant="ghost" onClick={() => setCheck(null)}>Cancel</Button><Button onClick={() => { recordTenantCheck(sel!.id, check!.tenantId, check!.value); setCheck(null); toast('Check recorded.') }}>Save</Button></>}>
        {check && (
          <div>
            <p className="mb-2 text-sm text-gray-600">Estimated share of the tenant's waste that was correctly segregated:</p>
            <input type="range" min={0} max={100} step={5} value={check.value} onChange={(e) => setCheck({ ...check, value: Number(e.target.value) })} className="w-full accent-forest-800" aria-label="Compliance percent" />
            <p className="text-center font-display text-3xl font-bold text-forest-950">{check.value}%</p>
          </div>
        )}
      </Modal>
    </div>
  )
}

function blankForm(e: RentalProperty['card'][number] | undefined, p: RentalProperty | undefined) {
  const last = p?.card[p.card.length - 1]
  return {
    binsProvided: e?.binsProvided ?? last?.binsProvided ?? true,
    schedulePosted: e?.schedulePosted ?? last?.schedulePosted ?? true,
    tenants: String(e?.tenants ?? last?.tenants ?? 0),
    moveIns: String(e?.moveIns ?? 0),
    moveOuts: String(e?.moveOuts ?? 0),
    issues: e?.issues ?? '',
  }
}
