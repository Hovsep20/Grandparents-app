import { describe, expect, it } from 'vitest'
import { dailyBillStorageKey, demoBills, formatAmd, isWithinDailyLimit } from '../../../shared/data/bills'

describe('simulated bills', () => {
  it('formats AMD with readable thousands spacing', () => {
    expect(formatAmd(12_400)).toBe('12 400')
  })

  it('sends a payment over the remaining daily limit for family approval', () => {
    expect(isWithinDailyLimit(18_600, 2_500)).toBe(false)
    expect(isWithinDailyLimit(18_600, 1_400)).toBe(true)
  })

  it('keeps payments grouped by the Armenian calendar day', () => {
    const justAfterMidnightInYerevan = new Date('2026-12-11T20:30:00.000Z')
    expect(dailyBillStorageKey(justAfterMidnightInYerevan)).toBe('tatik-paid-bills-2026-12-12')
    expect(demoBills).toHaveLength(4)
  })
})
