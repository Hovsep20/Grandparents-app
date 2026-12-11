import { describe, expect, it } from 'vitest'
import { contactLocalTime, demoFamilyContacts } from '../../../shared/data/family'

describe('family call demo data', () => {
  it('shows the right local time for family in different cities', () => {
    const at = new Date('2026-12-11T12:00:00.000Z')
    const moscow = demoFamilyContacts.find(contact => contact.id === 'aram')!
    const paris = demoFamilyContacts.find(contact => contact.id === 'mariam')!
    expect(contactLocalTime(moscow, 'hy', at)).toContain('15')
    expect(contactLocalTime(paris, 'ru', at)).toContain('13')
  })

  it('keeps the demo contact count within the six-person design limit', () => {
    expect(demoFamilyContacts.length).toBeLessThanOrEqual(6)
  })
})
