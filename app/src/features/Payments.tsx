import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { AlertTriangle, CalendarClock, Check, CheckCircle2, CreditCard, Droplets, Flame, History, Hourglass, ReceiptText, Send, Smartphone, Volume2, Zap } from 'lucide-react'
import { formatAmd } from '../../../shared/data/bills'
import { formatDate, formatMonth } from '../../../shared/i18n/dates'
import {
  approvalState, balance, balanceSentence, billNames, canPay, createDemoBills, daysUntil, dueSoonCount, dueSoonDays,
  isUnusual, makePayment, monthlyTotals, paymentFor, paymentSummary, paymentsStorageKey, pensionCard, unpaidBills, usualAmount,
  type Approval, type Bill, type BillKind, type Language, type Payment, type PaymentCommand,
} from '../../../shared/payments/payments'
import { familyGroupId, type ChatMessage } from '../../../shared/chat/chat'
import { sayText } from '../voice/sayText'
import { publishFamilyEvent } from '../services/familySync'
import { useChat } from './FamilyChat'

const undoSeconds = 10

type PaymentState = {
  payments: Payment[]
  approvals: Approval[]
  pay: (bill: Bill) => Payment
  undo: (paymentId: string) => void
  requestApproval: (bill: Bill) => void
  reset: () => void
}

export const usePayments = create<PaymentState>()(persist((set) => ({
  payments: [],
  approvals: [],
  pay: (bill) => {
    const payment = makePayment(bill)
    set(({ payments }) => ({ payments: [...payments.filter(item => item.id !== payment.id), payment] }))
    return payment
  },
  undo: (paymentId) => set(({ payments }) => ({ payments: payments.filter(item => item.id !== paymentId) })),
  requestApproval: (bill) => set(({ approvals }) => ({
    approvals: [...approvals.filter(item => item.billId !== bill.id), { billId: bill.id, month: bill.due.slice(0, 7), requestedAt: new Date().toISOString() }],
  })),
  reset: () => set({ payments: [], approvals: [] }),
}), { name: paymentsStorageKey }))
if (typeof window !== 'undefined') window.addEventListener('tatik-demo-reset', () => usePayments.getState().reset())

/** Unpaid bills due within three days, for the home tile badge. */
export function useDueSoonCount() {
  const payments = usePayments(state => state.payments)
  return useMemo(() => dueSoonCount(createDemoBills(), payments), [payments])
}

/** Spoken answer for a payment voice command; "pay" commands open the bill so the elder confirms with a tap. */
export function paymentAnswer(command: PaymentCommand, language: Language) {
  const { payments } = usePayments.getState()
  const bills = createDemoBills()
  if (command.action === 'balance') return balanceSentence(payments, language)
  if (command.action === 'summary') return paymentSummary(bills, payments, language)
  const bill = bills.find(item => item.id === command.billId)!
  const name = billNames[bill.kind][language]
  if (paymentFor(bill, payments)) return language === 'hy' ? `${name}ն արդեն վճարված է։` : `«${name}» уже оплачен.`
  return language === 'hy'
    ? `Բացեցի՝ ${name}, ${formatAmd(bill.amountAmd)} դրամ։ Ստուգեք և սեղմեք «Այո, վճարել»։`
    : `Открыла: «${name}», ${formatAmd(bill.amountAmd)} драмов. Проверьте и нажмите «Да, оплатить».`
}

function copy(language: Language) {
  return language === 'hy' ? {
    title: 'Վճարումներ', unpaidHeading: 'Վճարելու հաշիվներ', left: 'Մնացել է վճարել', allPaid: 'Այս ամսվա բոլոր հաշիվները վճարված են', bills: (count: number) => `${count} հաշիվ`,
    card: pensionCard.name.hy, listen: 'Լսել', toPay: 'Վճարել', paidSection: 'Վճարված', earlier: 'Նախորդ ամիսները',
    pay: 'Վճարել', due: 'Մինչև', today: 'այսօր', tomorrow: 'վաղը', inDays: (days: number) => `${days} օր`, late: 'ժամկետն անցել է',
    unusual: (usual: string) => `Սովորականից շատ է։ Սովորաբար՝ ${usual}։ Ստուգեք հաշիվը կամ հարցրեք ընտանիքին։`,
    waiting: 'Սպասում է Արամի հաստատմանը…', approved: 'Արամը հաստատեց։ Կարող եք վճարել։',
    confirmTitle: 'Ստուգեք և հաստատեք', account: 'Բաժանորդ', from: 'Քարտից', after: 'Վճարելուց հետո կմնա',
    question: (name: string, amount: string) => `Վճարե՞մ ${name}՝ ${amount} դրամ։`,
    yes: 'Այո, վճարել', no: 'Ոչ, հետ', notEnough: 'Քարտին բավարար գումար չկա։ Զանգահարեք ընտանիքին։',
    limitTitle: 'Պետք է ընտանիքի հաստատումը',
    limitText: (limit: string) => `Այսօր արդեն վճարել եք շատ։ Օրական սահմանը ${limit} է։ Սա պաշտպանում է խարդախներից։`,
    askAram: 'Խնդրել Արամին հաստատել', asked: 'Հարցումն ուղարկվեց Արամին։ Պատասխանը կհայտնվի այստեղ։',
    done: 'Վճարված է', undo: 'Չեղարկել', undoLeft: (seconds: number) => `Կարող եք չեղարկել ևս ${seconds} վայրկյան`, ok: 'Լավ, պատրաստ է',
    receipt: 'Անդորրագիր', receiptNo: 'Համար', paidAt: 'Վճարվել է', sendFamily: 'Ուղարկել ընտանիքին', sent: 'Ուղարկվեց ընտանիքի խմբին։', back: 'Հետ',
    familyText: (name: string, amount: string) => `Վճարեցի ${name}՝ ${amount} ֏ ✅`,
    paidSpeech: (name: string, amount: string) => `Վճարված է՝ ${name}, ${amount} դրամ։`,
    noVoice: 'Ձայնը չմիացավ։ Կարդացեք էկրանից։', demo: 'Ցուցադրական ռեժիմ․ իրական գումար չի փոխանցվում։', amd: '֏',
  } : {
    title: 'Платежи', unpaidHeading: 'Счета к оплате', left: 'Осталось оплатить', allPaid: 'Все счета за этот месяц оплачены', bills: (count: number) => `${count} сч.`,
    card: pensionCard.name.ru, listen: 'Слушать', toPay: 'Оплатить', paidSection: 'Оплачено', earlier: 'Прошлые месяцы',
    pay: 'Оплатить', due: 'До', today: 'сегодня', tomorrow: 'завтра', inDays: (days: number) => `${days} дн.`, late: 'срок прошёл',
    unusual: (usual: string) => `Больше обычного. Обычно: ${usual}. Проверьте счёт или спросите семью.`,
    waiting: 'Ждём подтверждения Арама…', approved: 'Арам подтвердил. Можно оплатить.',
    confirmTitle: 'Проверьте и подтвердите', account: 'Лицевой счёт', from: 'С карты', after: 'После оплаты останется',
    question: (name: string, amount: string) => `Оплатить «${name}» — ${amount} драмов?`,
    yes: 'Да, оплатить', no: 'Нет, назад', notEnough: 'На карте недостаточно денег. Позвоните семье.',
    limitTitle: 'Нужно подтверждение семьи',
    limitText: (limit: string) => `Сегодня уже оплачено много. Дневной предел — ${limit}. Это защита от мошенников.`,
    askAram: 'Попросить Арама подтвердить', asked: 'Запрос отправлен Араму. Ответ появится здесь.',
    done: 'Оплачено', undo: 'Отменить', undoLeft: (seconds: number) => `Можно отменить ещё ${seconds} сек.`, ok: 'Хорошо, готово',
    receipt: 'Квитанция', receiptNo: 'Номер', paidAt: 'Оплачено', sendFamily: 'Отправить семье', sent: 'Отправлено в семейную группу.', back: 'Назад',
    familyText: (name: string, amount: string) => `Оплатила «${name}»: ${amount} ֏ ✅`,
    paidSpeech: (name: string, amount: string) => `Оплачено: «${name}», ${amount} драмов.`,
    noVoice: 'Голос не включился. Прочитайте с экрана.', demo: 'Демо-режим: настоящие деньги не переводятся.', amd: '֏',
  }
}

const icons: Record<BillKind, typeof Zap> = { electricity: Zap, gas: Flame, water: Droplets, phone: Smartphone }

type Stage = { name: 'list' } | { name: 'confirm'; bill: BillKind } | { name: 'limit'; bill: BillKind }
  | { name: 'done'; paymentId: string } | { name: 'receipt'; paymentId: string }

export function Payments({ language, voice, speed, sharing }: { language: Language; voice: 'female' | 'male'; speed: 'slow' | 'normal'; sharing: boolean }) {
  const t = copy(language)
  const { payments, approvals, pay, undo, requestApproval } = usePayments()
  const bills = useMemo(() => createDemoBills(), [])
  const [stage, setStage] = useState<Stage>({ name: 'list' })
  const [now, setNow] = useState(() => new Date())
  const [notice, setNotice] = useState('')
  const [sent, setSent] = useState<string[]>([])
  const location = useLocation()
  const navigate = useNavigate()
  const sendToChat = useChat(state => state.send)

  // Non-breaking spaces keep "12 400 ֏" on one line.
  const amount = (value: number) => `${formatAmd(value)} ${t.amd}`.replace(/ /g, '\u00A0')
  const day = (value: string, withTime = false) => formatDate(value, language, { day: true, time: withTime })
  const monthName = (month: string) => formatMonth(month, language)
  const billById = (id: BillKind) => bills.find(bill => bill.id === id)!
  const name = (bill: Bill) => billNames[bill.kind][language]
  const unpaid = unpaidBills(bills, payments)
  const paidThisMonth = bills.map(bill => paymentFor(bill, payments)).filter((item): item is Payment => Boolean(item))
  const anyWaiting = bills.some(bill => approvalState(bill, approvals, now) === 'waiting')

  // Tick while an approval is pending or the undo countdown runs.
  useEffect(() => {
    if (!anyWaiting && stage.name !== 'done') return
    const timer = window.setInterval(() => setNow(new Date()), 1000)
    return () => window.clearInterval(timer)
  }, [anyWaiting, stage.name])

  // A voice command ("Pay the electricity") opens the bill's confirm screen.
  useEffect(() => {
    const requested = (location.state as { payBill?: BillKind } | null)?.payBill
    if (!requested) return
    navigate(location.pathname, { replace: true, state: null })
    const bill = bills.find(item => item.id === requested)
    if (bill && !paymentFor(bill, payments)) openBill(bill, false)
  }, [location.state])

  async function say(text: string) {
    setNotice(await sayText(text, language, voice, speed) ? '' : t.noVoice)
  }

  function question(bill: Bill) {
    return t.question(name(bill), formatAmd(bill.amountAmd)) + (isUnusual(bill) ? ' ' + t.unusual(amount(usualAmount(bill))) : '')
  }

  function openBill(bill: Bill, speak = true) {
    setStage({ name: 'confirm', bill: bill.id })
    if (speak) void say(question(bill))
  }

  function confirm(bill: Bill) {
    const check = canPay(bill, payments, approvals, new Date())
    if (!check.ok && check.reason === 'limit') { setStage({ name: 'limit', bill: bill.id }); return }
    if (!check.ok) return
    const payment = pay(bill)
    void publishFamilyEvent('payment', sharing)
    setStage({ name: 'done', paymentId: payment.id })
    setNow(new Date())
    void say(t.paidSpeech(name(bill), formatAmd(bill.amountAmd)))
  }

  function askFamily(bill: Bill) {
    requestApproval(bill)
    void publishFamilyEvent('payment-approval', sharing)
    setNow(new Date())
    setStage({ name: 'list' })
  }

  function shareReceipt(payment: Payment) {
    const bill = billById(payment.billId)
    const message: ChatMessage = { id: `receipt-${payment.id}-${Date.now()}`, from: 'me', kind: 'text', text: t.familyText(name(bill), formatAmd(payment.amountAmd)), createdAt: new Date().toISOString() }
    sendToChat(familyGroupId, message)
    setSent(list => [...list, payment.id])
  }

  const noticeLine = notice && <p className="fam-card fam-notice" role="status">{notice}</p>

  if (stage.name === 'confirm') {
    const bill = billById(stage.bill)
    const Icon = icons[bill.kind]
    const check = canPay(bill, payments, approvals, now)
    const left = balance(payments) - bill.amountAmd
    return <section className="fam pay">
      <h1>{t.confirmTitle}</h1>
      <div className="fam-card pay-confirm">
        <p className="pay-confirm-name"><span className="pay-icon"><Icon aria-hidden="true" /></span>{name(bill)}</p>
        <p className="pay-amount-big">{amount(bill.amountAmd)}</p>
        <dl className="pay-details">
          <div><dt>{bill.payee[language]}</dt><dd>{t.account} {bill.account}</dd></div>
          <div><dt>{t.from}</dt><dd>{t.card} •••• {pensionCard.last4}</dd></div>
          <div><dt>{t.after}</dt><dd><strong>{amount(Math.max(0, left))}</strong></dd></div>
        </dl>
      </div>
      {isUnusual(bill) && <p className="fam-card fam-attention fam-notice-text"><AlertTriangle aria-hidden="true" />{t.unusual(amount(usualAmount(bill)))}</p>}
      {!check.ok && check.reason === 'balance' && <p className="fam-card fam-attention fam-notice-text" role="alert"><AlertTriangle aria-hidden="true" />{t.notEnough}</p>}
      <p className="pay-readback" aria-live="polite">{t.question(name(bill), formatAmd(bill.amountAmd))}</p>
      {noticeLine}
      <div className="fam-section">
        {(check.ok || check.reason === 'limit') && <button type="button" className="fam-btn fam-primary" onClick={() => confirm(bill)}><Check aria-hidden="true" />{t.yes}</button>}
        <button type="button" className="fam-btn fam-secondary" onClick={() => setStage({ name: 'list' })}>{t.no}</button>
      </div>
      <p className="pay-demo">{t.demo}</p>
    </section>
  }

  if (stage.name === 'limit') {
    const bill = billById(stage.bill)
    return <section className="fam pay">
      <h1>{t.limitTitle}</h1>
      <p className="fam-card fam-attention fam-notice-text" role="alert"><AlertTriangle aria-hidden="true" />{t.limitText(amount(20_000))}</p>
      <p className="pay-readback">{name(bill)} · {amount(bill.amountAmd)}</p>
      <div className="fam-section">
        <button type="button" className="fam-btn fam-primary" onClick={() => askFamily(bill)}><Send aria-hidden="true" />{t.askAram}</button>
        <button type="button" className="fam-btn fam-secondary" onClick={() => setStage({ name: 'list' })}>{t.no}</button>
      </div>
    </section>
  }

  if (stage.name === 'done' || stage.name === 'receipt') {
    const payment = payments.find(item => item.id === stage.paymentId)
    if (!payment) { window.setTimeout(() => setStage({ name: 'list' })); return null }
    const bill = billById(payment.billId)
    const secondsLeft = Math.max(0, undoSeconds - Math.floor((now.getTime() - new Date(payment.paidAt).getTime()) / 1000))
    const canUndo = stage.name === 'done' && secondsLeft > 0
    return <section className="fam pay">
      <h1>{stage.name === 'done' ? t.done : t.receipt}</h1>
      <div className="fam-card fam-success pay-receipt" role="status">
        <p className="fam-notice-text"><CheckCircle2 aria-hidden="true" />{name(bill)}</p>
        <p className="pay-amount-big">{amount(payment.amountAmd)}</p>
        <dl className="pay-details">
          <div><dt>{bill.payee[language]}</dt><dd>{t.account} {bill.account}</dd></div>
          <div><dt>{t.paidAt}</dt><dd>{day(payment.paidAt, true)}</dd></div>
          <div><dt>{t.receiptNo}</dt><dd>{payment.receipt}</dd></div>
          <div><dt>{t.card}</dt><dd><strong>{amount(balance(payments))}</strong></dd></div>
        </dl>
      </div>
      {noticeLine}
      {sent.includes(payment.id) && <p className="fam-card fam-success" role="status">{t.sent}</p>}
      <div className="fam-section">
        {canUndo && <>
          <button type="button" className="fam-btn fam-secondary" onClick={() => { undo(payment.id); setStage({ name: 'list' }) }}>{t.undo}</button>
          <p className="pay-undo">{t.undoLeft(secondsLeft)}</p>
        </>}
        <button type="button" className="fam-btn fam-primary" onClick={() => setStage({ name: 'list' })}>{stage.name === 'done' ? t.ok : t.back}</button>
        <div className="fam-actions">
          <button type="button" className="fam-btn fam-secondary" disabled={sent.includes(payment.id)} onClick={() => shareReceipt(payment)}><Send aria-hidden="true" />{t.sendFamily}</button>
          <button type="button" className="fam-btn fam-secondary" onClick={() => void say(t.paidSpeech(name(bill), formatAmd(payment.amountAmd)))}><Volume2 aria-hidden="true" />{t.listen}</button>
        </div>
      </div>
    </section>
  }

  const total = unpaid.reduce((sum, bill) => sum + bill.amountAmd, 0)
  return <section className="fam pay">
    <h1>{t.title}</h1>

    <div className={'fam-card pay-summary ' + (unpaid.length ? '' : 'fam-success')}>
      {unpaid.length
        ? <p className="pay-summary-line"><span>{t.left}</span><strong>{amount(total)}</strong><small>{t.bills(unpaid.length)}</small></p>
        : <p className="fam-notice-text"><CheckCircle2 aria-hidden="true" />{t.allPaid}</p>}
      <p className="pay-card-line"><CreditCard aria-hidden="true" /><span>{t.card}<small>•••• {pensionCard.last4}</small></span><strong>{amount(balance(payments))}</strong></p>
      <button type="button" className="fam-btn fam-secondary" onClick={() => void say(paymentSummary(bills, payments, language))}><Volume2 aria-hidden="true" />{t.listen}</button>
    </div>
    {noticeLine}

    {unpaid.length > 0 && <section className="fam-section" aria-labelledby="pay-unpaid">
      <h2 className="fam-heading" id="pay-unpaid"><CalendarClock aria-hidden="true" />{t.unpaidHeading}</h2>
      <ul className="fam-list pay-list">{unpaid.map(bill => {
        const Icon = icons[bill.kind]
        const days = daysUntil(bill.due, now)
        const soon = days <= dueSoonDays
        const approval = approvalState(bill, approvals, now)
        const when = days < 0 ? t.late : days === 0 ? t.today : days === 1 ? t.tomorrow : t.inDays(days)
        return <li key={bill.id} className={'fam-card pay-bill' + (soon ? ' fam-attention' : '')}>
          <div className="pay-bill-head">
            <span className="pay-icon"><Icon aria-hidden="true" /></span>
            <span className="pay-bill-text"><strong>{name(bill)}</strong><span>{bill.payee[language]}</span></span>
            <strong className="pay-amount">{amount(bill.amountAmd)}</strong>
          </div>
          <p className={'pay-due' + (soon ? ' pay-due-soon' : '')}><CalendarClock aria-hidden="true" />{t.due} {day(bill.due)} · {when}</p>
          {isUnusual(bill) && <p className="pay-warning"><AlertTriangle aria-hidden="true" />{t.unusual(amount(usualAmount(bill)))}</p>}
          {approval === 'waiting' && <p className="pay-waiting" role="status"><Hourglass aria-hidden="true" />{t.waiting}</p>}
          {approval === 'approved' && <p className="pay-approved" role="status"><CheckCircle2 aria-hidden="true" />{t.approved}</p>}
          {approval !== 'waiting' && <button type="button" className="fam-btn fam-primary" onClick={() => openBill(bill)}>{t.pay} · {amount(bill.amountAmd)}</button>}
        </li>
      })}</ul>
    </section>}

    {paidThisMonth.length > 0 && <section className="fam-section" aria-labelledby="pay-paid">
      <h2 className="fam-heading" id="pay-paid"><CheckCircle2 aria-hidden="true" />{t.paidSection}</h2>
      <ul className="fam-list">{paidThisMonth.map(payment => {
        const bill = billById(payment.billId)
        const Icon = icons[bill.kind]
        return <li key={payment.id}>
          <button type="button" className="fam-card pay-paid-row" onClick={() => setStage({ name: 'receipt', paymentId: payment.id })}>
            <span className="pay-icon pay-icon-done"><Icon aria-hidden="true" /></span>
            <span className="pay-bill-text"><strong>{name(bill)}</strong><span>{day(payment.paidAt)} · {amount(payment.amountAmd)}</span>
              <span className="pay-receipt-link"><ReceiptText aria-hidden="true" />{t.receipt}</span></span>
          </button>
        </li>
      })}</ul>
    </section>}

    <section className="fam-section" aria-labelledby="pay-earlier">
      <h2 className="fam-heading" id="pay-earlier"><History aria-hidden="true" />{t.earlier}</h2>
      <ul className="fam-card pay-months">{monthlyTotals(bills).reverse().map(item => <li key={item.month}>
        <span>{monthName(item.month)}</span><strong>{amount(item.amountAmd)}</strong>
      </li>)}</ul>
    </section>
    <p className="pay-demo">{t.demo}</p>
  </section>
}
