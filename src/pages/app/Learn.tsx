import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { BookOpen, ChevronDown, Eye, Languages, Leaf, Recycle, Search, Settings2, Skull, Trash2 } from 'lucide-react'
import { useStore } from '../../lib/store'
import { useT } from '../../lib/i18n'
import { WASTE } from '../../lib/constants'
import { FAQS, WASTE_DIRECTORY } from '../../data/iec'
import { Button, Card, EmptyState, Input, PageHeader, Segmented, Tabs, cx } from '../../components/ui'
import { WasteBadge } from '../../components/Badges'
import type { IECCategory, WasteType } from '../../lib/types'

const STREAM_ICON: Record<WasteType, typeof Leaf> = { biodegradable: Leaf, recyclable: Recycle, residual: Trash2, special: Skull }
const STREAM_EXAMPLES: Record<WasteType, { en: string; ceb: string }> = {
  biodegradable: { en: 'Food scraps · peelings · leaves', ceb: 'Salin sa pagkaon · panit · dahon' },
  recyclable: { en: 'PET bottles · cans · cartons · paper', ceb: 'Botelya · lata · karton · papel' },
  residual: { en: 'Sachets · diapers · styrofoam', ceb: 'Sachet · diaper · styrofoam' },
  special: { en: 'Batteries · bulbs · e-waste · medicine', ceb: 'Baterya · bombilya · e-waste · tambal' },
}
const BIN: Record<WasteType, { en: string; ceb: string }> = {
  biodegradable: { en: 'Green bin', ceb: 'Berde nga basurahan' },
  recyclable: { en: 'Blue bin', ceb: 'Asul nga basurahan' },
  residual: { en: 'Black bin', ceb: 'Itom nga basurahan' },
  special: { en: 'Red / sealed container', ceb: 'Pula / selyado nga sudlanan' },
}

type Tab = 'guide' | 'directory' | 'library' | 'faq'

export default function Learn() {
  const { db, user, lang, setLang } = useStore()
  const t = useT()
  const [params, setParams] = useSearchParams()
  const tab = (params.get('tab') as Tab) || 'guide'
  const setTab = (v: Tab) => setParams({ tab: v }, { replace: true })
  const [q, setQ] = useState('')
  const [typeFilter, setTypeFilter] = useState<WasteType | 'all'>('all')
  const [cat, setCat] = useState<IECCategory | 'all'>('all')
  const [lq, setLq] = useState('')
  const [openFaq, setOpenFaq] = useState<number | null>(0)

  const items = useMemo(() => {
    const s = q.trim().toLowerCase()
    return WASTE_DIRECTORY.filter((i) => (typeFilter === 'all' || i.type === typeFilter) && (!s || i.name.toLowerCase().includes(s) || i.ceb.toLowerCase().includes(s)))
  }, [q, typeFilter])

  const materials = db.iec.filter((m) => m.published)
  const cats = [...new Set(materials.map((m) => m.category))]
  const lib = materials.filter((m) => (cat === 'all' || m.category === cat) && (!lq.trim() || `${m.title.en} ${m.title.ceb} ${m.summary.en}`.toLowerCase().includes(lq.trim().toLowerCase())))
    .sort((a, b) => {
      const rel = (x: typeof a) => (x.audience === 'all' ? 1 : (x.audience === 'vendor' && user?.role === 'vendor') || (x.audience === 'landlord' && user?.role === 'landlord') || (x.audience === 'household' && user?.role === 'resident') ? 0 : 2)
      return rel(a) - rel(b) || (b.publishedAt ?? '').localeCompare(a.publishedAt ?? '')
    })

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        title={lang === 'ceb' ? 'Kat-oni: Pagbulag sa Basura' : 'Learn: Waste Segregation'}
        icon={BookOpen}
        subtitle={lang === 'ceb' ? 'Mga giya, palisiya, ug impormasyon bahin sa RA 9003.' : 'Guides, policies, and RA 9003 information for the community.'}
        actions={
          <>
            <Segmented value={lang} onChange={setLang} options={[{ value: 'en', label: <span className="flex items-center gap-1"><Languages className="size-3.5" /> English</span> }, { value: 'ceb', label: 'Cebuano' }]} />
            {user?.role === 'admin' && <Link to="/console/iec"><Button variant="outline" size="sm" icon={Settings2}>Manage</Button></Link>}
          </>
        }
      />
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'guide', label: t('segregationGuide') }, { value: 'directory', label: lang === 'ceb' ? 'Direktoryo' : 'Item directory' }, { value: 'library', label: lang === 'ceb' ? 'Librarya' : 'IEC library', count: materials.length }, { value: 'faq', label: t('faq') }]} />

      {tab === 'guide' && (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            {(Object.keys(WASTE) as WasteType[]).map((w) => {
              const I = STREAM_ICON[w]
              return (
                <Card key={w} className="overflow-hidden">
                  <div className="flex items-center gap-3 p-4" style={{ background: `${WASTE[w].color}10` }}>
                    <span className="flex size-12 items-center justify-center rounded-2xl text-white shadow-sm" style={{ background: WASTE[w].color }}><I className="size-6" /></span>
                    <div>
                      <p className="font-display text-lg font-bold text-forest-950">{lang === 'ceb' ? WASTE[w].ceb : WASTE[w].en}</p>
                      <p className="text-xs font-semibold" style={{ color: WASTE[w].color }}>{BIN[w][lang]}</p>
                    </div>
                  </div>
                  <div className="p-4 pt-3">
                    <p className="text-sm text-gray-600">{WASTE[w].desc}</p>
                    <p className="mt-2 text-xs font-medium text-gray-500">{STREAM_EXAMPLES[w][lang]}</p>
                    <button onClick={() => { setTypeFilter(w); setTab('directory') }} className="mt-3 text-xs font-semibold text-forest-700 hover:underline">{lang === 'ceb' ? 'Tan-awa ang mga butang' : 'See all items'} →</button>
                  </div>
                </Card>
              )
            })}
          </div>
          <Card className="flex flex-col items-start gap-3 bg-forest-900 p-5 text-white sm:flex-row sm:items-center">
            <div className="flex-1">
              <p className="font-display text-lg font-bold">{lang === 'ceb' ? 'Walay Pagbulag, Walay Kolekta' : 'No Segregation, No Collection'}</p>
              <p className="text-sm text-sage-200">{lang === 'ceb' ? 'Basaha ang mga palisiya sa kolekta ug ang RA 9003.' : 'Read the collection policies and a summary of RA 9003.'}</p>
            </div>
            <div className="flex gap-2">
              <Link to="/learn/iec_policy"><Button variant="gold" size="sm">Policies</Button></Link>
              <Link to="/learn/iec_ra9003"><Button size="sm" className="bg-white/10 hover:bg-white/20">RA 9003</Button></Link>
            </div>
          </Card>
        </div>
      )}

      {tab === 'directory' && (
        <div>
          <div className="relative mb-3">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('searchWaste')} className="pl-9" aria-label="Search waste items" autoFocus />
          </div>
          <div className="scrollbar-none mb-4 flex gap-1.5 overflow-x-auto">
            {(['all', ...Object.keys(WASTE)] as (WasteType | 'all')[]).map((w) => (
              <button key={w} onClick={() => setTypeFilter(w)} className={cx('shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition', typeFilter === w ? 'bg-forest-900 text-white' : 'bg-white text-gray-600 ring-1 ring-sage-200')}>
                {w === 'all' ? (lang === 'ceb' ? 'Tanan' : 'All') : lang === 'ceb' ? WASTE[w].ceb : WASTE[w].en}
              </button>
            ))}
          </div>
          {items.length === 0 ? <Card><EmptyState icon={Search} title="No matching item" body="Not sure? Treat it as residual and ask your purok monitor, or submit a question through Report → Other concern." /></Card> : (
            <Card className="divide-y divide-sage-100">
              {items.map((i) => (
                <div key={i.name} className="flex items-center gap-3 px-4 py-3">
                  <span className="size-2.5 shrink-0 rounded-full" style={{ background: WASTE[i.type].color }} />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-forest-950">{lang === 'ceb' ? i.ceb : i.name}</p>
                    <p className="text-xs text-gray-500">{lang === 'ceb' ? i.name : i.ceb} · {i.tip}</p>
                  </div>
                  <WasteBadge type={i.type} />
                </div>
              ))}
            </Card>
          )}
          <p className="mt-3 text-center text-xs text-gray-400">{items.length} of {WASTE_DIRECTORY.length} items</p>
        </div>
      )}

      {tab === 'library' && (
        <div>
          <div className="mb-3 flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
              <Input value={lq} onChange={(e) => setLq(e.target.value)} placeholder="Search materials…" className="pl-9" aria-label="Search IEC materials" />
            </div>
          </div>
          <div className="scrollbar-none mb-4 flex gap-1.5 overflow-x-auto">
            {(['all', ...cats] as (IECCategory | 'all')[]).map((c) => (
              <button key={c} onClick={() => setCat(c)} className={cx('shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition', cat === c ? 'bg-forest-900 text-white' : 'bg-white text-gray-600 ring-1 ring-sage-200')}>{c === 'all' ? 'All' : c}</button>
            ))}
          </div>
          {lib.length === 0 ? <Card><EmptyState icon={BookOpen} title="No materials found" /></Card> : (
            <div className="grid gap-3 sm:grid-cols-2">
              {lib.map((m) => (
                <Link key={m.id} to={`/learn/${m.id}`} className="group rounded-2xl border border-sage-200 bg-white p-4 transition hover:-translate-y-0.5 hover:shadow-md">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-sage-500">{m.category}</span>
                    {m.wasteType && <WasteBadge type={m.wasteType} />}
                  </div>
                  <p className="mt-2 font-semibold text-forest-950 group-hover:text-forest-700">{m.title[lang]}</p>
                  <p className="mt-1 line-clamp-2 text-sm text-gray-500">{m.summary[lang]}</p>
                  <p className="mt-3 flex items-center gap-1 text-[11px] text-gray-400"><Eye className="size-3" /> {m.views} views{m.audience !== 'all' && ` · For ${m.audience}s`}</p>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'faq' && (
        <Card className="divide-y divide-sage-100">
          {FAQS.map((f, i) => (
            <div key={i}>
              <button onClick={() => setOpenFaq(openFaq === i ? null : i)} aria-expanded={openFaq === i} className="flex w-full items-center justify-between gap-3 px-4 py-4 text-left">
                <span className="text-sm font-semibold text-forest-950">{f.q[lang]}</span>
                <ChevronDown className={cx('size-4 shrink-0 text-sage-500 transition', openFaq === i && 'rotate-180')} />
              </button>
              {openFaq === i && <p className="animate-fade-up px-4 pb-4 text-sm leading-relaxed text-gray-600">{f.a[lang]}</p>}
            </div>
          ))}
        </Card>
      )}
      {lang === 'ceb' && <p className="mt-6 text-center text-[11px] text-gray-400">Ang mga hubad sa Cebuano kay draft pa ug susihon sa project team.</p>}
    </div>
  )
}
