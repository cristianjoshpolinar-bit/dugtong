import { useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Building2, Check, ChevronRight, Landmark, Shield, Store, UserRound, Users } from 'lucide-react'
import { Button, Field, Input, Modal, useToast, DemoTag, cx } from '../../components/ui'
import { Logo } from '../../components/Logo'
import { PhoneMockup } from '../../components/Showcase'
import { useStore } from '../../lib/store'
import { isEmail } from '../../lib/utils'
import type { AuthProvider } from '../../lib/types'

export function AuthShell({ children, title, subtitle }: { children: ReactNode; title: string; subtitle?: string }) {
  return (
    <div className="flex min-h-dvh flex-col lg:flex-row">
      <div className="relative hidden w-[46%] overflow-hidden bg-mesh p-12 lg:flex lg:flex-col lg:justify-between">
        <div className="bg-mesh-pattern absolute inset-0" aria-hidden />
        <Link to="/" className="relative" aria-label="DUGTONG home"><Logo light /></Link>
        <div className="relative flex items-center gap-8">
          <div>
            <p className="font-display text-[30px] font-bold leading-tight text-white xl:text-[34px]">Every household, stall, and stakeholder — <span className="text-gradient-gold">connected.</span></p>
            <ul className="mt-6 space-y-3 text-sm text-sage-100">
              {['Collection schedules & reminders', 'Report concerns and track them', 'Collection Point Champion Challenge'].map((t) => (
                <li key={t} className="flex items-center gap-2.5"><span className="flex size-6 items-center justify-center rounded-full bg-white/10"><Check className="size-3.5 text-gold-400" aria-hidden /></span>{t}</li>
              ))}
            </ul>
          </div>
          <PhoneMockup bare className="hidden shrink-0 2xl:block" />
        </div>
        <p className="relative text-xs text-sage-300">Project DUGTONG · Barangay Mintal, Davao City</p>
      </div>
      <div className="flex flex-1 flex-col items-center justify-center px-5 py-10">
        <div className="w-full max-w-md animate-fade-up">
          <Link to="/" className="mb-8 inline-block lg:hidden" aria-label="DUGTONG home"><Logo /></Link>
          <h1 className="font-display text-[28px] font-bold leading-tight text-forest-950">{title}</h1>
          {subtitle && <p className="mt-1.5 text-sm text-gray-500">{subtitle}</p>}
          <div className="mt-7 rounded-3xl border border-forest-950/[0.06] bg-white p-5 shadow-[var(--shadow-soft)] sm:p-7">{children}</div>
        </div>
      </div>
    </div>
  )
}

export function Decor() {
  return (
    <svg className="pointer-events-none absolute -right-24 -top-24 size-[520px] opacity-20" viewBox="0 0 200 200" aria-hidden>
      <circle cx="100" cy="100" r="90" fill="none" stroke="#86A789" strokeWidth="0.6" />
      <circle cx="100" cy="100" r="70" fill="none" stroke="#86A789" strokeWidth="0.6" />
      <circle cx="100" cy="100" r="50" fill="none" stroke="#EAB308" strokeWidth="0.6" />
      <path d="M60 130c0-35 22-58 70-64-3 44-24 70-58 70" fill="none" stroke="#86A789" strokeWidth="1.2" />
    </svg>
  )
}

const GoogleIcon = () => (
  <svg viewBox="0 0 24 24" className="size-[18px]" aria-hidden>
    <path fill="#4285F4" d="M22.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h5.9c-.3 1.4-1 2.5-2.2 3.3v2.7h3.6c2-1.9 3.2-4.7 3.2-8.1z" />
    <path fill="#34A853" d="M12 23c3 0 5.5-1 7.3-2.7l-3.6-2.7c-1 .7-2.2 1.1-3.7 1.1-2.9 0-5.3-1.9-6.2-4.5H2.1v2.8C3.9 20.6 7.7 23 12 23z" />
    <path fill="#FBBC05" d="M5.8 14.2c-.2-.7-.4-1.4-.4-2.2s.1-1.5.4-2.2V7H2.1C1.4 8.5 1 10.2 1 12s.4 3.5 1.1 5l3.7-2.8z" />
    <path fill="#EA4335" d="M12 5.4c1.6 0 3.1.6 4.2 1.7l3.2-3.2C17.5 2.1 15 1 12 1 7.7 1 3.9 3.4 2.1 7l3.7 2.8c.9-2.6 3.3-4.4 6.2-4.4z" />
  </svg>
)
const FacebookIcon = () => (
  <svg viewBox="0 0 24 24" className="size-[18px]" aria-hidden>
    <path fill="#1877F2" d="M24 12a12 12 0 1 0-13.9 11.9v-8.4H7.1V12h3V9.4c0-3 1.8-4.7 4.5-4.7 1.3 0 2.7.2 2.7.2v3h-1.5c-1.5 0-2 .9-2 1.9V12h3.4l-.5 3.5h-2.9v8.4A12 12 0 0 0 24 12z" />
  </svg>
)

// Google / Facebook sign-in. Without Supabase credentials this is SIMULATED:
// the user types the name/email the provider would normally return.
export function SocialButtons() {
  const [provider, setProvider] = useState<Exclude<AuthProvider, 'email'> | null>(null)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [err, setErr] = useState('')
  const { socialLogin } = useStore()
  const nav = useNavigate()
  const toast = useToast()

  const go = () => {
    if (name.trim().length < 2) return setErr('Please enter your name.')
    if (!isEmail(email)) return setErr('Please enter a valid email address.')
    const u = socialLogin(provider!, name, email)
    toast(`Signed in with ${provider === 'google' ? 'Google' : 'Facebook'} (simulated)`)
    nav(u.onboarded ? '/home' : '/onboarding')
  }

  return (
    <>
      <div className="grid gap-2.5">
        <Button variant="outline" size="lg" onClick={() => setProvider('google')} className="w-full"><GoogleIcon /> Continue with Google</Button>
        <Button variant="outline" size="lg" onClick={() => setProvider('facebook')} className="w-full"><FacebookIcon /> Continue with Facebook</Button>
      </div>
      <Modal
        open={!!provider}
        onClose={() => setProvider(null)}
        title={`Continue with ${provider === 'google' ? 'Google' : 'Facebook'}`}
        footer={<><Button variant="ghost" onClick={() => setProvider(null)}>Cancel</Button><Button onClick={go}>Continue</Button></>}
      >
        <div className="mb-4 rounded-xl border border-dashed border-amber-300 bg-amber-50 p-3 text-xs text-amber-800">
          <DemoTag>Simulated</DemoTag> <span className="ml-1">Real {provider === 'google' ? 'Google' : 'Facebook'} sign-in activates once Supabase Auth is configured. Enter the details the provider would share.</span>
        </div>
        <div className="space-y-3">
          <Field label="Full name">{(id) => <Input id={id} value={name} onChange={(e) => { setName(e.target.value); setErr('') }} placeholder="Juan Dela Cruz" />}</Field>
          <Field label="Email" error={err}>{(id) => <Input id={id} type="email" value={email} onChange={(e) => { setEmail(e.target.value); setErr('') }} placeholder="juan@example.com" />}</Field>
        </div>
      </Modal>
    </>
  )
}

export function Divider({ label = 'or' }: { label?: string }) {
  return (
    <div className="my-5 flex items-center gap-3 text-xs font-medium uppercase tracking-wider text-gray-400">
      <span className="h-px flex-1 bg-sage-200" /> {label} <span className="h-px flex-1 bg-sage-200" />
    </div>
  )
}

const DEMO = [
  { id: 'u_resident', label: 'Household / Resident', who: 'Maria Santos · Purok 5', icon: UserRound, tone: 'from-emerald-400 to-forest-700' },
  { id: 'u_vendor', label: 'Market Vendor', who: 'Jun Dela Cruz · Stall B-14', icon: Store, tone: 'from-sky-400 to-blue-600' },
  { id: 'u_landlord', label: 'Landlord (Premium)', who: 'Elena Ramos · 2 properties', icon: Building2, tone: 'from-teal-400 to-cyan-700' },
  { id: 'u_stake', label: 'Stakeholder Org', who: 'CENRO focal person', icon: Users, tone: 'from-violet-400 to-purple-600' },
  { id: 'u_admin', label: 'Barangay Administrator', who: 'Full admin console', icon: Landmark, tone: 'from-gold-400 to-gold-600' },
]

export function DemoAccounts({ className }: { className?: string }) {
  const { loginAs, db } = useStore()
  const nav = useNavigate()
  const toast = useToast()
  return (
    <div className={cx('rounded-3xl border border-forest-950/[0.06] bg-white p-4 shadow-[var(--shadow-soft)] sm:p-5', className)}>
      <div className="mb-3 flex items-center gap-2">
        <Shield className="size-4 text-forest-700" />
        <p className="text-sm font-semibold text-forest-950">Demonstration accounts</p>
        <DemoTag />
      </div>
      <p className="mb-3 text-xs text-gray-500">One tap to explore each role. Email login also works with password <code className="rounded bg-sage-100 px-1 font-semibold">demo1234</code>.</p>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(230px,1fr))] gap-2">
        {DEMO.filter((d) => db.users.some((u) => u.id === d.id)).map((d) => (
          <button
            key={d.id}
            onClick={() => {
              loginAs(d.id)
              toast(`Signed in as ${d.label} (demo)`)
              nav(d.id === 'u_admin' || d.id === 'u_stake' ? '/console' : '/home')
            }}
            className="group flex min-h-14 items-center gap-3 rounded-2xl border border-forest-950/[0.06] bg-white px-3 py-2.5 text-left transition hover:-translate-y-0.5 hover:border-forest-200 hover:shadow-md"
          >
            <span className={cx('flex size-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-sm', d.tone)}><d.icon className="size-[18px]" aria-hidden /></span>
            <span className="min-w-0 flex-1">
              <span className="block text-[13px] font-semibold text-forest-950">{d.label}</span>
              <span className="block truncate text-[11px] text-gray-500">{d.who}</span>
            </span>
            <ChevronRight className="size-4 text-gray-300 transition group-hover:translate-x-0.5 group-hover:text-forest-700" aria-hidden />
          </button>
        ))}
      </div>
    </div>
  )
}
