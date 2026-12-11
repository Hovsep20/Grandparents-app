import { useEffect, useState } from 'react'
import { Check, Droplets, Flame, Smartphone, Zap } from 'lucide-react'
import { dailyBillStorageKey, dailyPaymentLimitAmd, demoBills, formatAmd, isWithinDailyLimit, type DemoBill } from '../../../shared/data/bills'
import { sayText } from '../voice/sayText'
import { publishFamilyEvent } from '../services/familySync'

type Labels = {
  bills: string; billElectricity: string; billGas: string; billWater: string; billPhone: string;
  due: string; pay: string; payQuestion: string; payYes: string; payNo: string; paid: string;
  cancel: string; undoPayment: string; familyApproval: string; dailyLimit: string;
  soundUnavailable: string; paymentReceipt: string; demo: string;
}

const icons = { electricity: Zap, gas: Flame, water: Droplets, phone: Smartphone }
const storageKey = dailyBillStorageKey()

export function Bills({ labels, language, voice, speed, sharing }: {
  labels: Labels; language: 'hy' | 'ru'; voice: 'female' | 'male'; speed: 'slow' | 'normal'; sharing: boolean
}) {
  const [paid, setPaid] = useState<string[]>(() => {
    try {
      const data: unknown = JSON.parse(localStorage.getItem(storageKey) || '[]')
      return Array.isArray(data) ? data.filter((id): id is string => typeof id === 'string') : []
    }
    catch { return [] }
  })
  const [selected, setSelected] = useState<DemoBill>()
  const [stage, setStage] = useState<'list' | 'confirm' | 'approval' | 'done'>('list')
  const [undoSeconds, setUndoSeconds] = useState(10)
  const [soundUnavailable, setSoundUnavailable] = useState(false)
  const paidTotal = demoBills.filter(bill => paid.includes(bill.id)).reduce((sum, bill) => sum + bill.amountAmd, 0)
  const nameFor = (bill: DemoBill) => bill.label === 'electricity' ? labels.billElectricity : bill.label === 'gas' ? labels.billGas : bill.label === 'water' ? labels.billWater : labels.billPhone
  const amount = (value: number) => `${formatAmd(value)} ֏`
  const question = (bill: DemoBill) => language === 'hy'
    ? `${labels.payQuestion} ${nameFor(bill)}՝ ${formatAmd(bill.amountAmd)} դրամ։`
    : `${labels.payQuestion} «${nameFor(bill)}» — ${formatAmd(bill.amountAmd)} драмов?`

  useEffect(() => {
    if (stage !== 'done') return
    if (undoSeconds <= 0) { setStage('list'); setSelected(undefined); return }
    const timer = window.setTimeout(() => setUndoSeconds(value => value - 1), 1000)
    return () => window.clearTimeout(timer)
  }, [stage, undoSeconds])

  async function selectBill(bill: DemoBill) {
    setSelected(bill)
    setStage('confirm')
    setSoundUnavailable(!await sayText(question(bill), language, voice, speed))
  }

  function confirmPayment() {
    if (!selected) return
    if (!isWithinDailyLimit(paidTotal, selected.amountAmd)) {
      setStage('approval')
      void publishFamilyEvent('payment-approval', sharing)
      return
    }
    const next = [...paid, selected.id]
    setPaid(next)
    try { localStorage.setItem(storageKey, JSON.stringify(next)) } catch { /* Keep this demo session usable if storage is disabled. */ }
    void publishFamilyEvent('payment', sharing)
    setUndoSeconds(10)
    setStage('done')
  }

  function undo() {
    if (!selected) return
    const next = paid.filter(id => id !== selected.id)
    setPaid(next)
    try { localStorage.setItem(storageKey, JSON.stringify(next)) } catch { /* Local in-memory state is enough for the demo. */ }
    setStage('list')
    setSelected(undefined)
  }

  if (stage === 'confirm' && selected) return <section className="bill-flow">
    <h1>{labels.pay}</h1><div className="bill-confirm-card">
      <p className="bill-demo-label">{labels.demo}</p><h2>{nameFor(selected)}</h2>
      <p>{selected.payee}</p><p className="bill-amount">{amount(selected.amountAmd)}</p>
      <p>{labels.due}: {new Intl.DateTimeFormat(language === 'hy' ? 'hy-AM' : 'ru-RU', { dateStyle: 'long', timeZone: 'Asia/Yerevan' }).format(new Date(`${selected.due}T12:00:00+04:00`))}</p>
      <p className="bill-readback" aria-live="polite">{question(selected)}</p>
      {soundUnavailable && <p role="status">{labels.soundUnavailable}</p>}
      <div className="confirm-actions">
          <button className="yes-button" type="button" onClick={confirmPayment}>{labels.payYes}</button>
        <button className="no-button" type="button" onClick={() => { setStage('list'); setSelected(undefined) }}>{labels.payNo}</button>
      </div>
    </div>
  </section>

  if (stage === 'approval' && selected) return <section className="bill-flow" role="alert">
    <h1>{labels.familyApproval}</h1><p className="bill-readback">{question(selected)}</p>
    <button className="no-button" type="button" onClick={() => { setStage('list'); setSelected(undefined) }}>{labels.payNo}</button>
  </section>

  if (stage === 'done' && selected) return <section className="bill-flow" role="status">
    <div className="receipt-icon"><Check aria-hidden="true" /></div><h1>{labels.paymentReceipt}</h1>
    <p className="bill-readback">{nameFor(selected)} · {amount(selected.amountAmd)}</p>
    <p>{labels.undoPayment} · {undoSeconds}</p>
    <button className="no-button" type="button" onClick={undo}>{labels.cancel}</button>
  </section>

  return <section className="bill-flow">
    <h1>{labels.bills}</h1><p className="bill-limit">{labels.dailyLimit}: {amount(Math.max(0, dailyPaymentLimitAmd - paidTotal))}</p>
    <div className="bill-list">{demoBills.map(bill => {
      const Icon = icons[bill.label]
      const alreadyPaid = paid.includes(bill.id)
      return <article className="bill-card" key={bill.id}>
        <span className="bill-icon"><Icon aria-hidden="true" /></span>
        <div><h2>{nameFor(bill)}</h2><p>{bill.payee}</p><p className="bill-amount">{amount(bill.amountAmd)}</p><p>{labels.due}: {bill.due}</p></div>
        <button type="button" disabled={alreadyPaid} onClick={() => void selectBill(bill)}>{alreadyPaid ? labels.paid : labels.pay}</button>
      </article>
    })}</div>
  </section>
}
