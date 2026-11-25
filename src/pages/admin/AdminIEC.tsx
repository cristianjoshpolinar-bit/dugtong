import { useState } from 'react'
import { Link } from 'react-router-dom'
import { BookOpen, ExternalLink, Pencil, Plus, Trash2 } from 'lucide-react'
import { useStore } from '../../lib/store'
import { WASTE } from '../../lib/constants'
import { clean, fmtDate, uid } from '../../lib/utils'
import { Badge, Button, Card, Field, Input, Modal, PageHeader, Segmented, Select, Table, Textarea, Toggle, useConfirm, useToast } from '../../components/ui'
import type { IECCategory, IECMaterial, WasteType } from '../../lib/types'

const CATS: IECCategory[] = ['Segregation Guide', 'Infographic', 'Policy', 'Collection Fees', 'RA 9003', 'Stakeholder Roles', 'Commercial Guide', 'Campaign']
const blank = (authorId: string): IECMaterial => ({ id: uid('iec'), title: { en: '', ceb: '' }, summary: { en: '', ceb: '' }, body: { en: '', ceb: '' }, category: 'Segregation Guide', audience: 'all', published: false, views: 0, authorId })

export default function AdminIEC() {
  const { db, user, upsertIEC, deleteIEC } = useStore()
  const toast = useToast()
  const confirm = useConfirm()
  const [edit, setEdit] = useState<IECMaterial | null>(null)
  const [lang, setLang] = useState<'en' | 'ceb'>('en')
  const [err, setErr] = useState('')

  const save = () => {
    if (!edit) return
    if (clean(edit.title.en).length < 4) return setErr('English title is required.')
    if (clean(edit.summary.en).length < 10) return setErr('English summary is required.')
    if (clean(edit.body.en, 10000).length < 20) return setErr('English content is required (20+ characters).')
    const fill = (x: { en: string; ceb: string }, max = 10000) => ({ en: clean(x.en, max), ceb: clean(x.ceb, max) || clean(x.en, max) })
    upsertIEC({ ...edit, title: fill(edit.title, 160), summary: fill(edit.summary, 300), body: fill(edit.body) })
    toast(edit.published ? 'Material published. Residents were notified.' : 'Draft saved.')
    setEdit(null)
  }
  const setL = (k: 'title' | 'summary' | 'body', v: string) => edit && setEdit({ ...edit, [k]: { ...edit[k], [lang]: v } })

  return (
    <div>
      <PageHeader title="IEC Materials" icon={BookOpen} subtitle="Create, edit, categorize, and publish educational content in English and Cebuano." actions={<Button size="sm" icon={Plus} onClick={() => { setErr(''); setLang('en'); setEdit(blank(user!.id)) }}>New material</Button>} />
      <Card>
        <Table head={['Title', 'Category', 'Audience', 'Views', 'Status', '']}>
          {db.iec.map((m) => (
            <tr key={m.id}>
              <td className="px-3 py-3"><p className="font-medium text-forest-950">{m.title.en}</p><p className="text-[11px] text-gray-500">{m.publishedAt ? `Published ${fmtDate(m.publishedAt)}` : 'Not published'}{m.title.ceb && m.title.ceb !== m.title.en ? ' · EN + CEB' : ' · EN only'}</p></td>
              <td className="px-3 py-3 text-xs text-gray-600">{m.category}</td>
              <td className="px-3 py-3 text-xs capitalize text-gray-600">{m.audience}</td>
              <td className="px-3 py-3 text-xs tabular-nums">{m.views}</td>
              <td className="px-3 py-3">
                <button onClick={() => { upsertIEC({ ...m, published: !m.published }); toast(m.published ? 'Unpublished.' : 'Published. Residents were notified.') }}>
                  {m.published ? <Badge className="bg-green-100 text-green-800">Published</Badge> : <Badge className="bg-gray-100 text-gray-600">Draft</Badge>}
                </button>
              </td>
              <td className="whitespace-nowrap px-3 py-3 text-right">
                {m.published && <Link to={`/learn/${m.id}`} aria-label="View" className="inline-flex rounded-lg p-2 text-forest-800 hover:bg-sage-100"><ExternalLink className="size-4" /></Link>}
                <button aria-label="Edit" onClick={() => { setErr(''); setLang('en'); setEdit(structuredClone(m)) }} className="rounded-lg p-2 text-forest-800 hover:bg-sage-100"><Pencil className="size-4" /></button>
                <button aria-label="Delete" onClick={async () => { if (await confirm({ title: `Delete "${m.title.en}"?`, confirmLabel: 'Delete', danger: true })) { deleteIEC(m.id); toast('Material deleted.') } }} className="rounded-lg p-2 text-red-600 hover:bg-red-50"><Trash2 className="size-4" /></button>
              </td>
            </tr>
          ))}
        </Table>
      </Card>

      <Modal wide open={!!edit} onClose={() => setEdit(null)} title={db.iec.some((m) => m.id === edit?.id) ? 'Edit IEC material' : 'New IEC material'} footer={<><Button variant="ghost" onClick={() => setEdit(null)}>Cancel</Button><Button onClick={save}>{edit?.published ? 'Save & publish' : 'Save draft'}</Button></>}>
        {edit && (
          <div className="space-y-4">
            {err && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-700">{err}</p>}
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Category">{(id) => <Select id={id} value={edit.category} onChange={(e) => setEdit({ ...edit, category: e.target.value as IECCategory })}>{CATS.map((c) => <option key={c}>{c}</option>)}</Select>}</Field>
              <Field label="Waste type">{(id) => <Select id={id} value={edit.wasteType ?? ''} onChange={(e) => setEdit({ ...edit, wasteType: (e.target.value || undefined) as WasteType | undefined })}><option value="">— None —</option>{(Object.keys(WASTE) as WasteType[]).map((w) => <option key={w} value={w}>{WASTE[w].en}</option>)}</Select>}</Field>
              <Field label="Audience">{(id) => <Select id={id} value={edit.audience} onChange={(e) => setEdit({ ...edit, audience: e.target.value as IECMaterial['audience'] })}><option value="all">Everyone</option><option value="household">Households</option><option value="vendor">Market vendors</option><option value="landlord">Landlords</option></Select>}</Field>
            </div>
            <Segmented value={lang} onChange={setLang} options={[{ value: 'en', label: 'English (required)' }, { value: 'ceb', label: 'Cebuano' }]} />
            <Field label={`Title (${lang.toUpperCase()})`}>{(id) => <Input id={id} value={edit.title[lang]} onChange={(e) => setL('title', e.target.value)} />}</Field>
            <Field label={`Summary (${lang.toUpperCase()})`}>{(id) => <Input id={id} value={edit.summary[lang]} onChange={(e) => setL('summary', e.target.value)} />}</Field>
            <Field label={`Content (${lang.toUpperCase()})`} hint='Use "## " for headings, "- " for bullets, "1. " for steps.'>{(id) => <Textarea id={id} value={edit.body[lang]} onChange={(e) => setL('body', e.target.value)} className="min-h-56 font-mono text-[13px]" />}</Field>
            {lang === 'ceb' && <p className="text-xs text-gray-500">If Cebuano fields are left blank, the English text will be shown.</p>}
            <Toggle checked={edit.published} onChange={(v) => setEdit({ ...edit, published: v })} label="Publish" description="Published materials appear in Learn and notify residents." />
          </div>
        )}
      </Modal>
    </div>
  )
}
