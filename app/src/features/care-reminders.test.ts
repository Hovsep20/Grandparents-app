import { describe, expect, it } from 'vitest'
import { reminderStatus } from '../../../shared/care/reminders'

describe('medicine reminder timing', () => {
  it('moves from upcoming to due to missed with a 15-minute grace period', () => {
    expect(reminderStatus('09:00', null, null, '2026-12-11', 539)).toBe('upcoming')
    expect(reminderStatus('09:00', null, null, '2026-12-11', 540)).toBe('due')
    expect(reminderStatus('09:00', null, null, '2026-12-11', 555)).toBe('missed')
  })

  it('lets taken status win over an earlier missed marker for that day', () => {
    expect(reminderStatus('09:00', '2026-12-11', '2026-12-11', '2026-12-11', 700)).toBe('taken')
  })
})
