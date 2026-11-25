/* eslint-disable react-refresh/only-export-components */
// The app's data layer. In demo mode all data lives in the browser's localStorage.
// Every action below is a single function so it can later be swapped for a
// Supabase call (see supabase/schema.sql and README "Connecting Supabase").
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type {
  AppNotification, AuthProvider, CollectionEvent, CollectionSchedule, CollectionStatus, CommunityReport, CompetitionPeriod, DB, IECMaterial,
  CollectionPoint, Lang, MELIndicator, MonitoringRecord, NotificationCategory, RenterOrientation, RentalProperty, ReportCategory, ReportStatus, Role, ScoreEntry,
  StakeholderOrg, SubscriptionPlan, User, Announcement, GeoLayer, MarketplaceListing, Sponsorship, Tenant, WasteCardEntry, WasteCardInspection,
} from './types'
import type { FeatureCollection } from 'geojson'
import { allPrefs, buildSeed, DB_VERSION } from '../data/seed'
import { addDays, cardStatus, hashPassword, monthKey, monthLabel, nextOccurrence, pendingOrientations, rankCollectionPoints, rankPuroks, uid, verifiedPoints, ymd } from './utils'
import { purokName } from './constants'

const DB_KEY = 'dugtong.db'
const SESSION_KEY = 'dugtong.session'
const LANG_KEY = 'dugtong.lang'
export const DEMO_PASSWORD = 'demo1234'

function loadDB(): DB {
  try {
    const raw = localStorage.getItem(DB_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as DB
      if (parsed.version === DB_VERSION) return parsed
    }
  } catch {
    /* corrupted storage — fall back to seed */
  }
  return buildSeed()
}

const ELEVATED: Role[] = ['stakeholder', 'admin']

export interface OnboardingData {
  role: Role
  purokId?: number
  establishment?: string
  name: string
  phone?: string
  householdSize?: number
  stakeholderOrgId?: string
  collectionPointId?: string
}

function makeStore(db: DB, setDb: (fn: (d: DB) => DB) => void, user: User | undefined, setSession: (id: string | null) => void) {
  // Clone-then-mutate: simple and safe for a prototype-sized dataset.
  const mutate = (fn: (d: DB) => void) =>
    setDb((prev) => {
      const next = structuredClone(prev)
      fn(next)
      return next
    })

  const requireRole = (...roles: Role[]) => {
    if (!user || !roles.includes(user.role)) throw new Error('You do not have permission to perform this action.')
    return user
  }

  const logAudit = (d: DB, action: string, target: string, details?: string) => {
    d.audit.unshift({ id: uid('al'), actorId: user?.id ?? 'system', action, target, details, at: new Date().toISOString() })
  }

  const pushNotif = (d: DB, userIds: string[], n: Omit<AppNotification, 'id' | 'userId' | 'read' | 'createdAt'>) => {
    const at = new Date().toISOString()
    for (const id of new Set(userIds)) {
      const u = d.users.find((x) => x.id === id)
      if (!u || u.notificationPrefs[n.category] === false) continue
      d.notifications.unshift({ ...n, id: uid('n'), userId: id, read: false, createdAt: at })
      maybeBrowserNotify(u, n.title, n.body)
    }
  }

  const usersInPuroks = (d: DB, puroks: number[] | 'all') =>
    d.users.filter((u) => u.active && u.onboarded && (puroks === 'all' || (u.purokId !== undefined && puroks.includes(u.purokId)))).map((u) => u.id)

  // Notifies everyone who sets out waste at a collection point, including milestone crossings.
  const notifyMembers = (d: DB, cp: CollectionPoint, before: number, after: number, title: string, body: string, milestones: CompetitionPeriod['milestones']) => {
    const ids = d.users.filter((u) => u.collectionPointId === cp.id).map((u) => u.id)
    pushNotif(d, ids, { category: 'competition_milestone', title, body: `${cp.name}: ${body}`, link: '/champion' })
    for (const m of milestones) if (before < m.threshold && after >= m.threshold) pushNotif(d, ids, { category: 'competition_milestone', title: `Your collection point reached "${m.label}"!`, body: `${cp.name} now has ${after} verified points.`, link: '/champion' })
  }

  return {
    db,
    user,

    // ---------------- Auth (simulated; replace with Supabase Auth) ----------------
    async login(email: string, password: string) {
      const u = db.users.find((x) => x.email.toLowerCase() === email.trim().toLowerCase())
      if (!u) throw new Error('No account found with that email.')
      if (!u.active) throw new Error('This account has been deactivated. Please contact the Barangay office.')
      const ok = u.isDemo ? password === DEMO_PASSWORD : u.passwordHash === (await hashPassword(password))
      if (!ok) throw new Error('Incorrect password.')
      setSession(u.id)
      return u
    },
    async register(name: string, email: string, password: string) {
      if (db.users.some((x) => x.email.toLowerCase() === email.trim().toLowerCase())) throw new Error('An account with this email already exists.')
      const passwordHash = await hashPassword(password)
      const u: User = {
        id: uid('u'), email: email.trim().toLowerCase(), passwordHash, provider: 'email', name: name.trim(), role: 'resident',
        roleStatus: 'unverified', onboarded: false, createdAt: new Date().toISOString(), active: true, lang: 'en', notificationPrefs: allPrefs(),
      }
      mutate((d) => void d.users.push(u))
      setSession(u.id)
      return u
    },
    // Simulates Google/Facebook OAuth. With Supabase: supabase.auth.signInWithOAuth({ provider }).
    socialLogin(provider: Exclude<AuthProvider, 'email'>, name: string, email: string) {
      const existing = db.users.find((x) => x.email.toLowerCase() === email.trim().toLowerCase())
      if (existing) {
        setSession(existing.id)
        return existing
      }
      const u: User = {
        id: uid('u'), email: email.trim().toLowerCase(), provider, name: name.trim(), role: 'resident', roleStatus: 'unverified',
        onboarded: false, createdAt: new Date().toISOString(), active: true, lang: 'en', notificationPrefs: allPrefs(),
      }
      mutate((d) => void d.users.push(u))
      setSession(u.id)
      return u
    },
    loginAs(id: string) {
      setSession(id)
    },
    logout() {
      setSession(null)
    },
    // Simulated account recovery: returns a reset code that would normally be emailed.
    requestRecovery(email: string) {
      const u = db.users.find((x) => x.email.toLowerCase() === email.trim().toLowerCase())
      return { exists: !!u, code: String(Math.floor(100000 + Math.random() * 900000)) }
    },
    async resetPassword(email: string, password: string) {
      const passwordHash = await hashPassword(password)
      mutate((d) => {
        const u = d.users.find((x) => x.email.toLowerCase() === email.trim().toLowerCase())
        if (u) {
          u.passwordHash = passwordHash
          u.isDemo = false
        }
      })
    },
    completeOnboarding(data: OnboardingData) {
      if (!user) return
      mutate((d) => {
        const u = d.users.find((x) => x.id === user.id)!
        const elevated = ELEVATED.includes(data.role)
        // Elevated roles are NEVER self-granted: they start as resident with a pending request.
        u.role = elevated ? 'resident' : data.role
        u.requestedRole = elevated ? data.role : undefined
        u.roleStatus = elevated ? 'pending' : 'verified'
        u.purokId = data.purokId
        u.establishment = data.establishment
        u.name = data.name
        u.phone = data.phone
        u.householdSize = data.householdSize
        u.stakeholderOrgId = data.stakeholderOrgId
        u.collectionPointId = elevated ? undefined : data.collectionPointId
        u.onboarded = true
        u.consentAt = new Date().toISOString()
        d.notifications.unshift({ id: uid('n'), userId: u.id, category: 'activity', title: 'Welcome to DUGTONG!', body: elevated ? 'Your stakeholder/admin access request was sent for verification. You can use resident features meanwhile.' : 'Your profile is set up. Check your next collection schedule on the Home screen.', link: '/home', read: false, createdAt: new Date().toISOString() })
        if (elevated) {
          pushNotif(d, d.users.filter((x) => x.role === 'admin').map((x) => x.id), { category: 'activity', title: 'New access verification request', body: `${data.name} requested ${data.role} access.`, link: '/console/users' })
        }
      })
    },
    updateProfile(patch: Partial<Pick<User, 'name' | 'phone' | 'purokId' | 'establishment' | 'householdSize' | 'publicAlias' | 'lang' | 'collectionPointId'>>) {
      if (!user) return
      mutate((d) => void Object.assign(d.users.find((x) => x.id === user.id)!, patch))
    },
    deleteMyAccount() {
      if (!user) return
      // Data minimisation: remove personal data, keep anonymised reports for MEL.
      mutate((d) => {
        d.users = d.users.filter((x) => x.id !== user.id)
        d.notifications = d.notifications.filter((n) => n.userId !== user.id)
        d.properties = d.properties.filter((p) => p.ownerId !== user.id) // tenant and waste-card records are personal data
        d.reports.filter((r) => r.reporterId === user.id).forEach((r) => (r.reporterId = 'deleted'))
      })
      setSession(null)
    },

    // ---------------- Users & verification (admin) ----------------
    reviewRoleRequest(userId: string, approve: boolean) {
      requireRole('admin')
      mutate((d) => {
        const u = d.users.find((x) => x.id === userId)!
        if (approve && u.requestedRole) u.role = u.requestedRole
        u.roleStatus = approve ? 'verified' : 'rejected'
        const req = u.requestedRole
        u.requestedRole = undefined
        logAudit(d, approve ? 'Approved role request' : 'Rejected role request', u.name, req)
        pushNotif(d, [u.id], { category: 'activity', title: approve ? 'Access verified' : 'Access request declined', body: approve ? `Your ${req} access is now active. Open the Console from your profile.` : 'Please contact the Barangay office for details.', link: '/profile' })
      })
    },
    setUserRole(userId: string, role: Role) {
      requireRole('admin')
      if (userId === user?.id) throw new Error('You cannot change your own role.')
      mutate((d) => {
        const u = d.users.find((x) => x.id === userId)!
        logAudit(d, 'Changed user role', u.name, `${u.role} → ${role}`)
        u.role = role
        u.roleStatus = 'verified'
      })
    },
    setUserActive(userId: string, active: boolean) {
      requireRole('admin')
      if (userId === user?.id) throw new Error('You cannot deactivate your own account.')
      mutate((d) => {
        const u = d.users.find((x) => x.id === userId)!
        u.active = active
        logAudit(d, active ? 'Reactivated account' : 'Deactivated account', u.name)
      })
    },
    upsertOrg(org: StakeholderOrg) {
      requireRole('admin')
      mutate((d) => {
        const i = d.orgs.findIndex((o) => o.id === org.id)
        if (i >= 0) d.orgs[i] = org
        else d.orgs.push(org)
        logAudit(d, i >= 0 ? 'Updated stakeholder organization' : 'Added stakeholder organization', org.name)
      })
    },

    // ---------------- Schedules ----------------
    upsertSchedule(s: CollectionSchedule) {
      requireRole('admin')
      mutate((d) => {
        const i = d.schedules.findIndex((x) => x.id === s.id)
        if (i >= 0) d.schedules[i] = s
        else d.schedules.push(s)
        logAudit(d, i >= 0 ? 'Updated collection schedule' : 'Created collection schedule', s.title)
        if (s.published) {
          const ids = d.users.filter((u) => u.purokId !== undefined && s.puroks.includes(u.purokId)).map((u) => u.id)
          pushNotif(d, ids, { category: 'schedule_change', title: i >= 0 ? 'Collection schedule updated' : 'New collection schedule', body: `${s.title} — check the latest days and times.`, link: '/schedule' })
        }
      })
    },
    deleteSchedule(id: string) {
      requireRole('admin')
      mutate((d) => {
        const s = d.schedules.find((x) => x.id === id)
        d.schedules = d.schedules.filter((x) => x.id !== id)
        d.events = d.events.filter((e) => e.scheduleId !== id)
        logAudit(d, 'Deleted collection schedule', s?.title ?? id)
      })
    },
    setOccurrenceStatus(scheduleId: string, date: string, status: CollectionStatus, note?: string) {
      requireRole('admin', 'stakeholder')
      mutate((d) => {
        const s = d.schedules.find((x) => x.id === scheduleId)!
        const existing = d.events.find((e) => e.scheduleId === scheduleId && e.date === date)
        const ev: CollectionEvent = { id: existing?.id ?? uid('ev'), scheduleId, date, status, note, updatedBy: user!.id, updatedAt: new Date().toISOString() }
        if (existing) Object.assign(existing, ev)
        else d.events.push(ev)
        logAudit(d, 'Updated collection status', `${s.title} (${date})`, `${existing?.status ?? 'Scheduled'} → ${status}`)
        if (status === 'Delayed' || status === 'Cancelled') {
          const ids = d.users.filter((u) => u.purokId !== undefined && s.puroks.includes(u.purokId)).map((u) => u.id)
          pushNotif(d, ids, { category: 'delay', title: `Collection ${status.toLowerCase()}: ${s.title}`, body: note || `The ${date} collection is ${status.toLowerCase()}.`, link: '/schedule' })
        }
      })
    },

    // ---------------- Announcements ----------------
    publishAnnouncement(a: Omit<Announcement, 'id' | 'publishedAt' | 'authorId'>) {
      requireRole('admin')
      mutate((d) => {
        d.announcements.unshift({ ...a, id: uid('an'), publishedAt: new Date().toISOString(), authorId: user!.id })
        logAudit(d, 'Published announcement', a.title)
        pushNotif(d, usersInPuroks(d, a.puroks), { category: 'announcement', title: a.title, body: a.body.slice(0, 140), link: '/home' })
      })
    },
    deleteAnnouncement(id: string) {
      requireRole('admin')
      mutate((d) => {
        const a = d.announcements.find((x) => x.id === id)
        d.announcements = d.announcements.filter((x) => x.id !== id)
        logAudit(d, 'Deleted announcement', a?.title ?? id)
      })
    },

    // ---------------- IEC ----------------
    upsertIEC(m: IECMaterial) {
      requireRole('admin')
      mutate((d) => {
        const i = d.iec.findIndex((x) => x.id === m.id)
        const wasPublished = i >= 0 && d.iec[i].published
        if (m.published && !m.publishedAt) m.publishedAt = new Date().toISOString()
        if (i >= 0) d.iec[i] = m
        else d.iec.unshift(m)
        logAudit(d, i >= 0 ? 'Updated IEC material' : 'Created IEC material', m.title.en, m.published ? 'Published' : 'Draft')
        if (m.published && !wasPublished) {
          pushNotif(d, usersInPuroks(d, 'all'), { category: 'iec', title: `New IEC material: ${m.title.en}`, body: m.summary.en, link: `/learn/${m.id}` })
        }
      })
    },
    deleteIEC(id: string) {
      requireRole('admin')
      mutate((d) => {
        const m = d.iec.find((x) => x.id === id)
        d.iec = d.iec.filter((x) => x.id !== id)
        logAudit(d, 'Deleted IEC material', m?.title.en ?? id)
      })
    },
    viewIEC(id: string) {
      mutate((d) => {
        const m = d.iec.find((x) => x.id === id)
        if (m) m.views++
      })
    },

    // ---------------- Reports ----------------
    submitReport(r: { category: ReportCategory; description: string; purokId: number; location: string; photo?: string; lat?: number; lng?: number }) {
      if (!user) throw new Error('Please sign in.')
      const n = db.reports.length + 1001
      const ref = `DUG-${ymd(new Date()).replace(/-/g, '').slice(2)}-${n + Math.floor(Math.random() * 90)}`
      const report: CommunityReport = {
        ...r, id: uid('rp'), ref, reporterId: user.id, status: 'Submitted', createdAt: new Date().toISOString(),
        history: [{ status: 'Submitted', note: 'Report submitted.', byId: user.id, at: new Date().toISOString() }],
      }
      mutate((d) => {
        d.reports.unshift(report)
        pushNotif(d, d.users.filter((u) => u.role === 'admin').map((u) => u.id), { category: 'report', title: `New report: ${r.category}`, body: `${purokName(r.purokId)} — ${r.location}`, link: `/console/reports/${report.id}` })
      })
      return report
    },
    updateReport(id: string, status: ReportStatus, note: string, assignedOrgId?: string) {
      requireRole('admin', 'stakeholder')
      const r0 = db.reports.find((x) => x.id === id)
      if (!r0) throw new Error('Report not found.')
      if (user!.role === 'stakeholder' && r0.assignedOrgId !== user!.stakeholderOrgId) throw new Error('This report is not assigned to your organization.')
      mutate((d) => {
        const r = d.reports.find((x) => x.id === id)!
        const prev = r.status
        const prevOrg = r.assignedOrgId
        r.status = status
        if (assignedOrgId !== undefined && user!.role === 'admin') r.assignedOrgId = assignedOrgId || undefined
        const orgName = d.orgs.find((o) => o.id === r.assignedOrgId)?.name
        const fullNote = note || (r.assignedOrgId !== prevOrg && orgName ? `Assigned to ${orgName}.` : `Status changed to ${status}.`)
        r.history.push({ status, note: fullNote, byId: user!.id, at: new Date().toISOString() })
        logAudit(d, 'Updated report', r.ref, `${prev} → ${status}${r.assignedOrgId !== prevOrg ? ` · assigned ${orgName ?? 'none'}` : ''}`)
        pushNotif(d, [r.reporterId], { category: 'report', title: `Report ${r.ref}: ${status}`, body: fullNote, link: `/reports/${r.id}` })
        if (r.assignedOrgId && r.assignedOrgId !== prevOrg) {
          pushNotif(d, d.users.filter((u) => u.role === 'stakeholder' && u.stakeholderOrgId === r.assignedOrgId).map((u) => u.id), { category: 'report', title: 'New report assigned to your organization', body: `${r.ref} — ${r.category}`, link: `/console/reports/${r.id}` })
        }
      })
    },

    // ---------------- Notifications ----------------
    // Creates an in-app reminder when the user's next collection is within 18 hours.
    generateReminders() {
      if (!user) return
      if (user.role === 'landlord') {
        const mine = db.properties.filter((p) => p.ownerId === user.id)
        const due = mine.filter((p) => cardStatus(p) !== 'updated')
        const pend = mine.reduce((a, p) => a + pendingOrientations(p).length, 0)
        const link = `/properties?due=${monthKey()}`
        if ((due.length || pend) && !db.notifications.some((n) => n.userId === user.id && n.link === link)) {
          mutate((d) => {
            if (d.notifications.some((n) => n.userId === user.id && n.link === link)) return
            pushNotif(d, [user.id], { category: 'activity', title: 'Waste card reminder', body: [due.length ? `Update this month's waste card for ${due.length} propert${due.length === 1 ? 'y' : 'ies'}.` : '', pend ? `${pend} new renter${pend === 1 ? '' : 's'} still need${pend === 1 ? 's' : ''} orientation.` : ''].filter(Boolean).join(' '), link })
          })
        }
      }
      if (!user.notificationPrefs.collection) return
      const mine = user.role === 'vendor' ? db.schedules.filter((s) => s.audience === 'market') : user.purokId === undefined ? [] : db.schedules.filter((s) => s.audience === 'household' && s.wasteType !== 'biodegradable' && s.puroks.includes(user.purokId!))
      const next = nextOccurrence(mine, db.events)
      if (!next || next.start.getTime() - Date.now() > 18 * 3600000) return
      const link = `/schedule?o=${encodeURIComponent(next.key)}`
      if (db.notifications.some((n) => n.userId === user.id && n.link === link)) return
      mutate((d) => {
        if (d.notifications.some((n) => n.userId === user.id && n.link === link)) return
        pushNotif(d, [user.id], { category: 'collection', title: `Reminder: ${next.schedule.wasteType} collection ${next.start.toDateString() === new Date().toDateString() ? 'today' : 'tomorrow'}`, body: `${next.schedule.title} · ${next.schedule.startTime}–${next.schedule.endTime} (${next.schedule.authority}). Set out your waste on time.`, link })
      })
    },
    markRead(id: string) {
      mutate((d) => {
        const n = d.notifications.find((x) => x.id === id)
        if (n) n.read = true
      })
    },
    markAllRead() {
      if (!user) return
      mutate((d) => d.notifications.filter((n) => n.userId === user.id).forEach((n) => (n.read = true)))
    },
    clearRead() {
      if (!user) return
      mutate((d) => void (d.notifications = d.notifications.filter((n) => n.userId !== user.id || !n.read)))
    },
    setPref(cat: NotificationCategory, on: boolean) {
      if (!user) return
      mutate((d) => void (d.users.find((x) => x.id === user.id)!.notificationPrefs[cat] = on))
    },

    // ---------------- Collection Point Champion Challenge ----------------
    // Collection points (not individuals) compete. Members are the users who set out waste there.
    setMyCollectionPoint(collectionPointId: string) {
      if (!user) return
      mutate((d) => void (d.users.find((x) => x.id === user.id)!.collectionPointId = collectionPointId || undefined))
    },
    submitClaim(periodId: string, collectionPointId: string, criterionId: string, note: string) {
      if (!user) return
      if (user.collectionPointId !== collectionPointId) throw new Error('You can only submit claims for your own collection point.')
      const period = db.periods.find((p) => p.id === periodId)!
      if (period.status !== 'active') throw new Error('This challenge round is not active.')
      const c = period.criteria.find((x) => x.id === criterionId)!
      if (c.points < 0) throw new Error('Deductions cannot be claimed.')
      const cp = db.collectionPoints.find((x) => x.id === collectionPointId)
      mutate((d) => {
        d.scores.push({ id: uid('sc'), periodId, collectionPointId, criterionId, points: c.points, status: 'pending', source: 'participant_claim', note, createdAt: new Date().toISOString(), createdBy: user.id })
        pushNotif(d, d.users.filter((u) => u.role === 'admin').map((u) => u.id), { category: 'activity', title: 'New collection-point claim to validate', body: `${cp?.name ?? 'Collection point'}: ${c.label}`, link: '/console/competition' })
      })
    },
    // Validation is the ONLY way points become official.
    reviewScore(scoreId: string, approve: boolean, note?: string) {
      requireRole('admin')
      mutate((d) => {
        const s = d.scores.find((x) => x.id === scoreId)!
        const period = d.periods.find((p) => p.id === s.periodId)!
        const cp = d.collectionPoints.find((x) => x.id === s.collectionPointId)!
        const before = verifiedPoints(d.scores, period.id, cp.id)
        s.status = approve ? 'verified' : 'rejected'
        s.verifiedBy = user!.id
        s.verifiedAt = new Date().toISOString()
        if (note) s.note = `${s.note} — Validator: ${note}`
        const after = verifiedPoints(d.scores, period.id, cp.id)
        logAudit(d, approve ? 'Verified score entry' : 'Rejected score entry', cp.name, `${s.points > 0 ? '+' : ''}${s.points} pts`)
        const label = period.criteria.find((c) => c.id === s.criterionId)?.label ?? 'claim'
        if (s.createdBy && !approve) pushNotif(d, [s.createdBy], { category: 'competition_milestone', title: 'Claim not approved', body: note || `The claim "${label}" for ${cp.name} could not be verified.`, link: '/champion' })
        if (approve) notifyMembers(d, cp, before, after, `+${s.points} points verified for your collection point`, label, period.milestones)
      })
    },
    awardPoints(periodId: string, collectionPointId: string, criterionId: string, points: number, note: string) {
      requireRole('admin')
      mutate((d) => {
        const cp = d.collectionPoints.find((x) => x.id === collectionPointId)!
        const period = d.periods.find((x) => x.id === periodId)!
        const before = verifiedPoints(d.scores, periodId, collectionPointId)
        d.scores.push({ id: uid('sc'), periodId, collectionPointId, criterionId, points, status: 'verified', source: criterionId === 'manual' ? 'admin_adjustment' : 'inspection', note, createdAt: new Date().toISOString(), createdBy: user!.id, verifiedBy: user!.id, verifiedAt: new Date().toISOString() })
        logAudit(d, points >= 0 ? 'Awarded points' : 'Deducted points', cp.name, `${points > 0 ? '+' : ''}${points} — ${note}`)
        notifyMembers(d, cp, before, before + points, points >= 0 ? `+${points} verified points for your collection point` : `${points} points deducted from your collection point`, note, period.milestones)
      })
    },
    upsertCollectionPoint(cp: CollectionPoint) {
      requireRole('admin')
      mutate((d) => {
        const i = d.collectionPoints.findIndex((x) => x.id === cp.id)
        if (i >= 0) d.collectionPoints[i] = cp
        else d.collectionPoints.push(cp)
        logAudit(d, i >= 0 ? 'Updated collection point' : 'Added collection point', cp.name, cp.active ? 'Active' : 'Inactive')
      })
    },
    upsertPeriod(p: CompetitionPeriod) {
      requireRole('admin')
      if (p.endDate <= p.startDate) throw new Error('End date must be after start date.')
      mutate((d) => {
        if (p.status === 'active') d.periods.forEach((x) => x.id !== p.id && x.status === 'active' && (x.status = 'closed'))
        const i = d.periods.findIndex((x) => x.id === p.id)
        if (i >= 0) d.periods[i] = p
        else d.periods.push(p)
        logAudit(d, i >= 0 ? 'Updated competition period' : 'Created competition period', p.name)
      })
    },
    setRankingsPublished(periodId: string, published: boolean) {
      requireRole('admin')
      mutate((d) => {
        const p = d.periods.find((x) => x.id === periodId)!
        p.rankingsPublished = published
        logAudit(d, published ? 'Published rankings' : 'Unpublished rankings', p.name)
        if (published) pushNotif(d, d.users.filter((u) => u.collectionPointId).map((u) => u.id), { category: 'competition_result', title: 'Updated rankings published', body: `See where you stand in ${p.name}.`, link: '/champion' })
      })
    },
    declareWinners(periodId: string) {
      requireRole('admin')
      mutate((d) => {
        const p = d.periods.find((x) => x.id === periodId)!
        d.winners = d.winners.filter((w) => w.periodId !== periodId)
        const at = new Date().toISOString()
        for (const cat of ['residential', 'market'] as const) {
          rankCollectionPoints(d.collectionPoints, d.scores, p, cat).filter((r) => r.points > 0).slice(0, cat === 'market' ? 1 : 3).forEach((r) => {
            d.winners.push({ id: uid('w'), periodId, category: cat, rank: r.rank, name: r.point.name, purokId: r.point.purokId, points: r.points, reward: r.rank === 1 ? 'Champion collection point — see rewards' : `Top ${r.rank} — certificates for served households`, declaredAt: at })
          })
        }
        const top = rankPuroks(d.collectionPoints, d.scores, p)[0]
        if (top) d.winners.push({ id: uid('w'), periodId, category: 'purok', rank: 1, name: purokName(top.purokId), purokId: top.purokId, points: top.average, reward: 'Purok Champion', declaredAt: at })
        p.status = 'closed'
        p.rankingsPublished = true
        logAudit(d, 'Declared winners', p.name)
        pushNotif(d, d.users.filter((u) => u.onboarded).map((u) => u.id), { category: 'competition_result', title: `${p.name}: Winners declared!`, body: 'Congratulations to the champion collection points and puroks. See the results.', link: '/champion' })
      })
    },
    archivePeriod(periodId: string) {
      requireRole('admin')
      mutate((d) => {
        const p = d.periods.find((x) => x.id === periodId)!
        p.status = 'archived'
        logAudit(d, 'Archived competition period', p.name)
      })
    },

    // ---------------- MEL ----------------
    upsertIndicator(ind: MELIndicator) {
      requireRole('admin')
      mutate((d) => {
        const i = d.indicators.findIndex((x) => x.id === ind.id)
        if (i >= 0) d.indicators[i] = ind
        else d.indicators.push(ind)
        logAudit(d, i >= 0 ? 'Updated MEL indicator' : 'Created MEL indicator', ind.name)
      })
    },
    addRecord(r: Omit<MonitoringRecord, 'id' | 'recordedBy' | 'recordedAt'>) {
      requireRole('admin', 'stakeholder')
      mutate((d) => {
        const existing = d.records.find((x) => x.indicatorId === r.indicatorId && x.period === r.period && x.purokId === r.purokId)
        const rec = { ...r, id: existing?.id ?? uid('mr'), recordedBy: user!.id, recordedAt: new Date().toISOString() }
        if (user!.role === 'stakeholder') rec.verification = 'For Validation'
        if (existing) Object.assign(existing, rec)
        else d.records.push(rec)
        logAudit(d, 'Recorded monitoring data', d.indicators.find((x) => x.id === r.indicatorId)?.name ?? r.indicatorId, `${r.period}${r.purokId ? ` · ${purokName(r.purokId)}` : ''}: ${r.value}`)
      })
    },
    setRecordVerification(id: string, v: MonitoringRecord['verification']) {
      requireRole('admin')
      mutate((d) => {
        const r = d.records.find((x) => x.id === id)!
        r.verification = v
        logAudit(d, 'Changed verification status', d.indicators.find((x) => x.id === r.indicatorId)?.name ?? '', `${r.period}: ${v}`)
      })
    },

    // ---------------- Stakeholder updates ----------------
    postUpdate(title: string, body: string) {
      requireRole('admin', 'stakeholder')
      mutate((d) => {
        d.updates.unshift({ id: uid('up'), orgId: user!.stakeholderOrgId ?? 'org_bswmc', authorId: user!.id, title, body, createdAt: new Date().toISOString() })
        logAudit(d, 'Posted implementation update', title)
      })
    },

    // ---------------- Subscriptions (SIMULATED — no real payment) ----------------
    subscribe(planId: SubscriptionPlan['id'], billing: 'monthly' | 'annual') {
      if (!user) return
      mutate((d) => {
        d.subscriptions.filter((s) => s.userId === user.id && s.status === 'active').forEach((s) => (s.status = 'cancelled'))
        if (planId !== 'free') {
          d.subscriptions.push({ id: uid('sub'), userId: user.id, planId, billing, status: 'active', startedAt: new Date().toISOString(), renewsAt: addDays(new Date(), billing === 'monthly' ? 30 : 365).toISOString(), simulated: true })
        }
        logAudit(d, 'Changed subscription (simulated)', user.name, planId)
      })
    },
    updatePlanPrice(planId: SubscriptionPlan['id'], monthly: number, annual: number) {
      requireRole('admin')
      mutate((d) => {
        const p = d.plans.find((x) => x.id === planId)!
        logAudit(d, 'Updated plan pricing (sample)', p.name, `₱${p.monthly}/₱${p.annual} → ₱${monthly}/₱${annual}`)
        p.monthly = monthly
        p.annual = annual
      })
    },
    cancelSubscription() {
      if (!user) return
      mutate((d) => d.subscriptions.filter((s) => s.userId === user.id && s.status === 'active').forEach((s) => (s.status = 'cancelled')))
    },

    // ---------------- Rental properties & digital waste card ----------------
    upsertProperty(p: RentalProperty) {
      if (!user) return
      mutate((d) => {
        const i = d.properties.findIndex((x) => x.id === p.id && x.ownerId === user.id)
        if (i >= 0) d.properties[i] = p
        else d.properties.push({ ...p, ownerId: user.id })
      })
    },
    deleteProperty(id: string) {
      mutate((d) => void (d.properties = d.properties.filter((x) => x.id !== id || x.ownerId !== user?.id)))
    },
    // Landlord updates the monthly waste card (one entry per month; re-saving replaces it).
    saveCardEntry(propertyId: string, e: Omit<WasteCardEntry, 'id' | 'updatedAt'>) {
      if (!user) return
      mutate((d) => {
        const p = d.properties.find((x) => x.id === propertyId && x.ownerId === user.id)
        if (!p) return
        const existing = p.card.find((x) => x.month === e.month)
        const entry = { ...e, id: existing?.id ?? uid('wc'), updatedAt: new Date().toISOString() }
        if (existing) Object.assign(existing, entry)
        else p.card.push(entry)
        p.card.sort((a, b) => a.month.localeCompare(b.month))
      })
    },
    addOrientation(propertyId: string, o: Pick<RenterOrientation, 'renterAlias' | 'unit' | 'moveInDate'> & { orientedNow: boolean }) {
      if (!user) return
      mutate((d) => {
        const p = d.properties.find((x) => x.id === propertyId && x.ownerId === user.id)
        const at = new Date().toISOString()
        p?.orientations.unshift({ id: uid('or'), renterAlias: o.renterAlias, unit: o.unit, moveInDate: o.moveInDate, orientedAt: o.orientedNow ? at : undefined, acknowledged: false, recordedAt: at })
      })
    },
    updateOrientation(propertyId: string, orientationId: string, patch: { oriented?: boolean; acknowledged?: boolean }) {
      if (!user) return
      mutate((d) => {
        const o = d.properties.find((x) => x.id === propertyId && x.ownerId === user.id)?.orientations.find((x) => x.id === orientationId)
        if (!o) return
        if (patch.oriented) o.orientedAt = o.orientedAt ?? new Date().toISOString()
        if (patch.acknowledged) {
          o.acknowledged = true
          o.orientedAt = o.orientedAt ?? new Date().toISOString()
        }
      })
    },
    removeOrientation(propertyId: string, orientationId: string) {
      mutate((d) => {
        const p = d.properties.find((x) => x.id === propertyId && x.ownerId === user?.id)
        if (p) p.orientations = p.orientations.filter((o) => o.id !== orientationId)
      })
    },
    // Only Barangay staff / purok monitors record inspections — the verified part of the waste card.
    inspectProperty(propertyId: string, i: Omit<WasteCardInspection, 'id' | 'inspectorId' | 'at'>) {
      requireRole('admin')
      mutate((d) => {
        const p = d.properties.find((x) => x.id === propertyId)!
        const rec = { ...i, id: uid('wi'), inspectorId: user!.id, at: new Date().toISOString() }
        p.inspections = p.inspections.filter((x) => x.month !== i.month)
        p.inspections.push(rec)
        logAudit(d, 'Recorded waste-card inspection', p.name, `${monthLabel(i.month)}: ${i.result.toUpperCase()}`)
        if (d.users.some((u) => u.id === p.ownerId)) pushNotif(d, [p.ownerId], { category: 'activity', title: `Waste card inspection: ${i.result === 'pass' ? 'Passed' : 'Needs improvement'}`, body: `${p.name} · ${monthLabel(i.month)}${i.notes ? ` — ${i.notes}` : ''}`, link: '/properties' })
      })
    },
    addTenants(propertyId: string, tenants: Omit<Tenant, 'id'>[]) {
      mutate((d) => {
        const p = d.properties.find((x) => x.id === propertyId && x.ownerId === user?.id)
        p?.tenants.push(...tenants.map((t) => ({ ...t, id: uid('tn') })))
      })
    },
    removeTenant(propertyId: string, tenantId: string) {
      mutate((d) => {
        const p = d.properties.find((x) => x.id === propertyId && x.ownerId === user?.id)
        if (p) p.tenants = p.tenants.filter((t) => t.id !== tenantId)
      })
    },
    recordTenantCheck(propertyId: string, tenantId: string, compliance: number) {
      mutate((d) => {
        const t = d.properties.find((x) => x.id === propertyId && x.ownerId === user?.id)?.tenants.find((x) => x.id === tenantId)
        if (t) {
          t.segregationCompliance = compliance
          t.lastInspection = new Date().toISOString()
        }
      })
    },

    // ---------------- Revenue modules ----------------
    upsertSponsorship(s: Sponsorship) {
      requireRole('admin')
      mutate((d) => {
        const i = d.sponsorships.findIndex((x) => x.id === s.id)
        if (i >= 0) d.sponsorships[i] = s
        else d.sponsorships.unshift(s)
        logAudit(d, 'Saved sponsorship', `${s.sponsor} — ${s.campaign}`, s.status)
      })
    },
    addListing(l: Omit<MarketplaceListing, 'id' | 'createdAt' | 'status' | 'sellerAlias' | 'purokId'>) {
      if (!user) return
      mutate((d) => void d.listings.unshift({ ...l, id: uid('ls'), createdAt: new Date().toISOString(), status: 'Open', sellerAlias: user.publicAlias || user.name.split(' ')[0], purokId: user.purokId ?? 0 }))
    },
    updateListing(id: string, status: MarketplaceListing['status'], buyer?: string) {
      requireRole('admin')
      mutate((d) => {
        const l = d.listings.find((x) => x.id === id)!
        l.status = status
        if (buyer !== undefined) l.buyer = buyer
        logAudit(d, 'Updated marketplace listing', l.material, status)
      })
    },

    // ---------------- GIS layers ----------------
    addLayer(name: string, geojson: FeatureCollection, verified: boolean) {
      requireRole('admin')
      const layer: GeoLayer = { id: uid('gl'), name, geojson, verified, uploadedAt: new Date().toISOString(), uploadedBy: user!.id }
      mutate((d) => {
        d.layers.push(layer)
        logAudit(d, 'Uploaded GIS layer', name, `${geojson.features.length} features · ${verified ? 'verified' : 'unverified'}`)
      })
    },
    removeLayer(id: string) {
      requireRole('admin')
      mutate((d) => {
        const l = d.layers.find((x) => x.id === id)
        d.layers = d.layers.filter((x) => x.id !== id)
        logAudit(d, 'Removed GIS layer', l?.name ?? id)
      })
    },
    resetDemo() {
      localStorage.removeItem(DB_KEY)
      setDb(() => buildSeed())
      setSession(null)
    },
  }
}

export type Store = ReturnType<typeof makeStore> & {
  lang: Lang
  setLang: (l: Lang) => void
  myNotifications: AppNotification[]
  unread: number
  myCollectionPoint?: CollectionPoint
  activePeriod?: CompetitionPeriod
  mySubscription?: DB['subscriptions'][number]
  isPremium: boolean
  storageError: string | null
}

const Ctx = createContext<Store | null>(null)

function maybeBrowserNotify(u: User, title: string, body: string) {
  // Prepared for future push notifications: only fires a local browser notification
  // for the signed-in user if they explicitly granted permission.
  try {
    const current = localStorage.getItem(SESSION_KEY)
    if (current === u.id && 'Notification' in window && Notification.permission === 'granted' && localStorage.getItem('dugtong.browserNotif') === '1') {
      new Notification(title, { body, icon: '/icon-192.png' })
    }
  } catch {
    /* ignore */
  }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [db, setDbState] = useState<DB>(loadDB)
  const [sessionId, setSessionId] = useState<string | null>(() => localStorage.getItem(SESSION_KEY))
  const [lang, setLangState] = useState<Lang>(() => (localStorage.getItem(LANG_KEY) as Lang) || 'en')
  const [storageError, setStorageError] = useState<string | null>(null)

  // Persist immediately so nothing is lost if the tab is closed right after an action.
  useEffect(() => {
    try {
      localStorage.setItem(DB_KEY, JSON.stringify(db))
      setStorageError(null)
    } catch {
      setStorageError('Browser storage is full. Remove some report photos or reset the demo data.')
    }
  }, [db])

  // Keep multiple open tabs in sync.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === DB_KEY && e.newValue) setDbState(JSON.parse(e.newValue))
      if (e.key === SESSION_KEY) setSessionId(e.newValue)
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const setDb = useCallback((fn: (d: DB) => DB) => setDbState(fn), [])
  const setSession = useCallback((id: string | null) => {
    if (id) localStorage.setItem(SESSION_KEY, id)
    else localStorage.removeItem(SESSION_KEY)
    setSessionId(id)
  }, [])
  const setLang = useCallback((l: Lang) => {
    localStorage.setItem(LANG_KEY, l)
    setLangState(l)
  }, [])

  const user = db.users.find((u) => u.id === sessionId && u.active)

  const value = useMemo<Store>(() => {
    const base = makeStore(db, setDb, user, setSession)
    const myNotifications = user ? db.notifications.filter((n) => n.userId === user.id) : []
    const mySubscription = user ? db.subscriptions.find((s) => s.userId === user.id && s.status === 'active') : undefined
    return {
      ...base,
      lang,
      setLang,
      myNotifications,
      unread: myNotifications.filter((n) => !n.read).length,
      myCollectionPoint: user?.collectionPointId ? db.collectionPoints.find((p) => p.id === user.collectionPointId) : undefined,
      activePeriod: db.periods.find((p) => p.status === 'active'),
      mySubscription,
      isPremium: !!mySubscription,
      storageError,
    }
  }, [db, setDb, user, setSession, lang, setLang, storageError])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useStore() {
  const s = useContext(Ctx)
  if (!s) throw new Error('useStore must be used inside StoreProvider')
  return s
}

export type { ScoreEntry }
