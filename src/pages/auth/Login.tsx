import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Eye, EyeOff } from 'lucide-react'
import { AuthShell, DemoAccounts, Divider, SocialButtons } from './AuthShell'
import { Button, Field, Input, useToast } from '../../components/ui'
import { useStore } from '../../lib/store'
import { isEmail } from '../../lib/utils'

export default function Login() {
  const { login } = useStore()
  const nav = useNavigate()
  const loc = useLocation()
  const toast = useToast()
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')
  const [show, setShow] = useState(false)
  const [err, setErr] = useState<{ email?: string; pw?: string; form?: string }>({})
  const [loading, setLoading] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const errors: typeof err = {}
    if (!isEmail(email)) errors.email = 'Enter a valid email address.'
    if (!pw) errors.pw = 'Enter your password.'
    setErr(errors)
    if (Object.keys(errors).length) return
    setLoading(true)
    try {
      const u = await login(email, pw)
      toast(`Welcome back, ${u.name.split(' ')[0]}!`)
      const from = (loc.state as { from?: string } | null)?.from
      nav(!u.onboarded ? '/onboarding' : from || (u.role === 'admin' || u.role === 'stakeholder' ? '/console' : '/home'))
    } catch (ex) {
      setErr({ form: (ex as Error).message })
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell title="Sign in to DUGTONG" subtitle="Access your schedules, reports, and Collection Champion progress.">
      <SocialButtons />
      <Divider label="or with email" />
      <form onSubmit={submit} className="space-y-4" noValidate>
        {err.form && <div role="alert" className="rounded-xl bg-red-50 px-3 py-2.5 text-sm font-medium text-red-700">{err.form}</div>}
        <Field label="Email" error={err.email}>{(id) => <Input id={id} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} invalid={!!err.email} placeholder="you@example.com" />}</Field>
        <Field label="Password" error={err.pw}>
          {(id) => (
            <div className="relative">
              <Input id={id} type={show ? 'text' : 'password'} autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} invalid={!!err.pw} className="pr-11" />
              <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'} className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-gray-400 hover:text-forest-800">
                {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
          )}
        </Field>
        <div className="flex justify-end">
          <Link to="/recover" className="text-sm font-semibold text-forest-700 hover:underline">Forgot password?</Link>
        </div>
        <Button type="submit" size="lg" className="w-full" loading={loading}>Sign in</Button>
      </form>
      <p className="mt-6 text-center text-sm text-gray-500">
        New to DUGTONG? <Link to="/register" className="font-semibold text-forest-800 hover:underline">Create an account</Link>
      </p>
      <DemoAccounts className="mt-8 rounded-2xl border-dashed border-forest-200 bg-forest-50/40 shadow-none" />
    </AuthShell>
  )
}
