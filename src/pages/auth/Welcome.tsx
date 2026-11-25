import { Link } from 'react-router-dom'
import { ArrowRight, BarChart3, BookOpen, CalendarDays, CheckCircle2, Globe2, IdCard, Languages, MapPinned, Megaphone, ShieldCheck, Sparkles, Trophy, UserPlus, Users } from 'lucide-react'
import { Button, cx } from '../../components/ui'
import { Logo } from '../../components/Logo'
import { PhoneMockup } from '../../components/Showcase'
import { DemoAccounts } from './AuthShell'
import { useStore } from '../../lib/store'

const FEATURES = [
  { icon: CalendarDays, title: 'Collection schedules', body: 'Know exactly when your purok’s waste is picked up, with countdowns and reminders.', tone: 'from-sky-400 to-blue-600' },
  { icon: Trophy, title: 'Collection Point Champion', body: 'Neighborhood collection points compete on verified, real-world practice.', tone: 'from-gold-400 to-gold-600' },
  { icon: Megaphone, title: 'Report concerns', body: 'Missed pickups or illegal dumping — track every report until it’s resolved.', tone: 'from-rose-400 to-red-600' },
  { icon: MapPinned, title: 'Waste map', body: 'Find collection points, MRFs, routes, and reported incidents near you.', tone: 'from-emerald-400 to-forest-700' },
  { icon: BookOpen, title: 'Learn to segregate', body: 'Simple guides and a searchable item directory in English and Cebuano.', tone: 'from-violet-400 to-purple-600' },
  { icon: IdCard, title: 'Digital waste card', body: 'Landlords keep their rental waste card and renter orientation on their phone.', tone: 'from-teal-400 to-cyan-700' },
]

const STEPS = [
  { icon: UserPlus, title: 'Create your free account', body: 'Choose your role and purok — it takes about a minute.' },
  { icon: CheckCircle2, title: 'Follow your schedule', body: 'Segregate, set out on time, and get reminders before pickup.' },
  { icon: Trophy, title: 'Win as a community', body: 'Your collection point earns verified points every round.' },
]

export default function Welcome() {
  const { lang, setLang } = useStore()
  const en = lang === 'en'
  return (
    <div className="min-h-dvh">
      {/* Navbar */}
      <header className="glass sticky top-0 z-50 border-b border-forest-950/[0.06]">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3 md:px-8">
          <Logo />
          <nav className="flex items-center gap-1.5">
            <button onClick={() => setLang(en ? 'ceb' : 'en')} className="inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-forest-900 hover:bg-forest-50" aria-label="Switch language">
              <Languages className="size-4" aria-hidden /> {en ? 'Bisaya' : 'English'}
            </button>
            <Link to="/login" className="hidden min-h-10 items-center rounded-full px-4 text-sm font-semibold text-forest-900 hover:bg-forest-50 sm:inline-flex">Sign in</Link>
            <Link to="/register"><Button size="sm" className="rounded-full">Get started</Button></Link>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden bg-mesh text-white">
        <div className="bg-mesh-pattern absolute inset-0" aria-hidden />
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 pb-20 pt-14 md:grid-cols-[1.15fr_1fr] md:px-8 md:pb-28 md:pt-20">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-sage-100">
              <Sparkles className="size-3.5 text-gold-400" aria-hidden /> Project DUGTONG · Barangay Mintal, Davao City
            </span>
            <h1 className="mt-6 font-display text-[40px] font-bold leading-[1.05] md:text-6xl">
              {en ? <>Cleaner Mintal,<br /><span className="text-gradient-gold">connected.</span></> : <>Limpyo nga Mintal,<br /><span className="text-gradient-gold">nagkadugtong.</span></>}
            </h1>
            <p className="mt-5 max-w-lg text-base leading-relaxed text-sage-100/90 md:text-lg">
              {en
                ? 'One simple app for collection schedules, segregation guides, community reports, and the Collection Point Champion Challenge.'
                : 'Usa ka simple nga app para sa iskedyul sa kolekta, giya sa pagbulag, report sa komunidad, ug ang Collection Point Champion Challenge.'}
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link to="/register"><Button variant="gold" size="lg" className="w-full rounded-full sm:w-auto">{en ? 'Create free account' : 'Paghimo og libre nga account'} <ArrowRight className="size-4" aria-hidden /></Button></Link>
              <Link to="/login"><Button variant="glass" size="lg" className="w-full rounded-full sm:w-auto">{en ? 'I have an account' : 'Naa na koy account'}</Button></Link>
            </div>
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-sage-100/90">
              {[[Users, '24 puroks'], [ShieldCheck, 'Free for every resident'], [Globe2, 'English & Cebuano']].map(([I, t]) => {
                const Icon = I as typeof Users
                return <li key={t as string} className="flex items-center gap-2"><Icon className="size-4 text-gold-400" aria-hidden />{t as string}</li>
              })}
            </ul>
          </div>
          <PhoneMockup className="md:mr-6" />
        </div>
        <svg className="absolute -bottom-px left-0 w-full text-[#f6f9f6]" viewBox="0 0 1440 60" preserveAspectRatio="none" aria-hidden><path fill="currentColor" d="M0 60h1440V20c-240 30-480 40-720 20S240 0 0 30z" /></svg>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-6xl px-5 py-16 md:px-8">
        <p className="text-center text-xs font-bold uppercase tracking-[0.2em] text-forest-600">How it works</p>
        <h2 className="mt-2 text-center font-display text-2xl font-bold text-forest-950 md:text-4xl">Three steps to a cleaner purok</h2>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <div key={s.title} className="relative rounded-3xl border border-forest-950/[0.06] bg-white p-6 shadow-[var(--shadow-soft)]">
              <span className="absolute right-5 top-5 font-display text-5xl font-bold text-forest-50">0{i + 1}</span>
              <span className="relative flex size-12 items-center justify-center rounded-2xl bg-forest-900 text-gold-400"><s.icon className="size-6" aria-hidden /></span>
              <h3 className="relative mt-5 font-display text-lg font-semibold text-forest-950">{s.title}</h3>
              <p className="relative mt-1.5 text-sm leading-relaxed text-gray-600">{s.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="border-y border-forest-950/[0.05] bg-white/60 py-16">
        <div className="mx-auto max-w-6xl px-5 md:px-8">
          <p className="text-center text-xs font-bold uppercase tracking-[0.2em] text-forest-600">Everything in one place</p>
          <h2 className="mt-2 text-center font-display text-2xl font-bold text-forest-950 md:text-4xl">Built for households, vendors, and landlords</h2>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <div key={f.title} className="lift group rounded-3xl border border-forest-950/[0.06] bg-white p-6 shadow-[var(--shadow-soft)]">
                <span className={cx('flex size-12 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-md', f.tone)}><f.icon className="size-6" aria-hidden /></span>
                <h3 className="mt-5 font-display text-[17px] font-semibold text-forest-950">{f.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-gray-600">{f.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Champion highlight */}
      <section className="mx-auto max-w-6xl px-5 py-16 md:px-8">
        <div className="relative overflow-hidden rounded-[32px] border border-gold-200 bg-gold-sheen p-8 md:p-12">
          <Trophy className="pointer-events-none absolute -right-6 -top-6 size-56 text-gold-400/20" aria-hidden />
          <div className="relative grid items-center gap-8 md:grid-cols-[1.4fr_1fr]">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-gold-500 px-3 py-1 text-xs font-bold text-forest-950"><Trophy className="size-3.5" aria-hidden /> Quarterly challenge</span>
              <h2 className="mt-4 font-display text-2xl font-bold text-forest-950 md:text-4xl">Your collection point can be the next champion.</h2>
              <p className="mt-3 max-w-xl text-gray-700">Purok monitors inspect each collection point for proper segregation, on-time set-out, and cleanliness. Points are verified — never bought — and the best points and puroks win community rewards.</p>
              <Link to="/register" className="mt-6 inline-block"><Button className="rounded-full">Join your neighbors <ArrowRight className="size-4" aria-hidden /></Button></Link>
            </div>
            <div className="grid grid-cols-3 gap-3 text-center">
              {[['30', 'collection points'], ['24', 'puroks'], ['4', 'rounds a year']].map(([v, l]) => (
                <div key={l} className="rounded-2xl bg-white/80 p-4 shadow-sm ring-1 ring-gold-200"><p className="font-display text-3xl font-bold text-forest-950">{v}</p><p className="mt-1 text-[11px] font-medium leading-tight text-gray-600">{l}</p></div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Demo accounts */}
      <section className="mx-auto max-w-6xl px-5 pb-16 md:px-8">
        <div className="mx-auto max-w-3xl">
          <h2 className="mb-1 text-center font-display text-xl font-bold text-forest-950">Explore the prototype</h2>
          <p className="mb-5 text-center text-sm text-gray-500">Try any role instantly — no sign-up needed.</p>
          <DemoAccounts />
        </div>
      </section>

      <footer className="bg-forest-950 text-sage-200">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-5 py-8 text-center text-xs md:flex-row md:px-8 md:text-left">
          <Logo light compact />
          <p className="flex items-center gap-1.5"><BarChart3 className="size-3.5" aria-hidden /> Project DUGTONG · Barangay Mintal, Tugbok District, Davao City · Prototype for evaluation</p>
          <p>Essential services are always free.</p>
        </div>
      </footer>
    </div>
  )
}
