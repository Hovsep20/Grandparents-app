import { hy } from '../strings/hy'
import { ru } from '../strings/ru'
import type { ScamInput } from './rules'

const sampleMetadata = [
  { id: 'scam-pension-hy', scam: true },
  { id: 'scam-card-ru', scam: true, unknownForeignNumber: true },
  { id: 'scam-relative-hy', scam: true, unknownForeignNumber: true },
  { id: 'scam-app-ru', scam: true, unknownForeignNumber: true },
  { id: 'scam-link-hy', scam: true },
  { id: 'scam-refund-ru', scam: true, unknownForeignNumber: true },
  { id: 'scam-bank-hy', scam: true },
  { id: 'scam-fund-ru', scam: true, unknownForeignNumber: true },
  { id: 'scam-foreign-hy', scam: true, unknownForeignNumber: true },
  { id: 'scam-mixed', scam: true, unknownForeignNumber: true },
  { id: 'legit-utility-hy', scam: false },
  { id: 'legit-clinic-ru', scam: false },
  { id: 'legit-family-hy', scam: false },
  { id: 'legit-service-ru', scam: false },
  { id: 'legit-bill-hy', scam: false },
] as const

export type ScamSample = ScamInput & { id: typeof sampleMetadata[number]['id']; sender: string; scam: boolean }

export function getScamSamples(language: 'hy' | 'ru'): ScamSample[] {
  const messages = (language === 'hy' ? hy.scamMessages : ru.scamMessages) as Record<string, { sender: string; text: string }>
  return sampleMetadata.map(meta => ({ ...meta, ...messages[meta.id] }))
}
