import type { CollectionStatus, NotificationCategory, ReportCategory, ReportStatus, Role, WasteType } from './types'

export const ROLE_LABEL: Record<Role, string> = {
  resident: 'Household / Resident',
  vendor: 'Market Vendor',
  landlord: 'Landlord / Landlady',
  stakeholder: 'Stakeholder Organization',
  admin: 'Barangay / Project Administrator',
}

export const WASTE: Record<WasteType, { en: string; ceb: string; color: string; bg: string; text: string; dot: string; desc: string }> = {
  biodegradable: { en: 'Biodegradable', ceb: 'Malata', color: '#16A34A', bg: 'bg-green-50', text: 'text-green-800', dot: 'bg-green-600', desc: 'Food scraps, garden waste, and other materials that decompose naturally.' },
  recyclable: { en: 'Recyclable', ceb: 'Ma-recycle', color: '#2563EB', bg: 'bg-blue-50', text: 'text-blue-800', dot: 'bg-blue-600', desc: 'Clean plastics, paper, cartons, metals, and glass that can be recovered.' },
  residual: { en: 'Residual', ceb: 'Residual (Dili ma-recycle)', color: '#6B7280', bg: 'bg-gray-100', text: 'text-gray-800', dot: 'bg-gray-500', desc: 'Non-recyclable, non-compostable waste for final disposal.' },
  special: { en: 'Special', ceb: 'Espesyal nga Basura', color: '#DC2626', bg: 'bg-red-50', text: 'text-red-800', dot: 'bg-red-600', desc: 'Hazardous or bulky items: batteries, bulbs, electronics, paint, medical waste.' },
}

export const COLLECTION_STATUSES: CollectionStatus[] = ['Scheduled', 'In Progress', 'Completed', 'Delayed', 'Cancelled']
export const STATUS_STYLE: Record<CollectionStatus, string> = {
  Scheduled: 'bg-sage-100 text-forest-800',
  'In Progress': 'bg-blue-100 text-blue-800',
  Completed: 'bg-green-100 text-green-800',
  Delayed: 'bg-amber-100 text-amber-800',
  Cancelled: 'bg-red-100 text-red-700',
}

export const REPORT_CATEGORIES: ReportCategory[] = [
  'Missed waste collection',
  'Illegal dumping',
  'Improper waste segregation',
  'Overflowing collection point',
  'Collection schedule violation',
  'Waste collection service concern',
  'Other waste-related concern',
]
export const REPORT_STATUSES: ReportStatus[] = ['Submitted', 'Under Review', 'In Progress', 'Resolved']
export const REPORT_STATUS_STYLE: Record<ReportStatus, string> = {
  Submitted: 'bg-gray-100 text-gray-700',
  'Under Review': 'bg-amber-100 text-amber-800',
  'In Progress': 'bg-blue-100 text-blue-800',
  Resolved: 'bg-green-100 text-green-800',
}

export const NOTIF_LABEL: Record<NotificationCategory, string> = {
  collection: 'Upcoming collection reminders',
  schedule_change: 'Schedule changes',
  delay: 'Collection delays & cancellations',
  announcement: 'Barangay announcements',
  report: 'Report status updates',
  competition_milestone: 'Competition milestones',
  competition_result: 'Competition results',
  iec: 'New IEC materials',
  activity: 'Community activities',
}

export const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
export const DAY_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

export const purokName = (id?: number) => (id === undefined ? '—' : id === 0 ? 'Mintal Public Market' : `Purok ${id}`)

// Approximate centre of Barangay Mintal, Davao City (for map framing only).
export const MINTAL_CENTER: [number, number] = [7.0925, 125.5025]
