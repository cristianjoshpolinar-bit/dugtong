import { Award, Leaf, Recycle, Shield, Sprout, Trash2, TriangleAlert, Trophy, type LucideIcon } from 'lucide-react'
import type { CollectionStatus, ReportStatus, WasteType } from '../lib/types'
import { REPORT_STATUS_STYLE, STATUS_STYLE, WASTE } from '../lib/constants'
import { Badge, cx } from './ui'
import { useStore } from '../lib/store'

export const WASTE_ICON: Record<WasteType, LucideIcon> = { biodegradable: Leaf, recyclable: Recycle, residual: Trash2, special: TriangleAlert }

export const BADGE_ICONS: Record<string, LucideIcon> = { sprout: Sprout, leaf: Leaf, shield: Shield, trophy: Trophy, award: Award }

export function WasteBadge({ type, className }: { type: WasteType; className?: string }) {
  const { lang } = useStore()
  const w = WASTE[type]
  return (
    <Badge className={cx(w.bg, w.text, className)}>
      <span className={cx('size-1.5 rounded-full', w.dot)} /> {lang === 'ceb' ? w.ceb : w.en}
    </Badge>
  )
}
export function StatusBadge({ status }: { status: CollectionStatus }) {
  return <Badge className={STATUS_STYLE[status]}>{status}</Badge>
}
export function ReportBadge({ status }: { status: ReportStatus }) {
  return <Badge className={REPORT_STATUS_STYLE[status]}>{status}</Badge>
}

export function MilestoneBadge({ label, icon, reached, size = 'md' }: { label: string; icon: string; reached: boolean; size?: 'sm' | 'md' }) {
  const I = BADGE_ICONS[icon] ?? Award
  return (
    <div className={cx('flex flex-col items-center gap-1.5 text-center', !reached && 'opacity-45 grayscale')}>
      <span className={cx('flex items-center justify-center rounded-2xl', size === 'md' ? 'size-14' : 'size-10', reached ? 'bg-gradient-to-br from-gold-400 to-gold-600 text-forest-950 shadow-md shadow-gold-500/30' : 'bg-sage-100 text-sage-500')}>
        <I className={size === 'md' ? 'size-6' : 'size-5'} />
      </span>
      <span className="text-[11px] font-semibold leading-tight text-forest-950">{label}</span>
    </div>
  )
}
