/**
 * Simulated pharmacy search. The pharmacies are invented (on real Yerevan streets), and stock and prices are
 * deterministic demo values, so every presentation shows the same answers. No real store is contacted.
 */
import { medicineById, type Language, type Text } from './medicines'

export type Pharmacy = {
  id: string
  name: Text
  address: Text
  lat: number
  lng: number
  /** Minutes after midnight, Yerevan time. open === close means 24 hours. */
  opens: number
  closes: number
  delivery: boolean
}

const t = (hy: string, ru: string): Text => ({ hy, ru })
const h = (hours: number) => hours * 60

export const pharmacies: Pharmacy[] = [
  { id: 'arogj-or', name: t('«Առողջ օր» դեղատուն', 'Аптека «Здоровый день»'), address: t('Կոմիտասի պող. 12', 'пр. Комитаса, 12'), lat: 40.2063, lng: 44.5122, opens: h(9), closes: h(22), delivery: true },
  { id: 'arev', name: t('«Արև» դեղատուն', 'Аптека «Арев»'), address: t('Բաղրամյան պող. 30', 'пр. Баграмяна, 30'), lat: 40.1923, lng: 44.5076, opens: 0, closes: 0, delivery: false },
  { id: 'nur', name: t('«Նուռ» դեղատուն', 'Аптека «Нур»'), address: t('Մաշտոցի պող. 45', 'пр. Маштоца, 45'), lat: 40.1876, lng: 44.5149, opens: h(8), closes: h(21), delivery: true },
  { id: 'mayrik', name: t('«Մայրիկ» դեղատուն', 'Аптека «Майрик»'), address: t('Կասյան փ. 8', 'ул. Касьяна, 8'), lat: 40.2101, lng: 44.5181, opens: h(9), closes: h(20), delivery: false },
  { id: 'lav-or', name: t('«Լավ օր» դեղատուն', 'Аптека «Лав ор»'), address: t('Հալաբյան փ. 22', 'ул. Алабяна, 22'), lat: 40.1987, lng: 44.4801, opens: h(9), closes: h(21), delivery: true },
  { id: 'tsiran', name: t('«Ծիրան» դեղատուն', 'Аптека «Циран»'), address: t('Տիգրան Մեծի պող. 60', 'пр. Тиграна Меца, 60'), lat: 40.1689, lng: 44.5179, opens: 0, closes: 0, delivery: true },
  { id: 'kenats', name: t('«Կենաց» դեղատուն', 'Аптека «Кенац»'), address: t('Դավթաշեն, 2-րդ թաղ. 14', 'Давташен, 2-й квартал, 14'), lat: 40.2265, lng: 44.4950, opens: h(9), closes: h(21), delivery: false },
  { id: 'azatutyun', name: t('«Ազատություն» դեղատուն', 'Аптека «Азатутюн»'), address: t('Ազատության պող. 15', 'пр. Азатутян, 15'), lat: 40.2008, lng: 44.5011, opens: h(10), closes: h(20), delivery: false },
]

/** Demo home of the older adult: Arabkir, Komitas Avenue. */
export const demoHome = { lat: 40.2049, lng: 44.5096, name: t('Տուն (Արաբկիր)', 'Дом (Арабкир)') }
export const deliveryFeeAmd = 500

function hash(text: string) {
  let value = 2166136261
  for (const char of text) value = Math.imul(value ^ char.charCodeAt(0), 16777619)
  return value >>> 0
}

/** Whether a pharmacy has a medicine, and its price there. The nearest pharmacy never has metformin, to show the search at work. */
export function stock(pharmacy: Pharmacy, medicineId: string) {
  const medicine = medicineById(medicineId)
  if (!medicine) return undefined
  const roll = hash(pharmacy.id + ':' + medicineId)
  const inStock = !(pharmacy.id === 'arogj-or' && medicineId === 'metformin') && roll % 10 < 7
  const price = Math.round(medicine.priceAmd * (0.9 + (roll % 36) / 100) / 10) * 10
  return { inStock, priceAmd: price, count: inStock ? 2 + (roll % 12) : 0 }
}

export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const rad = (value: number) => value * Math.PI / 180
  const dLat = rad(b.lat - a.lat)
  const dLng = rad(b.lng - a.lng)
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 6371 * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x))
}

/** Walking time at an older adult's pace (about 3.5 km/h on city streets). */
export const walkingMinutes = (km: number) => Math.max(1, Math.round(km * 1.3 / 3.5 * 60))

export function yerevanMinutes(at: Date) {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Yerevan', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(at)
  return Number(parts.find(part => part.type === 'hour')?.value) * 60 + Number(parts.find(part => part.type === 'minute')?.value)
}

export function isOpen(pharmacy: Pharmacy, at: Date) {
  if (pharmacy.opens === pharmacy.closes) return true
  const minutes = yerevanMinutes(at)
  return minutes >= pharmacy.opens && minutes < pharmacy.closes
}

export const clockText = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`

export type PharmacyResult = { pharmacy: Pharmacy; km: number; walk: number; open: boolean; inStock: boolean; priceAmd: number }

/** Every pharmacy for a medicine: in stock and open first, then nearest. */
export function findMedicine(medicineId: string, from: { lat: number; lng: number } = demoHome, at = new Date()): PharmacyResult[] {
  return pharmacies.map(pharmacy => {
    const item = stock(pharmacy, medicineId)!
    const km = distanceKm(from, pharmacy)
    return { pharmacy, km, walk: walkingMinutes(km), open: isOpen(pharmacy, at), inStock: item.inStock, priceAmd: item.priceAmd }
  }).sort((a, b) => Number(b.inStock) - Number(a.inStock) || Number(b.open) - Number(a.open) || a.km - b.km)
}

export function cheapest(results: PharmacyResult[]) {
  return results.filter(item => item.inStock).reduce<PharmacyResult | undefined>((best, item) => !best || item.priceAmd < best.priceAmd ? item : best, undefined)
}

export function hoursText(pharmacy: Pharmacy, language: Language) {
  if (pharmacy.opens === pharmacy.closes) return language === 'hy' ? 'Շուրջօրյա' : 'Круглосуточно'
  return `${clockText(pharmacy.opens)}–${clockText(pharmacy.closes)}`
}

/** A short pickup code the elder shows at the counter (demo). */
export function reservationCode(pharmacyId: string, medicineId: string, at: Date) {
  return `R-${String(hash(pharmacyId + medicineId + at.toISOString()) % 9000 + 1000)}`
}
