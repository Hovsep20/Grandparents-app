import { describe, expect, it } from 'vitest'
import { demoResetKeys, familyResetBoundaryKey, privateMemoryStorageKey } from '../../../shared/demo/reset'

describe('presenter reset scope', () => {
  it('clears app demo data but preserves the private Memory Log and preferences', () => {
    const keys = demoResetKeys(new Date('2026-12-11T08:00:00Z'))
    expect(keys).toContain('tatik-medicine-reminders-v1')
    expect(keys).toContain('tatik-demo-appointment-v1')
    expect(keys).not.toContain(privateMemoryStorageKey)
    expect(keys).not.toContain('tatik-preferences')
    expect(familyResetBoundaryKey).toBe('tatik-demo-feed-reset-at')
  })
})
