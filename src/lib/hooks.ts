import { useEffect, useMemo, useState } from 'react'
import { useStore } from './store'
import type { CollectionSchedule, User } from './types'
import { rankCollectionPoints, verifiedPoints } from './utils'

// Households (residents & landlords) compost biodegradables at home, so biodegradable
// collection is hidden from their dashboards. Market vendors still see it.
export const isHouseholdRole = (user?: User) => !!user && (user.role === 'resident' || user.role === 'landlord')
export const hideBiodegradable = (s: CollectionSchedule) => !(s.wasteType === 'biodegradable' && s.audience === 'household')

export function relevantSchedules(schedules: CollectionSchedule[], user?: User) {
  if (!user) return schedules
  if (user.role === 'vendor') return schedules.filter((s) => s.audience === 'market')
  const base = isHouseholdRole(user) ? schedules.filter((s) => s.audience === 'household' && hideBiodegradable(s)) : schedules
  if (user.purokId === undefined) return base
  return base.filter((s) => s.puroks.includes(user.purokId!))
}

export function useMySchedules() {
  const { db, user } = useStore()
  return useMemo(() => relevantSchedules(db.schedules, user), [db.schedules, user])
}

export function useNow(intervalMs = 1000) {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), intervalMs)
    return () => clearInterval(t)
  }, [intervalMs])
  return now
}

export function useMyCompetition() {
  const { db, myCollectionPoint, activePeriod } = useStore()
  return useMemo(() => {
    if (!myCollectionPoint || !activePeriod) return null
    const points = verifiedPoints(db.scores, activePeriod.id, myCollectionPoint.id)
    const ranking = rankCollectionPoints(db.collectionPoints, db.scores, activePeriod, myCollectionPoint.type)
    const rank = ranking.find((r) => r.point.id === myCollectionPoint.id)?.rank ?? ranking.length
    const pending = db.scores.filter((s) => s.periodId === activePeriod.id && s.collectionPointId === myCollectionPoint.id && s.status === 'pending')
    const ms = [...activePeriod.milestones].sort((a, b) => a.threshold - b.threshold)
    const nextMs = ms.find((m) => m.threshold > points)
    const reached = ms.filter((m) => m.threshold <= points)
    const members = db.users.filter((u) => u.collectionPointId === myCollectionPoint.id).length
    return { points, rank, total: ranking.length, pending, nextMs, reached, milestones: ms, period: activePeriod, point: myCollectionPoint, members }
  }, [db, myCollectionPoint, activePeriod])
}
