import { useState } from 'react'
import { Crown, Handshake, Pencil, Plus, Recycle, Wallet } from 'lucide-react'
import { useStore } from '../../lib/store'
import { purokName } from '../../lib/constants'
import { clean, fmtDate, peso, uid, ymd } from '../../lib/utils'
import { Badge, Button, Card, DemoTag, Field, Input, Modal, PageHeader, Select, Stat, Table, Tabs, useToast } from '../../components/ui'
import type { MarketplaceListing, Sponsorship, SubscriptionPlan } from '../../lib/types'

const SP_STATUS: Sponsorship['status'][] = ['Proposed', 'Approved', 'Active', 'Completed']

export default function AdminRevenue() {
  const { db, upsertSponsorship, updateListing, updatePlanPrice } = useStore()
  const toast = useToast()
  const [tab, setTab] = useState<'subs' | 'sponsors' | 'market'>('subs')
  const [sp, setSp] = useState<Sponsorship | null>(null)
  const [planEdit, setPlanEdit] = useState<SubscriptionPlan | null>(null)
  const active = db.subscriptions.filter((s) => s.status === 'active')
  const mrr = active.reduce((a, s) => { const p = db.plans.find((x) => x.id === s.planId)!; return a + (s.billing === 'monthly' ? p.monthly : p.annual / 12) }, 0)
  const sponsorTotal = db.sponsorships.filter((s) => s.status !== 'Proposed').reduce((a, s) => a + s.amount, 0)
  const marketValue = db.listings.filter((l) => l.status === 'Sold').reduce((a, l) => a + l.quantityKg * l.pricePerKg, 0)

  return (
    <div>
      <PageHeader title="Revenue & Partnerships" icon={Wallet} subtitle="Financial sustainability modules. All amounts are simulated sample values." actions={<DemoTag>Simulated</DemoTag>} />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Active premium subscriptions" value={active.length} icon={Crown} tone="gold" />
        <Stat label="Est. monthly recurring (sim.)" value={peso(Math.round(mrr))} />
        <Stat label="Committed sponsorships" value={peso(sponsorTotal)} icon={Handshake} />
        <Stat label="Recyclables sold via MRF" value={peso(marketValue)} icon={Recycle} />
      </div>
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'subs', label: 'Subscriptions & pricing' }, { value: 'sponsors', label: 'Sponsorships & campaigns', count: db.sponsorships.length }, { value: 'market', label: 'Recyclables marketplace', count: db.listings.length }]} />

      {tab === 'subs' && (
        <div className="space-y-5">
          <div className="grid gap-3 md:grid-cols-3">
            {db.plans.map((p) => (
              <Card key={p.id} className="p-4">
                <div className="flex items-start justify-between"><div><p className="font-semibold text-forest-950">{p.name}</p><p className="text-xs text-gray-500">{p.audience}</p></div>{p.id !== 'free' && <button aria-label="Edit price" onClick={() => setPlanEdit(structuredClone(p))} className="rounded-lg p-2 hover:bg-sage-100"><Pencil className="size-4" /></button>}</div>
                <p className="mt-2 font-display text-xl font-bold">{p.monthly ? `${peso(p.monthly)}/mo · ${peso(p.annual)}/yr` : 'Free'}</p>
                <p className="text-xs text-gray-500">{active.filter((s) => s.planId === p.id).length} active subscribers</p>
              </Card>
            ))}
          </div>
          <Card>
            <Table head={['Subscriber', 'Plan', 'Billing', 'Started', 'Renews', 'Status']} empty={db.subscriptions.length === 0}>
              {db.subscriptions.map((s) => (
                <tr key={s.id}>
                  <td className="px-3 py-3 font-medium">{db.users.find((u) => u.id === s.userId)?.name ?? 'Deleted user'}</td>
                  <td className="px-3 py-3 text-sm">{db.plans.find((p) => p.id === s.planId)?.name}</td>
                  <td className="px-3 py-3 text-xs capitalize">{s.billing}</td>
                  <td className="px-3 py-3 text-xs">{fmtDate(s.startedAt)}</td>
                  <td className="px-3 py-3 text-xs">{fmtDate(s.renewsAt)}</td>
                  <td className="px-3 py-3"><Badge className={s.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'}>{s.status} (sim.)</Badge></td>
                </tr>
              ))}
            </Table>
          </Card>
        </div>
      )}

      {tab === 'sponsors' && (
        <Card>
          <div className="flex items-center justify-between border-b border-sage-100 px-4 py-3"><p className="text-sm text-gray-600">Approved local business sponsorships and sponsored environmental campaigns. Sponsors never influence competition outcomes.</p><Button size="sm" icon={Plus} onClick={() => setSp({ id: uid('sp'), sponsor: '', campaign: '', status: 'Proposed', amount: 0, startDate: ymd(new Date()) })}>Add</Button></div>
          <Table head={['Sponsor', 'Campaign', 'Amount', 'Start', 'Status', '']}>
            {db.sponsorships.map((s) => (
              <tr key={s.id}>
                <td className="px-3 py-3 font-medium">{s.sponsor}</td>
                <td className="px-3 py-3 text-sm text-gray-600">{s.campaign}</td>
                <td className="px-3 py-3 tabular-nums">{peso(s.amount)}</td>
                <td className="px-3 py-3 text-xs">{fmtDate(s.startDate)}</td>
                <td className="px-3 py-3"><Badge className={s.status === 'Active' ? 'bg-green-100 text-green-800' : s.status === 'Proposed' ? 'bg-amber-100 text-amber-800' : undefined}>{s.status}</Badge></td>
                <td className="px-3 py-3 text-right"><button aria-label="Edit" onClick={() => setSp(structuredClone(s))} className="rounded-lg p-2 hover:bg-sage-100"><Pencil className="size-4" /></button></td>
              </tr>
            ))}
          </Table>
        </Card>
      )}

      {tab === 'market' && (
        <Card>
          <Table head={['Material', 'Qty', 'Price/kg', 'Value', 'Seller', 'Buyer', 'Status']}>
            {db.listings.map((l) => (
              <tr key={l.id}>
                <td className="px-3 py-3 font-medium">{l.material}</td>
                <td className="px-3 py-3 tabular-nums">{l.quantityKg} kg</td>
                <td className="px-3 py-3 tabular-nums">{peso(l.pricePerKg)}</td>
                <td className="px-3 py-3 tabular-nums">{peso(l.quantityKg * l.pricePerKg)}</td>
                <td className="px-3 py-3 text-xs">{l.sellerAlias}<br /><span className="text-gray-400">{purokName(l.purokId)}</span></td>
                <td className="px-3 py-3"><Select value={l.buyer ?? ''} onChange={(e) => { updateListing(l.id, l.status, e.target.value || undefined); toast('Buyer updated.') }} className="h-8 w-44 py-0 text-xs" aria-label="Buyer"><option value="">— None —</option>{db.orgs.filter((o) => o.type === 'Recovery Enterprise' || o.type === 'Private Sector').map((o) => <option key={o.id} value={o.name}>{o.name}</option>)}</Select></td>
                <td className="px-3 py-3"><Select value={l.status} onChange={(e) => { updateListing(l.id, e.target.value as MarketplaceListing['status']); toast('Listing updated.') }} className="h-8 w-28 py-0 text-xs" aria-label="Status"><option>Open</option><option>Reserved</option><option>Sold</option></Select></td>
              </tr>
            ))}
          </Table>
        </Card>
      )}

      <Modal open={!!sp} onClose={() => setSp(null)} title="Sponsorship" footer={<><Button variant="ghost" onClick={() => setSp(null)}>Cancel</Button><Button onClick={() => { if (!sp || clean(sp.sponsor).length < 2 || clean(sp.campaign).length < 3) return toast('Sponsor and campaign are required.', 'error'); if (sp.amount < 0) return toast('Amount cannot be negative.', 'error'); upsertSponsorship({ ...sp, sponsor: clean(sp.sponsor, 100), campaign: clean(sp.campaign, 120) }); setSp(null); toast('Sponsorship saved.') }}>Save</Button></>}>
        {sp && (
          <div className="space-y-4">
            <Field label="Sponsor">{(id) => <Input id={id} value={sp.sponsor} onChange={(e) => setSp({ ...sp, sponsor: e.target.value })} />}</Field>
            <Field label="Campaign">{(id) => <Input id={id} value={sp.campaign} onChange={(e) => setSp({ ...sp, campaign: e.target.value })} />}</Field>
            <div className="grid grid-cols-3 gap-3">
              <Field label="Amount (₱)">{(id) => <Input id={id} type="number" min={0} value={sp.amount} onChange={(e) => setSp({ ...sp, amount: Number(e.target.value) })} />}</Field>
              <Field label="Start">{(id) => <Input id={id} type="date" value={sp.startDate} onChange={(e) => setSp({ ...sp, startDate: e.target.value })} />}</Field>
              <Field label="Status">{(id) => <Select id={id} value={sp.status} onChange={(e) => setSp({ ...sp, status: e.target.value as Sponsorship['status'] })}>{SP_STATUS.map((s) => <option key={s}>{s}</option>)}</Select>}</Field>
            </div>
          </div>
        )}
      </Modal>
      <Modal open={!!planEdit} onClose={() => setPlanEdit(null)} title={`Sample pricing · ${planEdit?.name}`} footer={<><Button variant="ghost" onClick={() => setPlanEdit(null)}>Cancel</Button><Button onClick={() => { if (!planEdit || planEdit.monthly < 0 || planEdit.annual < 0) return toast('Prices cannot be negative.', 'error'); updatePlanPrice(planEdit.id, planEdit.monthly, planEdit.annual); setPlanEdit(null); toast('Pricing updated.') }}>Save</Button></>}>
        {planEdit && (
          <div className="grid grid-cols-2 gap-3">
            <Field label="Monthly (₱)">{(id) => <Input id={id} type="number" min={0} value={planEdit.monthly} onChange={(e) => setPlanEdit({ ...planEdit, monthly: Number(e.target.value) })} />}</Field>
            <Field label="Annual (₱)">{(id) => <Input id={id} type="number" min={0} value={planEdit.annual} onChange={(e) => setPlanEdit({ ...planEdit, annual: Number(e.target.value) })} />}</Field>
          </div>
        )}
      </Modal>
    </div>
  )
}
