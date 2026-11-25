import { useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Bell, ChevronRight, Crown, Download, FileText, Globe, LayoutDashboard, LogOut, Pencil, RotateCcw, ShieldCheck, ShieldAlert, Trash2, Trophy } from 'lucide-react'
import { useStore } from '../../lib/store'
import { purokName, ROLE_LABEL } from '../../lib/constants'
import { clean, fmtDate, isPhone } from '../../lib/utils'
import { Avatar, Badge, Button, Card, Field, Input, Modal, Segmented, Select, useConfirm, useToast } from '../../components/ui'

function Row({ icon: I, label, to, onClick, right }: { icon: typeof Bell; label: string; to?: string; onClick?: () => void; right?: ReactNode }) {
  const inner = (<><span className="flex size-9 items-center justify-center rounded-xl bg-sage-100 text-forest-800"><I className="size-[18px]" /></span><span className="flex-1 text-sm font-medium text-forest-950">{label}</span>{right ?? <ChevronRight className="size-4 text-gray-300" />}</>)
  const cls = 'flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-sage-50'
  return to ? <Link to={to} className={cls}>{inner}</Link> : <button onClick={onClick} className={cls}>{inner}</button>
}


export default function Profile() {
  const { user, db, logout, updateProfile, lang, setLang, mySubscription, deleteMyAccount, resetDemo, myCollectionPoint } = useStore()
  const nav = useNavigate()
  const toast = useToast()
  const confirm = useConfirm()
  const [edit, setEdit] = useState(false)
  const [f, setF] = useState({ name: user?.name ?? '', phone: user?.phone ?? '', purokId: user?.purokId ?? 1, establishment: user?.establishment ?? '', publicAlias: user?.publicAlias ?? '', collectionPointId: user?.collectionPointId ?? '' })
  const [err, setErr] = useState<Record<string, string>>({})
  if (!user) return null
  const plan = db.plans.find((p) => p.id === (mySubscription?.planId ?? 'free'))!

  const save = () => {
    const e: Record<string, string> = {}
    if (f.name.trim().length < 2) e.name = 'Enter your name.'
    if (!isPhone(f.phone)) e.phone = 'Invalid PH mobile number.'
    setErr(e)
    if (Object.keys(e).length) return
    updateProfile({ name: clean(f.name, 80), phone: f.phone.trim() || undefined, purokId: user.role === 'vendor' ? 0 : f.purokId, establishment: clean(f.establishment, 80) || undefined, publicAlias: clean(f.publicAlias, 40) || undefined, collectionPointId: f.collectionPointId || undefined })
    setEdit(false)
    toast('Profile updated.')
  }

  const exportData = () => {
    const data = {
      exportedAt: new Date().toISOString(),
      profile: { ...user, passwordHash: undefined },
      reports: db.reports.filter((r) => r.reporterId === user.id),
      notifications: db.notifications.filter((n) => n.userId === user.id),
      collectionPoint: myCollectionPoint?.name ?? null,
      claimsSubmitted: db.scores.filter((s) => s.createdBy === user.id),
      subscriptions: db.subscriptions.filter((s) => s.userId === user.id),
      properties: db.properties.filter((p) => p.ownerId === user.id),
    }
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
    a.download = 'my-dugtong-data.json'
    a.click()
    toast('Your data was downloaded.')
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Card className="p-5">
        <div className="flex items-center gap-4">
          <Avatar name={user.name} className="size-16 text-xl" />
          <div className="min-w-0 flex-1">
            <h1 className="truncate font-display text-xl font-bold text-forest-950">{user.name}</h1>
            <p className="truncate text-sm text-gray-500">{user.email}</p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              <Badge>{ROLE_LABEL[user.role]}</Badge>
              {user.roleStatus === 'pending' ? <Badge className="bg-amber-100 text-amber-800"><ShieldAlert className="size-3" /> {user.requestedRole} access pending</Badge> : user.roleStatus === 'rejected' ? <Badge className="bg-red-100 text-red-700">Access request declined</Badge> : <Badge className="bg-green-100 text-green-800"><ShieldCheck className="size-3" /> Verified</Badge>}
              {user.isDemo && <Badge className="bg-amber-50 text-amber-700 ring-1 ring-amber-300">Demo account</Badge>}
            </div>
          </div>
          <Button variant="outline" size="sm" icon={Pencil} onClick={() => setEdit(true)}>Edit</Button>
        </div>
        <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-sage-100 pt-4 text-sm sm:grid-cols-3">
          <div><dt className="text-[11px] text-gray-500">{user.role === 'vendor' ? 'Market' : 'Purok'}</dt><dd className="font-medium">{purokName(user.purokId)}</dd></div>
          {user.establishment && <div><dt className="text-[11px] text-gray-500">{user.role === 'stakeholder' ? 'Organization' : 'Establishment'}</dt><dd className="font-medium">{user.establishment}</dd></div>}
          <div><dt className="text-[11px] text-gray-500">Collection point</dt><dd className="font-medium">{myCollectionPoint?.name ?? '—'}</dd></div>
          <div><dt className="text-[11px] text-gray-500">Mobile</dt><dd className="font-medium">{user.phone ?? '—'}</dd></div>
          <div><dt className="text-[11px] text-gray-500">Member since</dt><dd className="font-medium">{fmtDate(user.createdAt)}</dd></div>
          <div><dt className="text-[11px] text-gray-500">Privacy consent</dt><dd className="font-medium">{user.consentAt ? fmtDate(user.consentAt) : '—'}</dd></div>
        </dl>
      </Card>

      {(user.role === 'admin' || user.role === 'stakeholder') && (
        <Link to="/console" className="flex items-center gap-3 rounded-2xl bg-forest-900 p-4 text-white shadow-md">
          <LayoutDashboard className="size-5 text-gold-400" />
          <span className="flex-1"><span className="block font-semibold">{user.role === 'admin' ? 'Admin Console' : 'Stakeholder Portal'}</span><span className="block text-xs text-sage-200">Manage reports, schedules, and monitoring data</span></span>
          <ChevronRight className="size-5" />
        </Link>
      )}

      <Card className="divide-y divide-sage-100 overflow-hidden">
        <Row icon={Crown} label="Plan & subscription" to="/premium" right={<Badge className={mySubscription ? 'bg-gold-100 text-gold-700' : undefined}>{plan.name}</Badge>} />
        <Row icon={Trophy} label="Collection Champion" to="/champion" />
        <Row icon={FileText} label="My reports" to="/reports" />
        <Row icon={Bell} label="Notification preferences" to="/notifications" />
        <div className="flex items-center gap-3 px-4 py-3">
          <span className="flex size-9 items-center justify-center rounded-xl bg-sage-100 text-forest-800"><Globe className="size-[18px]" /></span>
          <span className="flex-1 text-sm font-medium text-forest-950">Language</span>
          <Segmented value={lang} onChange={(l) => { setLang(l); updateProfile({ lang: l }) }} options={[{ value: 'en', label: 'English' }, { value: 'ceb', label: 'Cebuano' }]} />
        </div>
      </Card>

      <Card className="divide-y divide-sage-100 overflow-hidden">
        <p className="px-4 pb-1 pt-3 text-[11px] font-bold uppercase tracking-wider text-gray-400">Privacy & data</p>
        <Row icon={Download} label="Download my data" onClick={exportData} />
        <Row icon={Trash2} label="Delete my account" onClick={async () => {
          if (await confirm({ title: 'Delete your account?', body: 'Your profile, notifications, and personal details will be permanently removed. Reports will remain anonymised for monitoring purposes. This cannot be undone.', confirmLabel: 'Delete account', danger: true })) {
            deleteMyAccount()
            toast('Your account was deleted.')
            nav('/')
          }
        }} />
        <Row icon={RotateCcw} label="Reset all demonstration data" onClick={async () => {
          if (await confirm({ title: 'Reset demo data?', body: 'All changes made on this device (accounts, reports, scores) will be replaced with the original sample data.', confirmLabel: 'Reset', danger: true })) {
            resetDemo()
            toast('Demo data restored.')
            nav('/')
          }
        }} />
      </Card>

      <Button variant="outline" size="lg" icon={LogOut} className="w-full" onClick={() => { logout(); toast('Signed out.'); nav('/') }}>Sign out</Button>
      <p className="pb-4 text-center text-[11px] text-gray-400">DUGTONG prototype v0.1 · Barangay Mintal, Davao City</p>

      <Modal open={edit} onClose={() => setEdit(false)} title="Edit profile" footer={<><Button variant="ghost" onClick={() => setEdit(false)}>Cancel</Button><Button onClick={save}>Save changes</Button></>}>
        <div className="space-y-4">
          <Field label="Full name" error={err.name}>{(id) => <Input id={id} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />}</Field>
          <Field label="Mobile number" error={err.phone}>{(id) => <Input id={id} value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} placeholder="09XXXXXXXXX" />}</Field>
          {user.role !== 'vendor' && <Field label="Purok">{(id) => <Select id={id} value={f.purokId} onChange={(e) => setF({ ...f, purokId: Number(e.target.value) })}>{db.puroks.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select>}</Field>}
          {(user.role === 'vendor' || user.role === 'landlord') && <Field label={user.role === 'vendor' ? 'Stall' : 'Property name'}>{(id) => <Input id={id} value={f.establishment} onChange={(e) => setF({ ...f, establishment: e.target.value })} />}</Field>}
          {['resident', 'vendor', 'landlord'].includes(user.role) && <Field label="Collection point" hint="Where you bring your waste. Used for the Collection Point Champion Challenge.">{(id) => <Select id={id} value={f.collectionPointId} onChange={(e) => setF({ ...f, collectionPointId: e.target.value })}><option value="">Not set</option>{db.collectionPoints.filter((c) => c.active && (user.role === 'vendor' ? c.type === 'market' : c.type === 'residential')).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select>}</Field>}
          <Field label="Public alias (marketplace)" hint="Shown instead of your name on recyclable listings.">{(id) => <Input id={id} value={f.publicAlias} maxLength={40} onChange={(e) => setF({ ...f, publicAlias: e.target.value })} />}</Field>
        </div>
      </Modal>
    </div>
  )
}
