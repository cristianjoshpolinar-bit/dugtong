import { useState, type ChangeEvent, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Check } from 'lucide-react'
import { AuthShell, Divider, SocialButtons } from './AuthShell'
import { Button, Field, Input, useToast, cx } from '../../components/ui'
import { useStore } from '../../lib/store'
import { isEmail } from '../../lib/utils'

export default function Register() {
  const { register } = useStore()
  const nav = useNavigate()
  const toast = useToast()
  const [f, setF] = useState({ name: '', email: '', pw: '', pw2: '' })
  const [err, setErr] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(false)
  const rules = [
    { ok: f.pw.length >= 8, label: 'At least 8 characters' },
    { ok: /\d/.test(f.pw), label: 'Contains a number' },
    { ok: /[a-zA-Z]/.test(f.pw), label: 'Contains a letter' },
  ]

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const errors: Record<string, string> = {}
    if (f.name.trim().length < 2) errors.name = 'Enter your full name.'
    if (!isEmail(f.email)) errors.email = 'Enter a valid email address.'
    if (!rules.every((r) => r.ok)) errors.pw = 'Password does not meet the requirements.'
    if (f.pw !== f.pw2) errors.pw2 = 'Passwords do not match.'
    setErr(errors)
    if (Object.keys(errors).length) return
    setLoading(true)
    try {
      await register(f.name, f.email, f.pw)
      toast('Account created! Let’s set up your profile.')
      nav('/onboarding')
    } catch (ex) {
      setErr({ form: (ex as Error).message })
    } finally {
      setLoading(false)
    }
  }
  const set = (k: keyof typeof f) => (e: ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value })

  return (
    <AuthShell title="Create your account" subtitle="Free for every resident, vendor, and landlord in Barangay Mintal.">
      <SocialButtons />
      <Divider label="or with email" />
      <form onSubmit={submit} className="space-y-4" noValidate>
        {err.form && <div role="alert" className="rounded-xl bg-red-50 px-3 py-2.5 text-sm font-medium text-red-700">{err.form}</div>}
        <Field label="Full name" error={err.name} required>{(id) => <Input id={id} autoComplete="name" value={f.name} onChange={set('name')} invalid={!!err.name} />}</Field>
        <Field label="Email" error={err.email} required>{(id) => <Input id={id} type="email" autoComplete="email" value={f.email} onChange={set('email')} invalid={!!err.email} />}</Field>
        <Field label="Password" error={err.pw} required>{(id) => <Input id={id} type="password" autoComplete="new-password" value={f.pw} onChange={set('pw')} invalid={!!err.pw} />}</Field>
        <ul className="grid gap-1 text-xs">
          {rules.map((r) => (
            <li key={r.label} className={cx('flex items-center gap-1.5', r.ok ? 'text-green-700' : 'text-gray-400')}>
              <Check className="size-3.5" /> {r.label}
            </li>
          ))}
        </ul>
        <Field label="Confirm password" error={err.pw2} required>{(id) => <Input id={id} type="password" autoComplete="new-password" value={f.pw2} onChange={set('pw2')} invalid={!!err.pw2} />}</Field>
        <Button type="submit" size="lg" className="w-full" loading={loading}>Create account</Button>
      </form>
      <p className="mt-6 text-center text-sm text-gray-500">
        Already registered? <Link to="/login" className="font-semibold text-forest-800 hover:underline">Sign in</Link>
      </p>
    </AuthShell>
  )
}
