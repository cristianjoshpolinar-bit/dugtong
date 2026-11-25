// Realistic DEMONSTRATION data. Nothing here is official Project DUGTONG data.
// Dates are generated relative to "today" so the demo always looks current.
import type { CollectionPoint, DB, NotificationCategory, RentalProperty, ReportHistory, ScoreEntry, User, CommunityReport, MonitoringRecord } from '../lib/types'
import { MINTAL_CENTER } from '../lib/constants'
import { addDays, monthKey, prevMonthKey, ymd } from '../lib/utils'
import { IEC_SEED } from './iec'

export const DB_VERSION = 4

const now = new Date()
const iso = (daysAgo: number, hour = 9) => {
  const d = addDays(now, -daysAgo)
  d.setHours(hour, (daysAgo * 7) % 60, 0, 0)
  return d.toISOString()
}

// Deterministic pseudo-random generator so the seed is the same every time.
let seed = 42
const rnd = () => {
  seed = (seed * 16807) % 2147483647
  return (seed - 1) / 2147483646
}
const pick = <T,>(arr: T[]) => arr[Math.floor(rnd() * arr.length)]

export const allPrefs = (): Record<NotificationCategory, boolean> => ({
  collection: true, schedule_change: true, delay: true, announcement: true, report: true,
  competition_milestone: true, competition_result: true, iec: true, activity: true,
})

const baseUser = (u: Partial<User> & Pick<User, 'id' | 'email' | 'name' | 'role'>): User => ({
  provider: 'email', roleStatus: 'verified', onboarded: true, consentAt: iso(60), createdAt: iso(60),
  isDemo: true, active: true, lang: 'en', notificationPrefs: allPrefs(), ...u,
})

export function buildSeed(): DB {
  seed = 42
  const users: User[] = [
    baseUser({ id: 'u_resident', email: 'resident@demo.dugtong.ph', name: 'Maria Santos', role: 'resident', purokId: 5, householdSize: 5, phone: '09171234567', publicAlias: 'Santos Household', collectionPointId: 'cp_5a' }),
    baseUser({ id: 'u_vendor', email: 'vendor@demo.dugtong.ph', name: 'Jun Dela Cruz', role: 'vendor', purokId: 0, establishment: 'Stall B-14 (Vegetables)', publicAlias: 'Stall B-14', collectionPointId: 'cp_mkt_wet' }),
    baseUser({ id: 'u_landlord', email: 'landlord@demo.dugtong.ph', name: 'Elena Ramos', role: 'landlord', purokId: 12, establishment: 'Ramos Boarding House', publicAlias: 'Ramos Boarding House', collectionPointId: 'cp_12a' }),
    baseUser({ id: 'u_stake', email: 'stakeholder@demo.dugtong.ph', name: 'Engr. Paolo Reyes', role: 'stakeholder', stakeholderOrgId: 'org_cenro', establishment: 'CENRO Davao City (sample)' }),
    baseUser({ id: 'u_admin', email: 'admin@demo.dugtong.ph', name: 'Kagawad Liza Mendoza', role: 'admin', purokId: 1, stakeholderOrgId: 'org_bswmc', establishment: 'Barangay Mintal BSWMC' }),
    baseUser({ id: 'u_pending', email: 'pending.officer@demo.dugtong.ph', name: 'Carlo Bautista', role: 'resident', requestedRole: 'stakeholder', roleStatus: 'pending', purokId: 18, stakeholderOrgId: 'org_market', establishment: 'Market Vendors Association (sample)' }),
  ]

  const puroks = Array.from({ length: 24 }, (_, i) => ({ id: i + 1, name: `Purok ${i + 1}`, households: 120 + Math.round(rnd() * 260) }))

  const orgs = [
    { id: 'org_bswmc', name: 'Barangay Solid Waste Management Committee (BSWMC)', type: 'Barangay' as const, responsibilities: 'Barangay-level collection of biodegradable and recyclable waste, MRF operations, IEC, enforcement of segregation at source.', contactPerson: 'BSWMC Secretariat' },
    { id: 'org_cenro', name: 'City Environment and Natural Resources Office (sample)', type: 'City Government' as const, responsibilities: 'Collection and hauling of residual and special waste; route scheduling; technical assistance.', contactPerson: 'CENRO Focal Person' },
    { id: 'org_market', name: 'Mintal Public Market Vendors Association (sample)', type: 'Market Association' as const, responsibilities: 'Vendor compliance with commercial segregation, stall-level set-out, peer monitoring.', contactPerson: 'Association President' },
    { id: 'org_academe', name: 'Partner Academic Institution (sample)', type: 'Academe' as const, responsibilities: 'Monitoring, Evaluation and Learning support; baseline surveys; research.', contactPerson: 'Project MEL Lead' },
    { id: 'org_junk', name: 'Recovery Enterprise Partner (sample)', type: 'Recovery Enterprise' as const, responsibilities: 'Purchase and recovery of recyclables from the MRF and households.', contactPerson: 'Operations Manager' },
  ]

  const A = [1, 2, 3, 4, 5, 6, 7, 8]
  const B = [9, 10, 11, 12, 13, 14, 15, 16]
  const C = [17, 18, 19, 20, 21, 22, 23, 24]
  const ALL = [...A, ...B, ...C]
  const schedules = [
    { id: 'sch_res_a', title: 'Residual — Puroks 1–8', puroks: A, wasteType: 'residual' as const, daysOfWeek: [2], startTime: '07:00', endTime: '10:00', authority: 'CENRO Davao City' as const, routeId: 'rt_cenro', audience: 'household' as const, published: true },
    { id: 'sch_res_b', title: 'Residual — Puroks 9–16', puroks: B, wasteType: 'residual' as const, daysOfWeek: [3], startTime: '07:00', endTime: '10:00', authority: 'CENRO Davao City' as const, routeId: 'rt_cenro', audience: 'household' as const, published: true },
    { id: 'sch_res_c', title: 'Residual — Puroks 17–24', puroks: C, wasteType: 'residual' as const, daysOfWeek: [4], startTime: '07:00', endTime: '10:00', authority: 'CENRO Davao City' as const, routeId: 'rt_cenro', audience: 'household' as const, published: true },
    { id: 'sch_rec_all', title: 'Recyclables to MRF — All Puroks', puroks: ALL, wasteType: 'recyclable' as const, daysOfWeek: [6], startTime: '08:00', endTime: '11:00', authority: 'Barangay Mintal' as const, audience: 'household' as const, published: true },
    { id: 'sch_spc_all', title: 'Special Waste Collection — All Puroks', puroks: ALL, wasteType: 'special' as const, daysOfWeek: [0], startTime: '13:00', endTime: '16:00', authority: 'CENRO Davao City' as const, audience: 'household' as const, published: true, notes: 'Bring batteries, bulbs, and e-waste sealed and labeled.' },
    { id: 'sch_mkt_bio', title: 'Market Biodegradable (Daily)', puroks: [0], wasteType: 'biodegradable' as const, daysOfWeek: [0, 1, 2, 3, 4, 5, 6], startTime: '05:00', endTime: '07:00', authority: 'Barangay Mintal' as const, audience: 'market' as const, published: true },
    { id: 'sch_mkt_res', title: 'Market Residual', puroks: [0], wasteType: 'residual' as const, daysOfWeek: [1, 3, 5], startTime: '19:00', endTime: '21:00', authority: 'CENRO Davao City' as const, audience: 'market' as const, published: true },
    { id: 'sch_mkt_rec', title: 'Market Recyclables (Cartons & Plastics)', puroks: [0], wasteType: 'recyclable' as const, daysOfWeek: [2, 6], startTime: '15:00', endTime: '17:00', authority: 'Barangay Mintal' as const, audience: 'market' as const, published: true },
  ]

  // A couple of upcoming overrides so the demo shows "Delayed" and "Cancelled".
  const nextDow = (dow: number) => {
    for (let i = 1; i <= 7; i++) if (addDays(now, i).getDay() === dow) return ymd(addDays(now, i))
    return ymd(now)
  }
  const events = [
    { id: 'ev1', scheduleId: 'sch_res_a', date: nextDow(2), status: 'Delayed' as const, note: 'Hauling truck under maintenance; collection moved to 1:00 PM (sample).', updatedBy: 'u_stake', updatedAt: iso(1) },
    { id: 'ev2', scheduleId: 'sch_spc_all', date: nextDow(0), status: 'Cancelled' as const, note: 'Rescheduled due to barangay assembly (sample).', updatedBy: 'u_admin', updatedAt: iso(1) },
  ]

  const announcements = [
    { id: 'an1', title: 'Barangay-wide Clean-up Drive this Saturday', body: 'Join the Purok clean-up drive at 6:00 AM. Bring gloves and sacks. Segregated waste will be brought directly to the MRF. (Sample announcement)', priority: 'important' as const, puroks: 'all' as const, publishedAt: iso(1, 8), authorId: 'u_admin' },
    { id: 'an2', title: 'Residual collection delay — Puroks 1–8', body: 'CENRO hauling for Puroks 1–8 is delayed this Tuesday. Please keep residual waste inside until 1:00 PM.', priority: 'important' as const, puroks: A, publishedAt: iso(1, 10), authorId: 'u_admin' },
    { id: 'an3', title: 'New segregation bins installed at the Public Market', body: 'Color-coded bins are now available at the market entrance. Green = biodegradable, Blue = recyclable, Black = residual.', priority: 'normal' as const, puroks: [0], publishedAt: iso(4), authorId: 'u_admin' },
    { id: 'an4', title: 'Collection Point Champion Challenge — Round 2 is halfway through!', body: 'Collection point rankings are refreshed after purok monitor inspections. Work with your neighbors to keep your collection point clean and segregated!', priority: 'normal' as const, puroks: 'all' as const, publishedAt: iso(6), authorId: 'u_admin' },
  ]

  // ----- Community reports -----
  const cats = ['Missed waste collection', 'Illegal dumping', 'Improper waste segregation', 'Overflowing collection point', 'Collection schedule violation', 'Waste collection service concern'] as const
  const descs: Record<(typeof cats)[number], string> = {
    'Missed waste collection': 'Residual waste was not collected on the scheduled day. Bags are still at the collection point.',
    'Illegal dumping': 'Bags of mixed waste were dumped along the creek near the footbridge overnight.',
    'Improper waste segregation': 'Several households are mixing plastics with food waste at the corner collection point.',
    'Overflowing collection point': 'The collection point near the chapel is overflowing and attracting stray dogs.',
    'Collection schedule violation': 'Residual waste is being set out on biodegradable collection days.',
    'Waste collection service concern': 'Collectors are leaving spilled waste on the road after pickup.',
  }
  const reports: CommunityReport[] = []
  for (let i = 0; i < 16; i++) {
    const cat = cats[i % cats.length]
    const daysAgo = 2 + i * 3
    const purokId = i === 0 ? 5 : i === 3 ? 5 : 1 + Math.floor(rnd() * 24)
    const stage = i < 3 ? 1 : i < 6 ? 2 : i < 9 ? 3 : 4
    const statuses = ['Submitted', 'Under Review', 'In Progress', 'Resolved'] as const
    const history: ReportHistory[] = [{ status: 'Submitted', note: 'Report submitted by resident.', byId: i % 4 === 0 ? 'u_resident' : 'system', at: iso(daysAgo, 8) }]
    const org = cat === 'Missed waste collection' || cat === 'Collection schedule violation' ? 'org_cenro' : 'org_bswmc'
    if (stage >= 2) history.push({ status: 'Under Review', note: 'Received by BSWMC. Validating report.', byId: 'u_admin', at: iso(daysAgo - 0.5 > 0 ? daysAgo - 1 : 0, 10) })
    if (stage >= 3) history.push({ status: 'In Progress', note: `Assigned to ${orgs.find((o) => o.id === org)!.name}. Team dispatched.`, byId: 'u_admin', at: iso(Math.max(0, daysAgo - 2), 13) })
    if (stage >= 4) history.push({ status: 'Resolved', note: 'Area cleared and residents reminded of schedule.', byId: 'u_stake', at: iso(Math.max(0, daysAgo - 3), 15) })
    const lat = MINTAL_CENTER[0] + (rnd() - 0.5) * 0.014
    const lng = MINTAL_CENTER[1] + (rnd() - 0.5) * 0.014
    reports.push({
      id: `rp_${i + 1}`, ref: `DUG-${ymd(addDays(now, -daysAgo)).replace(/-/g, '').slice(2)}-${String(1001 + i)}`,
      category: cat, description: descs[cat], purokId, location: pick(['Near the chapel', 'Corner of main road', 'Beside the covered court', 'Creek footbridge', 'Near the sari-sari store', 'Back of the elementary school']),
      lat, lng, reporterId: i % 4 === 0 ? 'u_resident' : i % 4 === 1 ? 'u_vendor' : 'u_landlord',
      assignedOrgId: stage >= 3 ? org : undefined, status: statuses[stage - 1], createdAt: iso(daysAgo, 8), history,
    })
  }

  // ----- Collection Point Champion Challenge -----
  // Collection points (not individual households) compete. Locations are ILLUSTRATIVE demo data.
  const landmarks = ['Chapel', 'Covered Court', 'Day Care Center', 'Junction', 'Basketball Court', 'Purok Hall', 'Waiting Shed', 'Sari-sari Row', 'Creek Bridge', 'Elementary School Gate', 'Health Station', 'Mango Tree']
  const collectionPoints: CollectionPoint[] = []
  for (let p = 1; p <= 24; p++) {
    const ang = (p / 24) * Math.PI * 2
    const r = 0.004 + (p % 4) * 0.0015
    collectionPoints.push({ id: `cp_${p}a`, name: `Purok ${p} · ${landmarks[p % landmarks.length]}`, purokId: p, type: 'residential', householdsServed: 60 + Math.round(rnd() * 120), lat: MINTAL_CENTER[0] + Math.sin(ang) * r, lng: MINTAL_CENTER[1] + Math.cos(ang) * r, demo: true, active: true })
    if ([5, 9, 12, 18].includes(p)) collectionPoints.push({ id: `cp_${p}b`, name: `Purok ${p} · ${landmarks[(p + 5) % landmarks.length]}`, purokId: p, type: 'residential', householdsServed: 40 + Math.round(rnd() * 90), lat: MINTAL_CENTER[0] + Math.sin(ang + 0.12) * (r + 0.0012), lng: MINTAL_CENTER[1] + Math.cos(ang + 0.12) * (r + 0.0012), demo: true, active: true })
  }
  collectionPoints.push(
    { id: 'cp_mkt_wet', name: 'Public Market · Wet Section', purokId: 0, type: 'market', householdsServed: 0, lat: MINTAL_CENTER[0] + 0.0016, lng: MINTAL_CENTER[1] + 0.0013, demo: true, active: true },
    { id: 'cp_mkt_dry', name: 'Public Market · Dry Goods Section', purokId: 0, type: 'market', householdsServed: 0, lat: MINTAL_CENTER[0] + 0.0021, lng: MINTAL_CENTER[1] + 0.0006, demo: true, active: true },
  )

  const ALLT = ['residential', 'market'] as CollectionPoint['type'][]
  const criteria = [
    { id: 'cr_seg', label: 'Proper segregation at the collection point', description: 'Set-out waste correctly separated during a random purok monitor inspection.', points: 10, appliesTo: ALLT, active: true },
    { id: 'cr_setout', label: 'On-time set-out', description: 'Waste brought to the collection point only on the correct day and time window.', points: 5, appliesTo: ALLT, active: true },
    { id: 'cr_clean', label: 'Clean and orderly collection point', description: 'No spillage, scattered bags, or littering around the collection point after pickup.', points: 5, appliesTo: ALLT, active: true },
    { id: 'cr_handoff', label: 'Clean handoff to the MRF', description: 'Segregated waste received at the MRF with no documented mixing (signed handoff log).', points: 8, appliesTo: ALLT, active: true },
    { id: 'cr_recycle', label: 'Recyclables delivered to the MRF', description: 'Clean recyclables from the collection point weighed and logged at the MRF.', points: 8, appliesTo: ALLT, active: true },
    { id: 'cr_iec', label: 'IEC session participation', description: 'Households or stalls served by the collection point attended an IEC session (attendance sheet).', points: 5, appliesTo: ALLT, active: true },
    { id: 'cr_violation', label: 'Mixed or improperly set-out waste', description: 'Mixed waste or wrong-day set-out found during inspection.', points: -10, appliesTo: ALLT, active: true },
    { id: 'cr_dumping', label: 'Illegal dumping near the collection point', description: 'Verified illegal dumping within the collection point area.', points: -15, appliesTo: ALLT, active: true },
  ]
  const milestones = [
    { id: 'ms1', label: 'Seedling', threshold: 25, badge: 'sprout' },
    { id: 'ms2', label: 'Green Keeper', threshold: 60, badge: 'leaf' },
    { id: 'ms3', label: 'Eco Guardian', threshold: 110, badge: 'shield' },
    { id: 'ms4', label: 'Collection Champion', threshold: 170, badge: 'trophy' },
  ]
  const periods = [
    { id: 'cp_s1', name: 'Collection Point Champion Challenge — Round 1', startDate: ymd(addDays(now, -150)), endDate: ymd(addDays(now, -60)), status: 'archived' as const, rankingsPublished: true, rewards: 'Champion collection point: ₱5,000 improvement fund + plaque; Runner-up: compost bins for served households; Purok Champion: barangay recognition (sample rewards).', criteria, milestones },
    { id: 'cp_s2', name: 'Collection Point Champion Challenge — Round 2', startDate: ymd(addDays(now, -55)), endDate: ymd(addDays(now, 36)), status: 'active' as const, rankingsPublished: true, rewards: 'Champion collection point: ₱10,000 improvement fund from sponsors + plaque; Top 3: certificates for all served households; Purok Champion: ₱10,000 purok improvement fund (sample rewards).', criteria, milestones },
  ]

  const scores: ScoreEntry[] = []
  const addScores = (periodId: string, startDaysAgo: number, span: number) => {
    for (const p of collectionPoints) {
      const n = 5 + Math.floor(rnd() * 10)
      for (let k = 0; k < n; k++) {
        let c = pick(criteria)
        if (c.points < 0 && rnd() > 0.3) c = criteria[0]
        const d = startDaysAgo - Math.floor(rnd() * span)
        scores.push({ id: `sc_${scores.length}`, periodId, collectionPointId: p.id, criterionId: c.id, points: c.points, status: 'verified', source: 'inspection', note: 'Purok monitor inspection', createdAt: iso(Math.max(1, d)), createdBy: 'u_admin', verifiedBy: 'u_admin', verifiedAt: iso(Math.max(0, d - 1)) })
      }
    }
  }
  addScores('cp_s1', 148, 85)
  addScores('cp_s2', 52, 48)
  // Pending claims submitted by members on behalf of their collection point (do NOT count until verified)
  scores.push(
    { id: 'sc_p1', periodId: 'cp_s2', collectionPointId: 'cp_5a', criterionId: 'cr_recycle', points: 8, status: 'pending', source: 'participant_claim', note: 'Our collection point brought 15 kg of clean PET bottles to the MRF on Saturday. MRF receipt available.', createdAt: iso(2), createdBy: 'u_resident' },
    { id: 'sc_p2', periodId: 'cp_s2', collectionPointId: 'cp_12a', criterionId: 'cr_iec', points: 5, status: 'pending', source: 'participant_claim', note: 'Purok 12 households and boarders attended the IEC session last Sunday. Attendance sheet with the purok leader.', createdAt: iso(3), createdBy: 'u_landlord' },
    { id: 'sc_p3', periodId: 'cp_s2', collectionPointId: 'cp_mkt_wet', criterionId: 'cr_clean', points: 5, status: 'pending', source: 'participant_claim', note: 'Wet section vendors cleaned the drainage and bin area together this week.', createdAt: iso(1), createdBy: 'u_vendor' },
  )

  const winners = [
    { id: 'w1', periodId: 'cp_s1', category: 'residential' as const, rank: 1, name: 'Purok 7 · Waiting Shed', purokId: 7, points: 168, reward: '₱5,000 improvement fund + plaque', declaredAt: iso(58) },
    { id: 'w2', periodId: 'cp_s1', category: 'residential' as const, rank: 2, name: 'Purok 18 · Elementary School Gate', purokId: 18, points: 151, reward: 'Compost bins for served households', declaredAt: iso(58) },
    { id: 'w3', periodId: 'cp_s1', category: 'market' as const, rank: 1, name: 'Public Market · Dry Goods Section', purokId: 0, points: 142, reward: 'Certificate + market signage', declaredAt: iso(58) },
    { id: 'w4', periodId: 'cp_s1', category: 'purok' as const, rank: 1, name: 'Purok 7', purokId: 7, points: 98, reward: 'Barangay recognition', declaredAt: iso(58) },
  ]

  // ----- MEL -----
  const indicators = [
    { id: 'ind_hh_seg', name: 'Household waste segregation compliance', unit: '%' as const, baseline: 32, target: 75, dataSource: 'Purok monitor spot checks', responsible: 'BSWMC', group: 'Household' as const },
    { id: 'ind_mv_seg', name: 'Market vendor segregation compliance', unit: '%' as const, baseline: 25, target: 70, dataSource: 'Market inspection checklist', responsible: 'Market Vendors Association', group: 'Market Vendor' as const },
    { id: 'ind_sched', name: 'Waste collection schedule compliance', unit: '%' as const, baseline: 60, target: 90, dataSource: 'Collection logs (Barangay & CENRO)', responsible: 'CENRO / BSWMC', group: 'Collection' as const },
    { id: 'ind_setout', name: 'Waste set-out compliance', unit: '%' as const, baseline: 40, target: 80, dataSource: 'Route observation forms', responsible: 'BSWMC', group: 'Collection' as const },
    { id: 'ind_iec', name: 'IEC penetration (households reached)', unit: '%' as const, baseline: 15, target: 85, dataSource: 'IEC attendance + survey', responsible: 'Partner Academic Institution', group: 'IEC' as const },
    { id: 'ind_stake', name: 'Stakeholder participation in coordination meetings', unit: '%' as const, baseline: 40, target: 90, dataSource: 'Meeting attendance records', responsible: 'BSWMC Secretariat', group: 'Stakeholder' as const },
    { id: 'ind_resol', name: 'Community report resolution rate', unit: '%' as const, baseline: 0, target: 85, dataSource: 'DUGTONG report records', responsible: 'BSWMC', group: 'Reporting' as const },
    { id: 'ind_champ', name: 'Collection Point Champion Challenge rounds conducted (per year)', unit: 'count' as const, baseline: 0, target: 4, dataSource: 'Round records and scoring sheets', responsible: 'Council Secretariat', group: 'Competition' as const },
    { id: 'ind_waste_card', name: 'Rental properties with updated waste cards passing 2 consecutive monthly inspections', unit: '%' as const, baseline: 0, target: 60, dataSource: 'DUGTONG digital waste cards + inspection records', responsible: 'Purok Monitors', group: 'Household' as const },
    { id: 'ind_recov', name: 'Recyclables recovered at MRF (kg / quarter)', unit: 'count' as const, baseline: 800, target: 4000, dataSource: 'MRF weighing logs', responsible: 'Recovery Enterprise Partner', group: 'Collection' as const },
    { id: 'ind_overall', name: 'Overall project implementation progress', unit: '%' as const, baseline: 0, target: 100, dataSource: 'Work and financial plan', responsible: 'Project Team', group: 'Overall' as const },
  ]
  const periodsQ = ['2026-Q1', '2026-Q2', '2026-Q3', '2026-Q4']
  const records: MonitoringRecord[] = []
  for (const ind of indicators) {
    periodsQ.forEach((q, qi) => {
      const progress = [0.22, 0.45, 0.66, 0.8][qi]
      const v = ind.baseline + (ind.target - ind.baseline) * (progress + (rnd() - 0.5) * 0.08)
      records.push({ id: `mr_${ind.id}_${q}`, indicatorId: ind.id, period: q, value: Math.round(v), verification: qi < 2 ? 'Verified' : qi === 2 ? 'Verified' : 'For Validation', recordedBy: 'u_admin', recordedAt: iso(90 - qi * 25) })
    })
    if (ind.id === 'ind_hh_seg' || ind.id === 'ind_setout' || ind.id === 'ind_iec') {
      for (let p = 1; p <= 24; p++) {
        const v = ind.baseline + (ind.target - ind.baseline) * (0.55 + rnd() * 0.45)
        records.push({ id: `mr_${ind.id}_p${p}`, indicatorId: ind.id, period: '2026-Q4', purokId: p, value: Math.round(v), verification: rnd() > 0.3 ? 'Verified' : 'For Validation', recordedBy: 'u_admin', recordedAt: iso(10) })
      }
    }
  }

  const plans = [
    { id: 'free' as const, name: 'Community', audience: 'Everyone', monthly: 0, annual: 0, features: ['Collection schedules & reminders', 'Collection and MRF maps', 'Digital IEC materials', 'Community reporting', 'Collection Point Champion Challenge', 'Digital waste card for rental properties'] },
    { id: 'landlord_premium' as const, name: 'Landlord Premium', audience: 'Landlords & landladies', monthly: 149, annual: 1490, features: ['Tenant-level waste monitoring', 'Bulk tenant management', 'Downloadable waste-card compliance summaries', 'Combined multi-property analytics', 'Advanced historical analytics'] },
    { id: 'business_premium' as const, name: 'Business Premium', audience: 'Market vendors & establishments', monthly: 249, annual: 2490, features: ['Commercial waste analytics', 'Automated establishment reports', 'Downloadable compliance summaries', 'Advanced historical analytics', 'Recyclables marketplace priority listing'] },
  ]

  // ----- Rental properties & digital waste cards -----
  const cur = monthKey(now)
  const m1 = prevMonthKey(cur)
  const m2 = prevMonthKey(cur, 2)
  const entry = (month: string, tenants: number, daysAgo: number, ok = true) => ({ id: `wc_${month}_${tenants}_${daysAgo}`, month, binsProvided: ok, schedulePosted: true, tenants, moveIns: daysAgo % 3 === 0 ? 1 : 0, moveOuts: daysAgo % 4 === 0 ? 1 : 0, issues: ok ? '' : 'Some boarders still mix plastics with food waste.', updatedAt: iso(daysAgo) })
  const insp = (month: string, result: 'pass' | 'fail', daysAgo: number) => ({ id: `wi_${month}_${daysAgo}_${result}`, month, result, notes: result === 'pass' ? 'Bins labeled and tenant waste correctly segregated.' : 'Mixed waste found in the common bin.', inspectorId: 'u_admin', at: iso(daysAgo) })
  const tenantsOf = (n: number, startChar: number, label: string) => Array.from({ length: n }, (_, i) => ({ id: `tn${startChar}_${i}`, alias: `Tenant ${String.fromCharCode(startChar + i)}`, unit: `${label} ${i + 1}`, segregationCompliance: 45 + Math.round(rnd() * 55), lastInspection: iso(3 + i) }))
  const properties: RentalProperty[] = [
    { id: 'pr1', ownerId: 'u_landlord', name: 'Ramos Boarding House', purokId: 12, units: 8, stayType: 'long', collectionPointId: 'cp_12a', tenants: tenantsOf(6, 65, 'Room'),
      card: [entry(m2, 7, 62), entry(m1, 6, 33)], inspections: [insp(m2, 'pass', 58), insp(m1, 'pass', 28)],
      orientations: [
        { id: 'or1', renterAlias: 'J.D.', unit: 'Room 3', moveInDate: ymd(addDays(now, -40)), orientedAt: iso(39), acknowledged: true, recordedAt: iso(40) },
        { id: 'or2', renterAlias: 'M.L.', unit: 'Room 7', moveInDate: ymd(addDays(now, -4)), acknowledged: false, recordedAt: iso(4) },
      ] },
    { id: 'pr2', ownerId: 'u_landlord', name: 'Ramos Transient Rooms (Annex)', purokId: 13, units: 4, stayType: 'short', collectionPointId: 'cp_13a', tenants: tenantsOf(3, 71, 'Unit'),
      card: [entry(m2, 3, 60, false), entry(m1, 4, 31), entry(cur, 3, 2)], inspections: [insp(m2, 'fail', 57), insp(m1, 'pass', 27)],
      orientations: [{ id: 'or3', renterAlias: 'A.P.', unit: 'Unit 2', moveInDate: ymd(addDays(now, -12)), orientedAt: iso(12), acknowledged: true, recordedAt: iso(12) }] },
  ]
  // Sample properties of landlords who are not demo users (for the Barangay monitoring view).
  ;[['Sunrise Apartments', 3, 'long'], ['Mintal Dormitory', 8, 'long'], ['Green Lane Rentals', 15, 'long'], ['Casa Verde Units', 18, 'long'], ['Lopez Bedspace', 20, 'long'], ['Hillside Transient Inn', 22, 'short']].forEach(([name, pk, stay], i) => {
    const r = rnd()
    properties.push({
      id: `pr_s${i}`, ownerId: `owner_s${i}`, ownerName: 'Sample landlord', name: name as string, purokId: pk as number, units: 4 + (i % 4) * 3, stayType: stay as 'long' | 'short', collectionPointId: `cp_${pk}a`, tenants: [],
      card: r > 0.3 ? [entry(m2, 5 + i, 61), entry(m1, 5 + i, 30), ...(r > 0.55 ? [entry(cur, 5 + i, 1)] : [])] : [entry(m2, 4, 62)],
      inspections: [insp(m2, r > 0.25 ? 'pass' : 'fail', 56), insp(m1, r > 0.4 ? 'pass' : 'fail', 26)],
      orientations: [{ id: `or_s${i}`, renterAlias: 'R.T.', unit: 'Unit 1', moveInDate: ymd(addDays(now, -20 - i)), orientedAt: r > 0.35 ? iso(19 + i) : undefined, acknowledged: r > 0.5, recordedAt: iso(20 + i) }],
    })
  })

  const sponsorships = [
    { id: 'sp1', sponsor: 'Local Hardware Store (sample)', campaign: 'Compost Bin Giveaway', status: 'Active' as const, amount: 15000, startDate: ymd(addDays(now, -40)) },
    { id: 'sp2', sponsor: 'Neighborhood Cooperative (sample)', campaign: 'Collection Point Champion Prize Fund — Round 2', status: 'Approved' as const, amount: 25000, startDate: ymd(addDays(now, -55)) },
    { id: 'sp3', sponsor: 'Water Refilling Station (sample)', campaign: 'Bring-Your-Own-Container Week', status: 'Proposed' as const, amount: 5000, startDate: ymd(addDays(now, 14)) },
  ]

  const listings = [
    { id: 'ls1', material: 'PET bottles (clean, sorted)', quantityKg: 18, pricePerKg: 12, sellerAlias: 'Santos Household', purokId: 5, status: 'Open' as const, createdAt: iso(2) },
    { id: 'ls2', material: 'Corrugated cartons', quantityKg: 40, pricePerKg: 3.5, sellerAlias: 'Stall B-14', purokId: 0, buyer: 'Recovery Enterprise Partner (sample)', status: 'Reserved' as const, createdAt: iso(4) },
    { id: 'ls3', material: 'Aluminum cans', quantityKg: 6, pricePerKg: 55, sellerAlias: 'Purok 9 MRF Desk', purokId: 9, buyer: 'Recovery Enterprise Partner (sample)', status: 'Sold' as const, createdAt: iso(9) },
  ]

  const off = (dLat: number, dLng: number) => ({ lat: MINTAL_CENTER[0] + dLat, lng: MINTAL_CENTER[1] + dLng })
  const features = [
    { id: 'f_mrf1', kind: 'mrf' as const, name: 'Barangay Materials Recovery Facility', description: 'Receives recyclables and biodegradables for composting. Open Mon–Sat, 7 AM–4 PM (sample).', ...off(-0.001, -0.006), demo: true },
    { id: 'f_mrf2', kind: 'mrf' as const, name: 'Market Mini-MRF', description: 'Sorting area for market recyclables and cartons (sample).', ...off(0.0015, 0.0005), purokId: 0, demo: true },
    { id: 'f_st1', kind: 'stakeholder' as const, name: 'Barangay Hall — BSWMC Office', description: 'Report concerns and request IEC sessions here.', ...off(0.0005, -0.0015), demo: true },
    { id: 'f_st2', kind: 'stakeholder' as const, name: 'Mintal Public Market', description: 'Market vendors association office and segregation bins.', ...off(0.0018, 0.001), purokId: 0, demo: true },
    { id: 'f_st3', kind: 'stakeholder' as const, name: 'Recovery Enterprise Buying Station', description: 'Buys clean recyclables (sample partner).', ...off(-0.004, 0.0075), demo: true },
  ]
  const routes = [
    { id: 'rt_brgy_a', name: 'Barangay Route A (Puroks 1–8)', authority: 'Barangay Mintal' as const, coords: [[0.0005, -0.0015], [0.004, -0.004], [0.003, 0.0], [0.002, 0.003], [0.0015, 0.0005], [-0.001, -0.006]].map(([a, b]) => [MINTAL_CENTER[0] + a, MINTAL_CENTER[1] + b] as [number, number]), demo: true },
    { id: 'rt_brgy_b', name: 'Barangay Route B (Puroks 9–16)', authority: 'Barangay Mintal' as const, coords: [[-0.001, -0.006], [-0.005, -0.002], [-0.004, 0.002], [-0.003, 0.005], [-0.004, 0.0075]].map(([a, b]) => [MINTAL_CENTER[0] + a, MINTAL_CENTER[1] + b] as [number, number]), demo: true },
    { id: 'rt_cenro', name: 'CENRO Residual Hauling Route', authority: 'CENRO Davao City' as const, coords: [[0.009, -0.008], [0.006, 0.006], [0.0018, 0.001], [-0.003, 0.005], [-0.007, 0.001], [-0.011, 0.004]].map(([a, b]) => [MINTAL_CENTER[0] + a, MINTAL_CENTER[1] + b] as [number, number]), demo: true },
  ]

  const notifications = [
    ...['u_resident', 'u_vendor', 'u_landlord'].flatMap((u) => [
      { id: `n_${u}_1`, userId: u, category: 'announcement' as const, title: 'Barangay-wide Clean-up Drive this Saturday', body: 'Join at 6:00 AM. Bring gloves and sacks.', link: '/home', read: false, createdAt: iso(1, 8) },
      { id: `n_${u}_2`, userId: u, category: 'competition_milestone' as const, title: 'Your collection point reached the "Green Keeper" milestone!', body: 'Its verified points passed 60. Keep it up, neighbors!', link: '/champion', read: false, createdAt: iso(3) },
      { id: `n_${u}_3`, userId: u, category: 'iec' as const, title: 'New IEC material: Home Composting in 5 Steps', body: 'Learn how to turn kitchen scraps into compost.', link: '/learn', read: true, createdAt: iso(5) },
    ]),
    { id: 'n_res_delay', userId: 'u_resident', category: 'delay' as const, title: 'Residual collection delayed', body: 'Puroks 1–8 residual collection moved to 1:00 PM on Tuesday.', link: '/schedule', read: false, createdAt: iso(1, 10) },
    { id: 'n_res_rep', userId: 'u_resident', category: 'report' as const, title: 'Report update', body: 'Your report is now "Under Review".', link: '/reports', read: true, createdAt: iso(4) },
    { id: 'n_stake_1', userId: 'u_stake', category: 'report' as const, title: 'New report assigned to your organization', body: 'A missed collection report was assigned to CENRO.', link: '/console/reports', read: false, createdAt: iso(2) },
    { id: 'n_land_wc', userId: 'u_landlord', category: 'activity' as const, title: 'Waste card due this month', body: 'Update the digital waste card for Ramos Boarding House and record the orientation of your new renter in Room 7.', link: '/properties', read: false, createdAt: iso(1) },
    { id: 'n_admin_1', userId: 'u_admin', category: 'activity' as const, title: '3 competition claims awaiting validation', body: 'Review pending collection-point claims in Competition Admin.', link: '/console/competition', read: false, createdAt: iso(1) },
  ]

  const subscriptions = [
    { id: 'sub1', userId: 'u_landlord', planId: 'landlord_premium' as const, billing: 'monthly' as const, status: 'active' as const, startedAt: iso(30), renewsAt: addDays(now, 1).toISOString(), simulated: true as const },
  ]

  const updates = [
    { id: 'up1', orgId: 'org_cenro', authorId: 'u_stake', title: 'Truck #3 back in service', body: 'Residual hauling for Puroks 1–8 resumes regular schedule next week (sample update).', createdAt: iso(1) },
    { id: 'up2', orgId: 'org_academe', authorId: 'u_admin', title: 'Q3 household survey completed', body: '420 households surveyed across 24 puroks. Data under validation.', createdAt: iso(12) },
  ]

  const audit = [
    { id: 'al1', actorId: 'u_admin', action: 'Published announcement', target: 'Barangay-wide Clean-up Drive', at: iso(1, 8) },
    { id: 'al2', actorId: 'u_stake', action: 'Updated collection status', target: 'Residual — Puroks 1–8', details: 'Scheduled → Delayed', at: iso(1) },
    { id: 'al3', actorId: 'u_admin', action: 'Verified score entries', target: 'Round 2', details: 'Batch of 42 collection point inspection records', at: iso(3) },
  ]

  return {
    version: DB_VERSION, users, puroks, orgs, schedules, events, announcements, iec: IEC_SEED, reports, notifications,
    periods, collectionPoints, scores, winners, indicators, records, updates, plans, subscriptions, properties, sponsorships,
    listings, audit, layers: [], features, routes,
  }
}
