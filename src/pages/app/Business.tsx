import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { BarChart3, CheckCircle2, Crown, Download, Printer, Store, TriangleAlert, Trophy } from 'lucide-react'
import { Area, AreaChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useStore } from '../../lib/store'
import { useMyCompetition } from '../../lib/hooks'
import { addDays, downloadCSV, fmtDate, rankCollectionPoints, startOfWeek } from '../../lib/utils'
import { Button, Card, EmptyState, PageHeader, Stat, useToast } from '../../components/ui'
import { PremiumGate } from '../../components/PremiumGate'

// Commercial analytics are computed from Barangay-VERIFIED inspection records only.
export default function Business() {
  const { db, user, isPremium, activePeriod, myCollectionPoint } = useStore()
  const comp = useMyCompetition()
  const toast = useToast()

  // Analytics for the vendor's MARKET collection point, compared with all collection points.
  const data = useMemo(() => {
    if (!activePeriod || !myCollectionPoint) return null
    const verified = db.scores.filter((s) => s.periodId === activePeriod.id && s.status === 'verified')
    const mine = verified.filter((s) => s.collectionPointId === myCollectionPoint.id)
    const active = db.collectionPoints.filter((c) => c.active)
    const isInsp = (s: { criterionId: string }) => s.criterionId === 'cr_seg' || s.criterionId === 'cr_violation'
    const rate = (list: typeof verified) => { const i = list.filter(isInsp); return i.length ? Math.round((i.filter((s) => s.criterionId === 'cr_seg').length / i.length) * 100) : 0 }
    const passRate = rate(mine)
    const marketRate = rate(verified)
    const weeks: { week: string; mine: number; market: number; cumulative: number }[] = []
    let cum = 0
    const start = startOfWeek(new Date(activePeriod.startDate))
    for (let w = start; w <= new Date(); w = addDays(w, 7)) {
      const end = addDays(w, 7)
      const inWeek = (s: { createdAt: string }) => new Date(s.createdAt) >= w && new Date(s.createdAt) < end
      const m = mine.filter(inWeek).reduce((a, s) => a + s.points, 0)
      cum += m
      const mk = verified.filter(inWeek).reduce((a, s) => a + s.points, 0) / Math.max(1, active.length)
      weeks.push({ week: w.toLocaleDateString('en-PH', { month: 'short', day: 'numeric' }), mine: m, market: Math.round(mk * 10) / 10, cumulative: cum })
    }
    const recyc = mine.filter((s) => s.criterionId === 'cr_recycle').length
    const violations = mine.filter((s) => s.points < 0).length
    const rank = rankCollectionPoints(db.collectionPoints, db.scores, activePeriod).find((r) => r.point.id === myCollectionPoint.id)?.rank
    return { passRate, marketRate, weeks, recyc, violations, inspections: mine.filter(isInsp).length, mine, rank, total: active.length }
  }, [db, activePeriod, myCollectionPoint])

  const exportReport = () => {
    if (!data || !activePeriod) return
    downloadCSV(`establishment-report-${(user?.establishment ?? 'stall').replace(/\W+/g, '-')}.csv`, data.mine.map((s) => ({
      date: fmtDate(s.createdAt), criterion: activePeriod.criteria.find((c) => c.id === s.criterionId)?.label ?? 'Adjustment', points: s.points, source: s.source, verified_on: s.verifiedAt ? fmtDate(s.verifiedAt) : '',
    })))
    toast('Establishment report downloaded.')
  }

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader title="Business Analytics" icon={Store} subtitle={`${user?.establishment ?? 'Your stall'} · ${myCollectionPoint?.name ?? 'Mintal Public Market'}`} actions={isPremium ? (
        <>
          <Button variant="outline" size="sm" icon={Download} onClick={exportReport}>Establishment report (CSV)</Button>
          <Button variant="outline" size="sm" icon={Printer} onClick={() => window.print()}>Print summary</Button>
        </>
      ) : <Link to="/premium"><Button variant="gold" size="sm" icon={Crown}>Business Premium</Button></Link>} />

      {!data ? <Card><EmptyState icon={BarChart3} title="Choose your market collection point" body="Analytics use the verified inspection records of the market collection point you use." action={<Link to="/champion"><Button>Go to Collection Champion</Button></Link>} /></Card> : (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            <Stat label="Verified points" value={comp?.points ?? 0} icon={Trophy} tone="gold" />
            <Stat label="Overall rank" value={`#${data.rank ?? '—'}`} sub={`of ${data.total} collection points`} />
            <Stat label="Inspection pass rate" value={`${data.passRate}%`} sub={`All points avg ${data.marketRate}%`} icon={CheckCircle2} />
            <Stat label="Violations this season" value={data.violations} icon={TriangleAlert} tone="red" />
          </div>
          <PremiumGate unlocked={isPremium} title="Commercial waste analytics" body="See weekly performance vs. the average collection point, cumulative trends, and download automated establishment reports with Business Premium.">
            <div className="grid gap-5 lg:grid-cols-2">
              <Card className="p-4">
                <p className="mb-3 text-sm font-semibold text-forest-950">Weekly verified points vs. average collection point</p>
                <div className="h-64">
                  <ResponsiveContainer>
                    <LineChart data={data.weeks}>
                      <CartesianGrid vertical={false} stroke="#e5ede6" />
                      <XAxis dataKey="week" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
                      <YAxis tick={{ fontSize: 10 }} tickLine={false} axisLine={false} width={28} />
                      <Tooltip />
                      <Legend wrapperStyle={{ fontSize: 11 }} />
                      <Line type="monotone" dataKey="mine" name={myCollectionPoint?.name ?? 'My point'} stroke="#14532D" strokeWidth={2.5} dot={false} />
                      <Line type="monotone" dataKey="market" name="Avg. collection point" stroke="#86A789" strokeWidth={2} strokeDasharray="5 4" dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </Card>
              <Card className="p-4">
                <p className="mb-3 text-sm font-semibold text-forest-950">Cumulative season points</p>
                <div className="h-64">
                  <ResponsiveContainer>
                    <AreaChart data={data.weeks}>
                      <defs><linearGradient id="g1" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#EAB308" stopOpacity={0.4} /><stop offset="100%" stopColor="#EAB308" stopOpacity={0} /></linearGradient></defs>
                      <CartesianGrid vertical={false} stroke="#e5ede6" />
                      <XAxis dataKey="week" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
                      <YAxis tick={{ fontSize: 10 }} tickLine={false} axisLine={false} width={28} />
                      <Tooltip />
                      <Area type="monotone" dataKey="cumulative" name="Points" stroke="#CA8A04" strokeWidth={2.5} fill="url(#g1)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </Card>
              <Card className="p-4 lg:col-span-2">
                <p className="mb-2 text-sm font-semibold text-forest-950">Automated insights</p>
                <ul className="space-y-1.5 text-sm text-gray-700">
                  <li>• {data.passRate >= data.marketRate ? `Your market point's inspection pass rate is ${data.passRate - data.marketRate} points above the average collection point.` : `Your pass rate is ${data.marketRate - data.passRate} points below the average collection point — review the commercial segregation guide.`}</li>
                  <li>• {data.recyc} verified recyclable deliveries to the MRF this season.{data.recyc < 2 && ' Bundling cartons on Tuesdays and Saturdays earns +8 points each.'}</li>
                  <li>• {data.inspections} verified inspections recorded for your market collection point.</li>
                </ul>
              </Card>
            </div>
          </PremiumGate>
          <p className="text-[11px] text-gray-400">Analytics reflect Barangay-verified records only. Premium access does not affect points, rankings, or rewards.</p>
        </div>
      )}
    </div>
  )
}
