/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useId, useState, type ButtonHTMLAttributes, type HTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { createPortal } from 'react-dom'
import { AlertTriangle, CheckCircle2, Info, Loader2, X, XCircle, type LucideIcon } from 'lucide-react'
import clsx, { type ClassValue } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'

const twMerge = extendTailwindMerge({ extend: { theme: { color: ['forest', 'sage', 'gold', 'paper', 'ink'] } } })
export const cx = (...a: ClassValue[]) => twMerge(clsx(a))

// ---------------- Button ----------------
type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'gold' | 'outline' | 'glass'
const variants: Record<Variant, string> = {
  primary: 'bg-gradient-to-b from-forest-700 to-forest-900 text-white shadow-[0_6px_16px_-6px_rgb(20_83_45/0.6)] hover:from-forest-600 hover:to-forest-800',
  secondary: 'bg-forest-50 text-forest-900 ring-1 ring-inset ring-forest-100 hover:bg-forest-100',
  outline: 'border border-sage-200 bg-white text-forest-900 shadow-sm hover:border-sage-300 hover:bg-sage-50',
  ghost: 'text-forest-900 hover:bg-forest-50',
  danger: 'bg-red-600 text-white shadow-sm hover:bg-red-700',
  glass: 'border border-white/20 bg-white/10 text-white hover:bg-white/20',
  gold: 'bg-gradient-to-b from-gold-400 to-gold-500 text-forest-950 shadow-[var(--shadow-glow)] hover:from-gold-200 hover:to-gold-400',
}
export function Button({ variant = 'primary', size = 'md', loading, icon: Icon, className, children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: 'sm' | 'md' | 'lg'; loading?: boolean; icon?: LucideIcon }) {
  return (
    <button
      {...rest}
      disabled={rest.disabled || loading}
      className={cx(
        'inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition duration-200 active:scale-[0.98] disabled:opacity-50 disabled:shadow-none',
        size === 'sm' && 'h-9 px-3.5 text-xs',
        size === 'md' && 'h-11 px-4 text-sm',
        size === 'lg' && 'h-12 px-6 text-[15px]',
        variants[variant],
        className,
      )}
    >
      {loading ? <Loader2 className="size-4 animate-spin" /> : Icon ? <Icon className="size-4 shrink-0" /> : null}
      {children}
    </button>
  )
}

export function IconButton({ icon: Icon, label, className, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { icon: LucideIcon; label: string }) {
  return (
    <button aria-label={label} title={label} {...rest} className={cx('inline-flex size-11 items-center justify-center rounded-xl text-forest-900 transition hover:bg-forest-50 disabled:opacity-40', className)}>
      <Icon className="size-[18px]" />
    </button>
  )
}

// ---------------- Card ----------------
export function Card({ className, children, ...rest }: { className?: string; children: ReactNode } & HTMLAttributes<HTMLDivElement>) {
  return <div {...rest} className={cx('rounded-2xl border border-forest-950/[0.06] bg-white shadow-[var(--shadow-soft)]', className)}>{children}</div>
}

export function SectionTitle({ title, action, icon: Icon }: { title: string; action?: ReactNode; icon?: LucideIcon }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-2">
      <h2 className="flex items-center gap-2 font-display text-[15px] font-semibold text-forest-950">
        {Icon && <span className="flex size-7 items-center justify-center rounded-lg bg-forest-50 text-forest-700"><Icon className="size-4" aria-hidden /></span>}
        {title}
      </h2>
      {action}
    </div>
  )
}

export function PageHeader({ title, subtitle, actions, icon: Icon }: { title: string; subtitle?: string; actions?: ReactNode; icon?: LucideIcon }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div className="flex min-w-0 items-center gap-3.5">
        {Icon && <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-forest-600 to-forest-950 text-white shadow-[0_8px_20px_-8px_rgb(20_83_45/0.7)]"><Icon className="size-[22px]" aria-hidden /></span>}
        <div className="min-w-0">
          <h1 className="font-display text-xl font-bold leading-tight text-forest-950 md:text-[26px]">{title}</h1>
          {subtitle && <p className="mt-0.5 text-sm text-gray-500">{subtitle}</p>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

export function Badge({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cx('inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold', className ?? 'bg-sage-100 text-forest-800')}>{children}</span>
}

export function DemoTag({ children = 'DEMO', className }: { children?: ReactNode; className?: string }) {
  return <span className={cx('inline-flex items-center rounded-md border border-dashed border-amber-400 bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-700', className)}>{children}</span>
}

export function Progress({ value, max = 100, className, barClass }: { value: number; max?: number; className?: string; barClass?: string }) {
  const pct = Math.max(0, Math.min(100, (value / (max || 1)) * 100))
  return (
    <div className={cx('h-2 w-full overflow-hidden rounded-full bg-sage-100', className)} role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
      <div className={cx('h-full rounded-full transition-all duration-700', barClass ?? 'bg-forest-700')} style={{ width: `${pct}%` }} />
    </div>
  )
}

export function EmptyState({ icon: Icon, title, body, action }: { icon: LucideIcon; title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      <div className="relative mb-4 flex size-16 items-center justify-center rounded-3xl bg-gradient-to-br from-forest-50 to-sage-100 text-forest-700 ring-8 ring-forest-50/60"><Icon className="size-7" aria-hidden /></div>
      <p className="font-semibold text-forest-950">{title}</p>
      {body && <p className="mt-1 max-w-sm text-sm text-gray-500">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function Spinner({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-10 text-sm text-gray-500">
      <Loader2 className="size-5 animate-spin text-forest-700" /> {label}
    </div>
  )
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cx('animate-pulse rounded-xl bg-sage-100', className)} />
}

// ---------------- Form fields ----------------
export function Field({ label, error, hint, children, required }: { label: string; error?: string; hint?: string; children: (id: string) => ReactNode; required?: boolean }) {
  const id = useId()
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-[13px] font-medium text-gray-700">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      {children(id)}
      {error ? <p className="text-xs font-medium text-red-600">{error}</p> : hint ? <p className="text-xs text-gray-500">{hint}</p> : null}
    </div>
  )
}
const inputBase = 'w-full rounded-xl border border-sage-200 bg-white px-3.5 text-[15px] text-ink shadow-sm placeholder:text-gray-400 transition hover:border-sage-300 focus:border-forest-600 focus:outline-none focus:ring-4 focus:ring-forest-600/10 disabled:bg-gray-50 sm:text-sm'
export function Input({ className, invalid, ...rest }: InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }) {
  return <input {...rest} aria-invalid={invalid || undefined} className={cx(inputBase, 'h-11', invalid && 'border-red-400', className)} />
}
export function Textarea({ className, invalid, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }) {
  return <textarea {...rest} aria-invalid={invalid || undefined} className={cx(inputBase, 'min-h-24 py-2.5', invalid && 'border-red-400', className)} />
}
export function Select({ className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select {...rest} className={cx(inputBase, 'h-11 appearance-none bg-[url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20width%3D%2716%27%20height%3D%2716%27%20fill%3D%27none%27%20stroke%3D%27%23678a6a%27%20stroke-width%3D%272%27%3E%3Cpath%20d%3D%27M4%206l4%204%204-4%27/%3E%3C/svg%3E")] bg-[right_0.75rem_center] bg-no-repeat pr-9', className)}>
      {children}
    </select>
  )
}

export function Toggle({ checked, onChange, label, description }: { checked: boolean; onChange: (v: boolean) => void; label: string; description?: string }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 py-2.5">
      <span>
        <span className="block text-sm font-medium text-ink">{label}</span>
        {description && <span className="block text-xs text-gray-500">{description}</span>}
      </span>
      <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className={cx('relative h-6 w-11 shrink-0 rounded-full transition', checked ? 'bg-forest-700' : 'bg-gray-300')}>
        <span className={cx('absolute top-0.5 size-5 rounded-full bg-white shadow transition-all', checked ? 'left-[22px]' : 'left-0.5')} />
      </button>
    </label>
  )
}

export function Segmented<T extends string>({ value, onChange, options, className }: { value: T; onChange: (v: T) => void; options: { value: T; label: ReactNode }[]; className?: string }) {
  return (
    <div className={cx('inline-flex rounded-xl bg-forest-950/[0.05] p-1', className)} role="tablist">
      {options.map((o) => (
        <button key={o.value} role="tab" aria-selected={value === o.value} onClick={() => onChange(o.value)} className={cx('min-h-9 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition', value === o.value ? 'bg-white text-forest-900 shadow-sm' : 'text-gray-600 hover:text-forest-900')}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Tabs<T extends string>({ value, onChange, tabs }: { value: T; onChange: (v: T) => void; tabs: { value: T; label: string; count?: number }[] }) {
  return (
    <div className="scrollbar-none -mx-4 mb-5 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0" role="tablist">
      {tabs.map((t) => (
        <button key={t.value} role="tab" aria-selected={value === t.value} onClick={() => onChange(t.value)} className={cx('flex min-h-10 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-semibold transition', value === t.value ? 'bg-forest-900 text-white shadow-[0_6px_14px_-6px_rgb(20_83_45/0.7)]' : 'bg-white text-gray-600 ring-1 ring-forest-950/[0.08] hover:text-forest-900 hover:ring-forest-200')}>
          {t.label}
          {t.count !== undefined && <span className={cx('rounded-full px-1.5 text-[10px] font-bold', value === t.value ? 'bg-gold-500 text-forest-950' : 'bg-forest-50 text-forest-700')}>{t.count}</span>}
        </button>
      ))}
    </div>
  )
}

// ---------------- Modal & confirm ----------------
export function Modal({ open, onClose, title, children, footer, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open, onClose])
  if (!open) return null
  // Rendered into <body> so dialogs always sit above sticky headers and the floating bottom bar.
  return createPortal(
    <div className="fixed inset-0 z-[1000] flex items-end justify-center bg-forest-950/40 backdrop-blur-[2px] sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={title} className={cx('flex max-h-[92dvh] w-full animate-pop flex-col rounded-t-3xl bg-white shadow-2xl ring-1 ring-forest-950/5 sm:rounded-3xl', wide ? 'sm:max-w-2xl' : 'sm:max-w-md')}>
        <span className="mx-auto mt-2 h-1.5 w-10 rounded-full bg-gray-200 sm:hidden" aria-hidden />
        <div className="flex items-center justify-between border-b border-sage-100 px-5 py-4">
          <h3 className="font-semibold text-forest-950">{title}</h3>
          <IconButton icon={X} label="Close" onClick={onClose} />
        </div>
        <div className="overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-sage-100 px-5 py-3 safe-bottom">{footer}</div>}
      </div>
    </div>,
    document.body,
  )
}

interface ConfirmOpts { title: string; body?: string; confirmLabel?: string; danger?: boolean }
const ConfirmCtx = createContext<(o: ConfirmOpts) => Promise<boolean>>(async () => false)
export const useConfirm = () => useContext(ConfirmCtx)

// ---------------- Toasts ----------------
type ToastKind = 'success' | 'error' | 'info' | 'warning'
interface Toast { id: number; kind: ToastKind; msg: string }
const ToastCtx = createContext<(msg: string, kind?: ToastKind) => void>(() => {})
export const useToast = () => useContext(ToastCtx)

export function FeedbackProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const [confirm, setConfirm] = useState<(ConfirmOpts & { resolve: (v: boolean) => void }) | null>(null)

  const toast = useCallback((msg: string, kind: ToastKind = 'success') => {
    const id = Date.now() + Math.random()
    setToasts((t) => [...t, { id, kind, msg }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3800)
  }, [])
  const ask = useCallback((o: ConfirmOpts) => new Promise<boolean>((resolve) => setConfirm({ ...o, resolve })), [])
  const close = (v: boolean) => {
    confirm?.resolve(v)
    setConfirm(null)
  }
  const icons = { success: CheckCircle2, error: XCircle, info: Info, warning: AlertTriangle }
  const tone = { success: 'text-green-600', error: 'text-red-600', info: 'text-blue-600', warning: 'text-amber-600' }

  return (
    <ToastCtx.Provider value={toast}>
      <ConfirmCtx.Provider value={ask}>
        {children}
        <div className="pointer-events-none fixed inset-x-0 top-3 z-[1100] flex flex-col items-center gap-2 px-3" aria-live="polite">
          {toasts.map((t) => {
            const I = icons[t.kind]
            return (
              <div key={t.id} className="pointer-events-auto flex w-full max-w-sm animate-fade-up items-start gap-2.5 rounded-2xl border border-sage-200 bg-white px-4 py-3 text-sm shadow-lg">
                <I className={cx('mt-0.5 size-[18px] shrink-0', tone[t.kind])} />
                <span className="flex-1 text-ink">{t.msg}</span>
              </div>
            )
          })}
        </div>
        <Modal open={!!confirm} onClose={() => close(false)} title={confirm?.title ?? ''} footer={<><Button variant="ghost" onClick={() => close(false)}>Cancel</Button><Button variant={confirm?.danger ? 'danger' : 'primary'} onClick={() => close(true)}>{confirm?.confirmLabel ?? 'Confirm'}</Button></>}>
          <p className="text-sm text-gray-600">{confirm?.body}</p>
        </Modal>
      </ConfirmCtx.Provider>
    </ToastCtx.Provider>
  )
}

// ---------------- Stat / KPI card ----------------
export function Stat({ label, value, sub, icon: Icon, tone = 'forest' }: { label: string; value: ReactNode; sub?: ReactNode; icon?: LucideIcon; tone?: 'forest' | 'gold' | 'blue' | 'red' }) {
  const tones = {
    forest: 'from-forest-500 to-forest-800 shadow-forest-900/30',
    gold: 'from-gold-400 to-gold-600 shadow-gold-600/30',
    blue: 'from-sky-400 to-blue-600 shadow-blue-700/25',
    red: 'from-rose-400 to-red-600 shadow-red-700/25',
  }
  return (
    <Card className="relative overflow-hidden p-4">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium leading-snug text-gray-500">{label}</p>
        {Icon && <span className={cx('flex size-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-md', tones[tone])}><Icon className="size-[18px]" aria-hidden /></span>}
      </div>
      <p className="mt-1.5 font-display text-[26px] font-bold leading-none text-forest-950">{value}</p>
      {sub && <div className="mt-1.5 text-xs text-gray-500">{sub}</div>}
    </Card>
  )
}

export function Avatar({ name, className }: { name: string; className?: string }) {
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((s) => s[0]).join('').toUpperCase()
  return <span className={cx('inline-flex shrink-0 items-center justify-center rounded-full bg-sage-200 font-semibold text-forest-900', className ?? 'size-9 text-sm')}>{initials || '?'}</span>
}

export function Table({ head, children, empty }: { head: ReactNode[]; children: ReactNode; empty?: boolean }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-forest-950/[0.06] bg-forest-50/40 text-[11px] uppercase tracking-wide text-gray-500">
            {head.map((h, i) => <th key={i} className="whitespace-nowrap px-3 py-2.5 font-semibold">{h}</th>)}
          </tr>
        </thead>
        <tbody className="divide-y divide-sage-100">{children}</tbody>
      </table>
      {empty && <p className="py-8 text-center text-sm text-gray-500">No records match your filters.</p>}
    </div>
  )
}
