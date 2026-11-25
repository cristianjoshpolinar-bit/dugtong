import { useMemo, useState } from 'react'
import { Activity, BarChart3, CheckCircle2, Download, Info, Pencil, Plus, Target, TrendingUp } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useStore } from '../../lib/store'
import { purokName } from '../../lib/constants'
import { downloadCSV, fmtDate } from '../../lib/utils'
import { Badge, Button, Card, Field, Input, Modal, PageHeader, Progress, Select, Stat, Table, Textarea, useToast, cx } from '../../components/ui'
import type { MELIndicator, MonitoringRecord } from '../../lib/types'

const PERIODS = ['2026-Q1', '2026-Q2', '2026-Q3', '2026-Q4']
const VER_STYLE: Record<MonitoringRecord['verification'], string> = { Verified: 'bg-green-100 text-green-800', 'For Validation': 'bg-amber-100 text-amber-800', Unverified: 'bg-gray-100 text-gray-600' }
const SHORT: Record<string, string> = { ind_hh_seg: 'HH segregation', ind_mv_seg: 'Vendor segregation', ind_sched: 'Schedule compliance', ind_setout: 'Set-out', ind_iec: 'IEC reach', ind_stake: 'Stakeholder participation', ind_resol: 'Report resolution', ind_waste_card: 'Rental waste cards', ind_overall: 'Overall progress' }
const GROUPS: MELIndicator['group'][] = ['Household', 'Market Vendor', 'Collection', 'IEC', 'Stakeholder', 'Reporting', 'Competition', 'Overall']

export default function MELDashboard() {
  const { db, user, addRecord, setRecordVerification, upsertIndicator } = useStore()
  const toast = useToast()
  const admin = user?.role === 'admin'
  const [period, setPeriod] = useState('2026-Q4')
  const [group, setGroup] = useState('all')
  const [resp, setResp] = useState('all')
  const [purok, setPurok] = useState('all')
  const [focus, setFocus] = useState('ind_hh_seg')
  const [rec, setRec] = useState<{ indicatorId: string; period: string; purokId: string; value: string; verification: MonitoringRecord['verification']; notes: string } | null>(null)
  const [indEdit, setIndEdit] = useState<MELIndicator | null>(null)

  const responsibles = [...new Set(db.indicators.map((i) => i.responsible))]
  const indicators = db.indicators.filter((i) => (group === 'all' || i.group === group) && (resp === 'all' || i.responsible === resp))
  const recordFor = (indId: string, p: string, pk?: number) => db.records.find((r) => r.indicatorId === indId && r.period === p && r.purokId === pk)

  const rows = useMemo(() => indicators.map((i) => {
    const pk = purok === 'all' ? undefined : Number(purok)
    const r = recordFor(i.id, period, pk) ?? (pk !== undefined ? undefined : undefined)
    const actual = r?.value
    const pct = actual !== undefined && i.target ? Math.round((actual / i.target) * 100) : undefined
    return { ind: i, rec: r, actual, pct }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [indicators, period, purok, db.records])

  const withData = rows.filter((r) => r.pct !== undefined)
  const overall = withData.length ? Math.round(withData.reduce((a, r) => a + Math.min(100, r.pct!), 0) / withData.length) : 0
  const onTrack = withData.filter((r) => r.pct! >= 75).length
  const periodRecs = db.records.filter((r) => r.period === period)
  const verifiedPct = periodRecs.length ? Math.round((periodRecs.filter((r) => r.verification === 'Verified').length / periodRecs.length) * 100) : 0

  const focusInd = db.indicators.find((i) => i.id === focus)!
  const trend = PERIODS.map((p) => ({ period: p.replace('2026-', ''), actual: recordFor(focus, p)?.value ?? null, baseline: focusInd.baseline }))
  const purokData = db.puroks.map((p) => ({ purok: `P${p.id}`, value: recordFor(focus, period, p.id)?.value ?? null })).filter((x) => x.value !== null)
  const btaData = rows.filter((r) => r.ind.unit === '%').map((r) => ({ name: SHORT[r.ind.id] ?? r.ind.name.slice(0, 18), Baseline: r.ind.baseline, Target: r.ind.target, Actual: r.actual ?? 0 }))

  // Live operational data from the app — supporting evidence only.
  const resolvedPct = db.reports.length ? Math.round((db.reports.filter((r) => r.status === 'Resolved').length / db.reports.length) * 100) : 0
  const iecViews = db.iec.reduce((a, m) => a + m.views, 0)

  const exportCsv = () => {
    downloadCSV(`mel-indicators-${period}${purok !== 'all' ? `-purok${purok}` : ''}.csv`, rows.map((r) => ({
      indicator: r.ind.name, group: r.ind.group, unit: r.ind.unit, baseline: r.ind.baseline, target: r.ind.target, actual: r.actual ?? '', pct_of_target: r.pct ?? '',
      reporting_period: period, scope: purok === 'all' ? 'Barangay-wide' : purokName(Number(purok)), data_source: r.ind.dataSource, responsible: r.ind.responsible, verification: r.rec?.verification ?? 'No data',
    })))
    toast('MEL report exported.')
  }
  const saveRecord = () => {
    if (!rec) return
    const v = Number(rec.value)
    if (rec.value === '' || Number.isNaN(v) || v < 0) return toast('Enter a valid non-negative value.', 'error')
    const ind = db.indicators.find((i) => i.id === rec.indicatorId)!
    if (ind.unit === '%' && v > 100) return toast('Percentages cannot exceed 100.', 'error')
    addRecord({ indicatorId: rec.indicatorId, period: rec.period, purokId: rec.purokId === '' ? undefined : Number(rec.purokId), value: v, verification: rec.verification, notes: rec.notes.trim() || undefined })
    setRec(null)
    toast(admin ? 'Monitoring record saved.' : 'Record submitted for validation.')
  }

  return (
    <div className="space-y-5">
      <PageHeader title="Monitoring, Evaluation & Learning" icon={BarChart3} subtitle="Project DUGTONG indicators — baseline, target, and actual achievement." actions={
        <>
          <Button variant="outline" size="sm" icon={Download} onClick={exportCsv}>Export CSV</Button>
          <Button size="sm" icon={Plus} onClick={() => setRec({ indicatorId: focus, period, purokId: purok === 'all' ? '' : purok, value: '', verification: admin ? 'Verified' : 'For Validation', notes: '' })}>Record data</Button>
        </>
      } />

      <Card className="grid gap-2 p-3 sm:grid-cols-2 lg:grid-cols-5">
        <Select value={period} onChange={(e) => setPeriod(e.target.value)} className="h-10" aria-label="Reporting period">{PERIODS.map((p) => <option key={p}>{p}</option>)}</Select>
        <Select value={group} onChange={(e) => setGroup(e.target.value)} className="h-10" aria-label="Classification"><option value="all">All classifications</option>{GROUPS.map((g) => <option key={g}>{g}</option>)}</Select>
        <Select value={resp} onChange={(e) => setResp(e.target.value)} className="h-10" aria-label="Stakeholder group"><option value="all">All stakeholders</option>{responsibles.map((r) => <option key={r}>{r}</option>)}</Select>
        <Select value={purok} onChange={(e) => setPurok(e.target.value)} className="h-10" aria-label="Purok"><option value="all">Barangay-wide</option>{db.puroks.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select>
        <Select value={focus} onChange={(e) => setFocus(e.target.value)} className="h-10" aria-label="Focus indicator">{db.indicators.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}</Select>
      </Card>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Average % of target achieved" value={`${overall}%`} icon={Target} sub={`${withData.length} indicators with data`} />
        <Stat label="Indicators ≥ 75% of target" value={`${onTrack}/${withData.length}`} icon={TrendingUp} tone="gold" />
        <Stat label={`Records verified (${period})`} value={`${verifiedPct}%`} icon={CheckCircle2} />
        <Stat label="Report resolution (live)" value={`${resolvedPct}%`} icon={Activity} tone="blue" sub="From DUGTONG records" />
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <Card className="p-4">
          <p className="mb-3 text-sm font-semibold text-forest-950">Baseline vs. target vs. actual <span className="font-normal text-gray-400">· {period} · % indicators</span></p>
          <div className="h-72">
            <ResponsiveContainer>
              <BarChart data={btaData} margin={{ bottom: 40 }}>
                <CartesianGrid vertical={false} stroke="#e5ede6" />
                <XAxis dataKey="name" tick={{ fontSize: 9 }} interval={0} angle={-30} textAnchor="end" tickLine={false} axisLine={false} height={60} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 10 }} tickLine={false} axisLine={false} width={28} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} verticalAlign="top" />
                <Bar dataKey="Baseline" fill="#CBDACC" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Actual" fill="#14532D" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Target" fill="#EAB308" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card className="p-4">
          <p className="mb-3 text-sm font-semibold text-forest-950">Historical trend <span className="font-normal text-gray-400">· {focusInd.name}</span></p>
          <div className="h-72">
            <ResponsiveContainer>
              <LineChart data={trend}>
                <CartesianGrid vertical={false} stroke="#e5ede6" />
                <XAxis dataKey="period" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 10 }} tickLine={false} axisLine={false} width={36} domain={[0, Math.max(focusInd.target * 1.1, 10)]} />
                <Tooltip />
                <ReferenceLine y={focusInd.target} stroke="#EAB308" strokeDasharray="6 4" label={{ value: `Target ${focusInd.target}`, fontSize: 10, fill: '#a16207', position: 'insideTopRight' }} />
                <ReferenceLine y={focusInd.baseline} stroke="#86A789" strokeDasharray="3 3" label={{ value: `Baseline ${focusInd.baseline}`, fontSize: 10, fill: '#506e53', position: 'insideBottomRight' }} />
                <Line type="monotone" dataKey="actual" name="Actual" stroke="#14532D" strokeWidth={3} dot={{ r: 4 }} connectNulls />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <Card className="p-4">
        <p className="mb-3 text-sm font-semibold text-forest-950">Purok-level comparison <span className="font-normal text-gray-400">· {focusInd.name} · {period}</span></p>
        {purokData.length === 0 ? <p className="flex items-center gap-2 rounded-xl bg-sage-50 p-4 text-sm text-gray-500"><Info className="size-4" /> No purok-level records for this indicator and period. Use “Record data” to add purok values. (Demo data includes purok values for household segregation, set-out, and IEC penetration in Q4.)</p> : (
          <div className="h-64">
            <ResponsiveContainer>
              <BarChart data={purokData}>
                <CartesianGrid vertical={false} stroke="#e5ede6" />
                <XAxis dataKey="purok" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} interval={0} />
                <YAxis tick={{ fontSize: 10 }} tickLine={false} axisLine={false} width={28} />
                <Tooltip />
                <ReferenceLine y={focusInd.target} stroke="#EAB308" strokeDasharray="6 4" />
                <Bar dataKey="value" name={focusInd.unit === '%' ? 'Actual (%)' : 'Actual'} fill="#86A789" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sage-100 px-4 py-3">
          <p className="text-sm font-semibold text-forest-950">Indicator matrix · {period} · {purok === 'all' ? 'Barangay-wide' : purokName(Number(purok))}</p>
          <p className="text-[11px] text-gray-500">All baseline/target/actual values are configurable demonstration data.</p>
        </div>
        <Table head={['Indicator', 'Baseline', 'Target', 'Actual', '% of target', 'Data source', 'Responsible', 'Verification', '']} empty={rows.length === 0}>
          {rows.map((r) => (
            <tr key={r.ind.id} className={cx(r.ind.id === focus && 'bg-sage-50/70')}>
              <td className="min-w-48 px-3 py-3"><button onClick={() => setFocus(r.ind.id)} className="text-left text-sm font-medium text-forest-950 hover:underline">{r.ind.name}</button><p className="text-[10px] uppercase tracking-wide text-sage-500">{r.ind.group}</p></td>
              <td className="px-3 py-3 tabular-nums">{r.ind.baseline}{r.ind.unit === '%' && '%'}</td>
              <td className="px-3 py-3 tabular-nums">{r.ind.target}{r.ind.unit === '%' && '%'}</td>
              <td className="px-3 py-3 font-semibold tabular-nums">{r.actual !== undefined ? `${r.actual}${r.ind.unit === '%' ? '%' : ''}` : <span className="font-normal text-gray-400">No data</span>}</td>
              <td className="min-w-32 px-3 py-3">{r.pct !== undefined ? <><Progress value={r.pct} barClass={r.pct >= 75 ? 'bg-forest-700' : r.pct >= 50 ? 'bg-gold-500' : 'bg-red-500'} /><span className="text-[11px] font-semibold">{r.pct}%</span></> : '—'}</td>
              <td className="px-3 py-3 text-xs text-gray-600">{r.ind.dataSource}</td>
              <td className="px-3 py-3 text-xs text-gray-600">{r.ind.responsible}</td>
              <td className="px-3 py-3">
                {r.rec ? (admin ? (
                  <select value={r.rec.verification} onChange={(e) => { setRecordVerification(r.rec!.id, e.target.value as MonitoringRecord['verification']); toast('Verification status updated.') }} className={cx('rounded-full border-0 px-2 py-0.5 text-[11px] font-semibold', VER_STYLE[r.rec.verification])} aria-label="Verification status">
                    <option>Verified</option><option>For Validation</option><option>Unverified</option>
                  </select>
                ) : <Badge className={VER_STYLE[r.rec.verification]}>{r.rec.verification}</Badge>) : <span className="text-xs text-gray-400">—</span>}
              </td>
              <td className="px-3 py-3 text-right">{admin && <button aria-label="Edit indicator" onClick={() => setIndEdit(structuredClone(r.ind))} className="rounded-lg p-2 hover:bg-sage-100"><Pencil className="size-4" /></button>}</td>
            </tr>
          ))}
        </Table>
      </Card>

      <Card className="border-dashed p-4">
        <p className="flex items-center gap-2 text-sm font-semibold text-forest-950"><Activity className="size-4 text-blue-600" /> DUGTONG operational data <span className="text-[11px] font-normal text-gray-500">(supporting evidence only)</span></p>
        <p className="mt-1 text-xs text-gray-500">App usage is not automatic evidence of actual waste-management compliance. Official indicator values above must come from verified field data sources.</p>
        <div className="mt-3 grid grid-cols-2 gap-3 text-sm md:grid-cols-5">
          <div><p className="text-[11px] text-gray-500">Registered users</p><p className="font-display text-lg font-bold">{db.users.length}</p></div>
          <div><p className="text-[11px] text-gray-500">Reports submitted</p><p className="font-display text-lg font-bold">{db.reports.length}</p></div>
          <div><p className="text-[11px] text-gray-500">Reports resolved</p><p className="font-display text-lg font-bold">{resolvedPct}%</p></div>
          <div><p className="text-[11px] text-gray-500">Competing collection points</p><p className="font-display text-lg font-bold">{db.collectionPoints.filter((c) => c.active).length}</p></div>
          <div><p className="text-[11px] text-gray-500">IEC material views</p><p className="font-display text-lg font-bold">{iecViews.toLocaleString()}</p></div>
        </div>
      </Card>

      <Modal open={!!rec} onClose={() => setRec(null)} title="Record monitoring data" footer={<><Button variant="ghost" onClick={() => setRec(null)}>Cancel</Button><Button onClick={saveRecord}>{admin ? 'Save record' : 'Submit for validation'}</Button></>}>
        {rec && (
          <div className="space-y-4">
            <Field label="Indicator">{(id) => <Select id={id} value={rec.indicatorId} onChange={(e) => setRec({ ...rec, indicatorId: e.target.value })}>{db.indicators.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}</Select>}</Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Reporting period">{(id) => <Select id={id} value={rec.period} onChange={(e) => setRec({ ...rec, period: e.target.value })}>{PERIODS.map((p) => <option key={p}>{p}</option>)}</Select>}</Field>
              <Field label="Scope">{(id) => <Select id={id} value={rec.purokId} onChange={(e) => setRec({ ...rec, purokId: e.target.value })}><option value="">Barangay-wide</option>{db.puroks.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select>}</Field>
            </div>
            <Field label={`Actual value (${db.indicators.find((i) => i.id === rec.indicatorId)?.unit})`}>{(id) => <Input id={id} type="number" min={0} value={rec.value} onChange={(e) => setRec({ ...rec, value: e.target.value })} />}</Field>
            {admin ? <Field label="Verification status">{(id) => <Select id={id} value={rec.verification} onChange={(e) => setRec({ ...rec, verification: e.target.value as MonitoringRecord['verification'] })}><option>Verified</option><option>For Validation</option><option>Unverified</option></Select>}</Field> : <p className="rounded-lg bg-amber-50 p-2 text-xs text-amber-800">Stakeholder submissions are marked “For Validation” until reviewed by an administrator.</p>}
            <Field label="Notes / evidence reference">{(id) => <Textarea id={id} value={rec.notes} onChange={(e) => setRec({ ...rec, notes: e.target.value })} />}</Field>
            {recordFor(rec.indicatorId, rec.period, rec.purokId === '' ? undefined : Number(rec.purokId)) && <p className="text-xs text-amber-700">An existing record for this indicator, period, and scope will be replaced (last recorded {fmtDate(recordFor(rec.indicatorId, rec.period, rec.purokId === '' ? undefined : Number(rec.purokId))!.recordedAt)}).</p>}
          </div>
        )}
      </Modal>

      <Modal open={!!indEdit} onClose={() => setIndEdit(null)} title="Edit indicator" footer={<><Button variant="ghost" onClick={() => setIndEdit(null)}>Cancel</Button><Button onClick={() => { if (!indEdit || indEdit.name.trim().length < 4 || indEdit.target <= 0) return toast('Name and a positive target are required.', 'error'); upsertIndicator(indEdit); setIndEdit(null); toast('Indicator updated.') }}>Save</Button></>}>
        {indEdit && (
          <div className="space-y-4">
            <Field label="Indicator name">{(id) => <Input id={id} value={indEdit.name} onChange={(e) => setIndEdit({ ...indEdit, name: e.target.value })} />}</Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Baseline">{(id) => <Input id={id} type="number" value={indEdit.baseline} onChange={(e) => setIndEdit({ ...indEdit, baseline: Number(e.target.value) })} />}</Field>
              <Field label="Target">{(id) => <Input id={id} type="number" value={indEdit.target} onChange={(e) => setIndEdit({ ...indEdit, target: Number(e.target.value) })} />}</Field>
            </div>
            <Field label="Data source">{(id) => <Input id={id} value={indEdit.dataSource} onChange={(e) => setIndEdit({ ...indEdit, dataSource: e.target.value })} />}</Field>
            <Field label="Responsible stakeholder">{(id) => <Input id={id} value={indEdit.responsible} onChange={(e) => setIndEdit({ ...indEdit, responsible: e.target.value })} />}</Field>
          </div>
        )}
      </Modal>
    </div>
  )
}
