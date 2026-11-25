import type { CollectionEvent, CollectionPoint, CollectionPointType, CollectionSchedule, CollectionStatus, CompetitionPeriod, RentalProperty, ScoreEntry } from './types'

export const uid = (prefix = 'id') => `${prefix}_${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36).slice(-4)}`

export const ymd = (d: Date) => {
  const m = `${d.getMonth() + 1}`.padStart(2, '0')
  const day = `${d.getDate()}`.padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}
export const parseYmd = (s: string) => {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}
export const addDays = (d: Date, n: number) => {
  const r = new Date(d)
  r.setDate(r.getDate() + n)
  return r
}
export const startOfWeek = (d: Date) => addDays(new Date(d.getFullYear(), d.getMonth(), d.getDate()), -d.getDay())

export const fmtDate = (iso: string | Date, opts: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', year: 'numeric' }) =>
  new Date(iso).toLocaleDateString('en-PH', opts)
export const fmtDateTime = (iso: string) =>
  new Date(iso).toLocaleString('en-PH', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
export const fmtTime = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number)
  const d = new Date()
  d.setHours(h, m)
  return d.toLocaleTimeString('en-PH', { hour: 'numeric', minute: '2-digit' })
}
export const timeAgo = (iso: string) => {
  const s = Math.round((Date.now() - new Date(iso).getTime()) / 1000)
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)}m ago`
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`
  if (s < 86400 * 7) return `${Math.floor(s / 86400)}d ago`
  return fmtDate(iso)
}
export const peso = (n: number) => `₱${n.toLocaleString('en-PH', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`

export async function hashPassword(pw: string) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`dugtong:${pw}`))
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('')
}

export const isEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s.trim())
export const isPhone = (s: string) => s.trim() === '' || /^(\+63|0)9\d{9}$/.test(s.replace(/[\s-]/g, ''))
export const clean = (s: string, max = 2000) => s.replace(/[<>]/g, '').trim().slice(0, max)

export function downloadCSV(filename: string, rows: Record<string, unknown>[]) {
  if (!rows.length) return
  const headers = Object.keys(rows[0])
  const esc = (v: unknown) => {
    const s = v === undefined || v === null ? '' : String(v)
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  const csv = [headers.join(','), ...rows.map((r) => headers.map((h) => esc(r[h])).join(','))].join('\n')
  const blob = new Blob([`﻿${csv}`], { type: 'text/csv;charset=utf-8' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

// Shrinks a photo to keep local storage small (and to save bandwidth later).
export function compressImage(file: File, maxSide = 900, quality = 0.7): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) return reject(new Error('Please choose an image file.'))
    if (file.size > 10 * 1024 * 1024) return reject(new Error('Image must be smaller than 10 MB.'))
    const img = new Image()
    const url = URL.createObjectURL(file)
    img.onload = () => {
      const scale = Math.min(1, maxSide / Math.max(img.width, img.height))
      const c = document.createElement('canvas')
      c.width = Math.round(img.width * scale)
      c.height = Math.round(img.height * scale)
      c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
      URL.revokeObjectURL(url)
      resolve(c.toDataURL('image/jpeg', quality))
    }
    img.onerror = () => reject(new Error('Could not read that image.'))
    img.src = url
  })
}

// ---------- Collection schedule occurrences ----------
export interface Occurrence {
  key: string
  schedule: CollectionSchedule
  date: string
  start: Date
  end: Date
  status: CollectionStatus
  note?: string
}

export function occurrencesBetween(schedules: CollectionSchedule[], events: CollectionEvent[], from: Date, to: Date): Occurrence[] {
  const out: Occurrence[] = []
  const evMap = new Map(events.map((e) => [`${e.scheduleId}|${e.date}`, e]))
  const now = new Date()
  for (let d = new Date(from.getFullYear(), from.getMonth(), from.getDate()); d <= to; d = addDays(d, 1)) {
    for (const s of schedules) {
      if (!s.published || !s.daysOfWeek.includes(d.getDay())) continue
      const date = ymd(d)
      const [sh, sm] = s.startTime.split(':').map(Number)
      const [eh, em] = s.endTime.split(':').map(Number)
      const start = new Date(d.getFullYear(), d.getMonth(), d.getDate(), sh, sm)
      const end = new Date(d.getFullYear(), d.getMonth(), d.getDate(), eh, em)
      const ev = evMap.get(`${s.id}|${date}`)
      let status: CollectionStatus = 'Scheduled'
      if (ev) status = ev.status
      else if (end < now) status = 'Completed'
      else if (start <= now && now <= end) status = 'In Progress'
      out.push({ key: `${s.id}|${date}`, schedule: s, date, start, end, status, note: ev?.note })
    }
  }
  return out.sort((a, b) => a.start.getTime() - b.start.getTime())
}

export function nextOccurrence(schedules: CollectionSchedule[], events: CollectionEvent[]) {
  const now = new Date()
  return occurrencesBetween(schedules, events, addDays(now, -1), addDays(now, 21)).find(
    (o) => o.end > now && o.status !== 'Cancelled' && o.status !== 'Completed',
  )
}

export function countdown(target: Date) {
  const ms = Math.max(0, target.getTime() - Date.now())
  const d = Math.floor(ms / 86400000)
  const h = Math.floor((ms % 86400000) / 3600000)
  const m = Math.floor((ms % 3600000) / 60000)
  const s = Math.floor((ms % 60000) / 1000)
  return { d, h, m, s, done: ms === 0 }
}

// ---------- Competition scoring (Collection Point Champion Challenge) ----------
// Only VERIFIED score entries count toward rankings. Subscriptions are never consulted.
export function verifiedPoints(scores: ScoreEntry[], periodId: string, collectionPointId: string) {
  return scores
    .filter((s) => s.periodId === periodId && s.collectionPointId === collectionPointId && s.status === 'verified')
    .reduce((a, s) => a + s.points, 0)
}

export interface RankRow {
  point: CollectionPoint
  points: number
  rank: number
}

export function rankCollectionPoints(points: CollectionPoint[], scores: ScoreEntry[], period: CompetitionPeriod, type?: CollectionPointType): RankRow[] {
  const rows = points
    .filter((p) => p.active && (!type || p.type === type))
    .map((p) => ({ point: p, points: verifiedPoints(scores, period.id, p.id), rank: 0 }))
    .sort((a, b) => b.points - a.points || a.point.name.localeCompare(b.point.name))
  let last = Number.NaN
  let lastRank = 0
  rows.forEach((r, i) => {
    if (r.points !== last) lastRank = i + 1
    r.rank = lastRank
    last = r.points
  })
  return rows
}

export interface PurokRankRow {
  purokId: number
  collectionPoints: number
  total: number
  average: number
  rank: number
}

// Purok ranking uses the AVERAGE verified points of its collection points so puroks with more points do not win by size alone.
export function rankPuroks(points: CollectionPoint[], scores: ScoreEntry[], period: CompetitionPeriod): PurokRankRow[] {
  const map = new Map<number, { n: number; total: number }>()
  for (const p of points) {
    if (p.purokId === 0 || !p.active) continue
    const cur = map.get(p.purokId) ?? { n: 0, total: 0 }
    cur.n++
    cur.total += verifiedPoints(scores, period.id, p.id)
    map.set(p.purokId, cur)
  }
  const rows = [...map.entries()]
    .map(([purokId, v]) => ({ purokId, collectionPoints: v.n, total: v.total, average: Math.round((v.total / v.n) * 10) / 10, rank: 0 }))
    .sort((a, b) => b.average - a.average)
  rows.forEach((r, i) => (r.rank = i + 1))
  return rows
}

// ---------- Digital waste card ----------
export const monthKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
export const prevMonthKey = (key: string, back = 1) => {
  const [y, m] = key.split('-').map(Number)
  return monthKey(new Date(y, m - 1 - back, 1))
}
export const monthLabel = (key: string) => {
  const [y, m] = key.split('-').map(Number)
  return new Date(y, m - 1, 1).toLocaleDateString('en-PH', { month: 'long', year: 'numeric' })
}

export type CardStatus = 'updated' | 'due' | 'overdue'
export function cardStatus(p: RentalProperty, now = new Date()): CardStatus {
  const cur = monthKey(now)
  if (p.card.some((e) => e.month === cur)) return 'updated'
  return p.card.some((e) => e.month === prevMonthKey(cur)) ? 'due' : 'overdue'
}

// R1.2: passes two consecutive monthly inspections (the two most recent inspected months, which must be consecutive).
export function passesTwoConsecutive(p: RentalProperty) {
  const byMonth = new Map<string, RentalProperty['inspections'][number]>()
  for (const i of [...p.inspections].sort((a, b) => a.at.localeCompare(b.at))) byMonth.set(i.month, i)
  const months = [...byMonth.keys()].sort()
  if (months.length < 2) return false
  const last = months[months.length - 1]
  const prev = months[months.length - 2]
  return prev === prevMonthKey(last) && byMonth.get(last)!.result === 'pass' && byMonth.get(prev)!.result === 'pass'
}

export const pendingOrientations = (p: RentalProperty) => p.orientations.filter((o) => !o.orientedAt)
