import { describe, expect, it } from 'vitest'
import {
  approvalDelayMs, approvalState, balance, canPay, createDemoBills, daysUntil, dueSoonCount, isUnusual, makePayment,
  monthlyTotals, parsePaymentCommand, paymentSummary, pensionCard, unpaidBills, usualAmount, type Approval,
} from '../../../shared/payments/payments'
import { demoResetKeys } from '../../../shared/demo/reset'

const now = new Date('2026-12-11T08:00:00Z')
const bills = createDemoBills(now)
const bill = (id: string) => bills.find(item => item.id === id)!

describe('payments demo data', () => {
  it('always has one bill due within three days and the rest later, sorted by due date', () => {
    expect(unpaidBills(bills, []).map(item => item.id)).toEqual(['electricity', 'gas', 'water', 'phone'])
    expect(daysUntil(bill('electricity').due, now)).toBe(2)
    expect(dueSoonCount(bills, [], now)).toBe(1)
  })

  it('flags only the water bill as unusually high', () => {
    expect(bills.filter(isUnusual).map(item => item.id)).toEqual(['water'])
    expect(usualAmount(bill('water'))).toBe(2_400)
  })

  it('totals the three previous months', () => {
    expect(monthlyTotals(bills).map(item => item.month)).toEqual(['2026-09', '2026-10', '2026-11'])
  })
})

describe('paying', () => {
  it('takes the amount from the pension card and marks the bill paid', () => {
    const payment = makePayment(bill('electricity'), now)
    expect(balance([payment])).toBe(pensionCard.startingBalanceAmd - 12_400)
    expect(unpaidBills(bills, [payment]).map(item => item.id)).not.toContain('electricity')
    expect(canPay(bill('electricity'), [payment], [], now)).toEqual({ ok: false, reason: 'paid' })
    expect(payment.receipt).toMatch(/^TT-261211-EL\d{5}$/)
  })

  it('asks the family when today\'s payments would pass the daily limit', () => {
    const paid = [makePayment(bill('electricity'), now), makePayment(bill('gas'), now)]
    expect(canPay(bill('water'), paid, [], now)).toEqual({ ok: false, reason: 'limit' })
    expect(canPay(bill('water'), paid, [], new Date(now.getTime() + 86_400_000))).toEqual({ ok: true })
  })

  it('waits for the family, then lets the elder pay above the limit', () => {
    const paid = [makePayment(bill('electricity'), now), makePayment(bill('gas'), now)]
    const approvals: Approval[] = [{ billId: 'water', month: bill('water').due.slice(0, 7), requestedAt: now.toISOString() }]
    expect(approvalState(bill('water'), approvals, now)).toBe('waiting')
    expect(canPay(bill('water'), paid, approvals, now)).toEqual({ ok: false, reason: 'waiting' })
    const later = new Date(now.getTime() + approvalDelayMs)
    expect(approvalState(bill('water'), approvals, later)).toBe('approved')
    expect(canPay(bill('water'), paid, approvals, later)).toEqual({ ok: true })
  })

  it('refuses a payment larger than the card balance', () => {
    const big = { ...bill('phone'), amountAmd: pensionCard.startingBalanceAmd + 1 }
    expect(canPay(big, [], [], now)).toEqual({ ok: false, reason: 'balance' })
  })

  it('is cleared by the presenter reset', () => {
    expect(demoResetKeys(now)).toContain('tatik-payments-v1')
  })
})

describe('spoken summary and voice commands', () => {
  it('says what is left, what comes first, warns about unusual bills and gives the balance', () => {
    const text = paymentSummary(bills, [], 'hy', now)
    expect(text).toContain('4 հաշիվ')
    expect(text).toContain('30 000 դրամ')
    expect(text).toContain('Լույսի վարձն է՝ 2 օրից')
    expect(text).toContain('Ջրի վարձ')
    expect(text).toContain('68 500 դրամ')
  })

  it('says when everything is paid', () => {
    const all = bills.map(item => makePayment(item, now))
    expect(paymentSummary(bills, all, 'ru', now)).toMatch(/^Все счета/)
  })

  it('understands pay, how much and balance in Armenian and Russian', () => {
    expect(parsePaymentCommand('Վճարիր լույսի վարձը')).toEqual({ action: 'pay', billId: 'electricity' })
    expect(parsePaymentCommand('Оплати газ')).toEqual({ action: 'pay', billId: 'gas' })
    expect(parsePaymentCommand('Ջրի վարձը վճարիր')).toEqual({ action: 'pay', billId: 'water' })
    expect(parsePaymentCommand('Ինչքա՞ն պետք է վճարեմ')).toEqual({ action: 'summary' })
    expect(parsePaymentCommand('Сколько мне платить?')).toEqual({ action: 'summary' })
    expect(parsePaymentCommand('Թոշակիս մնացորդը')).toEqual({ action: 'balance' })
    expect(parsePaymentCommand('Какой баланс на карте?')).toEqual({ action: 'balance' })
    expect(parsePaymentCommand('Ժամը քանիսն է')).toBeUndefined()
    expect(parsePaymentCommand('Գրիր Արամին բարև')).toBeUndefined()
  })
})
