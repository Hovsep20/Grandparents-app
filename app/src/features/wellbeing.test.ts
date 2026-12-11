import { describe, expect, it } from 'vitest'
import { isNoonCheckinDue, shouldSendMemoryCategory, weeklyCheckinCount } from '../../../shared/care/wellbeing'

describe('check-in and memory privacy rules', () => {
  it('shows the noon check-in only when it is due and not completed', () => {
    expect(isNoonCheckinDue(719, false)).toBe(false)
    expect(isNoonCheckinDue(720, false)).toBe(true)
    expect(isNoonCheckinDue(800, true)).toBe(false)
  })

  it('sends a memory category only after both opt-ins', () => {
    expect(shouldSendMemoryCategory(false, true)).toBe(false)
    expect(shouldSendMemoryCategory(true, false)).toBe(false)
    expect(shouldSendMemoryCategory(true, true)).toBe(true)
  })

  it('counts unique check-in days in the requested week', () => {
    expect(weeklyCheckinCount(['2026-12-11', '2026-12-10', '2026-12-10'], ['2026-12-11', '2026-12-10', '2026-12-09'])).toBe(2)
  })
})
