import type { Point } from 'geojson'
import { useMemo, useState } from 'react'
import { AlertTriangle, BadgeCheck, Crosshair, Layers, Search, X } from 'lucide-react'
import { useStore } from '../../lib/store'
import { Card, DemoTag, Input, useToast, cx } from '../../components/ui'
import MapView, { KIND_STYLE } from '../../components/MapView'
import type { MapFeature } from '../../lib/types'

type FilterKey = MapFeature['kind'] | 'brgy_route' | 'cenro_route'
const FILTERS: { key: FilterKey; label: string; color: string; dashed?: boolean }[] = [
  { key: 'collection_point', label: 'Collection points', color: KIND_STYLE.collection_point.color },
  { key: 'mrf', label: 'MRFs', color: KIND_STYLE.mrf.color },
  { key: 'brgy_route', label: 'Barangay routes', color: '#14532D', dashed: true },
  { key: 'cenro_route', label: 'CENRO routes', color: '#EA580C', dashed: true },
  { key: 'stakeholder', label: 'Stakeholder facilities', color: KIND_STYLE.stakeholder.color },
  { key: 'incident', label: 'Reported incidents', color: KIND_STYLE.incident.color },
]

export default function MapPage() {
  const { db } = useStore()
  const toast = useToast()
  const [on, setOn] = useState<Set<FilterKey>>(new Set(FILTERS.map((f) => f.key)))
  const [q, setQ] = useState('')
  const [fly, setFly] = useState<[number, number] | null>(null)
  const [me, setMe] = useState<[number, number] | null>(null)
  const [showDemo, setShowDemo] = useState(true)
  const [panel, setPanel] = useState(false)
  const [locating, setLocating] = useState(false)
  const verifiedLayers = db.layers.filter((l) => l.verified)
  const hasVerified = verifiedLayers.length > 0

  // Collection points are managed in Competition Admin and shown here as map features.
  const allFeatures = useMemo<MapFeature[]>(() => [
    ...db.collectionPoints.filter((c) => c.active).map((c) => ({ id: c.id, kind: 'collection_point' as const, name: `Collection Point — ${c.name}`, description: c.type === 'market' ? 'Market collection point.' : `Serves about ${c.householdsServed} households.`, lat: c.lat, lng: c.lng, purokId: c.purokId, demo: c.demo })),
    ...db.features.filter((f) => f.kind !== 'collection_point'),
  ], [db.collectionPoints, db.features])
  const features = allFeatures.filter((f) => on.has(f.kind) && (showDemo || !f.demo))
  const routes = db.routes.filter((r) => (showDemo || !r.demo) && on.has(r.authority === 'CENRO Davao City' ? 'cenro_route' : 'brgy_route'))
  const incidents = on.has('incident') ? db.reports.filter((r) => r.status !== 'Resolved') : []

  const results = useMemo(() => {
    const s = q.trim().toLowerCase()
    if (s.length < 2) return []
    const fromFeatures = allFeatures.map((f) => ({ id: f.id, name: f.name, sub: KIND_STYLE[f.kind].label, pos: [f.lat, f.lng] as [number, number] }))
    const fromLayers = db.layers.flatMap((l) => l.geojson.features.filter((f) => f.geometry?.type === 'Point').map((f, i) => {
      const p = (f.properties ?? {}) as Record<string, unknown>
      const c = (f.geometry as Point).coordinates
      return { id: `${l.id}_${i}`, name: String(p.name ?? p.Name ?? 'Feature'), sub: l.name, pos: [c[1], c[0]] as [number, number] }
    }))
    const fromPuroks = allFeatures.filter((f) => f.purokId !== undefined).map((f) => ({ id: `pk_${f.id}`, name: `Purok ${f.purokId}`, sub: f.name, pos: [f.lat, f.lng] as [number, number] }))
    return [...fromFeatures, ...fromLayers, ...fromPuroks].filter((r) => r.name.toLowerCase().includes(s) || r.sub.toLowerCase().includes(s)).slice(0, 6)
  }, [q, allFeatures, db.layers])

  const locate = () => {
    if (!navigator.geolocation) return toast('Location is not available on this device.', 'error')
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (p) => {
        const pos: [number, number] = [p.coords.latitude, p.coords.longitude]
        setMe(pos)
        setFly(pos)
        setLocating(false)
      },
      () => {
        setLocating(false)
        toast('Location permission denied or unavailable.', 'warning')
      },
      { enableHighAccuracy: true, timeout: 10000 },
    )
  }

  const toggle = (k: FilterKey) => {
    const n = new Set(on)
    if (n.has(k)) n.delete(k)
    else n.add(k)
    setOn(n)
  }

  const filterList = (
    <div className="space-y-1">
      {FILTERS.map((f) => (
        <label key={f.key} className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm hover:bg-sage-50">
          <input type="checkbox" checked={on.has(f.key)} onChange={() => toggle(f.key)} className="size-4 accent-forest-800" />
          {f.dashed ? <span className="h-1 w-4 rounded" style={{ background: f.color }} /> : <span className="size-3 rounded-full" style={{ background: f.color }} />}
          <span className="text-forest-950">{f.label}</span>
        </label>
      ))}
      {hasVerified && (
        <label className="mt-2 flex items-center gap-2.5 border-t border-sage-100 px-2 pt-2.5 text-sm">
          <input type="checkbox" checked={showDemo} onChange={(e) => setShowDemo(e.target.checked)} className="size-4 accent-forest-800" /> Show demonstration data
        </label>
      )}
    </div>
  )

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h1 className="font-display text-xl font-bold text-forest-950 md:text-2xl">Waste Management Map</h1>
        {hasVerified ? <span className="inline-flex items-center gap-1 rounded-full bg-forest-100 px-2.5 py-1 text-[11px] font-bold text-forest-900"><BadgeCheck className="size-3.5" /> Verified GIS data loaded</span> : <DemoTag>Demo map data</DemoTag>}
      </div>
      {showDemo && (
        <div className="mb-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" />
          <p>Markers with dashed routes and faded pins are <b>illustrative demonstration data</b>, not verified facility locations or routes. Official Project DUGTONG GIS data will appear here once uploaded (GeoJSON) by an administrator.</p>
        </div>
      )}
      <div className="grid gap-4 lg:grid-cols-[1fr_260px]">
        <div className="relative overflow-hidden rounded-2xl border border-sage-200 shadow-sm">
          <MapView features={features} routes={routes} incidents={incidents} layers={db.layers.filter((l) => l.verified || showDemo)} flyTo={fly} me={me} className="h-[calc(100dvh-380px)] min-h-[340px] w-full md:h-[620px]" />
          {/* search */}
          <div className="absolute left-3 right-14 top-3 z-[400] md:right-auto md:w-80">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search facility or purok…" className="h-10 pl-9 pr-8 shadow-md" aria-label="Search map" />
              {q && <button aria-label="Clear" onClick={() => setQ('')} className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-gray-400"><X className="size-4" /></button>}
            </div>
            {results.length > 0 && (
              <ul className="mt-1 overflow-hidden rounded-xl border border-sage-200 bg-white shadow-lg">
                {results.map((r) => (
                  <li key={r.id}><button onClick={() => { setFly(r.pos); setQ('') }} className="block w-full px-3 py-2 text-left hover:bg-sage-50"><span className="block text-sm font-medium text-forest-950">{r.name}</span><span className="block text-[11px] text-gray-500">{r.sub}</span></button></li>
                ))}
              </ul>
            )}
            {q.trim().length >= 2 && results.length === 0 && <p className="mt-1 rounded-xl bg-white px-3 py-2 text-xs text-gray-500 shadow">No matches found.</p>}
          </div>
          <div className="absolute right-3 top-3 z-[400] flex flex-col gap-2">
            <button onClick={locate} aria-label="Show my location" className={cx('flex size-10 items-center justify-center rounded-xl bg-white text-forest-900 shadow-md', locating && 'animate-pulse')}><Crosshair className="size-5" /></button>
            <button onClick={() => setPanel(!panel)} aria-label="Map filters" className="flex size-10 items-center justify-center rounded-xl bg-white text-forest-900 shadow-md lg:hidden"><Layers className="size-5" /></button>
          </div>
          {panel && <div className="absolute bottom-3 left-3 right-3 z-[400] animate-fade-up rounded-2xl bg-white p-3 shadow-xl lg:hidden">{filterList}</div>}
        </div>
        <div className="hidden space-y-4 lg:block">
          <Card className="p-3">
            <p className="mb-2 px-2 text-xs font-bold uppercase tracking-wider text-sage-500">Map layers</p>
            {filterList}
          </Card>
          <Card className="p-4 text-xs text-gray-600">
            <p className="mb-2 font-semibold text-forest-950">Data sources</p>
            <ul className="space-y-1.5">
              <li>Base map: © OpenStreetMap contributors</li>
              <li>{allFeatures.filter((f) => f.demo).length} demo facilities · {db.routes.length} demo routes</li>
              <li>{db.layers.length} uploaded GeoJSON layer(s){hasVerified && `, ${verifiedLayers.length} verified`}</li>
              <li>{incidents.length} open reported incidents</li>
            </ul>
          </Card>
        </div>
      </div>
    </div>
  )
}
