import { useMemo, useState } from 'react'
import { BadgeCheck, CheckCircle2, Clock, Crown, Gift, Hourglass, Info, MapPin, Medal, Plus, ShieldCheck, Trophy, Users, XCircle } from 'lucide-react'
import { useStore } from '../../lib/store'
import { useMyCompetition } from '../../lib/hooks'
import { purokName } from '../../lib/constants'
import { fmtDate, parseYmd, rankCollectionPoints, rankPuroks } from '../../lib/utils'
import { Badge, Button, Card, EmptyState, Field, Modal, Progress, Segmented, Select, Tabs, Textarea, useToast, cx } from '../../components/ui'
import { Countdown } from '../../components/Countdown'
import { MilestoneBadge } from '../../components/Badges'
import { CollectionPointPicker } from '../../components/CollectionPointPicker'
import { ProgressRing } from '../../components/ProgressRing'
import type { CompetitionCategory, DB } from '../../lib/types'

const BOARD_LABEL: Record<CompetitionCategory, string> = { residential: 'Collection Points', market: 'Market Points', purok: 'Puroks' }

function RankMedal({ rank }: { rank: number }) {
  if (rank > 3) return <span className="w-7 text-center text-sm font-bold text-gray-400">{rank}</span>
  const c = ['from-gold-400 to-gold-600 text-forest-950', 'from-gray-200 to-gray-400 text-gray-800', 'from-amber-600 to-amber-800 text-white'][rank - 1]
  return <span className={cx('flex size-7 items-center justify-center rounded-full bg-gradient-to-br text-xs font-bold shadow-sm', c)}>{rank}</span>
}

export default function Champion() {
  const { db, user, activePeriod, myCollectionPoint, submitClaim } = useStore()
  const toast = useToast()
  const comp = useMyCompetition()
  const canBelong = !!user && ['resident', 'vendor', 'landlord'].includes(user.role)
  const [tab, setTab] = useState<'me' | 'boards' | 'how' | 'winners'>(myCollectionPoint ? 'me' : 'boards')
  const [board, setBoard] = useState<CompetitionCategory>(myCollectionPoint?.type ?? 'residential')
  const [purokFilter, setPurokFilter] = useState<string>('all')
  const [claimOpen, setClaimOpen] = useState(false)
  const [changing, setChanging] = useState(false)
  const [claim, setClaim] = useState({ criterionId: '', note: '' })

  const period = activePeriod ?? [...db.periods].sort((a, b) => b.endDate.localeCompare(a.endDate))[0]
  const showRanks = period?.rankingsPublished || user?.role === 'admin'
  const rows = useMemo(() => (period && board !== 'purok' ? rankCollectionPoints(db.collectionPoints, db.scores, period, board) : []), [db, period, board])
  const purokRows = useMemo(() => (period ? rankPuroks(db.collectionPoints, db.scores, period) : []), [db, period])
  const filtered = rows.filter((r) => purokFilter === 'all' || String(r.point.purokId) === purokFilter)
  const history = comp ? db.scores.filter((s) => s.periodId === comp.period.id && s.collectionPointId === comp.point.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt)) : []
  const claimable = period?.criteria.filter((c) => c.active && c.points > 0 && myCollectionPoint && c.appliesTo.includes(myCollectionPoint.type)) ?? []

  if (!period) return <Card><EmptyState icon={Trophy} title="No challenge round yet" body="The Barangay will announce the next Collection Point Champion Challenge round soon." /></Card>

  const doClaim = () => {
    if (!claim.criterionId) return toast('Choose what your collection point achieved.', 'error')
    if (claim.note.trim().length < 10) return toast('Add a short description so validators can verify it.', 'error')
    try {
      submitClaim(period.id, myCollectionPoint!.id, claim.criterionId, claim.note.trim())
      setClaimOpen(false)
      setClaim({ criterionId: '', note: '' })
      toast('Claim submitted. Points are added only after verification.', 'info')
    } catch (e) {
      toast((e as Error).message, 'error')
    }
  }

  const prevWinners = db.periods.filter((p) => p.id !== period.id && db.winners.some((w) => w.periodId === p.id))
  const currentWinners = db.winners.filter((w) => w.periodId === period.id)

  return (
    <div className="mx-auto max-w-5xl">
      {/* Hero */}
      <Card className="relative mb-6 overflow-hidden rounded-[28px] border-0 bg-mesh p-5 text-white shadow-[0_24px_48px_-24px_rgb(10_46_24/0.8)] md:p-8">
        <div className="bg-mesh-pattern absolute inset-0" aria-hidden />
        <Trophy className="pointer-events-none absolute -right-6 -top-4 size-48 text-gold-400/15" aria-hidden />
        <div className="relative flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div>
            <Badge className={period.status === 'active' ? 'bg-gold-500 text-forest-950' : 'bg-white/15 text-white'}>{period.status === 'active' ? '● Live round' : period.status === 'closed' ? 'Round closed' : period.status}</Badge>
            <h1 className="mt-3 font-display text-2xl font-bold leading-tight md:text-[34px]">{period.name.split(' — ')[0]}<span className="block text-gradient-gold">{period.name.split(' — ')[1] ?? ''}</span></h1>
            <p className="mt-1 text-sm text-sage-200">{fmtDate(period.startDate)} – {fmtDate(period.endDate)} · {db.collectionPoints.filter((c) => c.active).length} collection points competing</p>
            <p className="mt-3 flex max-w-xl items-start gap-2 text-xs text-sage-200"><Gift className="mt-0.5 size-4 shrink-0 text-gold-400" /> {period.rewards}</p>
          </div>
          {period.status === 'active' && (
            <div>
              <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-sage-300">Round ends in</p>
              <Countdown to={new Date(parseYmd(period.endDate).getTime() + 86399000)} light compact />
            </div>
          )}
        </div>
      </Card>

      <Tabs value={tab} onChange={setTab} tabs={[...(myCollectionPoint ? [{ value: 'me' as const, label: 'My Collection Point' }] : []), { value: 'boards', label: 'Leaderboards' }, { value: 'how', label: 'How it works' }, { value: 'winners', label: 'Winners' }]} />

      {!myCollectionPoint && canBelong && tab !== 'winners' && (
        <Card className="mb-5 border-gold-200 bg-gold-50 p-4">
          <p className="font-semibold text-forest-950">Which collection point do you use?</p>
          <p className="mb-3 text-xs text-gray-600">In this challenge, collection points compete — not individual households. Choose the point where you bring your waste so you can follow its score and submit claims for it.</p>
          <CollectionPointPicker onDone={() => setTab('me')} />
        </Card>
      )}

      {tab === 'me' && comp && (
        <div className="space-y-5">
          <Card className="flex items-center gap-4 border-gold-200 bg-gold-sheen p-4 sm:p-5">
            <ProgressRing value={comp.points} max={comp.nextMs?.threshold ?? comp.points} size={80} stroke={8} label={`${comp.points} verified points`}>
              <span className="font-display text-2xl font-bold leading-none text-forest-950">{comp.points}</span>
              <span className="text-[9px] font-semibold uppercase tracking-wide text-gold-700">pts</span>
            </ProgressRing>
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-gold-700"><MapPin className="size-3.5" aria-hidden /> My collection point</p>
              <p className="font-display text-lg font-bold leading-tight text-forest-950">{comp.point.name}</p>
              <p className="mt-0.5 text-xs text-gray-600">{comp.point.type === 'residential' ? `~${comp.point.householdsServed} households` : 'Market'} · {comp.members} on DUGTONG{comp.point.demo && ' · demo location'}</p>
              <button onClick={() => setChanging(true)} className="mt-1 inline-flex min-h-9 items-center text-xs font-semibold text-forest-700 underline-offset-2 hover:underline">Change collection point</button>
            </div>
          </Card>
          <div className="grid gap-5 xl:grid-cols-[1fr_1fr]">
            <div className="min-w-0 space-y-5">
              <div className="grid grid-cols-3 gap-3">
                <Card className="p-4 text-center"><p className="text-[11px] text-gray-500">Verified points</p><p className="font-display text-3xl font-bold text-forest-950">{comp.points}</p></Card>
                <Card className="border-gold-200 bg-gold-50 p-4 text-center"><p className="text-[11px] text-gold-700">{comp.point.type === 'market' ? 'Market rank' : 'Rank'}</p><p className="font-display text-3xl font-bold text-forest-950">#{showRanks ? comp.rank : '—'}</p><p className="text-[10px] text-gray-500">of {comp.total} points</p></Card>
                <Card className="p-4 text-center"><p className="text-[11px] text-gray-500">Pending</p><p className="font-display text-3xl font-bold text-gray-400">{comp.pending.reduce((a, s) => a + s.points, 0)}</p><p className="text-[10px] text-gray-500">{comp.pending.length} claim(s)</p></Card>
              </div>
              <Card className="p-5">
                <div className="mb-4 flex items-center justify-between">
                  <p className="text-sm font-semibold text-forest-950">Milestones</p>
                  <p className="text-xs text-gray-500">{comp.reached.length}/{comp.milestones.length} reached</p>
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {comp.milestones.map((m) => <MilestoneBadge key={m.id} label={m.label} icon={m.badge} reached={comp.points >= m.threshold} />)}
                </div>
                <div className="mt-5 space-y-3">
                  {comp.milestones.map((m) => (
                    <div key={m.id}>
                      <div className="mb-1 flex justify-between text-xs"><span className="font-medium text-forest-950">{m.label}</span><span className="text-gray-500">{Math.min(comp.points, m.threshold)}/{m.threshold}</span></div>
                      <Progress value={comp.points} max={m.threshold} barClass={comp.points >= m.threshold ? 'bg-gradient-to-r from-gold-500 to-gold-400' : 'bg-forest-700'} />
                    </div>
                  ))}
                </div>
              </Card>
            </div>
            <Card className="min-w-0 p-5">
              <div className="mb-3 flex items-center justify-between gap-2">
                <p className="text-sm font-semibold text-forest-950">Scoring history</p>
                {period.status === 'active' && <Button size="sm" icon={Plus} onClick={() => setClaimOpen(true)}>Submit claim</Button>}
              </div>
              <p className="mb-3 flex items-start gap-1.5 rounded-lg bg-sage-50 p-2 text-[11px] text-gray-600"><ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-forest-700" /> Points come from purok monitor inspections of the whole collection point. Only verified entries count.</p>
              {history.length === 0 ? <EmptyState icon={Clock} title="No scores yet" body="Points appear after collection point inspections or verified claims." /> : (
                <ul className="max-h-[480px] divide-y divide-sage-100 overflow-y-auto">
                  {history.map((s) => {
                    const c = period.criteria.find((x) => x.id === s.criterionId)
                    return (
                      <li key={s.id} className="flex items-center gap-3 py-2.5">
                        {s.status === 'verified' ? <CheckCircle2 className="size-4 shrink-0 text-green-600" /> : s.status === 'pending' ? <Hourglass className="size-4 shrink-0 text-amber-500" /> : <XCircle className="size-4 shrink-0 text-red-500" />}
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm text-forest-950">{c?.label ?? 'Manual adjustment'}</p>
                          <p className="text-[11px] text-gray-400">{fmtDate(s.createdAt)} · {s.status === 'pending' ? 'Awaiting verification' : s.status === 'rejected' ? 'Not approved' : s.source === 'participant_claim' ? 'Verified claim' : 'Inspection'}</p>
                        </div>
                        <span className={cx('text-sm font-bold tabular-nums', s.status === 'rejected' ? 'text-gray-300 line-through' : s.status === 'pending' ? 'text-amber-500' : s.points < 0 ? 'text-red-600' : 'text-green-700')}>{s.points > 0 ? '+' : ''}{s.points}</span>
                      </li>
                    )
                  })}
                </ul>
              )}
            </Card>
          </div>
        </div>
      )}

      {tab === 'boards' && (
        <div>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <Segmented value={board} onChange={(b) => { setBoard(b); setPurokFilter('all') }} options={(Object.keys(BOARD_LABEL) as CompetitionCategory[]).map((b) => ({ value: b, label: BOARD_LABEL[b] }))} className="max-w-full overflow-x-auto" />
            {board === 'residential' && (
              <Select value={purokFilter} onChange={(e) => setPurokFilter(e.target.value)} className="h-9 w-auto text-xs" aria-label="Filter by purok">
                <option value="all">All puroks</option>
                {db.puroks.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </Select>
            )}
          </div>
          {!showRanks ? <Card><EmptyState icon={Hourglass} title="Rankings are being validated" body="The Barangay publishes rankings after verifying all inspection records." /></Card> : board === 'purok' ? (
            <Card className="overflow-hidden">
              <p className="flex items-center gap-1.5 border-b border-sage-100 bg-sage-50 px-4 py-2 text-[11px] text-gray-600"><Info className="size-3.5 shrink-0" /> Puroks are ranked by the <b>average</b> verified points of their collection points, so puroks with more points compete fairly.</p>
              <ul className="divide-y divide-sage-100">
                {purokRows.map((r) => (
                  <li key={r.purokId} className={cx('flex items-center gap-3 px-4 py-3', r.purokId === user?.purokId && 'bg-gold-50')}>
                    <RankMedal rank={r.rank} />
                    <div className="flex-1"><p className="text-sm font-semibold text-forest-950">{purokName(r.purokId)}{r.purokId === user?.purokId && <span className="ml-1.5 text-[10px] font-bold text-gold-700">YOUR PUROK</span>}</p><p className="text-[11px] text-gray-500">{r.collectionPoints} collection point{r.collectionPoints === 1 ? '' : 's'} · {r.total} total pts</p></div>
                    <p className="font-display text-lg font-bold text-forest-950">{r.average}<span className="ml-0.5 text-[10px] font-medium text-gray-400">avg</span></p>
                  </li>
                ))}
              </ul>
            </Card>
          ) : filtered.length === 0 ? <Card><EmptyState icon={Users} title="No collection points match" /></Card> : (
            <>
              {purokFilter === 'all' && filtered.length >= 3 && (
                <div className="mb-4 grid grid-cols-3 items-end gap-2 md:gap-4">
                  {[filtered[1], filtered[0], filtered[2]].map((r, i) => (
                    <div key={r.point.id} className={cx('flex flex-col items-center rounded-2xl border p-3 text-center', i === 1 ? 'border-gold-300 bg-gradient-to-b from-gold-100 to-white pb-6 pt-5 shadow-md shadow-gold-500/10' : 'border-sage-200 bg-white')}>
                      {i === 1 ? <Crown className="mb-1 size-6 text-gold-500" /> : <Medal className={cx('mb-1 size-5', i === 0 ? 'text-gray-400' : 'text-amber-700')} />}
                      <RankMedal rank={r.rank} />
                      <p className="mt-2 line-clamp-2 text-xs font-semibold text-forest-950 md:text-sm">{r.point.name}</p>
                      <p className="mt-1 font-display text-lg font-bold text-forest-950">{r.points}</p>
                    </div>
                  ))}
                </div>
              )}
              <Card className="divide-y divide-sage-100 overflow-hidden">
                {filtered.map((r) => {
                  const mine = r.point.id === myCollectionPoint?.id
                  const ms = period.milestones.filter((m) => m.threshold <= r.points).sort((a, b) => b.threshold - a.threshold)[0]
                  return (
                    <div key={r.point.id} className={cx('flex items-center gap-3 px-4 py-2.5', mine && 'bg-gold-50')}>
                      <RankMedal rank={r.rank} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-forest-950">{r.point.name}{mine && <span className="ml-1.5 text-[10px] font-bold text-gold-700">YOURS</span>}</p>
                        <p className="text-[11px] text-gray-500">{purokName(r.point.purokId)}{ms && ` · ${ms.label}`}</p>
                      </div>
                      <span className="font-display font-bold tabular-nums text-forest-950">{r.points}</span>
                    </div>
                  )
                })}
              </Card>
            </>
          )}
          <p className="mt-3 text-center text-[11px] text-gray-400">Leaderboards show collection points and puroks only — no household names. Premium subscriptions have no effect on points or rankings.</p>
        </div>
      )}

      {tab === 'how' && (
        <div className="grid gap-5 lg:grid-cols-2">
          <Card className="p-5">
            <p className="mb-3 text-sm font-semibold text-forest-950">Scoring criteria per collection point <span className="text-[11px] font-normal text-gray-400">(demonstration values)</span></p>
            <ul className="divide-y divide-sage-100">
              {period.criteria.filter((c) => c.active).map((c) => (
                <li key={c.id} className="flex items-start gap-3 py-2.5">
                  <span className={cx('mt-0.5 w-12 shrink-0 rounded-lg py-1 text-center text-xs font-bold', c.points < 0 ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-700')}>{c.points > 0 ? '+' : ''}{c.points}</span>
                  <div><p className="text-sm font-medium text-forest-950">{c.label}</p><p className="text-xs text-gray-500">{c.description}</p></div>
                </li>
              ))}
            </ul>
          </Card>
          <div className="space-y-5">
            <Card className="p-5">
              <p className="mb-3 text-sm font-semibold text-forest-950">How the challenge works</p>
              <ol className="space-y-3 text-sm text-gray-600">
                {[
                  ['Collection points compete', 'Every active collection point in Mintal takes part automatically. Households, stalls, and boarding houses score together through the point they use.'],
                  ['Practice together', 'Segregate properly, bring waste on the right day, keep the point clean, and deliver recyclables to the MRF.'],
                  ['Get verified', 'Purok monitors inspect collection points and record scores. Members may submit claims for their point — these count only after validation.'],
                  ['Quarterly rounds', 'Each round lasts about three months. Points reach milestones and rise in the collection point and purok rankings.'],
                  ['Win as a community', 'At the end of each round the Barangay validates final scores and declares the champion collection points and purok.'],
                ].map(([t, b], i) => (
                  <li key={t} className="flex gap-3"><span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-forest-900 text-xs font-bold text-white">{i + 1}</span><span><b className="text-forest-950">{t}.</b> {b}</span></li>
                ))}
              </ol>
            </Card>
            <Card className="p-5">
              <p className="mb-3 text-sm font-semibold text-forest-950">Milestones & badges</p>
              <div className="grid grid-cols-4 gap-2">{period.milestones.map((m) => <div key={m.id} className="text-center"><MilestoneBadge label={m.label} icon={m.badge} reached /><p className="mt-0.5 text-[10px] text-gray-500">{m.threshold} pts</p></div>)}</div>
            </Card>
            <Card className="flex items-start gap-3 border-forest-200 bg-forest-50 p-4 text-sm text-forest-900"><BadgeCheck className="mt-0.5 size-5 shrink-0" /><p><b>Fair play:</b> points come only from verified inspections under approved criteria. Premium plans, sponsorships, or app usage never affect points, rankings, or rewards.</p></Card>
          </div>
        </div>
      )}

      {tab === 'winners' && (
        <div className="space-y-6">
          {currentWinners.length > 0 && <WinnerBlock title={`${period.name} — Champions`} winners={currentWinners} highlight />}
          {currentWinners.length === 0 && <Card className="p-5 text-center text-sm text-gray-500"><Trophy className="mx-auto mb-2 size-8 text-gold-500" />Winners for <b>{period.name}</b> will be declared after the round ends on {fmtDate(period.endDate)}.</Card>}
          {prevWinners.map((p) => <WinnerBlock key={p.id} title={`${p.name} (${fmtDate(p.startDate, { month: 'short', year: 'numeric' })} – ${fmtDate(p.endDate, { month: 'short', year: 'numeric' })})`} winners={db.winners.filter((w) => w.periodId === p.id)} />)}
        </div>
      )}

      <Modal open={claimOpen} onClose={() => setClaimOpen(false)} title="Submit a claim for your collection point" footer={<><Button variant="ghost" onClick={() => setClaimOpen(false)}>Cancel</Button><Button onClick={doClaim}>Submit for verification</Button></>}>
        <div className="space-y-4">
          <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800">Claims are reviewed by Barangay validators. Points are added to <b>{myCollectionPoint?.name}</b> only after verification (e.g., inspection, MRF receipt, or attendance sheet).</p>
          <Field label="What did your collection point achieve?" required>{(id) => <Select id={id} value={claim.criterionId} onChange={(e) => setClaim({ ...claim, criterionId: e.target.value })}><option value="">Select…</option>{claimable.map((c) => <option key={c.id} value={c.id}>{c.label} (+{c.points})</option>)}</Select>}</Field>
          <Field label="Details for validators" required hint="When, where, and how it can be verified.">{(id) => <Textarea id={id} value={claim.note} maxLength={500} onChange={(e) => setClaim({ ...claim, note: e.target.value })} />}</Field>
        </div>
      </Modal>
      <Modal open={changing} onClose={() => setChanging(false)} title="Change collection point">
        <CollectionPointPicker compact onDone={() => setChanging(false)} />
      </Modal>
    </div>
  )
}

function WinnerBlock({ title, winners, highlight }: { title: string; winners: DB['winners']; highlight?: boolean }) {
  const cats: CompetitionCategory[] = ['residential', 'market', 'purok']
  return (
    <div>
      <h2 className="mb-3 text-sm font-semibold text-forest-950">{title}</h2>
      <div className="grid gap-3 sm:grid-cols-3">
        {cats.map((c) => {
          const list = winners.filter((w) => w.category === c).sort((a, b) => a.rank - b.rank)
          if (!list.length) return null
          return (
            <Card key={c} className={cx('p-4', highlight && 'border-gold-300 bg-gradient-to-b from-gold-50 to-white')}>
              <p className="text-[10px] font-bold uppercase tracking-wider text-gold-700">{BOARD_LABEL[c]}</p>
              {list.map((w) => (
                <div key={w.id} className="mt-2 flex items-center gap-2">
                  <RankMedal rank={w.rank} />
                  <div className="min-w-0"><p className="truncate text-sm font-semibold text-forest-950">{w.name}</p><p className="text-[11px] text-gray-500">{w.points} pts · {w.reward}</p></div>
                </div>
              ))}
            </Card>
          )
        })}
      </div>
    </div>
  )
}
