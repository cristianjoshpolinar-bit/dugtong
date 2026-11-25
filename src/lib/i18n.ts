import { useStore } from './store'

// English / Cebuano UI strings. Cebuano entries are draft translations for review.
const dict = {
  home: ['Home', 'Balay'],
  map: ['Map', 'Mapa'],
  report: ['Report', 'Report'],
  champion: ['Champion', 'Kampeon'],
  profile: ['Profile', 'Profile'],
  schedule: ['Schedule', 'Iskedyul'],
  learn: ['Learn (IEC)', 'Kat-oni (IEC)'],
  notifications: ['Notifications', 'Mga Pahibalo'],
  myReports: ['My Reports', 'Akong mga Report'],
  goodMorning: ['Good morning', 'Maayong buntag'],
  goodAfternoon: ['Good afternoon', 'Maayong hapon'],
  goodEvening: ['Good evening', 'Maayong gabii'],
  nextCollection: ['Next collection', 'Sunod nga kolekta'],
  announcements: ['Announcements', 'Mga Pahibalo sa Barangay'],
  quickReport: ['Report a waste concern', 'I-report ang problema sa basura'],
  quickReportSub: ['Missed pickup, illegal dumping, overflowing bins…', 'Wala makolekta, ilegal nga paglabay, nag-awas nga basurahan…'],
  yourPoints: ['Your verified points', 'Imong na-verify nga puntos'],
  rank: ['Rank', 'Ranggo'],
  latestIEC: ['Latest from Learn', 'Bag-o sa Kat-oni'],
  seeAll: ['See all', 'Tan-awa tanan'],
  segregationGuide: ['Segregation guide', 'Giya sa pagbulag'],
  searchWaste: ['Search an item (e.g. battery, carton)…', 'Pangitaa ang butang (pananglitan: baterya, karton)…'],
  faq: ['FAQs', 'Mga Pangutana'],
  language: ['Language', 'Pinulongan'],
  logout: ['Sign out', 'Gawas'],
  submit: ['Submit', 'Isumite'],
  cancel: ['Cancel', 'Kanselahon'],
  days: ['days', 'adlaw'],
  hrs: ['hrs', 'oras'],
  mins: ['mins', 'minuto'],
} as const

export type TKey = keyof typeof dict

export function useT() {
  const { lang } = useStore()
  return (k: TKey) => dict[k][lang === 'ceb' ? 1 : 0]
}
