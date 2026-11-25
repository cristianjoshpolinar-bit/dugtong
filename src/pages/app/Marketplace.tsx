import { useState } from 'react'
import { Handshake, Plus, Recycle, Scale } from 'lucide-react'
import { useStore } from '../../lib/store'
import { purokName } from '../../lib/constants'
import { peso, timeAgo } from '../../lib/utils'
import { Badge, Button, Card, DemoTag, EmptyState, Field, Input, Modal, PageHeader, Segmented, Select, useToast } from '../../components/ui'

const MATERIALS = ['PET bottles (clean, sorted)', 'Corrugated cartons', 'Aluminum cans', 'Glass bottles', 'Mixed paper', 'Hard plastics', 'Scrap metal']
const STATUS_STYLE = { Open: 'bg-green-100 text-green-800', Reserved: 'bg-amber-100 text-amber-800', Sold: 'bg-gray-100 text-gray-600' }

export default function Marketplace() {
  const { db, addListing } = useStore()
  const toast = useToast()
  const [filter, setFilter] = useState<'all' | 'Open'>('Open')
  const [open, setOpen] = useState(false)
  const [f, setF] = useState({ material: MATERIALS[0], quantityKg: '', pricePerKg: '' })
  const list = db.listings.filter((l) => filter === 'all' || l.status === 'Open')

  const save = () => {
    const q = Number(f.quantityKg)
    const p = Number(f.pricePerKg)
    if (!q || q <= 0 || q > 5000) return toast('Enter a quantity between 0.1 and 5000 kg.', 'error')
    if (!p || p <= 0 || p > 500) return toast('Enter an asking price per kg.', 'error')
    addListing({ material: f.material, quantityKg: q, pricePerKg: p })
    setOpen(false)
    setF({ material: MATERIALS[0], quantityKg: '', pricePerKg: '' })
    toast('Listing posted. Partner recovery enterprises will be notified.')
  }

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title="Recyclables Marketplace" icon={Recycle} subtitle="Sell clean, sorted recyclables to partner recovery enterprises through the Barangay MRF." actions={<><DemoTag>Pilot</DemoTag><Button size="sm" icon={Plus} onClick={() => setOpen(true)}>List recyclables</Button></>} />
      <Card className="mb-4 flex items-start gap-3 border-forest-200 bg-forest-50 p-4 text-sm text-forest-900">
        <Handshake className="mt-0.5 size-5 shrink-0" />
        <p>Transactions are coordinated by the Barangay MRF with approved recovery partners. Prices are indicative sample values. No online payment is processed in the app.</p>
      </Card>
      <Segmented value={filter} onChange={setFilter} options={[{ value: 'Open', label: 'Open listings' }, { value: 'all', label: 'All' }]} className="mb-4" />
      {list.length === 0 ? <Card><EmptyState icon={Recycle} title="No listings yet" action={<Button onClick={() => setOpen(true)}>Create the first listing</Button>} /></Card> : (
        <div className="grid gap-3 sm:grid-cols-2">
          {list.map((l) => (
            <Card key={l.id} className="p-4">
              <div className="flex items-start justify-between gap-2">
                <p className="font-semibold text-forest-950">{l.material}</p>
                <Badge className={STATUS_STYLE[l.status]}>{l.status}</Badge>
              </div>
              <div className="mt-3 flex items-end justify-between">
                <div>
                  <p className="flex items-center gap-1 text-sm text-gray-600"><Scale className="size-3.5" /> {l.quantityKg} kg · {peso(l.pricePerKg)}/kg</p>
                  <p className="mt-0.5 text-[11px] text-gray-400">{l.sellerAlias} · {purokName(l.purokId)} · {timeAgo(l.createdAt)}</p>
                </div>
                <p className="font-display text-lg font-bold text-forest-950">{peso(l.quantityKg * l.pricePerKg)}</p>
              </div>
              {l.buyer && <p className="mt-2 rounded-lg bg-sage-50 px-2 py-1 text-[11px] text-gray-600">Buyer: {l.buyer}</p>}
            </Card>
          ))}
        </div>
      )}
      <Modal open={open} onClose={() => setOpen(false)} title="List recyclables" footer={<><Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={save}>Post listing</Button></>}>
        <div className="space-y-4">
          <Field label="Material">{(id) => <Select id={id} value={f.material} onChange={(e) => setF({ ...f, material: e.target.value })}>{MATERIALS.map((m) => <option key={m}>{m}</option>)}</Select>}</Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Quantity (kg)">{(id) => <Input id={id} type="number" min={0} step="0.1" value={f.quantityKg} onChange={(e) => setF({ ...f, quantityKg: e.target.value })} />}</Field>
            <Field label="Asking price / kg (₱)">{(id) => <Input id={id} type="number" min={0} step="0.5" value={f.pricePerKg} onChange={(e) => setF({ ...f, pricePerKg: e.target.value })} />}</Field>
          </div>
          <p className="text-xs text-gray-500">Your public alias and purok are shown — never your address or contact details.</p>
        </div>
      </Modal>
    </div>
  )
}
