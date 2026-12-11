import { describe, expect, it } from 'vitest'
import { isFamilyEventType } from '../../../shared/data/family-events'

describe('family sharing events', () => {
  it('accepts only known event categories, never arbitrary transcript text', () => {
    expect(isFamilyEventType('scam-alert')).toBe(true)
    expect(isFamilyEventType('payment')).toBe(true)
    expect(isFamilyEventType('Արամին զանգիր')).toBe(false)
    expect(isFamilyEventType({ transcript: 'send a code' })).toBe(false)
  })
})
