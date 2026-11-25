import { useEffect, useRef } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, BookOpen, Calendar, Eye, Share2 } from 'lucide-react'
import { useStore } from '../../lib/store'
import { fmtDate } from '../../lib/utils'
import { Button, Card, EmptyState, Segmented, useToast } from '../../components/ui'
import { WasteBadge } from '../../components/Badges'
import { RichText } from '../../components/RichText'

export default function LearnDetail() {
  const { id } = useParams()
  const { db, lang, setLang, viewIEC } = useStore()
  const toast = useToast()
  const m = db.iec.find((x) => x.id === id && x.published)
  const counted = useRef<string | null>(null)
  useEffect(() => {
    if (m && counted.current !== m.id) {
      counted.current = m.id
      viewIEC(m.id)
    }
  }, [m, viewIEC])

  if (!m) return <Card><EmptyState icon={BookOpen} title="Material not found" body="It may have been unpublished." action={<Link to="/learn"><Button>Back to Learn</Button></Link>} /></Card>
  const related = db.iec.filter((x) => x.published && x.id !== m.id && (x.category === m.category || x.wasteType === m.wasteType)).slice(0, 3)

  const share = async () => {
    const data = { title: m.title[lang], text: m.summary[lang], url: location.href }
    try {
      if (navigator.share) await navigator.share(data)
      else {
        await navigator.clipboard.writeText(location.href)
        toast('Link copied to clipboard.')
      }
    } catch {
      /* user cancelled */
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <Link to="/learn?tab=library" className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-forest-700 hover:underline"><ArrowLeft className="size-4" /> Learn</Link>
      <Card className="p-5 md:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-forest-900 px-2.5 py-0.5 text-[11px] font-bold text-white">{m.category}</span>
            {m.wasteType && <WasteBadge type={m.wasteType} />}
          </div>
          <Segmented value={lang} onChange={setLang} options={[{ value: 'en', label: 'EN' }, { value: 'ceb', label: 'CEB' }]} />
        </div>
        <h1 className="mt-4 font-display text-2xl font-bold leading-tight text-forest-950 md:text-3xl">{m.title[lang]}</h1>
        <p className="mt-2 text-gray-500">{m.summary[lang]}</p>
        <div className="mt-4 flex flex-wrap items-center gap-4 border-b border-sage-100 pb-4 text-xs text-gray-400">
          {m.publishedAt && <span className="flex items-center gap-1"><Calendar className="size-3.5" /> {fmtDate(m.publishedAt)}</span>}
          <span className="flex items-center gap-1"><Eye className="size-3.5" /> {m.views} views</span>
          <button onClick={share} className="ml-auto flex items-center gap-1 font-semibold text-forest-700"><Share2 className="size-3.5" /> Share</button>
        </div>
        <div className="mt-4"><RichText text={m.body[lang]} /></div>
      </Card>
      {related.length > 0 && (
        <div className="mt-6">
          <h2 className="mb-3 text-sm font-semibold text-forest-950">Related materials</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            {related.map((r) => (
              <Link key={r.id} to={`/learn/${r.id}`} className="rounded-2xl border border-sage-200 bg-white p-4 text-sm font-semibold text-forest-950 hover:shadow-md">{r.title[lang]}</Link>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
