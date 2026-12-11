/**
 * Dates in Yerevan time for Armenian and Russian.
 * Chrome ships without Armenian month and weekday names (it falls back to English), so Armenian is written out here.
 */
type Language = 'hy' | 'ru'
export type DateParts = { weekday?: boolean; day?: boolean; year?: boolean; time?: boolean }

const hyMonthsOf = ['հունվարի', 'փետրվարի', 'մարտի', 'ապրիլի', 'մայիսի', 'հունիսի', 'հուլիսի', 'օգոստոսի', 'սեպտեմբերի', 'հոկտեմբերի', 'նոյեմբերի', 'դեկտեմբերի']
const hyMonths = ['հունվար', 'փետրվար', 'մարտ', 'ապրիլ', 'մայիս', 'հունիս', 'հուլիս', 'օգոստոս', 'սեպտեմբեր', 'հոկտեմբեր', 'նոյեմբեր', 'դեկտեմբեր']
const hyWeekdays = ['կիրակի', 'երկուշաբթի', 'երեքշաբթի', 'չորեքշաբթի', 'հինգշաբթի', 'ուրբաթ', 'շաբաթ']

/** Calendar parts of a moment as seen in Yerevan. */
function yerevan(at: Date) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Yerevan', year: 'numeric', month: 'numeric', day: 'numeric', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(at)
  const part = (type: string) => parts.find(item => item.type === type)?.value ?? ''
  const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  return {
    year: Number(part('year')), month: Number(part('month')) - 1, day: Number(part('day')),
    weekday: weekdays.indexOf(part('weekday')), time: `${part('hour')}:${part('minute')}`,
  }
}

/** A YYYY-MM-DD calendar day means noon in Yerevan; anything else is parsed as a moment. */
const toDate = (value: string | Date) => value instanceof Date ? value
  : /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T12:00:00+04:00`) : new Date(value)

/** E.g. hy "շաբաթ, դեկտեմբերի 12, 14:05", ru "суббота, 12 декабря, 14:05". Defaults to day and month. */
export function formatDate(value: string | Date, language: Language, parts: DateParts = { day: true }) {
  const at = toDate(value)
  const p = yerevan(at)
  const pieces: string[] = []
  if (language === 'hy') {
    if (parts.weekday) pieces.push(hyWeekdays[p.weekday] ?? '')
    if (parts.day) pieces.push(`${hyMonthsOf[p.month]} ${p.day}` + (parts.year ? `, ${p.year} թ.` : ''))
  } else {
    if (parts.weekday) pieces.push(new Intl.DateTimeFormat('ru-RU', { timeZone: 'Asia/Yerevan', weekday: 'long' }).format(at))
    if (parts.day) pieces.push(new Intl.DateTimeFormat('ru-RU', { timeZone: 'Asia/Yerevan', day: 'numeric', month: 'long', ...(parts.year ? { year: 'numeric' } : {}) }).format(at))
  }
  if (parts.time) pieces.push(p.time)
  return pieces.join(', ')
}

/** Month name for YYYY-MM, e.g. "նոյեմբեր" / "ноябрь". */
export function formatMonth(month: string, language: Language) {
  const index = Number(month.slice(5, 7)) - 1
  if (language === 'hy') return hyMonths[index] ?? month
  return new Intl.DateTimeFormat('ru-RU', { month: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(Number(month.slice(0, 4)), index, 15)))
}

/** 24-hour clock in Yerevan, e.g. "09:05". */
export const formatTime = (value: string | Date) => yerevan(toDate(value)).time
