import { cx } from './ui'

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={cx('shrink-0', className ?? 'size-9')} aria-hidden>
      <rect width="64" height="64" rx="18" fill="#14532D" />
      <path d="M20 40c0-12 8-20 24-22-1 15-8 24-20 24" fill="none" stroke="#86A789" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M20 46c4-8 9-13 16-17" fill="none" stroke="#EAB308" strokeWidth="4" strokeLinecap="round" />
    </svg>
  )
}

export function Logo({ compact, light }: { compact?: boolean; light?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark className={compact ? 'size-8' : 'size-9'} />
      <span className="leading-none">
        <span className={cx('block font-display font-bold tracking-wide', compact ? 'text-[17px]' : 'text-lg', light ? 'text-white' : 'text-forest-950')}>DUGTONG</span>
        {!compact && <span className={cx('mt-0.5 block text-[10px] font-medium', light ? 'text-sage-200' : 'text-sage-500')}>Barangay Mintal · Davao City</span>}
      </span>
    </span>
  )
}
