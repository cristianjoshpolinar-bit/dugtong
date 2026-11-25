import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Building2, Check, Landmark, Lock, ShieldCheck, Store, UserRound, Users } from 'lucide-react'
import { Button, Field, Input, Select, useToast, cx } from '../../components/ui'
import { Logo } from '../../components/Logo'
import { useStore } from '../../lib/store'
import type { Role } from '../../lib/types'
import { clean, isPhone } from '../../lib/utils'

const ROLES: { role: Role; title: string; body: string; icon: typeof UserRound; verify?: boolean }[] = [
  { role: 'resident', title: 'Household / Resident', body: 'I live in Barangay Mintal.', icon: UserRound },
  { role: 'vendor', title: 'Market Vendor', body: 'I operate a stall at the Mintal Public Market.', icon: Store },
  { role: 'landlord', title: 'Landlord / Landlady', body: 'I own or manage rental properties.', icon: Building2 },
  { role: 'stakeholder', title: 'Stakeholder Organization', body: 'I represent a partner agency or organization.', icon: Users, verify: true },
  { role: 'admin', title: 'Barangay / Project Administrator', body: 'I am authorized barangay or project personnel.', icon: Landmark, verify: true },
]
const STEPS = ['Classification', 'Location', 'Profile', 'Privacy']

export default function Onboarding() {
  const { user, db, completeOnboarding, logout } = useStore()
  const nav = useNavigate()
  const toast = useToast()
  const [step, setStep] = useState(0)
  const [role, setRole] = useState<Role>('resident')
  const [purokId, setPurokId] = useState<number | ''>('')
  const [establishment, setEstablishment] = useState('')
  const [orgId, setOrgId] = useState('')
  const [name, setName] = useState(user?.name ?? '')
  const [phone, setPhone] = useState('')
  const [hh, setHh] = useState('4')
  const [cpId, setCpId] = useState('')
  const [consent, setConsent] = useState({ processing: false, terms: false })
  const [err, setErr] = useState<Record<string, string>>({})
  const elevated = role === 'stakeholder' || role === 'admin'

  // Collection points the user can choose: market points for vendors, residential points in their purok otherwise.
  const cpOptions = db.collectionPoints.filter((c) => c.active && (role === 'vendor' ? c.type === 'market' : c.type === 'residential' && (purokId === '' || c.purokId === purokId)))

  const validate = () => {
    const e: Record<string, string> = {}
    if (step === 1) {
      if (role !== 'vendor' && role !== 'stakeholder' && purokId === '') e.purok = 'Please select your purok.'
      if ((role === 'vendor' || role === 'landlord') && establishment.trim().length < 2) e.est = role === 'vendor' ? 'Enter your stall number/name.' : 'Enter your property name.'
      if (role === 'stakeholder' && !orgId) e.org = 'Select your organization.'
    }
    if (step === 2) {
      if (name.trim().length < 2) e.name = 'Enter your full name.'
      if (!isPhone(phone)) e.phone = 'Use a PH mobile number, e.g. 09171234567.'
      if (role === 'resident' && (!Number(hh) || Number(hh) < 1 || Number(hh) > 30)) e.hh = 'Enter 1–30.'
    }
    if (step === 3 && !(consent.processing && consent.terms)) e.consent = 'Consent is required to use DUGTONG.'
    setErr(e)
    return !Object.keys(e).length
  }

  const next = () => {
    if (!validate()) return
    if (step < 3) return setStep(step + 1)
    completeOnboarding({
      role, purokId: role === 'vendor' ? 0 : purokId === '' ? undefined : purokId,
      establishment: role === 'stakeholder' ? db.orgs.find((o) => o.id === orgId)?.name : clean(establishment, 80) || undefined,
      stakeholderOrgId: role === 'stakeholder' ? orgId : role === 'admin' ? 'org_bswmc' : undefined,
      name: clean(name, 80), phone: phone.trim() || undefined, householdSize: role === 'resident' ? Number(hh) : undefined,
      collectionPointId: elevated ? undefined : cpId || undefined,
    })
    toast(elevated ? 'Profile saved. Your access request is awaiting verification.' : 'You’re all set! Welcome to DUGTONG.', elevated ? 'info' : 'success')
    nav('/home')
  }

  return (
    <div className="min-h-dvh bg-paper">
      <div className="mx-auto max-w-xl px-5 py-6">
        <div className="flex items-center justify-between">
          <Logo compact />
          <button onClick={logout} className="text-sm font-medium text-gray-500 hover:text-forest-800">Sign out</button>
        </div>
        {/* Stepper */}
        <ol className="mt-8 flex items-center gap-2">
          {STEPS.map((s, i) => (
            <li key={s} className="flex flex-1 flex-col gap-1.5">
              <span className={cx('h-1.5 rounded-full transition', i <= step ? 'bg-forest-800' : 'bg-sage-200')} />
              <span className={cx('text-[11px] font-semibold', i === step ? 'text-forest-900' : 'text-gray-400')}>{i + 1}. {s}</span>
            </li>
          ))}
        </ol>

        <div key={step} className="mt-8 animate-fade-up">
          {step === 0 && (
            <>
              <h1 className="font-display text-2xl font-bold text-forest-950">How will you use DUGTONG?</h1>
              <p className="mt-1 text-sm text-gray-500">This tailors your schedules, guides, and tools.</p>
              <div className="mt-6 grid gap-2.5">
                {ROLES.map((r) => (
                  <button key={r.role} onClick={() => setRole(r.role)} className={cx('flex items-center gap-4 rounded-2xl border-2 bg-white p-4 text-left transition', role === r.role ? 'border-forest-800 shadow-md shadow-forest-900/5' : 'border-sage-200 hover:border-sage-400')}>
                    <span className={cx('flex size-11 shrink-0 items-center justify-center rounded-xl', role === r.role ? 'bg-forest-900 text-white' : 'bg-sage-100 text-forest-800')}><r.icon className="size-5" /></span>
                    <span className="flex-1">
                      <span className="flex items-center gap-2 text-sm font-semibold text-forest-950">{r.title}{r.verify && <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800"><Lock className="size-3" /> Requires verification</span>}</span>
                      <span className="block text-xs text-gray-500">{r.body}</span>
                    </span>
                    <span className={cx('flex size-5 items-center justify-center rounded-full border-2', role === r.role ? 'border-forest-800 bg-forest-800 text-white' : 'border-sage-300')}>{role === r.role && <Check className="size-3" />}</span>
                  </button>
                ))}
              </div>
              {elevated && <p className="mt-4 rounded-xl bg-amber-50 p-3 text-xs text-amber-800">For security, {role === 'admin' ? 'administrator' : 'stakeholder'} access is granted only after verification by an existing Barangay administrator. You can use resident features while you wait.</p>}
            </>
          )}

          {step === 1 && (
            <>
              <h1 className="font-display text-2xl font-bold text-forest-950">{role === 'vendor' ? 'Your market stall' : role === 'landlord' ? 'Your rental property' : role === 'stakeholder' ? 'Your organization' : 'Where do you live?'}</h1>
              <p className="mt-1 text-sm text-gray-500">We use this to show the correct collection schedule.</p>
              <div className="mt-6 space-y-4">
                {role === 'stakeholder' && (
                  <Field label="Organization" error={err.org} required>
                    {(id) => (
                      <Select id={id} value={orgId} onChange={(e) => setOrgId(e.target.value)}>
                        <option value="">Select organization…</option>
                        {db.orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
                      </Select>
                    )}
                  </Field>
                )}
                {(role === 'vendor' || role === 'landlord') && (
                  <Field label={role === 'vendor' ? 'Stall number / name' : 'Property name'} error={err.est} required hint={role === 'vendor' ? 'e.g. Stall B-14 (Vegetables)' : 'e.g. Ramos Boarding House'}>
                    {(id) => <Input id={id} value={establishment} onChange={(e) => setEstablishment(e.target.value)} invalid={!!err.est} />}
                  </Field>
                )}
                {role !== 'vendor' && (
                  <Field label={role === 'landlord' ? 'Purok of the property' : role === 'stakeholder' ? 'Purok (optional)' : 'Purok'} error={err.purok} required={role !== 'stakeholder'}>
                    {(id) => (
                      <Select id={id} value={purokId} onChange={(e) => { setPurokId(e.target.value === '' ? '' : Number(e.target.value)); setCpId('') }}>
                        <option value="">Select purok…</option>
                        {db.puroks.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                      </Select>
                    )}
                  </Field>
                )}
                {role === 'vendor' && <p className="rounded-xl bg-sage-50 p-3 text-sm text-forest-900">You will see <b>Mintal Public Market</b> collection schedules and the commercial segregation guide.</p>}
                {!elevated && (role === 'vendor' || purokId !== '') && (
                  <Field label="Your collection point" hint="Where you bring your waste. In the Collection Point Champion Challenge, collection points compete — not individual households. You can change this later.">
                    {(id) => (
                      <Select id={id} value={cpId} onChange={(e) => setCpId(e.target.value)}>
                        <option value="">Not sure yet</option>
                        {cpOptions.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                      </Select>
                    )}
                  </Field>
                )}
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <h1 className="font-display text-2xl font-bold text-forest-950">Complete your profile</h1>
              <p className="mt-1 text-sm text-gray-500">We only ask for what we need.</p>
              <div className="mt-6 space-y-4">
                <Field label="Full name" error={err.name} required>{(id) => <Input id={id} value={name} onChange={(e) => setName(e.target.value)} invalid={!!err.name} />}</Field>
                <Field label="Mobile number (optional)" error={err.phone} hint="For SMS reminders in the future. Never shown publicly.">{(id) => <Input id={id} inputMode="tel" placeholder="09XXXXXXXXX" value={phone} onChange={(e) => setPhone(e.target.value)} invalid={!!err.phone} />}</Field>
                {role === 'resident' && <Field label="Household members" error={err.hh}>{(id) => <Input id={id} type="number" min={1} max={30} value={hh} onChange={(e) => setHh(e.target.value)} />}</Field>}
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <h1 className="flex items-center gap-2 font-display text-2xl font-bold text-forest-950"><ShieldCheck className="size-6 text-forest-700" /> Data privacy consent</h1>
              <div className="mt-5 max-h-72 space-y-3 overflow-y-auto rounded-2xl border border-sage-200 bg-white p-4 text-[13px] leading-relaxed text-gray-600">
                <p>Project DUGTONG collects and processes your personal information in consideration of the <b>Data Privacy Act of 2012 (Republic Act No. 10173)</b>.</p>
                <p><b>What we collect:</b> name, email, purok or establishment, optional mobile number, your reports (including photos and locations you choose to share), and competition records.</p>
                <p><b>Why:</b> to provide collection schedules and reminders, process waste-related reports, run the Collection Champion competition, and produce aggregated monitoring and evaluation statistics.</p>
                <p><b>Who can see it:</b> Barangay administrators and authorized stakeholder organizations, only as needed for their assigned responsibilities. Public leaderboards show only collection points and puroks — never your name, address, contact details, or tenant information.</p>
                <p><b>Your rights:</b> you may access, correct, or delete your data at any time from your Profile, and withdraw consent by deleting your account.</p>
                <p className="text-xs text-gray-400">This prototype is designed with the Act in mind but has not undergone a formal compliance review.</p>
              </div>
              <div className="mt-4 space-y-2.5">
                {([['processing', 'I consent to the collection and processing of my personal information as described above.'], ['terms', 'I understand that competition points are awarded only after verification and that reports must be truthful.']] as const).map(([k, label]) => (
                  <label key={k} className="flex items-start gap-3 text-sm text-forest-950">
                    <input type="checkbox" checked={consent[k]} onChange={(e) => setConsent({ ...consent, [k]: e.target.checked })} className="mt-0.5 size-4 accent-forest-800" />
                    {label}
                  </label>
                ))}
                {err.consent && <p className="text-xs font-medium text-red-600">{err.consent}</p>}
              </div>
            </>
          )}
        </div>

        <div className="mt-8 flex gap-3">
          {step > 0 && <Button variant="outline" size="lg" icon={ArrowLeft} onClick={() => setStep(step - 1)}>Back</Button>}
          <Button size="lg" className="flex-1" onClick={next}>
            {step < 3 ? <>Continue <ArrowRight className="size-4" /></> : 'Agree & finish'}
          </Button>
        </div>
      </div>
    </div>
  )
}
