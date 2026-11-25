import { useEffect, useMemo } from 'react'
import { MapContainer, TileLayer, Marker, Popup, Polyline, GeoJSON, CircleMarker, ZoomControl, useMap, useMapEvents } from 'react-leaflet'
import L from 'leaflet'
import type { CommunityReport, GeoLayer, MapFeature, MapRoute } from '../lib/types'
import { MINTAL_CENTER, purokName } from '../lib/constants'

export const KIND_STYLE: Record<MapFeature['kind'], { color: string; label: string; glyph: string }> = {
  collection_point: { color: '#16A34A', label: 'Collection point', glyph: '<path d="M6 7h12l-1 13H7L6 7z M4 7h16 M10 4h4"/>' },
  mrf: { color: '#2563EB', label: 'Materials Recovery Facility', glyph: '<path d="M7 19H4.8a1.8 1.8 0 0 1-1.6-2.7L7.2 9.5 M11 19h8.2a1.8 1.8 0 0 0 1.6-2.7l-1.2-2.1 M14 16l-3 3 3 3 M8.3 13.6 7.2 9.5 3.1 10.6 M9.3 5.6l1.1-1.9A1.8 1.8 0 0 1 13.4 3.7l3.9 6.7 M13.4 9.3 17.3 10.4 18.4 6.3"/>' },
  stakeholder: { color: '#7C3AED', label: 'Stakeholder facility', glyph: '<path d="M3 21h18 M5 21V7l7-4 7 4v14 M9 21v-6h6v6"/>' },
  incident: { color: '#DC2626', label: 'Reported incident', glyph: '<path d="M12 9v4 M12 17h.01 M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/>' },
}

const iconCache = new Map<string, L.DivIcon>()
export function pinIcon(kind: MapFeature['kind'], dim = false) {
  const k = kind + dim
  if (!iconCache.has(k)) {
    const s = KIND_STYLE[kind]
    iconCache.set(k, L.divIcon({
      className: 'dg-pin',
      iconSize: [34, 42],
      iconAnchor: [17, 40],
      popupAnchor: [0, -36],
      html: `<svg width="34" height="42" viewBox="0 0 34 42" style="opacity:${dim ? 0.75 : 1};filter:drop-shadow(0 2px 3px rgba(0,0,0,.25))"><path d="M17 41s14-12.6 14-24A14 14 0 0 0 3 17c0 11.4 14 24 14 24z" fill="${s.color}" stroke="white" stroke-width="2"/><g transform="translate(8 7) scale(.75)" fill="none" stroke="white" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${s.glyph}</g></svg>`,
    }))
  }
  return iconCache.get(k)!
}

function FlyTo({ target }: { target?: [number, number] | null }) {
  const map = useMap()
  useEffect(() => {
    if (target) map.flyTo(target, 17, { duration: 0.8 })
  }, [target, map])
  return null
}

function ClickCapture({ onPick }: { onPick?: (lat: number, lng: number) => void }) {
  useMapEvents({ click: (e) => onPick?.(e.latlng.lat, e.latlng.lng) })
  return null
}

function FitLayers({ layers }: { layers: GeoLayer[] }) {
  const map = useMap()
  useEffect(() => {
    if (!layers.length) return
    try {
      const b = L.geoJSON(layers.map((l) => l.geojson) as never).getBounds()
      if (b.isValid()) map.fitBounds(b, { padding: [30, 30], maxZoom: 17 })
    } catch {
      /* ignore invalid geometry */
    }
  }, [layers, map])
  return null
}

export interface MapViewProps {
  features?: MapFeature[]
  routes?: MapRoute[]
  incidents?: CommunityReport[]
  layers?: GeoLayer[]
  flyTo?: [number, number] | null
  me?: [number, number] | null
  picked?: [number, number] | null
  onPick?: (lat: number, lng: number) => void
  className?: string
  zoom?: number
}

export default function MapView({ features = [], routes = [], incidents = [], layers = [], flyTo, me, picked, onPick, className, zoom = 15 }: MapViewProps) {
  const layerKey = useMemo(() => layers.map((l) => l.id).join(','), [layers])
  return (
    <MapContainer center={MINTAL_CENTER} zoom={zoom} className={className} scrollWheelZoom zoomControl={false}>
      <ZoomControl position="bottomright" />
      <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" maxZoom={19} />
      {routes.map((r) => (
        <Polyline key={r.id} positions={r.coords} pathOptions={{ color: r.authority === 'CENRO Davao City' ? '#EA580C' : '#14532D', weight: 5, opacity: 0.8, dashArray: r.demo ? '10 8' : undefined }}>
          <Popup><b>{r.name}</b><br />{r.authority}{r.demo && <><br /><i>Demonstration route — not verified</i></>}</Popup>
        </Polyline>
      ))}
      {features.map((f) => (
        <Marker key={f.id} position={[f.lat, f.lng]} icon={pinIcon(f.kind, f.demo)}>
          <Popup>
            <div style={{ minWidth: 180 }}>
              <div style={{ fontSize: 10, fontWeight: 700, color: KIND_STYLE[f.kind].color, textTransform: 'uppercase' }}>{KIND_STYLE[f.kind].label}</div>
              <b>{f.name}</b>
              <div style={{ marginTop: 4 }}>{f.description}</div>
              {f.purokId !== undefined && <div style={{ marginTop: 4, color: '#6b7280' }}>{purokName(f.purokId)}</div>}
              {f.demo && <div style={{ marginTop: 6, fontSize: 11, color: '#b45309' }}>⚠ Demonstration location — not verified</div>}
            </div>
          </Popup>
        </Marker>
      ))}
      {incidents.filter((r) => r.lat && r.lng).map((r) => (
        <Marker key={r.id} position={[r.lat!, r.lng!]} icon={pinIcon('incident')}>
          <Popup>
            <div style={{ minWidth: 180 }}>
              <div style={{ fontSize: 10, fontWeight: 700, color: '#DC2626', textTransform: 'uppercase' }}>Reported incident · {r.status}</div>
              <b>{r.category}</b>
              <div style={{ marginTop: 4 }}>{purokName(r.purokId)} — {r.location}</div>
              <div style={{ marginTop: 4, color: '#6b7280' }}>Ref {r.ref}</div>
            </div>
          </Popup>
        </Marker>
      ))}
      {layers.map((l) => (
        <GeoJSON
          key={l.id + layerKey}
          data={l.geojson}
          style={() => ({ color: l.verified ? '#14532D' : '#EAB308', weight: 4 })}
          pointToLayer={(_f, latlng) => L.circleMarker(latlng, { radius: 8, color: 'white', weight: 2, fillColor: l.verified ? '#14532D' : '#EAB308', fillOpacity: 1 })}
          onEachFeature={(f, layer) => {
            const p = (f.properties ?? {}) as Record<string, unknown>
            const name = String(p.name ?? p.Name ?? p.NAME ?? p.title ?? 'Feature')
            const rows = Object.entries(p).filter(([k]) => !['name', 'Name', 'NAME'].includes(k)).slice(0, 6).map(([k, v]) => `<div><span style="color:#6b7280">${String(k).replace(/[<>]/g, '')}:</span> ${String(v).replace(/[<>]/g, '')}</div>`).join('')
            layer.bindPopup(`<div style="font-size:10px;font-weight:700;color:${l.verified ? '#14532D' : '#a16207'}">${l.verified ? '✔ VERIFIED PROJECT DATA' : 'UNVERIFIED UPLOAD'} · ${l.name.replace(/[<>]/g, '')}</div><b>${name.replace(/[<>]/g, '')}</b>${rows}`)
          }}
        />
      ))}
      {me && <CircleMarker center={me} radius={9} pathOptions={{ color: 'white', weight: 3, fillColor: '#2563EB', fillOpacity: 1 }}><Popup>You are here</Popup></CircleMarker>}
      {picked && <Marker position={picked} icon={pinIcon('incident')} />}
      <FlyTo target={flyTo} />
      <ClickCapture onPick={onPick} />
      <FitLayers layers={layers} />
    </MapContainer>
  )
}
