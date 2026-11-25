import { lazy, Suspense, useRef, useState } from 'react'
import { BadgeCheck, FileJson, Layers, Trash2, Upload } from 'lucide-react'
import type { FeatureCollection } from 'geojson'
import { useStore } from '../../lib/store'
import { MINTAL_CENTER } from '../../lib/constants'
import { clean, fmtDateTime } from '../../lib/utils'
import { Badge, Button, Card, EmptyState, Field, Input, PageHeader, Skeleton, Toggle, useConfirm, useToast } from '../../components/ui'

const MapView = lazy(() => import('../../components/MapView'))

function validate(json: unknown): FeatureCollection {
  const j = json as FeatureCollection
  if (!j || j.type !== 'FeatureCollection' || !Array.isArray(j.features)) throw new Error('File must be a GeoJSON FeatureCollection.')
  if (!j.features.length) throw new Error('The FeatureCollection has no features.')
  const ok = ['Point', 'MultiPoint', 'LineString', 'MultiLineString', 'Polygon', 'MultiPolygon']
  for (const f of j.features) if (!f.geometry || !ok.includes(f.geometry.type)) throw new Error(`Unsupported or missing geometry: ${f.geometry?.type ?? 'none'}.`)
  return j
}

const TEMPLATE: FeatureCollection = {
  type: 'FeatureCollection',
  features: [
    { type: 'Feature', properties: { name: 'Example collection point', kind: 'collection_point', purok: 5 }, geometry: { type: 'Point', coordinates: [MINTAL_CENTER[1], MINTAL_CENTER[0]] } },
    { type: 'Feature', properties: { name: 'Example route', authority: 'Barangay Mintal' }, geometry: { type: 'LineString', coordinates: [[MINTAL_CENTER[1] - 0.002, MINTAL_CENTER[0]], [MINTAL_CENTER[1] + 0.002, MINTAL_CENTER[0] + 0.001]] } },
  ],
}

export default function AdminMap() {
  const { db, addLayer, removeLayer } = useStore()
  const toast = useToast()
  const confirm = useConfirm()
  const fileRef = useRef<HTMLInputElement>(null)
  const [name, setName] = useState('')
  const [verified, setVerified] = useState(true)
  const [preview, setPreview] = useState<FeatureCollection | null>(null)
  const [err, setErr] = useState('')

  const onFile = async (f?: File) => {
    setErr('')
    setPreview(null)
    if (!f) return
    if (f.size > 3 * 1024 * 1024) return setErr('File is larger than 3 MB. Simplify geometry before uploading.')
    try {
      const gj = validate(JSON.parse(await f.text()))
      setPreview(gj)
      if (!name) setName(f.name.replace(/\.(geo)?json$/i, ''))
    } catch (e) {
      setErr(e instanceof SyntaxError ? 'The file is not valid JSON.' : (e as Error).message)
    }
  }
  const save = async () => {
    if (!preview) return
    if (clean(name).length < 3) return setErr('Enter a layer name.')
    if (verified && !(await confirm({ title: 'Mark as verified project data?', body: 'Verified layers are shown to residents as official Project DUGTONG GIS data. Only confirm if this data has been validated by the project team.', confirmLabel: 'Confirm verified' }))) return
    try {
      addLayer(clean(name, 80), preview, verified)
      toast(`Layer uploaded with ${preview.features.length} features.`)
      setPreview(null)
      setName('')
      if (fileRef.current) fileRef.current.value = ''
    } catch (e) {
      setErr((e as Error).message.includes('quota') ? 'Browser storage is full.' : (e as Error).message)
    }
  }

  return (
    <div>
      <PageHeader title="GIS Map Data" icon={Layers} subtitle="Upload Project DUGTONG GeoJSON files (collection points, MRFs, routes, boundaries)." />
      <div className="grid gap-5 lg:grid-cols-[400px_1fr]">
        <div className="space-y-5">
          <Card className="space-y-4 p-5">
            <p className="text-sm font-semibold text-forest-950">Upload GeoJSON layer</p>
            <input ref={fileRef} type="file" accept=".geojson,.json,application/geo+json,application/json" onChange={(e) => onFile(e.target.files?.[0])} className="block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-forest-900 file:px-3 file:py-2 file:text-sm file:font-semibold file:text-white" aria-label="GeoJSON file" />
            {err && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-700">{err}</p>}
            {preview && <p className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800">Valid FeatureCollection · {preview.features.length} features ({[...new Set(preview.features.map((f) => f.geometry.type))].join(', ')})</p>}
            <Field label="Layer name">{(id) => <Input id={id} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g., Official MRF locations 2026" />}</Field>
            <Toggle checked={verified} onChange={setVerified} label="Verified project data" description="Turn off for draft or unvalidated uploads." />
            <Button className="w-full" icon={Upload} onClick={save} disabled={!preview}>Save layer</Button>
            <button onClick={() => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(TEMPLATE, null, 2)], { type: 'application/geo+json' })); a.download = 'dugtong-template.geojson'; a.click() }} className="flex items-center gap-1.5 text-xs font-semibold text-forest-700 hover:underline"><FileJson className="size-3.5" /> Download a GeoJSON template</button>
            <p className="text-[11px] text-gray-500">Coordinates must be WGS84 (longitude, latitude). Include a <code>name</code> property for popups and search. Data is stored on this device in demo mode.</p>
          </Card>
          <Card>
            <p className="border-b border-sage-100 px-4 py-3 text-sm font-semibold text-forest-950">Uploaded layers</p>
            {db.layers.length === 0 ? <EmptyState icon={Layers} title="No layers uploaded" body="Until official data is uploaded, the map shows clearly labeled demonstration data." /> : (
              <ul className="divide-y divide-sage-100">
                {db.layers.map((l) => (
                  <li key={l.id} className="flex items-center gap-3 px-4 py-3">
                    <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{l.name}</p><p className="text-[11px] text-gray-500">{l.geojson.features.length} features · {fmtDateTime(l.uploadedAt)}</p></div>
                    {l.verified ? <Badge className="bg-forest-100 text-forest-900"><BadgeCheck className="size-3" /> Verified</Badge> : <Badge className="bg-amber-100 text-amber-800">Unverified</Badge>}
                    <button aria-label="Remove layer" onClick={async () => { if (await confirm({ title: `Remove "${l.name}"?`, confirmLabel: 'Remove', danger: true })) { removeLayer(l.id); toast('Layer removed.') } }} className="rounded-lg p-2 text-red-600 hover:bg-red-50"><Trash2 className="size-4" /></button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
        <Card className="overflow-hidden">
          <p className="border-b border-sage-100 px-4 py-3 text-sm font-semibold text-forest-950">{preview ? 'Preview (not yet saved)' : 'All uploaded layers'}</p>
          <Suspense fallback={<Skeleton className="h-[560px] rounded-none" />}>
            <MapView layers={preview ? [{ id: 'preview', name: name || 'Preview', verified, geojson: preview, uploadedAt: '', uploadedBy: '' }] : db.layers} className="h-[560px] w-full" />
          </Suspense>
        </Card>
      </div>
    </div>
  )
}
