import React, { useEffect, useState, type CSSProperties } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Link, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { Camera, HeartPulse, House, Landmark, LifeBuoy, ReceiptText, Settings, Users } from 'lucide-react'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { design, tiles } from '../../shared/design-tokens'
import { hy } from '../../shared/strings/hy'
import { ru } from '../../shared/strings/ru'
import { isTimeQuestion } from '../../shared/voice/normalize'
import { formatDate, formatTime } from '../../shared/i18n/dates'
import { VoiceInput } from './voice/VoiceInput'
import { VoiceCheck } from './voice/VoiceCheck'
import { FamilyCalls } from './features/FamilyCalls'
import { FamilyChat, useUnreadCount } from './features/FamilyChat'
import { parseWriteCommand } from '../../shared/chat/family-tools'
import { demoFamilyContacts } from '../../shared/data/family'
import { Payments, paymentAnswer, useDueSoonCount } from './features/Payments'
import { parsePaymentCommand } from '../../shared/payments/payments'
import { FamilyDashboard } from './features/FamilyDashboard'
import { ScamShield } from './features/ScamShield'
import { CalmMode, isCalmTrigger } from './features/CalmMode'
import { DocumentReader } from './features/DocumentReader'
import { ServicePlanner } from './features/CareFlows'
import { MedicineToday } from './features/medicine/MedicineToday'
import { MedicineFind } from './features/medicine/MedicineFind'
import { MedicineAsk } from './features/medicine/MedicineAsk'
import { MedicineProfile } from './features/medicine/MedicineProfile'
import { MedicineDiary } from './features/medicine/MedicineDiary'
import { healthVoice } from './features/medicine/voice'
import { useMedicineDue } from './features/medicine/store'
import { useNow } from './features/medicine/common'
import { parseHealthCommand } from '../../shared/health/health'
import { PresenterView } from './features/PresenterView'
import { recordStudyNavigation, recordStudyTouch, recordStudyVoice, StudyConsole } from './features/StudyConsole'
import { sharingCommand } from '../../shared/voice/privacy'
import { publishFamilyEvent } from './services/familySync'
import './style.css'

type Preferences = { autoRead: boolean; toggleAutoRead: () => void; language: 'hy' | 'ru'; large: boolean; hold: boolean; voice: 'female' | 'male'; speed: 'slow' | 'normal'; sharing: boolean; toggleHold: () => void; switchLanguage: () => void; resize: () => void; setVoice: (voice: 'female' | 'male') => void; setSpeed: (speed: 'slow' | 'normal') => void; setSharing: (sharing: boolean) => void }
const usePreferences = create<Preferences>()(persist((set) => ({
  autoRead: true, toggleAutoRead: () => set(({ autoRead }) => ({ autoRead: !autoRead })),
  language: 'hy', large: false, hold: false, voice: 'female', speed: 'slow', sharing: false,
  toggleHold: () => set(({ hold }) => ({ hold: !hold })),
  switchLanguage: () => set(({ language }) => ({ language: language === 'hy' ? 'ru' : 'hy' })),
  resize: () => set(({ large }) => ({ large: !large })),
  setVoice: (voice) => set({ voice }), setSpeed: (speed) => set({ speed }),
  setSharing: (sharing) => set({ sharing }),
}), { name: 'tatik-preferences' }))
function updateSharingPreference(enabled: boolean) {
  const current = usePreferences.getState()
  if (current.sharing === enabled) return
  current.setSharing(enabled)
  void publishFamilyEvent(enabled ? 'sharing-started' : 'sharing-paused', current.sharing)
}
const icons = [Users, ReceiptText, Camera, HeartPulse, Landmark, LifeBuoy]

async function answerQuestion(phrase: string) {
  const { language } = usePreferences.getState()
  const t = language === 'hy' ? hy : ru
  const command = sharingCommand(phrase)
  if (command === 'pause') { updateSharingPreference(false); return t.sharingPaused }
  if (command === 'resume') { updateSharingPreference(true); return t.sharingResumed }
  if (isTimeQuestion(phrase)) return t.time + ' ' + formatTime(new Date())
  try {
    const result = await fetch('/api/assistant', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: phrase }),
    })
    if (!result.ok) throw new Error('Local assistant unavailable')
    const payload = await result.json() as { text?: string }
    return payload.text || t.unknown
  } catch {
    return t.unknown
  }
}

function App() {
  const { autoRead, toggleAutoRead, language, large, hold, voice, speed, sharing, toggleHold, switchLanguage, resize, setVoice, setSpeed, setSharing } = usePreferences()
  const t = language === 'hy' ? hy : ru
  const [inputOpen, setInputOpen] = useState(false)
  const [answer, setAnswer] = useState('')
  const [calmOpen, setCalmOpen] = useState(false)
  const location = useLocation()
  const unreadChats = useUnreadCount()
  const billsDueSoon = useDueSoonCount()
  const medicineDue = useMedicineDue(useNow(60_000))
  const navigate = useNavigate()
  const handleQuestion = (phrase: string) => {
    if (isCalmTrigger(phrase, language)) {
      setCalmOpen(true)
      return Promise.resolve(language === 'hy' ? 'Հանգստության ռեժիմը բացվեց։' : 'Режим спокойствия открыт.')
    }
    const write = parseWriteCommand(phrase)
    if (write) {
      setInputOpen(false)
      navigate('/elder/family/chat/' + write.conversationId, { state: { voiceDraft: write.text } })
      const name = demoFamilyContacts.find(contact => contact.id === write.conversationId)?.name
        ?? (language === 'hy' ? 'ընտանիքի խումբ' : 'семейная группа')
      if (!write.text) return Promise.resolve(language === 'hy' ? `Բացեցի զրույցը՝ ${name}։ Ի՞նչ գրեմ։` : `Открыла чат: ${name}. Что написать?`)
      return Promise.resolve(language === 'hy'
        ? `Պատրաստ է՝ ${name}։ «${write.text}»։ Ուղարկե՞մ։ Սեղմեք «Այո, ուղարկել»։`
        : `Готово для: ${name}. «${write.text}». Отправить? Нажмите «Да, отправить».`)
    }
    const payment = parsePaymentCommand(phrase)
    if (payment) {
      setInputOpen(false)
      if (payment.action === 'pay') navigate('/elder/bills', { state: { payBill: payment.billId } })
      return Promise.resolve(paymentAnswer(payment, language))
    }
    const health = parseHealthCommand(phrase)
    if (health) {
      setInputOpen(false)
      const reply = healthVoice(health, language)
      navigate(reply.to, { state: reply.state })
      return Promise.resolve(reply.text)
    }
    return answerQuestion(phrase)
  }
  useEffect(() => {
    document.documentElement.lang = language
    document.documentElement.classList.toggle('large', large)
  }, [language, large])
  useEffect(() => { recordStudyNavigation() }, [location.pathname])
  const styles = {
    '--tap': design.tap, '--tile': design.tile, '--body': design.body,
    '--heading': design.heading, '--line': design.line, '--ink': design.ink, '--paper': design.paper,
  } as CSSProperties
  const panel = (title: string) => <section className="panel"><h1>{title}</h1><p>{t.pending}</p></section>
  return <div className="shell" style={styles} onClickCapture={recordStudyTouch}>
    <header><Link to="/" className="brand" aria-label={t.home}><House size={26} />{t.brand}</Link>
      <Link to="/settings" className="settings" aria-label={t.settings}><Settings size={27} /></Link></header>
    <main>
      <Routes>
        <Route path="/" element={<>
          <section className="welcome"><p>{formatDate(new Date(), language, { weekday: true, day: true })}</p>
            <h1>{t.hello}</h1><p>{t.weather} · {formatTime(new Date())}</p></section>
          <nav className="tile-grid" aria-label={t.home}>{tiles.map((key, index) => {
            const Icon = icons[index]
            return <Link className="tile" key={key} to={'/elder/' + key}><span><Icon size={30} aria-hidden="true" /></span>{t[key]}
              {key === 'family' && unreadChats > 0 && <em className="tile-badge">{unreadChats} {language === 'hy' ? 'նոր' : 'новых'}</em>}
              {key === 'bills' && billsDueSoon > 0 && <em className="tile-badge tile-badge-soon">{billsDueSoon} {language === 'hy' ? 'շուտով' : 'скоро'}</em>}
              {key === 'medicine' && medicineDue > 0 && <em className="tile-badge tile-badge-soon">{language === 'hy' ? 'ժամն է' : 'пора'}</em>}</Link>
          })}</nav><button className="calm-entry" type="button" onClick={() => setCalmOpen(true)}><HeartPulse aria-hidden="true" />{language === 'hy' ? 'Հանգստության ռեժիմ' : 'Режим спокойствия'}</button></>} />
        {tiles.map((key) => <Route key={key} path={'/elder/' + key} element={key === 'paper'
          ? <DocumentReader language={language} />
          : key === 'medicine' ? <MedicineToday language={language} voice={voice} speed={speed} sharing={sharing} />
            : key === 'services' ? <ServicePlanner language={language} />
          : key === 'family'
          ? <FamilyCalls labels={t} language={language} sharing={sharing} />
          : key === 'bills' ? <Payments language={language} voice={voice} speed={speed} sharing={sharing} />
            : key === 'help' ? <ScamShield labels={t} language={language} voice={voice} speed={speed} sharing={sharing} /> : panel(t[key])} />)}
        <Route path="/elder/medicine/find" element={<MedicineFind language={language} voice={voice} speed={speed} sharing={sharing} />} />
        <Route path="/elder/medicine/ask" element={<MedicineAsk language={language} voice={voice} speed={speed} sharing={sharing} />} />
        <Route path="/elder/medicine/profile" element={<MedicineProfile language={language} voice={voice} speed={speed} sharing={sharing} />} />
        <Route path="/elder/medicine/diary" element={<MedicineDiary language={language} voice={voice} speed={speed} sharing={sharing} onToggleSharing={() => updateSharingPreference(!sharing)} />} />
        <Route path="/elder/family/chat/:id" element={<FamilyChat language={language} voice={voice} speed={speed} sharing={sharing} autoRead={autoRead} />} />
        <Route path="/family" element={<FamilyDashboard labels={{ ...t, familyRelease: language === 'hy' ? 'Հաստատել, որ ընտանիքը արձագանքում է' : 'Подтвердить, что семья реагирует', familyEvents: {
          payment: t.eventPayment, 'payment-approval': t.eventPaymentApproval, 'voice-message': t.eventVoiceMessage,
          'scam-alert': t.eventScamAlert, 'calm-mode': t.eventCalmMode, 'calm-release': language === 'hy' ? 'Ընտանիքը հաստատեց օգնության արձագանքը' : 'Семья подтвердила получение сигнала', 'missed-medicine': t.eventMissedMedicine,
          sos: t.eventSos, document: t.eventDocument, 'check-in': t.eventCheckin,
          'memory-log': language === 'hy' ? 'Նոր հիշողություն է պահվել' : 'Сохранено новое воспоминание', call: t.eventCall,
          'sharing-started': t.eventSharingStarted, 'sharing-paused': t.eventSharingPaused,
        } }} language={language} sharing={sharing} />} />
        <Route path="/admin" element={<PresenterView language={language} />} />
        <Route path="/study" element={<StudyConsole language={language} />} />
        <Route path="/settings" element={<section className="panel"><h1>{t.settings}</h1>
          <button onClick={switchLanguage}>{t.switchLanguage}</button>
          <button aria-pressed={large} onClick={resize}>{t.bigger}</button><button aria-pressed={hold} onClick={toggleHold}>{t.holdSetting}</button>
          <Link className="settings-link" to="/settings/voice">{t.voiceSetting}</Link>
          <Link className="settings-link" to="/settings/privacy">{t.familyPrivacy}: {sharing ? t.sharingOn : t.sharingOff}</Link>
          <Link className="settings-link" to="/admin">{t.admin}</Link>
          <Link className="settings-link" to="/study">{language === 'hy' ? 'Օգտագործելիության ուսումնասիրություն' : 'Исследование удобства'}</Link>
          <p>{t.demo}</p>
        </section>} />
        <Route path="/settings/voice" element={<section className="panel"><h1>{t.voiceSetting}</h1><Link className="settings-link" to="/settings">{t.settings}</Link>
          <h2>{t.voiceSetting}</h2><div className="setting-options">
            <button aria-pressed={voice === 'female'} onClick={() => setVoice('female')}>{t.femaleVoice}</button>
            <button aria-pressed={voice === 'male'} onClick={() => setVoice('male')}>{t.maleVoice}</button>
          </div>
          <h2>{t.speedSetting}</h2><div className="setting-options">
            <button aria-pressed={speed === 'slow'} onClick={() => setSpeed('slow')}>{t.slowSpeed}</button>
            <button aria-pressed={speed === 'normal'} onClick={() => setSpeed('normal')}>{t.normalSpeed}</button>
          </div>
          <h2>{language === 'hy' ? 'Նոր հաղորդագրություններ' : 'Новые сообщения'}</h2><div className="setting-options">
            <button aria-pressed={autoRead} onClick={toggleAutoRead}>{language === 'hy'
              ? `Ավտոմատ կարդալ բարձրաձայն՝ ${autoRead ? 'միացված' : 'անջատված'}`
              : `Читать вслух автоматически: ${autoRead ? 'вкл.' : 'выкл.'}`}</button>
          </div>
          <VoiceCheck language={language} voice={voice} speed={speed} /><p>{t.demo}</p>
        </section>} />
        <Route path="/settings/privacy" element={<section className="panel"><h1>{t.familyPrivacy}</h1><Link className="settings-link" to="/settings">{t.settings}</Link>
          <button aria-pressed={sharing} onClick={() => updateSharingPreference(!sharing)}>{t.sharingToggle}: {sharing ? t.sharingOn : t.sharingOff}</button>
          <p>{t.sharingConsent}</p><p>{t.demo}</p>
        </section>} />
      </Routes>
      {inputOpen && <section className="panel">
        <form onSubmit={(event) => {
          event.preventDefault()
          const phrase = String(new FormData(event.currentTarget).get('phrase')).trim()
          if (!phrase) { setAnswer(t.write); return }
          void handleQuestion(phrase).then(setAnswer)
        }}>
          <label htmlFor="phrase">{t.write}</label><input id="phrase" name="phrase" />
          <button>{t.send}</button><button type="button" onClick={() => setInputOpen(false)}>{t.close}</button>
        </form><p role="status">{answer}</p>
      </section>}
      {calmOpen && <CalmMode language={language} sharing={sharing} onClose={() => setCalmOpen(false)} />}
    </main>
    <footer><VoiceInput labels={t} hold={hold} language={language} voice={voice} speed={speed} onKeyboard={() => setInputOpen(true)} onTranscript={(phrase) => { recordStudyVoice(); return handleQuestion(phrase) }} /></footer>
  </div>
}

createRoot(document.getElementById('root')!).render(<BrowserRouter><App /></BrowserRouter>)
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  void navigator.serviceWorker.register('/sw.js').catch(() => undefined)
}






