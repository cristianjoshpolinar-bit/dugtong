import { useState } from 'react'
import { useStore } from '../lib/store'
import { Button, Field, Select, useToast, cx } from './ui'

// Lets a resident, vendor, or landlord pick the collection point they set out waste at.
export function CollectionPointPicker({ onDone, compact }: { onDone?: () => void; compact?: boolean }) {
  const { db, user, setMyCollectionPoint } = useStore()
  const toast = useToast()
  const options = db.collectionPoints.filter((c) => c.active && (user?.role === 'vendor' ? c.type === 'market' : c.type === 'residential'))
  const sorted = [...options].sort((a, b) => Number(b.purokId === user?.purokId) - Number(a.purokId === user?.purokId) || a.purokId - b.purokId)
  const [val, setVal] = useState(user?.collectionPointId ?? sorted[0]?.id ?? '')
  return (
    <div className={cx('flex flex-col gap-2 sm:flex-row sm:items-end', compact && 'sm:flex-col sm:items-stretch')}>
      <Field label="Your collection point">
        {(id) => (
          <Select id={id} value={val} onChange={(e) => setVal(e.target.value)} className="bg-white">
            {sorted.map((c) => <option key={c.id} value={c.id}>{c.name}{c.purokId === user?.purokId && c.purokId !== 0 ? ' (your purok)' : ''}</option>)}
          </Select>
        )}
      </Field>
      <Button variant="gold" onClick={() => { if (!val) return; setMyCollectionPoint(val); toast('Collection point saved.'); onDone?.() }}>Save</Button>
    </div>
  )
}

