import { useMemo, useState } from 'react'
import { Archive, Check, Crown, Download, Eye, EyeOff, Pencil, Plus, Trash2, Trophy, X } from 'lucide-react'
import { useStore } from '../../lib/store'
import { purokName } from '../../lib/constants'
import { addDays, clean, downloadCSV, fmtDate, fmtDateTime, rankCollectionPoints, rankPuroks, uid, ymd } from '../../lib/utils'
import { Badge, Button, Card, EmptyState, Field, Input, Modal, PageHeader, Select, Stat, Table, Tabs, Textarea, Toggle, useConfirm, useToast, cx } from '../../components/ui'
import { MilestoneBadge, BADGE_ICONS } from '../../components/Badges'
import type { CollectionPoint, CollectionPointType, CompetitionPeriod, Milestone, ScoringCriterion } from '../../lib/types'
import { MINTAL_CENTER } from '../../lib/constants'

type Tab = 'queue' | 'award' | 'history' | 'rankings' | 'points' | 'setup' | 'periods'
const CATS: CollectionPointType[] = ['residential', 'market']
const CAT_LABEL: Record<string, string> = { residential: 'Residential points', market: 'Market points', purok: 'Puroks' }

export default function AdminCompetition() {
  const { db, reviewScore, awardPoints, upsertPeriod, setRankingsPublished, declareWinners, archivePeriod, upsertCollectionPoint } = useStore()
  const toast = useToast()
  const confirm = useConfirm()
  const [tab, setTab] = useState<Tab>('queue')
  const [periodId, setPeriodId] = useState(db.periods.find((p) => p.status === 'active')?.id ?? db.periods[db.periods.length - 1]?.id)
  const period = db.periods.find((p) => p.id === periodId)!
  const pending = db.scores.filter((s) => s.status === 'pending')
  const [rejectNote, setRejectNote] = useState<{ id: string; note: string } | null>(null)
  const [award, setAward] = useState({ pointId: '', criterionId: '', points: '', note: '' })
  const [hFilter, setHFilter] = useState({ participant: 'all', status: 'all' })
  const [pEdit, setPEdit] = useState<CompetitionPeriod | null>(null)
  const [cEdit, setCEdit] = useState<ScoringCriterion | null>(null)
  const [mEdit, setMEdit] = useState<Milestone | null>(null)
  const [cpEdit, setCpEdit] = useState<CollectionPoint | null>(null)
  const [cpQ, setCpQ] = useState('')

  const pName = (id: string) => db.collectionPoints.find((p) => p.id === id)?.name ?? '—'
  const crit = (id: string) => period?.criteria.find((c) => c.id === id)
  const history = useMemo(() => db.scores.filter((s) => s.periodId === periodId && (hFilter.participant === 'all' || s.collectionPointId === hFilter.participant) && (hFilter.status === 'all' || s.status === hFilter.status)).sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [db.scores, periodId, hFilter])

  if (!period) return <Card><EmptyState icon={Trophy} title="No competition periods" action={<Button onClick={() => setTab('periods')}>Create one</Button>} /></Card>

  const doAward = () => {
    const p = db.collectionPoints.find((x) => x.id === award.pointId)
    if (!p) return toast('Select a collection point.', 'error')
    const c = crit(award.criterionId)
    const pts = award.criterionId === 'manual' ? Number(award.points) : c?.points
    if (!pts || Number.isNaN(pts) || Math.abs(pts) > 100) return toast(award.criterionId === 'manual' ? 'Enter points between -100 and 100 (not 0).' : 'Select a criterion.', 'error')
    if (c && !c.appliesTo.includes(p.type)) return toast('That criterion does not apply to this type of collection point.', 'error')
    if (clean(award.note).length < 5) return toast('Add a verification note (e.g., inspection reference).', 'error')
    awardPoints(period.id, p.id, award.criterionId, pts, clean(award.note, 300))
    toast(`${pts > 0 ? 'Awarded' : 'Deducted'} ${Math.abs(pts)} points ${pts > 0 ? 'to' : 'from'} ${p.name}.`)
    setAward({ pointId: award.pointId, criterionId: '', points: '', note: '' })
  }

  const savePeriod = () => {
    if (!pEdit) return
    if (clean(pEdit.name).length < 4) return toast('Enter a period name.', 'error')
    try {
      upsertPeriod({ ...pEdit, name: clean(pEdit.name, 100), rewards: clean(pEdit.rewards, 500) })
      setPeriodId(pEdit.id)
      setPEdit(null)
      toast('Challenge round saved.')
    } catch (e) {
      toast((e as Error).message, 'error')
    }
  }
  const saveCriterion = () => {
    if (!cEdit) return
    if (clean(cEdit.label).length < 3 || !cEdit.points || !cEdit.appliesTo.length) return toast('Label, non-zero points, and at least one category are required.', 'error')
    const exists = period.criteria.some((c) => c.id === cEdit.id)
    upsertPeriod({ ...period, criteria: exists ? period.criteria.map((c) => (c.id === cEdit.id ? cEdit : c)) : [...period.criteria, cEdit] })
    setCEdit(null)
    toast('Scoring criterion saved.')
  }
  const saveMilestone = () => {
    if (!mEdit) return
    if (clean(mEdit.label).length < 2 || mEdit.threshold <= 0) return toast('Label and a positive threshold are required.', 'error')
    const exists = period.milestones.some((m) => m.id === mEdit.id)
    upsertPeriod({ ...period, milestones: (exists ? period.milestones.map((m) => (m.id === mEdit.id ? mEdit : m)) : [...period.milestones, mEdit]).sort((a, b) => a.threshold - b.threshold) })
    setMEdit(null)
    toast('Milestone saved.')
  }

  return (
    <div>
      <PageHeader title="Competition Administration" icon={Trophy} subtitle="Collection Point Champion Challenge — validate inspections, manage collection points, publish rankings, and declare winners." actions={
        <Select value={periodId} onChange={(e) => setPeriodId(e.target.value)} className="h-9 w-auto text-xs" aria-label="Competition period">
          {db.periods.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.status})</option>)}
        </Select>
      } />

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Competing collection points" value={db.collectionPoints.filter((c) => c.active).length} />
        <Stat label="Pending validation" value={pending.length} tone="gold" />
        <Stat label="Verified entries (period)" value={db.scores.filter((s) => s.periodId === period.id && s.status === 'verified').length} />
        <Stat label="Rankings" value={period.rankingsPublished ? 'Published' : 'Hidden'} sub={`Ends ${fmtDate(period.endDate)}`} />
      </div>

      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'queue', label: 'Validation queue', count: pending.length }, { value: 'award', label: 'Award / deduct' }, { value: 'history', label: 'Scoring history' }, { value: 'rankings', label: 'Rankings & winners' }, { value: 'points', label: 'Collection points', count: db.collectionPoints.length }, { value: 'setup', label: 'Criteria & milestones' }, { value: 'periods', label: 'Rounds' }]} />

      {tab === 'queue' && (
        pending.length === 0 ? <Card><EmptyState icon={Check} title="No claims awaiting validation" body="Claims submitted by members for their collection points will appear here." /></Card> : (
          <div className="space-y-3">
            {pending.map((s) => {
              const p = db.collectionPoints.find((x) => x.id === s.collectionPointId)
              const by = db.users.find((u) => u.id === s.createdBy)
              const c = db.periods.find((x) => x.id === s.periodId)?.criteria.find((x) => x.id === s.criterionId)
              return (
                <Card key={s.id} className="flex flex-col gap-3 p-4 md:flex-row md:items-center">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2"><p className="font-semibold text-forest-950">{p?.name}</p><Badge>{p && CAT_LABEL[p.type]}</Badge><span className="text-[11px] text-gray-500">{p && purokName(p.purokId)} · {fmtDateTime(s.createdAt)} · claimed by {by?.name ?? 'member'}</span></div>
                    <p className="mt-1 text-sm text-forest-900"><b>{c?.label}</b> <span className="text-green-700">(+{s.points})</span></p>
                    <p className="mt-1 rounded-lg bg-sage-50 px-2.5 py-1.5 text-sm text-gray-600">“{s.note}”</p>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" icon={X} onClick={() => setRejectNote({ id: s.id, note: '' })}>Reject</Button>
                    <Button size="sm" icon={Check} onClick={() => { reviewScore(s.id, true); toast(`Verified +${s.points} for ${p?.name}.`) }}>Verify</Button>
                  </div>
                </Card>
              )
            })}
          </div>
        )
      )}

      {tab === 'award' && (
        <div className="grid gap-5 lg:grid-cols-[420px_1fr]">
          <Card className="h-fit space-y-4 p-5">
            <p className="text-sm font-semibold text-forest-950">Record a verified collection point inspection / adjustment</p>
            <Field label="Collection point">{(id) => <Select id={id} value={award.pointId} onChange={(e) => setAward({ ...award, pointId: e.target.value })}><option value="">Select…</option>{CATS.map((c) => <optgroup key={c} label={CAT_LABEL[c]}>{db.collectionPoints.filter((p) => p.type === c && p.active).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</optgroup>)}</Select>}</Field>
            <Field label="Criterion">{(id) => <Select id={id} value={award.criterionId} onChange={(e) => setAward({ ...award, criterionId: e.target.value })}><option value="">Select…</option>{period.criteria.filter((c) => c.active).map((c) => <option key={c.id} value={c.id}>{c.label} ({c.points > 0 ? '+' : ''}{c.points})</option>)}<option value="manual">Manual adjustment…</option></Select>}</Field>
            {award.criterionId === 'manual' && <Field label="Points (negative to deduct)">{(id) => <Input id={id} type="number" value={award.points} onChange={(e) => setAward({ ...award, points: e.target.value })} />}</Field>}
            <Field label="Verification note" hint="Inspection form no., monitor name, or evidence reference.">{(id) => <Textarea id={id} value={award.note} onChange={(e) => setAward({ ...award, note: e.target.value })} />}</Field>
            <Button className="w-full" onClick={doAward} disabled={period.status === 'archived'}>Record verified entry</Button>
            {period.status === 'archived' && <p className="text-xs text-red-600">Archived periods are read-only.</p>}
          </Card>
          <Card className="p-4">
            <p className="mb-2 text-sm font-semibold text-forest-950">Recently recorded</p>
            <ul className="divide-y divide-sage-100">
              {db.scores.filter((s) => s.periodId === period.id && s.source !== 'participant_claim').sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 10).map((s) => (
                <li key={s.id} className="flex items-center gap-3 py-2 text-sm"><span className="flex-1 truncate">{pName(s.collectionPointId)} — <span className="text-gray-500">{crit(s.criterionId)?.label ?? 'Manual adjustment'}</span></span><span className={cx('font-bold', s.points < 0 ? 'text-red-600' : 'text-green-700')}>{s.points > 0 ? '+' : ''}{s.points}</span></li>
              ))}
            </ul>
          </Card>
        </div>
      )}

      {tab === 'history' && (
        <Card>
          <div className="flex flex-wrap gap-2 border-b border-sage-100 p-3">
            <Select value={hFilter.participant} onChange={(e) => setHFilter({ ...hFilter, participant: e.target.value })} className="h-9 w-auto text-xs" aria-label="Collection point"><option value="all">All collection points</option>{db.collectionPoints.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select>
            <Select value={hFilter.status} onChange={(e) => setHFilter({ ...hFilter, status: e.target.value })} className="h-9 w-auto text-xs" aria-label="Status"><option value="all">All statuses</option><option value="verified">Verified</option><option value="pending">Pending</option><option value="rejected">Rejected</option></Select>
            <Button variant="outline" size="sm" icon={Download} className="ml-auto" onClick={() => { downloadCSV(`scoring-history-${period.id}.csv`, history.map((s) => ({ date: fmtDateTime(s.createdAt), collection_point: pName(s.collectionPointId), criterion: crit(s.criterionId)?.label ?? 'Manual adjustment', points: s.points, status: s.status, source: s.source, note: s.note, verified_by: db.users.find((u) => u.id === s.verifiedBy)?.name ?? '', verified_at: s.verifiedAt ? fmtDateTime(s.verifiedAt) : '' }))); toast('Scoring history exported.') }}>Export</Button>
          </div>
          <div className="max-h-[600px] overflow-y-auto">
            <Table head={['Date', 'Collection point', 'Criterion', 'Points', 'Source', 'Status', 'Validator']} empty={history.length === 0}>
              {history.slice(0, 300).map((s) => (
                <tr key={s.id}>
                  <td className="whitespace-nowrap px-3 py-2 text-xs text-gray-500">{fmtDate(s.createdAt)}</td>
                  <td className="px-3 py-2 text-sm font-medium">{pName(s.collectionPointId)}</td>
                  <td className="px-3 py-2 text-xs text-gray-600">{crit(s.criterionId)?.label ?? 'Manual adjustment'}</td>
                  <td className={cx('px-3 py-2 text-sm font-bold', s.points < 0 ? 'text-red-600' : 'text-green-700')}>{s.points > 0 ? '+' : ''}{s.points}</td>
                  <td className="px-3 py-2 text-xs capitalize text-gray-600">{s.source.replace('_', ' ')}</td>
                  <td className="px-3 py-2"><Badge className={s.status === 'verified' ? 'bg-green-100 text-green-800' : s.status === 'pending' ? 'bg-amber-100 text-amber-800' : 'bg-red-100 text-red-700'}>{s.status}</Badge></td>
                  <td className="px-3 py-2 text-xs text-gray-500">{db.users.find((u) => u.id === s.verifiedBy)?.name ?? '—'}</td>
                </tr>
              ))}
            </Table>
          </div>
          {history.length > 300 && <p className="p-3 text-center text-xs text-gray-500">Showing 300 of {history.length}. Export for the full list.</p>}
        </Card>
      )}

      {tab === 'rankings' && (
        <div className="space-y-5">
          <Card className="flex flex-wrap items-center gap-3 p-4">
            <p className="flex-1 text-sm text-gray-600">Rankings are computed from <b>verified</b> entries only. Status: <b>{period.status}</b>.</p>
            <Button variant="outline" size="sm" icon={period.rankingsPublished ? EyeOff : Eye} onClick={() => { setRankingsPublished(period.id, !period.rankingsPublished); toast(period.rankingsPublished ? 'Rankings hidden from residents.' : 'Rankings published. Members notified.') }}>{period.rankingsPublished ? 'Unpublish rankings' : 'Publish rankings'}</Button>
            {period.status !== 'archived' && <Button variant="gold" size="sm" icon={Crown} onClick={async () => { if (await confirm({ title: `Declare winners for ${period.name}?`, body: 'This closes the round, records the top 3 residential collection points, the top market point, and the top purok as winners, and notifies all users.', confirmLabel: 'Declare winners' })) { declareWinners(period.id); toast('Winners declared and announced!') } }}>Declare winners</Button>}
            {period.status === 'closed' && <Button variant="ghost" size="sm" icon={Archive} onClick={async () => { if (await confirm({ title: 'Archive this period?', body: 'Archived periods become read-only and move to previous winners.', confirmLabel: 'Archive' })) { archivePeriod(period.id); toast('Period archived.') } }}>Archive</Button>}
          </Card>
          <div className="grid gap-5 lg:grid-cols-3">
            {CATS.map((c) => (
              <Card key={c} className="p-4">
                <p className="mb-2 text-sm font-semibold text-forest-950">{CAT_LABEL[c]}</p>
                <ol className="space-y-1.5">{rankCollectionPoints(db.collectionPoints, db.scores, period, c).slice(0, 8).map((r) => <li key={r.point.id} className="flex items-center gap-2 text-sm"><span className={cx('w-5 text-center text-xs font-bold', r.rank <= 3 ? 'text-gold-600' : 'text-gray-400')}>{r.rank}</span><span className="flex-1 truncate">{r.point.name}</span><b className="tabular-nums">{r.points}</b></li>)}</ol>
              </Card>
            ))}
            <Card className="p-4">
              <p className="mb-2 text-sm font-semibold text-forest-950">Puroks (avg pts)</p>
              <ol className="space-y-1.5">{rankPuroks(db.collectionPoints, db.scores, period).slice(0, 8).map((r) => <li key={r.purokId} className="flex items-center gap-2 text-sm"><span className={cx('w-5 text-center text-xs font-bold', r.rank <= 3 ? 'text-gold-600' : 'text-gray-400')}>{r.rank}</span><span className="flex-1">{purokName(r.purokId)}</span><b className="tabular-nums">{r.average}</b></li>)}</ol>
            </Card>
          </div>
          {db.winners.some((w) => w.periodId === period.id) && (
            <Card className="border-gold-300 bg-gold-50 p-4">
              <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-forest-950"><Crown className="size-4 text-gold-600" /> Declared winners</p>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">{db.winners.filter((w) => w.periodId === period.id && w.rank === 1).map((w) => <div key={w.id} className="rounded-xl bg-white p-3"><p className="text-[10px] font-bold uppercase text-gold-700">{w.category}</p><p className="font-semibold text-forest-950">{w.name}</p><p className="text-xs text-gray-500">{w.points} pts</p></div>)}</div>
            </Card>
          )}
        </div>
      )}

      {tab === 'points' && (
        <Card>
          <div className="flex flex-wrap items-center gap-2 border-b border-sage-100 px-4 py-3">
            <p className="flex-1 text-sm text-gray-600">Collection points are the competing units. Replace these sample points with the official list (and coordinates) when available.</p>
            <Input value={cpQ} onChange={(e) => setCpQ(e.target.value)} placeholder="Search…" className="h-9 w-44" aria-label="Search collection points" />
            <Button size="sm" icon={Plus} onClick={() => setCpEdit({ id: uid('cp'), name: '', purokId: 1, type: 'residential', householdsServed: 50, lat: MINTAL_CENTER[0], lng: MINTAL_CENTER[1], demo: true, active: true })}>Add point</Button>
          </div>
          <Table head={['Collection point', 'Purok', 'Type', 'Households', 'Members', 'Round pts', 'Status', '']}>
            {db.collectionPoints.filter((c) => !cpQ.trim() || c.name.toLowerCase().includes(cpQ.trim().toLowerCase())).map((c) => (
              <tr key={c.id} className={!c.active ? 'opacity-50' : undefined}>
                <td className="px-3 py-2.5 font-medium">{c.name}{c.demo && <span className="ml-1.5 text-[10px] font-semibold text-amber-700">DEMO LOCATION</span>}</td>
                <td className="px-3 py-2.5 text-xs">{purokName(c.purokId)}</td>
                <td className="px-3 py-2.5 text-xs">{CAT_LABEL[c.type]}</td>
                <td className="px-3 py-2.5 text-xs tabular-nums">{c.type === 'market' ? '—' : c.householdsServed}</td>
                <td className="px-3 py-2.5 text-xs tabular-nums">{db.users.filter((u) => u.collectionPointId === c.id).length}</td>
                <td className="px-3 py-2.5 text-xs font-semibold tabular-nums">{db.scores.filter((s) => s.periodId === period.id && s.collectionPointId === c.id && s.status === 'verified').reduce((a, s) => a + s.points, 0)}</td>
                <td className="px-3 py-2.5">{c.active ? <Badge className="bg-green-100 text-green-800">Active</Badge> : <Badge className="bg-gray-100 text-gray-500">Inactive</Badge>}</td>
                <td className="px-3 py-2.5 text-right"><button aria-label="Edit" onClick={() => setCpEdit(structuredClone(c))} className="rounded-lg p-2 hover:bg-sage-100"><Pencil className="size-4" /></button></td>
              </tr>
            ))}
          </Table>
        </Card>
      )}

      {tab === 'setup' && (
        <div className="grid gap-5 lg:grid-cols-[1fr_380px]">
          <Card>
            <div className="flex items-center justify-between border-b border-sage-100 px-4 py-3"><p className="text-sm font-semibold text-forest-950">Scoring criteria <span className="font-normal text-gray-400">· {period.name}</span></p><Button size="sm" icon={Plus} onClick={() => setCEdit({ id: uid('cr'), label: '', description: '', points: 5, appliesTo: ['residential', 'market'], active: true })}>Add</Button></div>
            <Table head={['Criterion', 'Points', 'Applies to', 'Active', '']}>
              {period.criteria.map((c) => (
                <tr key={c.id}>
                  <td className="px-3 py-2.5"><p className="text-sm font-medium">{c.label}</p><p className="text-[11px] text-gray-500">{c.description}</p></td>
                  <td className={cx('px-3 py-2.5 font-bold', c.points < 0 ? 'text-red-600' : 'text-green-700')}>{c.points > 0 ? '+' : ''}{c.points}</td>
                  <td className="px-3 py-2.5 text-xs text-gray-600">{c.appliesTo.map((a) => CAT_LABEL[a]).join(', ')}</td>
                  <td className="px-3 py-2.5"><button onClick={() => { upsertPeriod({ ...period, criteria: period.criteria.map((x) => (x.id === c.id ? { ...x, active: !x.active } : x)) }); toast('Criterion updated.') }}>{c.active ? <Badge className="bg-green-100 text-green-800">On</Badge> : <Badge className="bg-gray-100 text-gray-500">Off</Badge>}</button></td>
                  <td className="px-3 py-2.5 text-right"><button aria-label="Edit" onClick={() => setCEdit(structuredClone(c))} className="rounded-lg p-2 hover:bg-sage-100"><Pencil className="size-4" /></button></td>
                </tr>
              ))}
            </Table>
          </Card>
          <Card className="h-fit">
            <div className="flex items-center justify-between border-b border-sage-100 px-4 py-3"><p className="text-sm font-semibold text-forest-950">Milestones</p><Button size="sm" icon={Plus} onClick={() => setMEdit({ id: uid('ms'), label: '', threshold: 50, badge: 'award' })}>Add</Button></div>
            <ul className="divide-y divide-sage-100">
              {period.milestones.map((m) => (
                <li key={m.id} className="flex items-center gap-3 px-4 py-3">
                  <MilestoneBadge label="" icon={m.badge} reached size="sm" />
                  <div className="flex-1"><p className="text-sm font-medium">{m.label}</p><p className="text-[11px] text-gray-500">{m.threshold} verified points</p></div>
                  <button aria-label="Edit" onClick={() => setMEdit(structuredClone(m))} className="rounded-lg p-2 hover:bg-sage-100"><Pencil className="size-4" /></button>
                  <button aria-label="Delete" onClick={async () => { if (await confirm({ title: `Remove milestone "${m.label}"?`, confirmLabel: 'Remove', danger: true })) upsertPeriod({ ...period, milestones: period.milestones.filter((x) => x.id !== m.id) }) }} className="rounded-lg p-2 text-red-600 hover:bg-red-50"><Trash2 className="size-4" /></button>
                </li>
              ))}
            </ul>
            <p className="px-4 pb-3 text-[11px] text-gray-400">All criteria and milestones are configurable demonstration values.</p>
          </Card>
        </div>
      )}

      {tab === 'periods' && (
        <Card>
          <div className="flex items-center justify-between border-b border-sage-100 px-4 py-3">
            <p className="text-sm font-semibold text-forest-950">Challenge rounds (quarterly)</p>
            <Button size="sm" icon={Plus} onClick={() => setPEdit({ id: uid('cp'), name: `Collection Point Champion Challenge — Round ${db.periods.length + 1}`, startDate: ymd(new Date()), endDate: ymd(addDays(new Date(), 90)), status: 'upcoming', rankingsPublished: false, rewards: '', criteria: structuredClone(period.criteria), milestones: structuredClone(period.milestones) })}>New round</Button>
          </div>
          <Table head={['Period', 'Dates', 'Status', 'Winners', '']}>
            {db.periods.map((p) => (
              <tr key={p.id}>
                <td className="px-3 py-3 font-medium">{p.name}</td>
                <td className="px-3 py-3 text-xs text-gray-600">{fmtDate(p.startDate)} – {fmtDate(p.endDate)}</td>
                <td className="px-3 py-3"><Badge className={p.status === 'active' ? 'bg-gold-500 text-forest-950' : p.status === 'archived' ? 'bg-gray-100 text-gray-600' : undefined}>{p.status}</Badge></td>
                <td className="px-3 py-3 text-xs">{db.winners.filter((w) => w.periodId === p.id).length || '—'}</td>
                <td className="px-3 py-3 text-right"><button aria-label="Edit" onClick={() => setPEdit(structuredClone(p))} disabled={p.status === 'archived'} className="rounded-lg p-2 hover:bg-sage-100 disabled:opacity-30"><Pencil className="size-4" /></button></td>
              </tr>
            ))}
          </Table>
        </Card>
      )}

      <Modal open={!!rejectNote} onClose={() => setRejectNote(null)} title="Reject claim" footer={<><Button variant="ghost" onClick={() => setRejectNote(null)}>Cancel</Button><Button variant="danger" onClick={() => { reviewScore(rejectNote!.id, false, clean(rejectNote!.note, 200) || 'Could not be verified.'); setRejectNote(null); toast('Claim rejected. Member notified.') }}>Reject claim</Button></>}>
        <Field label="Reason (shared with the member who claimed)">{(id) => <Textarea id={id} value={rejectNote?.note ?? ''} onChange={(e) => setRejectNote({ ...rejectNote!, note: e.target.value })} placeholder="e.g., No MRF receipt matched this delivery." />}</Field>
      </Modal>

      <Modal open={!!pEdit} onClose={() => setPEdit(null)} title="Challenge round" footer={<><Button variant="ghost" onClick={() => setPEdit(null)}>Cancel</Button><Button onClick={savePeriod}>Save</Button></>}>
        {pEdit && (
          <div className="space-y-4">
            <Field label="Name">{(id) => <Input id={id} value={pEdit.name} onChange={(e) => setPEdit({ ...pEdit, name: e.target.value })} />}</Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Start date">{(id) => <Input id={id} type="date" value={pEdit.startDate} onChange={(e) => setPEdit({ ...pEdit, startDate: e.target.value })} />}</Field>
              <Field label="End date">{(id) => <Input id={id} type="date" value={pEdit.endDate} onChange={(e) => setPEdit({ ...pEdit, endDate: e.target.value })} />}</Field>
            </div>
            <Field label="Status" hint="Setting a period to Active closes any other active period.">{(id) => <Select id={id} value={pEdit.status} onChange={(e) => setPEdit({ ...pEdit, status: e.target.value as CompetitionPeriod['status'] })}><option value="upcoming">Upcoming</option><option value="active">Active</option><option value="closed">Closed</option></Select>}</Field>
            <Field label="Rewards & recognition">{(id) => <Textarea id={id} value={pEdit.rewards} onChange={(e) => setPEdit({ ...pEdit, rewards: e.target.value })} />}</Field>
          </div>
        )}
      </Modal>

      <Modal open={!!cEdit} onClose={() => setCEdit(null)} title="Scoring criterion" footer={<><Button variant="ghost" onClick={() => setCEdit(null)}>Cancel</Button><Button onClick={saveCriterion}>Save</Button></>}>
        {cEdit && (
          <div className="space-y-4">
            <Field label="Label">{(id) => <Input id={id} value={cEdit.label} onChange={(e) => setCEdit({ ...cEdit, label: e.target.value })} />}</Field>
            <Field label="Description / verification method">{(id) => <Textarea id={id} value={cEdit.description} onChange={(e) => setCEdit({ ...cEdit, description: e.target.value })} />}</Field>
            <Field label="Points (negative = deduction)">{(id) => <Input id={id} type="number" value={cEdit.points} onChange={(e) => setCEdit({ ...cEdit, points: Number(e.target.value) })} />}</Field>
            <div className="flex flex-wrap gap-2">{CATS.map((c) => <button key={c} onClick={() => setCEdit({ ...cEdit, appliesTo: cEdit.appliesTo.includes(c) ? cEdit.appliesTo.filter((x) => x !== c) : [...cEdit.appliesTo, c] })} className={cx('rounded-full px-3 py-1.5 text-xs font-semibold', cEdit.appliesTo.includes(c) ? 'bg-forest-900 text-white' : 'bg-sage-100')}>{CAT_LABEL[c]}</button>)}</div>
          </div>
        )}
      </Modal>

      <Modal open={!!cpEdit} onClose={() => setCpEdit(null)} title="Collection point" footer={<><Button variant="ghost" onClick={() => setCpEdit(null)}>Cancel</Button><Button onClick={() => { if (!cpEdit || clean(cpEdit.name).length < 3) return toast('Enter a name.', 'error'); if (Number.isNaN(cpEdit.lat) || Number.isNaN(cpEdit.lng)) return toast('Enter valid coordinates.', 'error'); upsertCollectionPoint({ ...cpEdit, name: clean(cpEdit.name, 80), purokId: cpEdit.type === 'market' ? 0 : cpEdit.purokId }); setCpEdit(null); toast('Collection point saved.') }}>Save</Button></>}>
        {cpEdit && (
          <div className="space-y-4">
            <Field label="Name">{(id) => <Input id={id} value={cpEdit.name} onChange={(e) => setCpEdit({ ...cpEdit, name: e.target.value })} placeholder="e.g., Purok 5 · Covered Court" />}</Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Type">{(id) => <Select id={id} value={cpEdit.type} onChange={(e) => setCpEdit({ ...cpEdit, type: e.target.value as CollectionPointType })}><option value="residential">Residential</option><option value="market">Market</option></Select>}</Field>
              {cpEdit.type === 'residential' ? <Field label="Purok">{(id) => <Select id={id} value={cpEdit.purokId} onChange={(e) => setCpEdit({ ...cpEdit, purokId: Number(e.target.value) })}>{db.puroks.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select>}</Field> : <div />}
            </div>
            {cpEdit.type === 'residential' && <Field label="Households served (approx.)">{(id) => <Input id={id} type="number" min={0} value={cpEdit.householdsServed} onChange={(e) => setCpEdit({ ...cpEdit, householdsServed: Number(e.target.value) })} />}</Field>}
            <div className="grid grid-cols-2 gap-3">
              <Field label="Latitude">{(id) => <Input id={id} type="number" step="0.00001" value={cpEdit.lat} onChange={(e) => setCpEdit({ ...cpEdit, lat: Number(e.target.value) })} />}</Field>
              <Field label="Longitude">{(id) => <Input id={id} type="number" step="0.00001" value={cpEdit.lng} onChange={(e) => setCpEdit({ ...cpEdit, lng: Number(e.target.value) })} />}</Field>
            </div>
            <Toggle checked={!cpEdit.demo} onChange={(v) => setCpEdit({ ...cpEdit, demo: !v })} label="Verified location" description="Turn on once the coordinates come from official project GIS data." />
            <Toggle checked={cpEdit.active} onChange={(v) => setCpEdit({ ...cpEdit, active: v })} label="Active in the challenge" />
          </div>
        )}
      </Modal>

      <Modal open={!!mEdit} onClose={() => setMEdit(null)} title="Milestone" footer={<><Button variant="ghost" onClick={() => setMEdit(null)}>Cancel</Button><Button onClick={saveMilestone}>Save</Button></>}>
        {mEdit && (
          <div className="space-y-4">
            <Field label="Label">{(id) => <Input id={id} value={mEdit.label} onChange={(e) => setMEdit({ ...mEdit, label: e.target.value })} />}</Field>
            <Field label="Threshold (verified points)">{(id) => <Input id={id} type="number" min={1} value={mEdit.threshold} onChange={(e) => setMEdit({ ...mEdit, threshold: Number(e.target.value) })} />}</Field>
            <div><p className="mb-1.5 text-[13px] font-medium text-gray-700">Badge</p><div className="flex gap-2">{Object.keys(BADGE_ICONS).map((b) => <button key={b} onClick={() => setMEdit({ ...mEdit, badge: b })} className={cx('rounded-xl p-1', mEdit.badge === b && 'ring-2 ring-forest-800')}><MilestoneBadge label="" icon={b} reached size="sm" /></button>)}</div></div>
          </div>
        )}
      </Modal>
    </div>
  )
}
