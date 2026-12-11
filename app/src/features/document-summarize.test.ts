import { describe, expect, it } from 'vitest'
import { summarizeDocument } from '../../../shared/documents/summarize'

describe('deterministic document summary', () => {
  it('keeps medicine wording exactly and marks it for careful review', () => {
    const medicineLine = 'Take one tablet once a day.'
    const result = summarizeDocument(`Medicine label\nExample medicine\n${medicineLine}`)
    expect(result.kind).toBe('medicine')
    expect(result.medicationNotice).toBe(true)
    expect(result.keyLines).toContain(medicineLine)
  })

  it('classifies appointment and bill samples from their visible terms', () => {
    expect(summarizeDocument('Appointment reminder\nClinic: Example\nDate: 20 December, 10:30.').kind).toBe('appointment')
    expect(summarizeDocument('Utility bill\nAmount: 3200 AMD\nPay by 20 December.').kind).toBe('bill')
  })

  it('marks short or unclassified OCR as low confidence', () => {
    expect(summarizeDocument('Maybe 1').confidence).toBe('low')
  })
})
