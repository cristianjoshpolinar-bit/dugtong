import { lazy, Suspense, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertOctagon, Camera, CheckCircle2, ClipboardList, Crosshair, FileText, ImageOff, MapPin, MessageSquareWarning, PackageX, Recycle, Trash2, Truck, X, CalendarX } from 'lucide-react'
import { useStore } from '../../lib/store'
import { REPORT_CATEGORIES } from '../../lib/constants'
import { clean, compressImage } from '../../lib/utils'
import { Button, Card, Field, Input, PageHeader, Select, Skeleton, Textarea, useToast, cx } from '../../components/ui'
import type { CommunityReport, ReportCategory } from '../../lib/types'

const MapView = lazy(() => import('../../components/MapView'))

const CAT_ICON: Record<ReportCategory, typeof Truck> = {
  'Missed waste collection': Truck,
  'Illegal dumping': Trash2,
  'Improper waste segregation': Recycle,
  'Overflowing collection point': PackageX,
  'Collection schedule violation': CalendarX,
  'Waste collection service concern': MessageSquareWarning,
  'Other waste-related concern': AlertOctagon,
}

export default function NewReport() {
  const { user, db, submitReport } = useStore()
  const toast = useToast()
  const [cat, setCat] = useState<ReportCategory | null>(null)
  const [desc, setDesc] = useState('')
  const [purok, setPurok] = useState<number>(user?.purokId ?? 1)
  const [loc, setLoc] = useState('')
  const [pin, setPin] = useState<[number, number] | null>(null)
  const [showMap, setShowMap] = useState(false)
  const [photo, setPhoto] = useState<string>()
  const [photoBusy, setPhotoBusy] = useState(false)
  const [err, setErr] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState<CommunityReport | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const onFile = async (f?: File) => {
    if (!f) return
    setPhotoBusy(true)
    try {
      setPhoto(await compressImage(f))
    } catch (e) {
      toast((e as Error).message, 'error')
    } finally {
      setPhotoBusy(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }
  const locate = () => {
    if (!navigator.geolocation) return toast('Location not available.', 'error')
    navigator.geolocation.getCurrentPosition((p) => { setPin([p.coords.latitude, p.coords.longitude]); setShowMap(true) }, () => toast('Could not get your location. Tap the map to place a pin instead.', 'warning'), { timeout: 10000 })
  }

  const submit = async () => {
    const e: Record<string, string> = {}
    if (!cat) e.cat = 'Choose a category.'
    if (clean(desc).length < 15) e.desc = 'Please describe the concern (at least 15 characters).'
    if (clean(loc).length < 3) e.loc = 'Describe the location (e.g., near the chapel).'
    setErr(e)
    if (Object.keys(e).length) return toast('Please complete the required fields.', 'error')
    setBusy(true)
    await new Promise((r) => setTimeout(r, 500))
    try {
      const r = submitReport({ category: cat!, description: clean(desc), purokId: purok, location: clean(loc, 160), photo, lat: pin?.[0], lng: pin?.[1] })
      setDone(r)
      toast('Report submitted successfully.')
    } catch (ex) {
      toast((ex as Error).message, 'error')
    } finally {
      setBusy(false)
    }
  }

  if (done) {
    return (
      <div className="mx-auto max-w-md py-8 text-center">
        <div className="mx-auto flex size-20 animate-pop items-center justify-center rounded-full bg-green-100 text-green-700"><CheckCircle2 className="size-10" /></div>
        <h1 className="mt-5 font-display text-2xl font-bold text-forest-950">Report submitted</h1>
        <p className="mt-2 text-sm text-gray-500">Thank you for helping keep Mintal clean. The Barangay will review your report and you will be notified of every status change.</p>
        <Card className="mt-6 p-4">
          <p className="text-xs text-gray-500">Reference number</p>
          <p className="font-mono text-xl font-bold tracking-wider text-forest-950">{done.ref}</p>
        </Card>
        <div className="mt-6 grid gap-2">
          <Link to={`/reports/${done.id}`}><Button className="w-full" size="lg">Track this report</Button></Link>
          <Button variant="ghost" onClick={() => { setDone(null); setCat(null); setDesc(''); setLoc(''); setPhoto(undefined); setPin(null); setShowMap(false) }}>Submit another report</Button>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Report a Concern" icon={ClipboardList} subtitle="Your report goes directly to the Barangay for review and assignment." actions={<Link to="/reports"><Button variant="outline" size="sm" icon={FileText}>My reports</Button></Link>} />
      <div className="space-y-5">
        <Card className="p-4">
          <p className="mb-3 text-sm font-semibold text-forest-950">1. What is the concern? <span className="text-red-500">*</span></p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {REPORT_CATEGORIES.map((c) => {
              const I = CAT_ICON[c]
              return (
                <button key={c} onClick={() => { setCat(c); setErr({ ...err, cat: '' }) }} className={cx('flex flex-col items-start gap-2 rounded-xl border-2 p-3 text-left text-xs font-semibold transition', cat === c ? 'border-forest-800 bg-forest-50 text-forest-950' : 'border-sage-200 text-gray-600 hover:border-sage-400')} aria-pressed={cat === c}>
                  <I className={cx('size-5', cat === c ? 'text-forest-800' : 'text-sage-500')} />
                  {c}
                </button>
              )
            })}
          </div>
          {err.cat && <p className="mt-2 text-xs font-medium text-red-600">{err.cat}</p>}
        </Card>

        <Card className="space-y-4 p-4">
          <p className="text-sm font-semibold text-forest-950">2. Details</p>
          <Field label="Description" required error={err.desc} hint={`${desc.length}/1000`}>{(id) => <Textarea id={id} value={desc} maxLength={1000} onChange={(e) => setDesc(e.target.value)} placeholder="What did you observe? When did it start?" invalid={!!err.desc} />}</Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Purok" required>{(id) => <Select id={id} value={purok} onChange={(e) => setPurok(Number(e.target.value))}><option value={0}>Mintal Public Market</option>{db.puroks.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select>}</Field>
            <Field label="Location / landmark" required error={err.loc}>{(id) => <Input id={id} value={loc} maxLength={160} onChange={(e) => setLoc(e.target.value)} placeholder="e.g., Beside the covered court" invalid={!!err.loc} />}</Field>
          </div>
          <div>
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" size="sm" icon={MapPin} onClick={() => setShowMap(!showMap)}>{showMap ? 'Hide map' : pin ? 'Edit map pin' : 'Pin on map (optional)'}</Button>
              <Button variant="outline" size="sm" icon={Crosshair} onClick={locate}>Use my location</Button>
              {pin && <Button variant="ghost" size="sm" icon={X} onClick={() => setPin(null)}>Remove pin</Button>}
            </div>
            {showMap && (
              <div className="mt-3 overflow-hidden rounded-xl border border-sage-200">
                <Suspense fallback={<Skeleton className="h-64" />}>
                  <MapView picked={pin} onPick={(a, b) => setPin([a, b])} flyTo={pin} className="h-64 w-full" zoom={15} />
                </Suspense>
                <p className="bg-sage-50 px-3 py-1.5 text-[11px] text-gray-500">{pin ? `Pinned at ${pin[0].toFixed(5)}, ${pin[1].toFixed(5)}` : 'Tap the map to drop a pin.'}</p>
              </div>
            )}
          </div>
        </Card>

        <Card className="p-4">
          <p className="mb-3 text-sm font-semibold text-forest-950">3. Photo <span className="font-normal text-gray-400">(optional)</span></p>
          <input ref={fileRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
          {photo ? (
            <div className="relative inline-block">
              <img src={photo} alt="Attached evidence" className="max-h-56 rounded-xl object-cover" />
              <button onClick={() => setPhoto(undefined)} aria-label="Remove photo" className="absolute right-2 top-2 rounded-full bg-black/60 p-1.5 text-white"><ImageOff className="size-4" /></button>
            </div>
          ) : (
            <button onClick={() => fileRef.current?.click()} className="flex w-full flex-col items-center gap-2 rounded-xl border-2 border-dashed border-sage-300 py-8 text-sm text-gray-500 transition hover:border-forest-500 hover:bg-sage-50" disabled={photoBusy}>
              <Camera className="size-7 text-sage-500" />
              {photoBusy ? 'Processing photo…' : 'Take or choose a photo'}
              <span className="text-[11px] text-gray-400">Photos are compressed to save data. Avoid showing faces or house numbers.</span>
            </button>
          )}
        </Card>

        <Button size="lg" className="w-full" onClick={submit} loading={busy}>Submit report</Button>
        <p className="pb-4 text-center text-[11px] text-gray-400">False or malicious reports may be disregarded. Your identity is visible only to authorized Barangay staff.</p>
      </div>
    </div>
  )
}
