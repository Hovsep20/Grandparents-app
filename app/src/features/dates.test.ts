import { describe, expect, it } from 'vitest'
import { formatDate, formatMonth, formatTime } from '../../../shared/i18n/dates'

const lateEveningUtc = new Date('2026-12-11T21:05:00Z') // already Saturday 12 December, 01:05 in Yerevan

describe('Armenian and Russian dates in Yerevan time', () => {
  it('writes Armenian month and weekday names instead of falling back to English', () => {
    expect(formatDate(lateEveningUtc, 'hy', { weekday: true, day: true })).toBe('շաբաթ, դեկտեմբերի 12')
    expect(formatDate('2026-12-14', 'hy')).toBe('դեկտեմբերի 14')
    expect(formatDate(lateEveningUtc, 'hy', { day: true, time: true })).toBe('դեկտեմբերի 12, 01:05')
  })

  it('uses Russian names and a 24-hour clock', () => {
    expect(formatDate('2026-12-14', 'ru')).toBe('14 декабря')
    expect(formatTime(lateEveningUtc)).toBe('01:05')
  })

  it('names months for the history list', () => {
    expect(formatMonth('2026-11', 'hy')).toBe('նոյեմբեր')
    expect(formatMonth('2026-11', 'ru')).toBe('ноябрь')
  })
})
