import React, { useEffect, useState, type CSSProperties } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom'
import { Camera, HeartPulse, House, Landmark, LifeBuoy, ReceiptText, Settings, Users } from 'lucide-react'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { design, tiles } from '../../shared/design-tokens'
import { hy } from '../../shared/strings/hy'
import { ru } from '../../shared/strings/ru'
import { VoiceInput } from './voice/VoiceInput'
import './style.css'

type Preferences = { language: 'hy' | 'ru'; large: boolean; hold: boolean; toggleHold: () => void; switchLanguage: () => void; resize: () => void }
const usePreferences = create<Preferences>()(persist((set) => ({
  language: 'hy', large: false, hold: false,
  toggleHold: () => set(({ hold }) => ({ hold: !hold })),
  switchLanguage: () => set(({ language }) => ({ language: language === 'hy' ? 'ru' : 'hy' })),
  resize: () => set(({ large }) => ({ large: !large })),
}), { name: 'tatik-preferences' }))
const icons = [Users, ReceiptText, Camera, HeartPulse, Landmark, LifeBuoy]
const date = (locale: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(locale, { timeZone: 'Asia/Yerevan', ...options }).format(new Date())

function App() {
  const { language, large, hold, toggleHold, switchLanguage, resize } = usePreferences()
  const t = language === 'hy' ? hy : ru
  const [inputOpen, setInputOpen] = useState(false)
  const [answer, setAnswer] = useState('')
  useEffect(() => {
    document.documentElement.lang = language
    document.documentElement.classList.toggle('large', large)
  }, [language, large])
  const styles = {
    '--tap': design.tap, '--tile': design.tile, '--body': design.body,
    '--heading': design.heading, '--line': design.line, '--ink': design.ink, '--paper': design.paper,
  } as CSSProperties
  const panel = (title: string) => <section className="panel"><h1>{title}</h1><p>{t.pending}</p></section>
  return <div className="shell" style={styles}>
    <header><Link to="/" className="brand" aria-label={t.home}><House size={26} />{t.brand}</Link>
      <Link to="/settings" className="settings" aria-label={t.settings}><Settings size={27} /></Link></header>
    <main>
      <Routes>
        <Route path="/" element={<>
          <section className="welcome"><p>{date(language, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
            <h1>{t.hello}</h1><p>{t.weather} · {date(language, { hour: '2-digit', minute: '2-digit' })}</p></section>
          <nav className="tile-grid" aria-label={t.home}>{tiles.map((key, index) => {
            const Icon = icons[index]
            return <Link className="tile" key={key} to={'/elder/' + key}><span><Icon size={30} aria-hidden="true" /></span>{t[key]}</Link>
          })}</nav></>} />
        {tiles.map((key) => <Route key={key} path={'/elder/' + key} element={panel(t[key])} />)}
        <Route path="/family" element={panel(t.dashboard)} />
        <Route path="/admin" element={<section className="panel"><h1>{t.admin}</h1><p>{t.demo}</p></section>} />
        <Route path="/settings" element={<section className="panel"><h1>{t.settings}</h1>
          <button onClick={switchLanguage}>{language === 'hy' ? 'Русский' : 'Հայերեն'}</button>
          <button aria-pressed={large} onClick={resize}>{t.bigger}</button><button aria-pressed={hold} onClick={toggleHold}>{t.holdSetting}</button><p>{t.demo}</p>
        </section>} />
      </Routes>
      {inputOpen && <section className="panel">
        <form onSubmit={(event) => {
          event.preventDefault()
          const phrase = String(new FormData(event.currentTarget).get('phrase'))
          setAnswer(/ժամը|который час|сколько времени/iu.test(phrase)
            ? t.time + ' ' + date(language, { hour: '2-digit', minute: '2-digit' }) : t.unknown)
        }}>
          <label htmlFor="phrase">{t.write}</label><input id="phrase" name="phrase" required />
          <button>{t.send}</button><button type="button" onClick={() => setInputOpen(false)}>{t.close}</button>
        </form><p role="status">{answer}</p>
      </section>}
    </main>
    <footer><VoiceInput labels={t} hold={hold} onKeyboard={() => setInputOpen(true)} /></footer>
  </div>
}

createRoot(document.getElementById('root')!).render(<BrowserRouter><App /></BrowserRouter>)
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  void navigator.serviceWorker.register('/sw.js').catch(() => undefined)
}


