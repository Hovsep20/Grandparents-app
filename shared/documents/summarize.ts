export type DocumentKind = 'medicine' | 'appointment' | 'bill' | 'other'
export type DocumentSummary = {
  kind: DocumentKind
  confidence: 'low' | 'high'
  keyLines: string[]
  medicationNotice: boolean
}

const medicinePattern = /դեղ|դեղաչափ|ընդունել|մգ\b|препарат|принимать|таблет|мг\b|medicine|medication|take one|tablet|\bmg\b/i
const appointmentPattern = /այցել|ժամադր|բժիշկ|կլինիկ|при[её]м|клиник|врач|appointment|clinic|doctor|\b\d{1,2}:\d{2}\b/i
const billPattern = /վճար|հաշիվ|դրամ|գումար|оплат|сч[её]т|драм|сумм|payment|bill|amount|amd/i

export function summarizeDocument(source: string): DocumentSummary {
  const keyLines = source.split(/\r?\n/).map(line => line.trim()).filter(Boolean).slice(0, 5)
  const text = keyLines.join('\n')
  const medicationNotice = medicinePattern.test(text)
  const kind: DocumentKind = medicationNotice ? 'medicine'
    : appointmentPattern.test(text) ? 'appointment'
      : billPattern.test(text) ? 'bill' : 'other'
  const enoughEvidence = keyLines.length >= 2 && text.length >= 24 && kind !== 'other'
  return { kind, confidence: enoughEvidence ? 'high' : 'low', keyLines, medicationNotice }
}
