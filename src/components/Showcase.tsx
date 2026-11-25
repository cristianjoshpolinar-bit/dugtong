import { Bell, CheckCircle2, Home, Map, Megaphone, Recycle, Trophy, User } from 'lucide-react'
import { LogoMark } from './Logo'
import { cx } from './ui'

// A decorative, static preview of the DUGTONG app used on marketing/auth screens.
export function PhoneMockup({ className, bare }: { className?: string; bare?: boolean }) {
  return (
    <div className={cx('relative mx-auto w-[260px] select-none', className)} aria-hidden>
      <div className="rounded-[44px] bg-gradient-to-b from-gray-800 to-gray-950 p-[10px] shadow-[0_40px_80px_-30px_rgb(0_0_0/0.6)] ring-1 ring-white/10">
        <div className="relative overflow-hidden rounded-[34px] bg-[#f6f9f6]">
          <div className="absolute left-1/2 top-2 z-10 h-[22px] w-[84px] -translate-x-1/2 rounded-full bg-gray-950" />
          <div className="flex items-center justify-between px-5 pb-1 pt-3 text-[9px] font-semibold text-gray-700"><span>9:41</span><span>●●● 5G</span></div>
          <div className="flex items-center justify-between px-4 pt-3">
            <div className="flex items-center gap-1.5"><LogoMark className="size-6" /><span className="font-display text-[11px] font-bold text-forest-950">DUGTONG</span></div>
            <Bell className="size-4 text-forest-900" />
          </div>
          <div className="px-4 pt-3">
            <p className="text-[9px] text-gray-500">Good morning,</p>
            <p className="font-display text-[15px] font-bold text-forest-950">Maria</p>
          </div>
          <div className="mx-3 mt-2.5 overflow-hidden rounded-2xl bg-mesh p-3 text-white">
            <p className="text-[8px] font-semibold uppercase tracking-wider text-sage-300">Next collection</p>
            <p className="mt-1 flex items-center gap-1.5 font-display text-[14px] font-bold"><Recycle className="size-3.5 text-sky-300" /> Recyclables</p>
            <p className="text-[8.5px] text-sage-200">Saturday · 8:00 AM · Barangay Mintal</p>
            <div className="mt-2 flex gap-1">
              {[['02', 'days'], ['16', 'hrs'], ['45', 'min']].map(([v, l]) => (
                <div key={l} className="glass-dark rounded-lg px-2 py-1 text-center"><p className="font-display text-[12px] font-bold leading-none">{v}</p><p className="text-[6.5px] uppercase text-sage-300">{l}</p></div>
              ))}
            </div>
          </div>
          <div className="mx-3 mt-2 flex items-center gap-2.5 rounded-2xl border border-gold-200 bg-gold-sheen p-2.5">
            <div className="relative size-11 shrink-0">
              <svg viewBox="0 0 44 44" className="size-11 -rotate-90"><circle cx="22" cy="22" r="18" fill="none" stroke="rgb(234 179 8 / .2)" strokeWidth="5" /><circle cx="22" cy="22" r="18" fill="none" stroke="#eab308" strokeWidth="5" strokeLinecap="round" strokeDasharray="113" strokeDashoffset="40" /></svg>
              <Trophy className="absolute inset-0 m-auto size-4 text-gold-700" />
            </div>
            <div className="min-w-0 flex-1"><p className="text-[7.5px] font-bold uppercase tracking-wider text-gold-700">Collection Point Champion</p><p className="truncate text-[10.5px] font-bold text-forest-950">Purok 5 · Purok Hall</p><p className="text-[8px] text-gray-500">60 pts · Rank #3</p></div>
          </div>
          <div className="mx-3 mt-2 grid grid-cols-3 gap-1.5 pb-20">
            {[['Schedule', 'bg-sky-50 text-sky-700'], ['Learn', 'bg-violet-50 text-violet-700'], ['Map', 'bg-emerald-50 text-emerald-700']].map(([l, c]) => (
              <div key={l} className="rounded-xl border border-forest-950/5 bg-white p-2 text-center"><span className={cx('mx-auto mb-1 block size-5 rounded-md', c)} /><p className="text-[8px] font-semibold text-forest-950">{l}</p></div>
            ))}
          </div>
          <div className="glass absolute inset-x-2 bottom-2 grid grid-cols-5 rounded-2xl border border-white/70 py-1.5 shadow-lg">
            {[Home, Map, Trophy, Megaphone, User].map((I, i) => (
              <div key={i} className="flex justify-center">{i === 2 ? <span className="-mt-4 flex size-8 items-center justify-center rounded-xl bg-gold-500 text-forest-950 shadow-md ring-2 ring-[#f6f9f6]"><I className="size-4" /></span> : <I className={cx('size-4', i === 0 ? 'text-forest-900' : 'text-gray-400')} />}</div>
            ))}
          </div>
        </div>
      </div>
      {/* Floating highlights */}
      {!bare && <>
      <div className="absolute -left-24 top-36 z-20 hidden items-center gap-2 rounded-2xl bg-white px-3 py-2 shadow-xl ring-1 ring-forest-950/5 lg:flex">
        <span className="flex size-7 items-center justify-center rounded-full bg-green-100 text-green-700"><CheckCircle2 className="size-4" /></span>
        <span><span className="block text-[10px] font-bold text-forest-950">Report resolved</span><span className="block text-[9px] text-gray-500">Overflowing bin · Purok 5</span></span>
      </div>
      <div className="absolute -right-16 bottom-28 z-20 hidden items-center gap-2 rounded-2xl bg-white px-3 py-2 shadow-xl ring-1 ring-forest-950/5 lg:flex">
        <span className="flex size-7 items-center justify-center rounded-full bg-gold-100 text-gold-700"><Trophy className="size-4" /></span>
        <span><span className="block text-[10px] font-bold text-forest-950">+10 points verified</span><span className="block text-[9px] text-gray-500">Proper segregation</span></span>
      </div>
      </>}
    </div>
  )
}
