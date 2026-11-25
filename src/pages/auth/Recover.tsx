import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { MailCheck } from 'lucide-react'
import { AuthShell } from './AuthShell'
import { Button, DemoTag, Field, Input, useToast } from '../../components/ui'
import { useStore } from '../../lib/store'
import { isEmail } from '../../lib/utils'

// Simulated account recovery: the 6-digit code is displayed on screen
// instead of being emailed. With Supabase: supabase.auth.resetPasswordForEmail().
export default function Recover() {
  const { requestRecovery, resetPassword } = useStore()
  const nav = useNavigate()
  const toast = useToast()
  const [step, setStep] = useState<1 | 2>(1)
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [sent, setSent] = useState('')
  const [pw, setPw] = useState('')
  const [err, setErr] = useState('')

  const send = (e: FormEvent) => {
    e.preventDefault()
    if (!isEmail(email)) return setErr('Enter a valid email address.')
    const r = requestRecovery(email)
    if (!r.exists) return setErr('We could not find an account with that email.')
    setSent(r.code)
    setStep(2)
    setErr('')
  }
  const reset = async (e: FormEvent) => {
    e.preventDefault()
    if (code.trim() !== sent) return setErr('The code is incorrect.')
    if (pw.length < 8 || !/\d/.test(pw)) return setErr('Use at least 8 characters including a number.')
    await resetPassword(email, pw)
    toast('Password updated. Please sign in.')
    nav('/login')
  }

  return (
    <AuthShell title="Recover your account" subtitle={step === 1 ? 'Enter your email and we will send a recovery code.' : 'Enter the code and choose a new password.'}>
      {step === 1 ? (
        <form onSubmit={send} className="space-y-4" noValidate>
          <Field label="Email" error={err}>{(id) => <Input id={id} type="email" value={email} onChange={(e) => { setEmail(e.target.value); setErr('') }} invalid={!!err} />}</Field>
          <Button type="submit" size="lg" className="w-full">Send recovery code</Button>
        </form>
      ) : (
        <form onSubmit={reset} className="space-y-4" noValidate>
          <div className="flex gap-3 rounded-xl border border-dashed border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
            <MailCheck className="size-5 shrink-0" />
            <div>
              <DemoTag>Simulated email</DemoTag>
              <p className="mt-1">Your recovery code is <b className="font-mono text-base tracking-widest">{sent}</b></p>
            </div>
          </div>
          <Field label="6-digit code">{(id) => <Input id={id} inputMode="numeric" maxLength={6} value={code} onChange={(e) => { setCode(e.target.value); setErr('') }} />}</Field>
          <Field label="New password" error={err} hint="At least 8 characters including a number.">{(id) => <Input id={id} type="password" value={pw} onChange={(e) => { setPw(e.target.value); setErr('') }} />}</Field>
          <Button type="submit" size="lg" className="w-full">Update password</Button>
        </form>
      )}
      <p className="mt-6 text-center text-sm"><Link to="/login" className="font-semibold text-forest-800 hover:underline">Back to sign in</Link></p>
    </AuthShell>
  )
}
