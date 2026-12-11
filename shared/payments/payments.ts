/**
 * Simulated utility payments for the older adult. Nothing here touches a real bank or provider.
 * Dates are relative to "now" so every presentation shows one bill due soon and one unusual amount.
 */
import { dailyPaymentLimitAmd, formatAmd } from '../data/bills'

export type BillKind = 'electricity' | 'gas' | 'water' | 'phone'
export type Language = 'hy' | 'ru'

export type Bill = {
  id: BillKind
  kind: BillKind
  payee: Record<Language, string>
  account: string
  amountAmd: number
  /** Yerevan calendar day, YYYY-MM-DD. */
  due: string
  /** What was paid in the three previous months, oldest first. */
  history: { month: string; amountAmd: number }[]
}

export type Payment = {
  id: string
  billId: BillKind
  amountAmd: number
  paidAt: string
  receipt: string
  /** Month of the bill, YYYY-MM. */
  month: string
}

export type Approval = { billId: BillKind; month: string; requestedAt: string }

export const paymentsStorageKey = 'tatik-payments-v1'
export const pensionCard = { name: { hy: 'Թոշակի քարտ', ru: 'Пенсионная карта' }, last4: '4417', startingBalanceAmd: 68_500 }
/** The demo family member answers an approval request after this long. */
export const approvalDelayMs = 5_000
export const dueSoonDays = 3
/** A bill this much above the usual amount gets a warning before paying. */
export const unusualFactor = 1.5

const dayMs = 86_400_000

export function yerevanDay(at: Date) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Yerevan', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(at)
  const part = (type: string) => parts.find(item => item.type === type)?.value ?? '00'
  return `${part('year')}-${part('month')}-${part('day')}`
}

const noonInYerevan = (day: string) => new Date(`${day}T12:00:00+04:00`)
const addDays = (day: string, days: number) => yerevanDay(new Date(noonInYerevan(day).getTime() + days * dayMs))
const previousMonths = (day: string, count: number) => {
  const [year, month] = day.split('-').map(Number) as [number, number]
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(Date.UTC(year, month - 1 - (count - index), 1))
    return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`
  })
}

/** The four demo bills for the month that contains `now`. */
export function createDemoBills(now = new Date()): Bill[] {
  const today = yerevanDay(now)
  const months = previousMonths(today, 3)
  const history = (amounts: number[]) => months.map((month, index) => ({ month, amountAmd: amounts[index]! }))
  return [
    { id: 'electricity', kind: 'electricity', account: '•••• 2081', amountAmd: 12_400, due: addDays(today, 2),
      payee: { hy: 'Հայաստանի էլեկտրական ցանցեր', ru: 'Электрические сети Армении' }, history: history([9_800, 10_900, 11_600]) },
    { id: 'gas', kind: 'gas', account: '•••• 5530', amountAmd: 6_200, due: addDays(today, 5),
      payee: { hy: 'Գազպրոմ Արմենիա', ru: 'Газпром Армения' }, history: history([4_200, 5_100, 5_900]) },
    { id: 'water', kind: 'water', account: '•••• 1172', amountAmd: 7_900, due: addDays(today, 9),
      payee: { hy: 'Վեոլիա Ջուր', ru: 'Веолия Джур' }, history: history([2_300, 2_500, 2_400]) },
    { id: 'phone', kind: 'phone', account: '•••• 9044', amountAmd: 3_500, due: addDays(today, 14),
      payee: { hy: 'Team Telecom', ru: 'Team Telecom' }, history: history([3_500, 3_500, 3_500]) },
  ]
}

export const billMonth = (bill: Bill) => bill.due.slice(0, 7)

export function paymentFor(bill: Bill, payments: Payment[]) {
  return payments.find(payment => payment.billId === bill.id && payment.month === billMonth(bill))
}

/** Whole days from today until the due day (negative when late). */
export function daysUntil(due: string, now = new Date()) {
  return Math.round((noonInYerevan(due).getTime() - noonInYerevan(yerevanDay(now)).getTime()) / dayMs)
}

export function usualAmount(bill: Bill) {
  return Math.round(bill.history.reduce((sum, item) => sum + item.amountAmd, 0) / Math.max(1, bill.history.length) / 100) * 100
}

export function isUnusual(bill: Bill) {
  return bill.history.length > 0 && bill.amountAmd > usualAmount(bill) * unusualFactor
}

export function unpaidBills(bills: Bill[], payments: Payment[]) {
  return bills.filter(bill => !paymentFor(bill, payments)).sort((a, b) => a.due.localeCompare(b.due))
}

export function dueSoonCount(bills: Bill[], payments: Payment[], now = new Date()) {
  return unpaidBills(bills, payments).filter(bill => daysUntil(bill.due, now) <= dueSoonDays).length
}

export function balance(payments: Payment[]) {
  return pensionCard.startingBalanceAmd - payments.reduce((sum, payment) => sum + payment.amountAmd, 0)
}

export function paidToday(payments: Payment[], now = new Date()) {
  const today = yerevanDay(now)
  return payments.filter(payment => yerevanDay(new Date(payment.paidAt)) === today).reduce((sum, payment) => sum + payment.amountAmd, 0)
}

export type ApprovalState = 'none' | 'waiting' | 'approved'

export function approvalState(bill: Bill, approvals: Approval[], now = new Date()): ApprovalState {
  const approval = approvals.find(item => item.billId === bill.id && item.month === billMonth(bill))
  if (!approval) return 'none'
  return now.getTime() - new Date(approval.requestedAt).getTime() >= approvalDelayMs ? 'approved' : 'waiting'
}

export type PayCheck = { ok: true } | { ok: false; reason: 'paid' | 'balance' | 'limit' | 'waiting' }

/** Decides whether a tap on "Yes, pay" can go through right now. */
export function canPay(bill: Bill, payments: Payment[], approvals: Approval[], now = new Date()): PayCheck {
  if (paymentFor(bill, payments)) return { ok: false, reason: 'paid' }
  if (bill.amountAmd > balance(payments)) return { ok: false, reason: 'balance' }
  const approval = approvalState(bill, approvals, now)
  if (approval === 'approved') return { ok: true }
  if (approval === 'waiting') return { ok: false, reason: 'waiting' }
  if (paidToday(payments, now) + bill.amountAmd > dailyPaymentLimitAmd) return { ok: false, reason: 'limit' }
  return { ok: true }
}

export function receiptNumber(bill: Bill, at: Date) {
  const stamp = yerevanDay(at).replace(/-/g, '').slice(2)
  const seconds = String(Math.floor(at.getTime() / 1000) % 100_000).padStart(5, '0')
  return `TT-${stamp}-${bill.kind.slice(0, 2).toUpperCase()}${seconds}`
}

export function makePayment(bill: Bill, at = new Date()): Payment {
  return { id: `${bill.id}-${billMonth(bill)}`, billId: bill.id, amountAmd: bill.amountAmd, paidAt: at.toISOString(), receipt: receiptNumber(bill, at), month: billMonth(bill) }
}

/** Totals of the three previous months, oldest first, for the "earlier months" list. */
export function monthlyTotals(bills: Bill[]) {
  const totals = new Map<string, number>()
  for (const bill of bills) for (const item of bill.history) totals.set(item.month, (totals.get(item.month) ?? 0) + item.amountAmd)
  return [...totals.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([month, amountAmd]) => ({ month, amountAmd }))
}

export const billNames: Record<BillKind, Record<Language, string>> = {
  electricity: { hy: 'Լույսի վարձ', ru: 'Свет' },
  gas: { hy: 'Գազի վարձ', ru: 'Газ' },
  water: { hy: 'Ջրի վարձ', ru: 'Вода' },
  phone: { hy: 'Հեռախոսի վարձ', ru: 'Телефон' },
}

const amd = (amount: number, language: Language) => `${formatAmd(amount)} ${language === 'hy' ? 'դրամ' : 'драмов'}`

/** Short spoken overview: what is left, the nearest due bill, and the card balance. */
export function paymentSummary(bills: Bill[], payments: Payment[], language: Language, now = new Date()) {
  const unpaid = unpaidBills(bills, payments)
  const card = amd(balance(payments), language)
  if (!unpaid.length) {
    return language === 'hy'
      ? `Այս ամսվա բոլոր հաշիվները վճարված են։ Թոշակի քարտին կա ${card}։`
      : `Все счета за этот месяц оплачены. На пенсионной карте ${card}.`
  }
  const total = amd(unpaid.reduce((sum, bill) => sum + bill.amountAmd, 0), language)
  const next = unpaid[0]!
  const days = daysUntil(next.due, now)
  const when = language === 'hy'
    ? days < 0 ? 'ժամկետն անցել է' : days === 0 ? 'այսօր' : days === 1 ? 'վաղը' : `${days} օրից`
    : days < 0 ? 'срок прошёл' : days === 0 ? 'сегодня' : days === 1 ? 'завтра' : `через ${days} дн.`
  const unusual = unpaid.filter(isUnusual).map(bill => billNames[bill.kind][language])
  return language === 'hy'
    ? `Մնացել է վճարել ${unpaid.length} հաշիվ՝ ընդհանուր ${total}։ Առաջինը ${billNames[next.kind].hy}ն է՝ ${when}։`
      + (unusual.length ? ` Ուշադրություն՝ ${unusual.join(', ')}ը սովորականից շատ է։` : '') + ` Թոշակի քարտին կա ${card}։`
    : `Осталось оплатить ${unpaid.length} сч. на ${total}. Первый — «${billNames[next.kind].ru}», ${when}.`
      + (unusual.length ? ` Внимание: «${unusual.join('», «')}» больше обычного.` : '') + ` На пенсионной карте ${card}.`
}

export function balanceSentence(payments: Payment[], language: Language) {
  return language === 'hy'
    ? `Թոշակի քարտին կա ${amd(balance(payments), language)}։`
    : `На пенсионной карте ${amd(balance(payments), language)}.`
}

export type PaymentCommand = { action: 'pay'; billId: BillKind } | { action: 'summary' } | { action: 'balance' }

const billWords: [BillKind, RegExp][] = [
  ['electricity', /լույս|էլեկտր|свет|электр/iu],
  ['gas', /գազ|газ/iu],
  ['water', /ջր|ջուր|вод/iu],
  ['phone', /հեռախոս|телефон|связ|мобил/iu],
]

/** Recognises "pay the electricity", "how much do I have to pay", "pension balance" in Armenian and Russian. */
export function parsePaymentCommand(phrase: string): PaymentCommand | undefined {
  const text = phrase.toLowerCase().replace(/[՞՛՜]/gu, '')
  const bill = billWords.find(([, words]) => words.test(text))?.[0]
  const pay = /վճար|մուծ|оплат|заплат|плат/iu.test(text)
  if (/մնացորդ|թոշակ|баланс|остат|пенси/iu.test(text) && !bill) return { action: 'balance' }
  if (pay && /ինչքան|որքան|ինչ|сколько|какие|что/iu.test(text) && !bill) return { action: 'summary' }
  if (/հաշիվներ|счета|счёт/iu.test(text) && !bill) return { action: 'summary' }
  if (pay && bill) return { action: 'pay', billId: bill }
  return undefined
}
