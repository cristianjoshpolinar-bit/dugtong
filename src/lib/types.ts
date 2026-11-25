// Central data model for DUGTONG.
import type { FeatureCollection } from 'geojson'
// Every type here maps 1:1 to a table in supabase/schema.sql so the local
// demo store can later be replaced by a real Supabase backend.

export type Role = 'resident' | 'vendor' | 'landlord' | 'stakeholder' | 'admin'
export type VerificationStatus = 'unverified' | 'pending' | 'verified' | 'rejected'
export type AuthProvider = 'email' | 'google' | 'facebook'
export type Lang = 'en' | 'ceb'

export interface User {
  id: string
  email: string
  passwordHash?: string // demo only — real auth is delegated to Supabase Auth
  provider: AuthProvider
  name: string
  phone?: string
  role: Role // effective (verified) role
  requestedRole?: Role // elevated role awaiting admin verification
  roleStatus: VerificationStatus
  purokId?: number
  establishment?: string // stall name, property name, or organization
  stakeholderOrgId?: string
  householdSize?: number
  onboarded: boolean
  consentAt?: string
  createdAt: string
  isDemo?: boolean
  active: boolean
  lang: Lang
  notificationPrefs: Record<NotificationCategory, boolean>
  publicAlias?: string // shown on marketplace listings instead of full name
  collectionPointId?: string // the collection point this user sets out waste at
}

export interface Purok {
  id: number
  name: string
  households: number // demonstration value
}

export interface StakeholderOrg {
  id: string
  name: string
  type: 'Barangay' | 'City Government' | 'Academe' | 'Private Sector' | 'NGO' | 'Market Association' | 'Recovery Enterprise'
  responsibilities: string
  contactPerson: string
}

export type WasteType = 'biodegradable' | 'recyclable' | 'residual' | 'special'
export type CollectionAuthority = 'Barangay Mintal' | 'CENRO Davao City'
export type CollectionStatus = 'Scheduled' | 'In Progress' | 'Completed' | 'Delayed' | 'Cancelled'

export interface CollectionSchedule {
  id: string
  title: string
  puroks: number[] // purok ids, 0 = Mintal Public Market
  wasteType: WasteType
  daysOfWeek: number[] // 0 = Sunday
  startTime: string // "06:00"
  endTime: string
  authority: CollectionAuthority
  routeId?: string
  audience: 'household' | 'market'
  published: boolean
  notes?: string
}

// An override for a single occurrence of a schedule on a specific date.
export interface CollectionEvent {
  id: string
  scheduleId: string
  date: string // YYYY-MM-DD
  status: CollectionStatus
  note?: string
  updatedBy: string
  updatedAt: string
}

export interface Announcement {
  id: string
  title: string
  body: string
  priority: 'normal' | 'important'
  puroks: number[] | 'all'
  publishedAt: string
  authorId: string
}

export type IECCategory = 'Segregation Guide' | 'Infographic' | 'Policy' | 'Collection Fees' | 'RA 9003' | 'Stakeholder Roles' | 'Commercial Guide' | 'Campaign'

export interface IECMaterial {
  id: string
  title: { en: string; ceb: string }
  summary: { en: string; ceb: string }
  body: { en: string; ceb: string }
  category: IECCategory
  wasteType?: WasteType
  audience: 'all' | 'household' | 'vendor' | 'landlord'
  published: boolean
  publishedAt?: string
  views: number
  authorId: string
}

export interface WasteItem {
  name: string
  ceb: string
  type: WasteType
  tip: string
}

export type ReportCategory =
  | 'Missed waste collection'
  | 'Illegal dumping'
  | 'Improper waste segregation'
  | 'Overflowing collection point'
  | 'Collection schedule violation'
  | 'Waste collection service concern'
  | 'Other waste-related concern'

export type ReportStatus = 'Submitted' | 'Under Review' | 'In Progress' | 'Resolved'

export interface ReportHistory {
  status: ReportStatus
  note: string
  byId: string
  at: string
}

export interface CommunityReport {
  id: string
  ref: string
  category: ReportCategory
  description: string
  purokId: number
  location: string
  lat?: number
  lng?: number
  photo?: string // compressed data URL
  reporterId: string
  assignedOrgId?: string
  status: ReportStatus
  createdAt: string
  history: ReportHistory[]
}

export type NotificationCategory =
  | 'collection'
  | 'schedule_change'
  | 'delay'
  | 'announcement'
  | 'report'
  | 'competition_milestone'
  | 'competition_result'
  | 'iec'
  | 'activity'

export interface AppNotification {
  id: string
  userId: string
  category: NotificationCategory
  title: string
  body: string
  link?: string
  read: boolean
  createdAt: string
}

// Collection Point Champion Challenge: collection points (not individuals) compete.
export type CollectionPointType = 'residential' | 'market'
export type CompetitionCategory = CollectionPointType | 'purok'

export interface ScoringCriterion {
  id: string
  label: string
  description: string
  points: number // negative = deduction
  appliesTo: CollectionPointType[]
  active: boolean
}

export interface Milestone {
  id: string
  label: string
  threshold: number
  badge: string // lucide icon name key
}

export interface CompetitionPeriod {
  id: string
  name: string
  startDate: string
  endDate: string
  status: 'upcoming' | 'active' | 'closed' | 'archived'
  rankingsPublished: boolean
  rewards: string
  criteria: ScoringCriterion[]
  milestones: Milestone[]
}

export interface CollectionPoint {
  id: string
  name: string
  purokId: number // 0 = Mintal Public Market
  type: CollectionPointType
  householdsServed: number // demonstration value
  lat: number
  lng: number
  demo: boolean // true = illustrative location, not verified
  active: boolean
}

export interface ScoreEntry {
  id: string
  periodId: string
  collectionPointId: string
  criterionId: string
  points: number
  status: 'pending' | 'verified' | 'rejected'
  source: 'inspection' | 'participant_claim' | 'admin_adjustment'
  note: string
  createdAt: string
  createdBy: string
  verifiedBy?: string
  verifiedAt?: string
}

export interface CompetitionWinner {
  id: string
  periodId: string
  category: CompetitionCategory
  rank: number
  name: string
  purokId: number
  points: number
  reward: string
  declaredAt: string
}

export interface MELIndicator {
  id: string
  name: string
  unit: '%' | 'count'
  baseline: number
  target: number
  dataSource: string
  responsible: string
  group: 'Household' | 'Market Vendor' | 'Collection' | 'IEC' | 'Stakeholder' | 'Reporting' | 'Competition' | 'Overall'
}

export interface MonitoringRecord {
  id: string
  indicatorId: string
  period: string // "2026-Q1"
  purokId?: number // undefined = barangay-wide
  value: number
  verification: 'Verified' | 'For Validation' | 'Unverified'
  notes?: string
  recordedBy: string
  recordedAt: string
}

export interface ImplementationUpdate {
  id: string
  orgId: string
  authorId: string
  title: string
  body: string
  createdAt: string
}

export interface SubscriptionPlan {
  id: 'free' | 'landlord_premium' | 'business_premium'
  name: string
  audience: string
  monthly: number
  annual: number
  features: string[]
}

export interface UserSubscription {
  id: string
  userId: string
  planId: SubscriptionPlan['id']
  billing: 'monthly' | 'annual'
  status: 'active' | 'cancelled'
  startedAt: string
  renewsAt: string
  simulated: true
}

export interface RentalProperty {
  id: string
  ownerId: string
  ownerName?: string // for sample properties whose owners are not app users
  name: string
  purokId: number
  units: number
  stayType: 'long' | 'short'
  collectionPointId?: string
  tenants: Tenant[] // premium tenant-level monitoring
  card: WasteCardEntry[] // digital waste card: one entry per month
  orientations: RenterOrientation[]
  inspections: WasteCardInspection[]
}

// Digital waste card (replaces the physical card) — free for all landlords/landladies.
export interface WasteCardEntry {
  id: string
  month: string // YYYY-MM
  binsProvided: boolean
  schedulePosted: boolean
  tenants: number
  moveIns: number
  moveOuts: number
  issues: string
  updatedAt: string
}

export interface RenterOrientation {
  id: string
  renterAlias: string // initials or alias only (data minimisation)
  unit: string
  moveInDate: string // YYYY-MM-DD
  orientedAt?: string
  acknowledged: boolean // renter confirmed receipt on the landlord's device
  recordedAt: string
}

// Only inspections by Barangay staff / purok monitors count as verified.
export interface WasteCardInspection {
  id: string
  month: string // YYYY-MM
  result: 'pass' | 'fail'
  notes: string
  photo?: string
  inspectorId: string
  at: string
}

export interface Tenant {
  id: string
  alias: string
  unit: string
  segregationCompliance: number // 0-100, from inspections
  lastInspection?: string
}

export interface Sponsorship {
  id: string
  sponsor: string
  campaign: string
  status: 'Proposed' | 'Approved' | 'Active' | 'Completed'
  amount: number
  startDate: string
}

export interface MarketplaceListing {
  id: string
  material: string
  quantityKg: number
  pricePerKg: number
  sellerAlias: string
  purokId: number
  buyer?: string // partner recovery enterprise
  status: 'Open' | 'Reserved' | 'Sold'
  createdAt: string
}

export interface AuditLog {
  id: string
  actorId: string
  action: string
  target: string
  details?: string
  at: string
}

export interface GeoLayer {
  id: string
  name: string
  verified: boolean // true = official Project DUGTONG GIS data
  geojson: FeatureCollection
  uploadedAt: string
  uploadedBy: string
}

export interface MapFeature {
  id: string
  kind: 'collection_point' | 'mrf' | 'stakeholder' | 'incident' // collection points come from DB.collectionPoints
  name: string
  description: string
  lat: number
  lng: number
  purokId?: number
  demo: boolean
}

export interface MapRoute {
  id: string
  name: string
  authority: CollectionAuthority
  coords: [number, number][]
  demo: boolean
}

export interface DB {
  version: number
  users: User[]
  puroks: Purok[]
  orgs: StakeholderOrg[]
  schedules: CollectionSchedule[]
  events: CollectionEvent[]
  announcements: Announcement[]
  iec: IECMaterial[]
  reports: CommunityReport[]
  notifications: AppNotification[]
  periods: CompetitionPeriod[]
  collectionPoints: CollectionPoint[]
  scores: ScoreEntry[]
  winners: CompetitionWinner[]
  indicators: MELIndicator[]
  records: MonitoringRecord[]
  updates: ImplementationUpdate[]
  plans: SubscriptionPlan[]
  subscriptions: UserSubscription[]
  properties: RentalProperty[]
  sponsorships: Sponsorship[]
  listings: MarketplaceListing[]
  audit: AuditLog[]
  layers: GeoLayer[]
  features: MapFeature[]
  routes: MapRoute[]
}
