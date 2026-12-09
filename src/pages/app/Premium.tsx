import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, CreditCard, Crown, Heart, Lock, Minus, Sparkles } from 'lucide-react'
import { useStore } from '../../lib/store'
import { fmtDate, peso } from '../../lib/utils'
import { Badge, Button, Card, DemoTag, Modal, PageHeader, Segmented, useConfirm, useToast, cx } from '../../components/ui'
import type { SubscriptionPlan } from '../../lib/types'

const MATRIX: { feature: string; free: boolean; landlord: boolean; business: boolean }[] = [
  { feature: 'Collection schedules & reminders', free: true, landlord: true, business: true },
  { feature: 'Collection & MRF maps', free: true, landlord: true, business: true },
  { feature: 'Digital IEC materials', free: true, landlord: true, business: true },
  { feature: 'Community reporting', free: true, landlord: true, business: true },
  { feature: 'Collection Point Champion Challenge', free: true, landlord: true, business: true },
  { feature: 'Digital waste card for all rental properties', free: true, landlord: true, business: false },
  { feature: 'New-renter orientation log & renter guide', free: true, landlord: true, business: false },
  { feature: 'Tenant-level waste monitoring', free: false, landlord: true, business: false },
  { feature: 'Bulk tenant management & combined analytics', free: false, landlord: true, business: false },
  { feature: 'Commercial waste analytics', free: false, landlord: false, business: true },
  { feature: 'Automated establishment reports', free: false, landlord: false, business: true },
  { feature: 'Downloadable compliance summaries', free: false, landlord: true, business: true },
  { feature: 'Advanced historical analytics', free: false, landlord: true, business: true },
]

export default function Premium() {
  const { db, user, mySubscription, subscribe, cancelSubscription } = useStore()
  const toast = useToast()
  const confirm = useConfirm()
  const [billing, setBilling] = useState<'monthly' | 'annual'>(mySubscription?.billing ?? 'monthly')
  const [checkout, setCheckout] = useState<SubscriptionPlan | null>(null)
  const [paying, setPaying] = useState(false)
  const current = mySubscription?.planId ?? 'free'

  const pay = async () => {
    setPaying(true)
    await new Promise((r) => setTimeout(r, 1200))
    subscribe(checkout!.id, billing)
    setPaying(false)
    setCheckout(null)
    toast(`${checkout!.name} activated (simulated — no payment was charged).`)
  }

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title="Plans & Premium" icon={Crown} subtitle="Essential community services are always free. Premium tools help sustain Project DUGTONG." actions={<DemoTag>Simulated payments</DemoTag>} />

      {mySubscription && (
        <Card className="mb-5 flex flex-col gap-3 border-gold-300 bg-gradient-to-r from-gold-50 to-white p-4 sm:flex-row sm:items-center">
          <Crown className="size-8 text-gold-600" />
          <div className="flex-1">
            <p className="font-semibold text-forest-950">You’re on {db.plans.find((p) => p.id === mySubscription.planId)?.name} ({mySubscription.billing})</p>
            <p className="text-xs text-gray-500">Started {fmtDate(mySubscription.startedAt)} · Renews {fmtDate(mySubscription.renewsAt)} · Simulated subscription</p>
          </div>
          <div className="flex gap-2">
            {user?.role === 'landlord' && <Link to="/properties"><Button size="sm">Open property tools</Button></Link>}
            {user?.role === 'vendor' && <Link to="/business"><Button size="sm">Open analytics</Button></Link>}
            <Button size="sm" variant="ghost" onClick={async () => { if (await confirm({ title: 'Cancel subscription?', body: 'You will return to the free Community plan. Your data is kept.', confirmLabel: 'Cancel subscription', danger: true })) { cancelSubscription(); toast('Subscription cancelled.') } }}>Cancel</Button>
          </div>
        </Card>
      )}

      <div className="mb-5 flex justify-center">
        <Segmented value={billing} onChange={setBilling} options={[{ value: 'monthly', label: 'Monthly' }, { value: 'annual', label: <span>Annual <span className="text-green-700">· 2 months free</span></span> }]} />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        {db.plans.map((p) => {
          const price = billing === 'monthly' ? p.monthly : p.annual
          const isCurrent = current === p.id
          const featured = p.id === 'landlord_premium'
          const relevant = p.id === 'free' || (p.id === 'landlord_premium' && user?.role === 'landlord') || (p.id === 'business_premium' && user?.role === 'vendor')
          return (
            <Card key={p.id} className={cx('relative flex flex-col p-5', featured && 'border-forest-800 ring-2 ring-forest-800', !relevant && 'opacity-80')}>
              {featured && <Badge className="absolute -top-2.5 left-5 bg-forest-900 text-white"><Sparkles className="size-3" /> Popular</Badge>}
              <p className="text-xs font-semibold uppercase tracking-wider text-sage-500">{p.audience}</p>
              <p className="mt-1 font-display text-xl font-bold text-forest-950">{p.name}</p>
              <p className="mt-3"><span className="font-display text-3xl font-bold text-forest-950">{price === 0 ? 'Free' : peso(price)}</span>{price > 0 && <span className="text-sm text-gray-500"> / {billing === 'monthly' ? 'month' : 'year'}</span>}</p>
              {price > 0 && <p className="text-[11px] text-gray-400">Sample price for demonstration</p>}
              <ul className="mt-4 flex-1 space-y-2">
                {p.features.map((f) => <li key={f} className="flex items-start gap-2 text-sm text-gray-700"><Check className="mt-0.5 size-4 shrink-0 text-forest-700" />{f}</li>)}
              </ul>
              <div className="mt-5">
                {isCurrent ? <Button variant="secondary" className="w-full" disabled>Current plan</Button>
                  : p.id === 'free' ? <Button variant="outline" className="w-full" onClick={async () => { if (await confirm({ title: 'Switch to the free plan?', confirmLabel: 'Switch' })) { cancelSubscription(); toast('Switched to Community (free).') } }}>Switch to free</Button>
                  : <Button variant={featured ? 'primary' : 'outline'} className="w-full" onClick={() => setCheckout(p)} disabled={!relevant} title={!relevant ? 'Available for the matching account type' : undefined}>{!relevant ? <><Lock className="size-4" /> For {p.id === 'landlord_premium' ? 'landlords' : 'vendors'}</> : `Choose ${p.name}`}</Button>}
              </div>
            </Card>
          )
        })}
      </div>

      <Card className="mt-6 overflow-hidden">
        <p className="border-b border-sage-100 px-4 py-3 text-sm font-semibold text-forest-950">Feature comparison</p>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="text-left text-[11px] uppercase tracking-wide text-gray-500"><th className="px-4 py-2">Feature</th><th className="px-3 py-2 text-center">Community</th><th className="px-3 py-2 text-center">Landlord</th><th className="px-3 py-2 text-center">Business</th></tr></thead>
            <tbody className="divide-y divide-sage-100">
              {MATRIX.map((r) => (
                <tr key={r.feature}><td className="px-4 py-2.5 text-gray-700">{r.feature}</td>{[r.free, r.landlord, r.business].map((v, i) => <td key={i} className="px-3 py-2.5 text-center">{v ? <Check className="mx-auto size-4 text-forest-700" /> : <Minus className="mx-auto size-4 text-gray-300" />}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card className="mt-5 flex items-start gap-3 border-forest-200 bg-forest-50 p-4 text-sm text-forest-900">
        <Heart className="mt-0.5 size-5 shrink-0" />
        <p><b>Our commitment:</b> the digital waste card and all essential services are free. Premium plans are optional extras and never influence Collection Point Champion points, rankings, rewards, or outcomes. Proceeds would support the Champion prize fund and MRF operations.</p>
      </Card>

      <Modal open={!!checkout} onClose={() => !paying && setCheckout(null)} title="Confirm subscription" footer={<><Button variant="ghost" onClick={() => setCheckout(null)} disabled={paying}>Cancel</Button><Button onClick={pay} loading={paying} icon={CreditCard}>Confirm (simulated)</Button></>}>
        {checkout && (
          <div className="space-y-4">
            <div className="rounded-xl border border-dashed border-amber-300 bg-amber-50 p-3 text-xs text-amber-800"><DemoTag>Simulated</DemoTag> No real payment is processed. A payment provider (e.g., GCash/PayMaya via a gateway) can be connected later.</div>
            <div className="flex items-center justify-between rounded-xl bg-sage-50 p-4">
              <div><p className="font-semibold text-forest-950">{checkout.name}</p><p className="text-xs text-gray-500">Billed {billing}</p></div>
              <p className="font-display text-xl font-bold text-forest-950">{peso(billing === 'monthly' ? checkout.monthly : checkout.annual)}</p>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
