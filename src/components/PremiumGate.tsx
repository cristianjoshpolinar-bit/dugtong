import { Link } from 'react-router-dom'
import { Crown, Lock } from 'lucide-react'
import type { ReactNode } from 'react'
import { Button } from './ui'

export function PremiumGate({ unlocked, title, body, children }: { unlocked: boolean; title: string; body: string; children: ReactNode }) {
  if (unlocked) return <>{children}</>
  return (
    <div className="relative overflow-hidden rounded-2xl border border-gold-200">
      <div className="pointer-events-none select-none opacity-30 blur-[2px]" aria-hidden>{children}</div>
      <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/60 p-6 text-center backdrop-blur-[1px]">
        <span className="flex size-12 items-center justify-center rounded-2xl bg-gold-500 text-forest-950 shadow-md"><Lock className="size-5" /></span>
        <p className="mt-3 font-semibold text-forest-950">{title}</p>
        <p className="mt-1 max-w-sm text-sm text-gray-600">{body}</p>
        <Link to="/premium" className="mt-4"><Button variant="gold" icon={Crown}>See Premium plans</Button></Link>
      </div>
    </div>
  )
}
