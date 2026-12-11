export type DemoBill = { id: string; payee: string; label: 'electricity' | 'gas' | 'water' | 'phone'; amountAmd: number; due: string }

export const demoBills: DemoBill[] = [
  { id: 'electricity', payee: 'Հայաստանի էլեկտրական ցանցեր', label: 'electricity', amountAmd: 12_400, due: '2026-12-19' },
  { id: 'gas', payee: 'Գազպրոմ Արմենիա', label: 'gas', amountAmd: 6_200, due: '2026-12-21' },
  { id: 'water', payee: 'Վեոլիա Ջուր', label: 'water', amountAmd: 2_500, due: '2026-12-23' },
  { id: 'phone', payee: 'Team Telecom', label: 'phone', amountAmd: 3_500, due: '2026-12-25' },
]

export const dailyPaymentLimitAmd = 20_000

export function dailyBillStorageKey(at = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Yerevan', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(at)
  const part = (type: string) => parts.find(item => item.type === type)?.value || '00'
  return `tatik-paid-bills-${part('year')}-${part('month')}-${part('day')}`
}

export function formatAmd(amount: number) {
  return Math.round(amount).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
}

export function isWithinDailyLimit(alreadyPaidAmd: number, nextAmountAmd: number) {
  return alreadyPaidAmd + nextAmountAmd <= dailyPaymentLimitAmd
}
