import { normalizeUtterance } from '../voice/normalize'
import { familyGroupId } from './chat'

/* ---------- Write by voice: "Գրիր Արամին, ..." / "Напиши Араму, ..." ---------- */

export type WriteCommand = { conversationId: string; text: string }

const recipientStems: [RegExp, string][] = [
  [/^(?:արամ|арам|aram)/u, 'aram'],
  [/^(?:մարիամ|мари|mariam)/u, 'mariam'],
  [/^(?:նարեկ|нарек|narek)/u, 'narek'],
  [/^(?:ընտանիք|ընտանիք|խումբ|խմբ|բոլոր|семь|всем|групп)/u, familyGroupId],
]
const writePattern = /^\s*(?:(?:խնդրում եմ|пожалуйста)[,\s]+)?(?:գրիր|գրեք|գրի|ուղարկիր|ուղարկեք|ասա|ասեք|напиши|напишите|отправь|отправьте|скажи|скажите|передай|передайте)\s+([^\s,:՝]+)[\s,:՝]*(?:(?:որ|что)\s+)?([\s\S]*)$/iu

function recipientOf(word: string) {
  const clean = word.toLowerCase().normalize('NFC')
  return recipientStems.find(([stem]) => stem.test(clean))?.[1]
}

function tidy(text: string) {
  const trimmed = text.trim().replace(/\s+/g, ' ')
  return trimmed ? trimmed[0].toLocaleUpperCase() + trimmed.slice(1) : ''
}

/** Finds a "write to <family member> <message>" request in typed or recognised speech. */
export function parseWriteCommand(input: string): WriteCommand | null {
  for (const candidate of [input, normalizeUtterance(input)]) {
    const match = writePattern.exec(candidate)
    const conversationId = match && recipientOf(match[1])
    if (match && conversationId) return { conversationId, text: tidy(match[2]) }
  }
  return null
}

/* ---------- Birthdays ---------- */

export type Birthday = { contactId: string; monthDay: string }
export type UpcomingBirthday = { contactId: string; date: string; daysAway: number }

function yerevanDay(date: Date) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Yerevan', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date)
}

/** Demo data: Narek's birthday is always "tomorrow" so the reminder can be shown in any presentation. */
export function demoBirthdays(now = new Date()): Birthday[] {
  const tomorrow = yerevanDay(new Date(now.getTime() + 86_400_000))
  return [
    { contactId: 'aram', monthDay: '03-14' },
    { contactId: 'mariam', monthDay: '07-02' },
    { contactId: 'narek', monthDay: tomorrow.slice(5) },
  ]
}

export function upcomingBirthdays(birthdays: Birthday[], now = new Date(), withinDays = 7): UpcomingBirthday[] {
  const today = yerevanDay(now)
  const year = Number(today.slice(0, 4))
  const start = Date.parse(today + 'T00:00:00Z')
  return birthdays.map(({ contactId, monthDay }) => {
    let date = `${year}-${monthDay}`
    if (date < today) date = `${year + 1}-${monthDay}`
    return { contactId, date, daysAway: Math.round((Date.parse(date + 'T00:00:00Z') - start) / 86_400_000) }
  }).filter(item => item.daysAway <= withinDays).sort((a, b) => a.daysAway - b.daysAway)
}

/* ---------- "I'm fine" check-in ---------- */

export const checkinStorageKey = 'tatik-checkin-days-v1'

export function withCheckinDay(days: string[], day: string) {
  return days.includes(day) ? days : [day, ...days].slice(0, 90)
}

/* ---------- Favourites (speed call) ---------- */

export const favouritesStorageKey = 'tatik-family-favourites-v1'
export const maxFavourites = 2
export const defaultFavourites = ['aram']

export function toggleFavourite(favourites: string[], contactId: string, max = maxFavourites) {
  if (favourites.includes(contactId)) return { favourites: favourites.filter(id => id !== contactId), full: false }
  if (favourites.length >= max) return { favourites, full: true }
  return { favourites: [...favourites, contactId], full: false }
}
