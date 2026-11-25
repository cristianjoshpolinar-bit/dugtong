import { useNow } from '../lib/hooks'
import { countdown } from '../lib/utils'
import { cx } from './ui'

export function Countdown({ to, light, compact }: { to: Date; light?: boolean; compact?: boolean }) {
  useNow(1000)
  const c = countdown(to)
  const parts = compact ? [[c.d, 'd'], [c.h, 'h'], [c.m, 'm']] : [[c.d, 'days'], [c.h, 'hrs'], [c.m, 'min'], [c.s, 'sec']]
  if (c.done) return <span className={cx('text-sm font-semibold', light ? 'text-gold-400' : 'text-forest-800')}>Happening now</span>
  return (
    <div className="flex gap-1.5" aria-label="Countdown">
      {parts.map(([v, l]) => (
        <div key={l as string} className={cx('flex min-w-[52px] flex-col items-center rounded-2xl px-2 py-2', light ? 'glass-dark ring-1 ring-white/10' : 'bg-forest-50 ring-1 ring-forest-100', compact && 'min-w-11 rounded-xl py-1.5')}>
          <span className={cx('font-display font-bold leading-none tabular-nums', compact ? 'text-lg' : 'text-2xl', light ? 'text-white' : 'text-forest-950')}>{String(v).padStart(2, '0')}</span>
          <span className={cx('mt-1 text-[9px] font-semibold uppercase tracking-wider', light ? 'text-sage-300' : 'text-sage-600')}>{l}</span>
        </div>
      ))}
    </div>
  )
}
